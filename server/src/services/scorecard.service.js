import { computePostMoney, computeRevenueMultiple, computeRoyaltyRecovery } from './dealMath.js';

function plain(value) {
  if (value && typeof value.toObject === 'function') return value.toObject({ depopulate: true });
  return value;
}

function asEntries(value) {
  if (value instanceof Map) return [...value.entries()];
  if (Array.isArray(value)) return value.map((item, index) => [item.sharkKey ?? item.sharkId ?? String(index), item]);
  return Object.entries(value ?? {});
}

function cleanText(value) {
  return String(value ?? '').replace(/[^\x20-\x7E]/g, '?').trim();
}

function firstAvailable(...values) {
  return values.find((value) => value !== undefined && value !== null && value !== '');
}

function buildPerShark(evals, suppliedPerShark = []) {
  const evalEntries = asEntries(evals);
  const explicitByKey = new Map(suppliedPerShark.map((item) => [String(item.sharkKey), item]));
  const keys = new Set([...evalEntries.map(([key]) => String(key)), ...explicitByKey.keys()]);

  return [...keys].map((sharkKey) => {
    const evaluation = evalEntries.find(([key]) => String(key) === sharkKey)?.[1] ?? {};
    const explicit = explicitByKey.get(sharkKey) ?? {};
    return {
      sharkKey,
      scores: plain(explicit.scores ?? evaluation.scores ?? {}),
      feedback: cleanText(firstAvailable(
        explicit.feedback,
        evaluation.feedback,
        evaluation.writtenFeedback,
        evaluation.summary,
        evaluation.concerns
      ) ?? '')
    };
  });
}

function buildValuationSummary(pitch, startup) {
  const acceptedOffer = pitch.offers?.find((offer) => offer.status === 'ACCEPTED');
  const offer = acceptedOffer ?? {};
  const amount = Number(offer.amount ?? 0);
  const equityPct = Number(offer.equityPct ?? 0);
  const monthlyRevenue = Number(startup.metrics?.monthlyRevenue ?? startup.monthlyRevenue ?? 0);
  const postMoney = amount > 0 && equityPct > 0 ? computePostMoney(amount, equityPct) : Number(pitch.outcome?.valuation ?? 0);

  return {
    offerId: acceptedOffer?._id ?? acceptedOffer?.id ?? pitch.outcome?.offerId ?? null,
    type: offer.type ?? null,
    amount,
    equityPct,
    postMoney,
    annualRevenueMultiple: postMoney > 0 && monthlyRevenue > 0
      ? computeRevenueMultiple(postMoney, monthlyRevenue)
      : null,
    debt: Number(offer.debt ?? 0),
    royalty: Number(offer.royalty ?? 0),
    royaltyRecoveryCap: amount > 0 && Number(offer.royalty) > 0
      ? Number(offer.royaltyRecoveryCap ?? computeRoyaltyRecovery(amount, Number(offer.royaltyRecoveryMultiplier ?? 1.5)))
      : null
  };
}

function buildImprovements(pitch, perShark) {
  const explicit = Array.isArray(pitch.improvements) ? pitch.improvements : [];
  const concerns = perShark.flatMap((item) => {
    const evaluation = asEntries(pitch.evals).find(([key]) => String(key) === item.sharkKey)?.[1] ?? {};
    return Array.isArray(evaluation.concerns)
      ? evaluation.concerns
      : evaluation.concerns
        ? [evaluation.concerns]
        : [];
  });
  const generic = [
    'Add quantified customer evidence and a clear target-market estimate to the pitch.',
    'Show unit economics, including customer acquisition cost, lifetime value, and gross margin.',
    'Tie the funding ask to a milestone-based budget and measurable growth targets.'
  ];
  return [...new Set([...explicit, ...concerns].map(cleanText).filter(Boolean).concat(generic))]
    .slice(0, 3);
}

function makeSummary(pitch, valuationSummary) {
  const outcome = pitch.outcome?.status ?? pitch.phase;
  if (valuationSummary.amount > 0) {
    return `${outcome}: accepted ${valuationSummary.type ?? 'offer'} of ${valuationSummary.amount}; ` +
      `${valuationSummary.equityPct}% equity at a post-money valuation of ${valuationSummary.postMoney}.`;
  }
  return `${outcome}: no accepted offer was recorded. Review the shark feedback and improvement actions below.`;
}

