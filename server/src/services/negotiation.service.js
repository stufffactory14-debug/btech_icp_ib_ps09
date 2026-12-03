import { randomUUID } from 'node:crypto';
import { computeJointSplit, computePostMoney, computeRevenueMultiple } from './dealMath.js';

export const PITCH_PHASES = Object.freeze([
  'LOBBY',
  'PITCH',
  'QNA',
  'OFFERS',
  'NEGOTIATION',
  'DEAL',
  'NO_DEAL',
  'CLOSED'
]);

const LEGAL_TRANSITIONS = Object.freeze({
  LOBBY: ['PITCH'],
  PITCH: ['QNA'],
  QNA: ['OFFERS'],
  OFFERS: ['NEGOTIATION'],
  NEGOTIATION: ['DEAL', 'NO_DEAL'],
  DEAL: ['CLOSED'],
  NO_DEAL: ['CLOSED'],
  CLOSED: []
});

function serviceError(code, message, status = 400, details) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  if (details) error.details = details;
  return error;
}

function failValidation(message, details) {
  throw serviceError('VALIDATION_ERROR', message, 400, details);
}

function asPlainObject(value) {
  if (value && typeof value.toObject === 'function') {
    return value.toObject({ depopulate: true });
  }
  return value;
}

function getSharkId(shark) {
  return String(shark.sharkId ?? shark.sharkKey ?? shark.id ?? shark._id ?? '');
}

function getShares(offer) {
  return offer.shares ?? offer.sharkShares;
}

function resolveSplit(offer) {
  const amount = Number(offer.amount);
  const equityPct = Number(offer.equityPct);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(equityPct) || equityPct <= 0 || equityPct > 49) {
    failValidation('Offers must include a positive amount and equity between 0 and 49 percent');
  }
  const sharkIds = (offer.sharkIds ?? (offer.sharkId ? [offer.sharkId] : [])).map(String);
  if (sharkIds.length === 0) {
    failValidation('Offer must include at least one shark');
  }

  if (sharkIds.length === 1) {
    return [{ sharkId: sharkIds[0], amount, equityPct }];
  }

  const shares = getShares(offer);
  if (!shares) {
    failValidation('Joint offers must include share weights for every shark');
  }

  let split;
  try {
    split = computeJointSplit(amount, equityPct, shares);
  } catch (error) {
    failValidation(error.message);
  }

  if (
    split.length !== sharkIds.length ||
    split.some((share) => !sharkIds.includes(share.sharkId)) ||
    new Set(split.map((share) => share.sharkId)).size !== sharkIds.length
  ) {
    failValidation('Joint offer shares must match its sharkIds');
  }
  return split;
}

function getBudget(panelBudgets, sharkId) {
  const panel = Array.isArray(panelBudgets) ? panelBudgets : panelBudgets?.panel;
  return panel?.find((shark) => getSharkId(shark) === String(sharkId));
}

function getValuationBand(rules = {}) {
  const band = rules.valuationSanityBand ?? rules.postMoneySanityBand;
  return {
    min: Number(band?.min ?? rules.minPostMoneyMultiple ?? 0.1),
    max: Number(band?.max ?? rules.maxPostMoneyMultiple ?? 10)
  };
}

export function transitionPhase(pitchState, nextPhase) {
  if (!pitchState || !PITCH_PHASES.includes(pitchState.phase)) {
    throw serviceError('INVALID_PITCH_PHASE', 'Pitch has an unknown current phase');
  }
  if (!PITCH_PHASES.includes(nextPhase)) {
    throw serviceError('INVALID_PITCH_PHASE', `Unknown pitch phase: ${nextPhase}`);
  }
  if (pitchState.phase === nextPhase) return pitchState;
  if (!LEGAL_TRANSITIONS[pitchState.phase].includes(nextPhase)) {
    throw serviceError(
      'ILLEGAL_PHASE_TRANSITION',
      `Cannot transition pitch from ${pitchState.phase} to ${nextPhase}`,
      409
    );
  }
  pitchState.phase = nextPhase;
  return pitchState;
}

