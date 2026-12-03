import assert from 'node:assert/strict';
import test from 'node:test';
import { computeJointSplit } from './dealMath.js';
import { respondToOffer, transitionPhase, validateOffer } from './negotiation.service.js';

const startup = {
  ask: { amount: 100000, equityPct: 10 },
  metrics: { monthlyRevenue: 10000 }
};

const panelBudgets = [
  { sharkKey: 'alpha', budgetLeft: 100000 },
  { sharkKey: 'beta', budgetLeft: 100000 }
];

function makeOffer(overrides = {}) {
  return {
    _id: 'offer-1',
    type: 'EQUITY',
    amount: 100000,
    equityPct: 10,
    sharkIds: ['alpha'],
    status: 'ACTIVE',
    history: [],
    ...overrides
  };
}

test('rejects an offer that exceeds a shark budget', () => {
  assert.throws(
    () => validateOffer(makeOffer({ amount: 100001 }), panelBudgets, startup),
    (error) => error.code === 'VALIDATION_ERROR' && /budget/i.test(error.message)
  );
});

test('rejects offers that leave founders with less than 51 percent', () => {
  assert.throws(
    () => validateOffer(makeOffer({ equityPct: 50 }), panelBudgets, startup),
    (error) => error.code === 'VALIDATION_ERROR' && /equity/i.test(error.message)
  );
});

test('validates joint offer amounts against each shark independently', () => {
  const jointOffer = makeOffer({
    amount: 150000,
    equityPct: 15,
    sharkIds: ['alpha', 'beta'],
    shares: [
      { sharkId: 'alpha', weight: 2 },
      { sharkId: 'beta', weight: 1 }
    ]
  });

  const result = validateOffer(jointOffer, panelBudgets, startup);
  assert.deepEqual(result.jointSplit.map(({ sharkId, amount }) => [sharkId, amount]), [
    ['alpha', 100000],
    ['beta', 50000]
  ]);
  assert.deepEqual(computeJointSplit(150000, 15, { alpha: 2, beta: 1 }), [
    { sharkId: 'alpha', amount: 100000, equityPct: 10 },
    { sharkId: 'beta', amount: 50000, equityPct: 5 }
  ]);

  assert.throws(
    () => validateOffer(jointOffer, [
      { sharkKey: 'alpha', budgetLeft: 99999 },
      { sharkKey: 'beta', budgetLeft: 100000 }
    ], startup),
    (error) => error.code === 'VALIDATION_ERROR' && /alpha/i.test(error.message)
  );
});

test('returns a 409 conflict for stale or withdrawn offers', () => {
  const pitchState = {
    phase: 'NEGOTIATION',
    offers: [makeOffer({ status: 'WITHDRAWN' })],
    panelBudgets
  };

  assert.throws(
    () => respondToOffer(pitchState, 'offer-1', 'ACCEPT'),
    (error) => error.status === 409 && error.code === 'OFFER_NOT_ACTIVE'
  );
});

test('accepts an active offer, deducts budget, and closes the pitch as a deal', () => {
  const budgets = [{ sharkKey: 'alpha', budgetLeft: 100000 }];
  const pitchState = {
    phase: 'OFFERS',
    offers: [makeOffer()],
    panelBudgets: budgets
  };

  respondToOffer(pitchState, 'offer-1', 'ACCEPT');

  assert.equal(pitchState.phase, 'DEAL');
  assert.equal(pitchState.offers[0].status, 'ACCEPTED');
  assert.equal(budgets[0].budgetLeft, 0);
});

test('enforces only the documented phase transitions', () => {
  const pitchState = { phase: 'LOBBY' };
  transitionPhase(pitchState, 'PITCH');
  assert.equal(pitchState.phase, 'PITCH');
  assert.throws(
    () => transitionPhase(pitchState, 'DEAL'),
    (error) => error.code === 'ILLEGAL_PHASE_TRANSITION'
  );
});