function pdfEscape(value) {
  return cleanText(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapLine(value, width = 92) {
  const words = cleanText(value).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    if (line && `${line} ${word}`.length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

export function generateScorecardPdfBuffer(scorecard) {
  const lines = [
    'Shark Tank Arena - Pitch Scorecard',
    `Outcome: ${scorecard.outcome ?? 'Unknown'}`,
    `Summary: ${scorecard.summary ?? ''}`,
    'Valuation summary:',
    ...Object.entries(scorecard.valuationSummary ?? {}).map(([key, value]) => `${key}: ${value ?? 'N/A'}`),
    'Per-shark scores and feedback:'
  ];

  for (const shark of scorecard.perShark ?? []) {
    lines.push(`${shark.sharkKey}: ${JSON.stringify(shark.scores ?? {})}`);
    lines.push(`Feedback: ${shark.feedback ?? ''}`);
  }

  lines.push('Top actionable improvements:');
  for (const [index, improvement] of (scorecard.improvements ?? []).slice(0, 3).entries()) {
    lines.push(`${index + 1}. ${improvement}`);
  }

  const wrappedLines = lines.flatMap((line) => wrapLine(line));
  const pageLines = [];
  for (let index = 0; index < wrappedLines.length; index += 52) {
    pageLines.push(wrappedLines.slice(index, index + 52));
  }
  const pageObjectIds = pageLines.map((_, index) => 4 + index * 2);
  const objects = [
    Buffer.from('<< /Type /Catalog /Pages 2 0 R >>', 'ascii'),
    Buffer.from(`<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageLines.length} >>`, 'ascii'),
    Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', 'ascii')
  ];

  pageLines.forEach((currentPageLines, index) => {
    const pageId = pageObjectIds[index];
    const contentId = pageId + 1;
    const textCommands = currentPageLines
      .map((line, lineIndex) => `${lineIndex === 0 ? '' : 'T* '}(${pdfEscape(line)}) Tj`)
      .join('\n');
    const content = Buffer.from(`BT\n/F1 10 Tf\n50 790 Td\n14 TL\n${textCommands}\nET`, 'ascii');
    objects.push(Buffer.from(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`,
      'ascii'
    ));
    objects.push(Buffer.concat([
      Buffer.from(`<< /Length ${content.length} >>\nstream\n`, 'ascii'),
      content,
      Buffer.from('\nendstream', 'ascii')
    ]));
  });
  const chunks = [Buffer.from('%PDF-1.4\n', 'ascii')];
  const offsets = [0];
  let length = chunks[0].length;

  objects.forEach((object, index) => {
    offsets.push(length);
    const wrapped = Buffer.concat([
      Buffer.from(`${index + 1} 0 obj\n`, 'ascii'),
      object,
      Buffer.from('\nendobj\n', 'ascii')
    ]);
    chunks.push(wrapped);
    length += wrapped.length;
  });

  const xrefOffset = length;
  const xref = [
    'xref',
    `0 ${objects.length + 1}`,
    '0000000000 65535 f',
    ...offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n`),
    'trailer',
    `<< /Size ${objects.length + 1} /Root 1 0 R >>`,
    'startxref',
    String(xrefOffset),
    '%%EOF'
  ].join('\r\n') + '\r\n';
  chunks.push(Buffer.from(xref, 'ascii'));
  return Buffer.concat(chunks);
}

export function generateScorecard(pitchInput, startupInput, options = {}) {
  const pitch = plain(pitchInput) ?? {};
  const startup = plain(startupInput) ?? {};
  const perShark = buildPerShark(pitch.evals, options.perShark ?? pitch.perShark ?? []);
  const valuationSummary = buildValuationSummary(pitch, startup);
  const scorecard = {
    pitchId: pitch._id ?? pitch.id ?? null,
    outcome: pitch.outcome?.status ?? pitch.phase ?? 'UNKNOWN',
    perShark,
    valuationSummary,
    summary: options.summary ?? makeSummary(pitch, valuationSummary),
    improvements: buildImprovements(pitch, perShark)
  };
  scorecard.pdfBuffer = generateScorecardPdfBuffer(scorecard);
  return scorecard;
}