export function validateOffer(offer, panelBudgets, startup, rules = {}) {
  offer = asPlainObject(offer);
  startup = asPlainObject(startup);

  if (!offer || typeof offer !== 'object') failValidation('Offer is required');
  if (!startup || typeof startup !== 'object') failValidation('Startup is required');
  if (!['EQUITY', 'DEBT', 'ROYALTY', 'MIXED'].includes(offer.type)) {
    failValidation('Offer type must be EQUITY, DEBT, ROYALTY, or MIXED');
  }

  const amount = Number(offer.amount);
  const equityPct = Number(offer.equityPct);
  if (!Number.isFinite(amount) || amount <= 0) failValidation('Offer amount must be greater than zero');

  const minimumFounderEquityPct = Number(rules.minimumFounderEquityPct ?? 51);
  const configuredMaxEquityPct = Number(rules.maxEquityPct ?? 49);
  if (
    !Number.isFinite(minimumFounderEquityPct) ||
    minimumFounderEquityPct < 0 ||
    minimumFounderEquityPct > 100 ||
    !Number.isFinite(configuredMaxEquityPct)
  ) {
    failValidation('Founder equity and offer equity rules must be finite values between 0 and 100');
  }
  const maxEquityPct = Math.min(configuredMaxEquityPct, 100 - minimumFounderEquityPct, 49);
  if (!Number.isFinite(equityPct) || equityPct <= 0 || maxEquityPct <= 0 || equityPct > maxEquityPct) {
    failValidation(`Offer equity must be greater than zero and no more than ${maxEquityPct}%`);
  }

  if (offer.type === 'DEBT' && !(Number(offer.debt) > 0)) {
    failValidation('Debt offers must include a positive debt amount');
  }
  if (offer.type === 'ROYALTY' && !(Number(offer.royalty) > 0)) {
    failValidation('Royalty offers must include a positive royalty rate');
  }
  if (offer.type === 'MIXED' && (!(Number(offer.debt) > 0) || !(Number(offer.royalty) > 0))) {
    failValidation('Mixed offers must include positive debt and royalty terms');
  }

  const split = resolveSplit({ ...offer, amount, equityPct });
  for (const share of split) {
    const shark = getBudget(panelBudgets, share.sharkId);
    if (!shark) failValidation(`No event budget found for shark ${share.sharkId}`);
    const budgetLeft = Number(shark.budgetLeft);
    if (!Number.isFinite(budgetLeft) || share.amount > budgetLeft) {
      failValidation(`Offer share for shark ${share.sharkId} exceeds its remaining budget`, {
        sharkId: share.sharkId,
        amount: share.amount,
        budgetLeft: shark.budgetLeft
      });
    }
  }

  const ask = startup.ask ?? {};
  const referencePostMoney = Number(
    rules.referencePostMoney ??
    (Number(ask.amount) > 0 && Number(ask.equityPct) > 0
      ? computePostMoney(Number(ask.amount), Number(ask.equityPct))
      : NaN)
  );
  const postMoney = computePostMoney(amount, equityPct);
  const band = getValuationBand(rules);

  if (
    !Number.isFinite(referencePostMoney) ||
    !Number.isFinite(band.min) ||
    !Number.isFinite(band.max) ||
    band.min < 0 ||
    band.max < band.min
  ) {
    failValidation('A valid startup ask or valuation reference and sanity band are required');
  }

  const valuationMultiple = postMoney / referencePostMoney;
  if (valuationMultiple < band.min || valuationMultiple > band.max) {
    failValidation(`Post-money valuation must be within ${band.min}x to ${band.max}x of the reference valuation`, {
      postMoney,
      referencePostMoney,
      valuationMultiple,
      band
    });
  }

  const monthlyRevenue = Number(startup.metrics?.monthlyRevenue ?? startup.monthlyRevenue ?? 0);
  return {
    valid: true,
    postMoney,
    revenueMultiple: monthlyRevenue > 0 ? computeRevenueMultiple(postMoney, monthlyRevenue) : null,
    valuationMultiple,
    jointSplit: split
  };
}

function findActiveOffer(pitchState, offerId) {
  const offer = (pitchState.offers ?? []).find((item) => String(item._id ?? item.id) === String(offerId));
  if (!offer || offer.status !== 'ACTIVE') {
    throw serviceError('OFFER_NOT_ACTIVE', 'Offer is stale, withdrawn, or no longer active', 409);
  }
  return offer;
}

function getPitchBudgets(pitchState) {
  return pitchState.panelBudgets ?? pitchState.event?.panel ?? pitchState.panel;
}

function assertOfferResponsePhase(pitchState) {
  if (!['OFFERS', 'NEGOTIATION'].includes(pitchState.phase)) {
    throw serviceError('ILLEGAL_PHASE_TRANSITION', 'Offers can only be answered during OFFERS or NEGOTIATION', 409);
  }
}

function enterNegotiation(pitchState) {
  if (pitchState.phase === 'OFFERS') transitionPhase(pitchState, 'NEGOTIATION');
  if (pitchState.phase !== 'NEGOTIATION') {
    throw serviceError('ILLEGAL_PHASE_TRANSITION', 'Offers can only be answered during OFFERS or NEGOTIATION', 409);
  }
}

function assertActiveOfferBudgets(offer, panelBudgets) {
  const split = resolveSplit(offer);
  for (const share of split) {
    const shark = getBudget(panelBudgets, share.sharkId);
    if (!shark) {
      throw serviceError('SHARK_BUDGET_NOT_FOUND', `No event budget found for shark ${share.sharkId}`, 409);
    }
    if (Number(shark.budgetLeft) < share.amount) {
      throw serviceError('BUDGET_EXCEEDED', `Shark ${share.sharkId} no longer has sufficient budget`, 409);
    }
  }
  return split;
}

function markOffer(offer, status, historyEntry) {
  offer.status = status;
  offer.history ??= [];
  offer.history.push({ action: status, at: new Date(), ...historyEntry });
}

export function respondToOffer(pitchState, offerId, action, counterPayload) {
  if (!pitchState || !Array.isArray(pitchState.offers)) {
    throw serviceError('INVALID_PITCH_STATE', 'Pitch state must include an offers array');
  }
  const offer = findActiveOffer(pitchState, offerId);
  const normalizedAction = String(action ?? '').toUpperCase();
  const budgets = getPitchBudgets(pitchState);

  if (normalizedAction === 'ACCEPT') {
    assertOfferResponsePhase(pitchState);
    const startup = pitchState.startup ?? pitchState.startupSnapshot;
    if (startup) validateOffer(offer, budgets, startup, pitchState.rules);
    const split = assertActiveOfferBudgets(offer, budgets);
    enterNegotiation(pitchState);
    for (const share of split) {
      const shark = getBudget(budgets, share.sharkId);
      shark.budgetLeft = Number(shark.budgetLeft) - share.amount;
    }
    markOffer(offer, 'ACCEPTED', {});
    pitchState.outcome = {
      ...(pitchState.outcome ?? {}),
      status: 'DEAL',
      offerId: offer._id ?? offer.id,
      valuation: computePostMoney(offer.amount, offer.equityPct)
    };
    transitionPhase(pitchState, 'DEAL');
    return pitchState;
  }

  if (normalizedAction === 'REJECT') {
    assertOfferResponsePhase(pitchState);
    enterNegotiation(pitchState);
    markOffer(offer, 'REJECTED', {});
    return pitchState;
  }

  if (normalizedAction === 'WITHDRAW') {
    if (!['OFFERS', 'NEGOTIATION'].includes(pitchState.phase)) {
      throw serviceError('ILLEGAL_PHASE_TRANSITION', 'Offers can only be withdrawn during OFFERS or NEGOTIATION', 409);
    }
    markOffer(offer, 'WITHDRAWN', {});
    return pitchState;
  }

  if (normalizedAction === 'COUNTER') {
    assertOfferResponsePhase(pitchState);
    if (!counterPayload || typeof counterPayload !== 'object') {
      failValidation('Counter offer payload is required');
    }
    const startup = pitchState.startup ?? pitchState.startupSnapshot;
    if (!startup) failValidation('Startup context is required to validate a counter offer');
    const counter = {
      ...counterPayload,
      _id: counterPayload._id ?? counterPayload.id ?? randomUUID(),
      sharkIds: counterPayload.sharkIds ?? offer.sharkIds,
      shares: counterPayload.shares ?? getShares(offer),
      type: counterPayload.type ?? offer.type,
      status: 'ACTIVE',
      history: []
    };
    validateOffer(counter, budgets, startup, pitchState.rules);
    enterNegotiation(pitchState);
    markOffer(offer, 'COUNTERED', { counterOfferId: counter._id });
    pitchState.offers.push(counter);
    return pitchState;
  }

  if (normalizedAction === 'JOIN_OFFER') {
    if (!['OFFERS', 'NEGOTIATION'].includes(pitchState.phase)) {
      throw serviceError('ILLEGAL_PHASE_TRANSITION', 'Offers can only be joined during OFFERS or NEGOTIATION', 409);
    }
    const sharkId = String(counterPayload?.sharkId ?? counterPayload?.sharkKey ?? '');
    const weight = Number(counterPayload?.weight ?? counterPayload?.share ?? counterPayload?.sharePct);
    if (!sharkId || !Number.isFinite(weight) || weight <= 0) {
      failValidation('Joining a joint offer requires a sharkId and positive share weight');
    }
    const sharkIds = (offer.sharkIds ?? (offer.sharkId ? [offer.sharkId] : [])).map(String);
    if (sharkIds.includes(sharkId)) failValidation('Shark is already part of this offer');

    const previousShares = getShares(offer);
    let normalized;
    if (!previousShares) {
      normalized = sharkIds.map((id) => ({ sharkId: id, weight: 1 }));
    } else if (previousShares instanceof Map) {
      normalized = [...previousShares.entries()].map(([id, value]) => ({ sharkId: id, weight: value }));
    } else if (Array.isArray(previousShares)) {
      normalized = previousShares.map((item, index) => typeof item === 'number'
        ? { sharkId: sharkIds[index], weight: item }
        : {
          sharkId: String(item.sharkId ?? item.sharkKey ?? item.id),
          weight: Number(item.weight ?? item.share ?? item.sharePct ?? item.percentage)
        });
    } else {
      normalized = Object.entries(previousShares).map(([id, value]) => ({ sharkId: id, weight: Number(value) }));
    }
    const candidate = {
      ...offer,
      sharkIds: [...sharkIds, sharkId],
      shares: [...normalized, { sharkId, weight }]
    };
    const startup = pitchState.startup ?? pitchState.startupSnapshot;
    if (!startup) failValidation('Startup context is required to validate a joint offer');
    validateOffer(candidate, budgets, startup, pitchState.rules);
    enterNegotiation(pitchState);
    offer.sharkIds = candidate.sharkIds;
    offer.shares = candidate.shares;
    markOffer(offer, 'ACTIVE', { joinedBy: sharkId });
    return pitchState;
  }

  failValidation(`Unsupported offer action: ${normalizedAction || '(empty)'}`);
}
