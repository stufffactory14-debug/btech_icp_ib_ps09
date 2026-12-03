export const publicPitch = (pitch, startup) => ({
  id: pitch.id,
  startupId: pitch.startupId,
  eventId: pitch.eventId,
  mode: pitch.mode,
  phase: pitch.phase,
  transcript: pitch.transcript,
  questionsAsked: pitch.questionsAsked,
  offers: pitch.offers.map((offer) => ({
    id: offer.id,
    sharkIds: offer.sharkIds,
    type: offer.type,
    amount: offer.amount,
    equityPct: offer.equityPct,
    royalty: offer.royalty,
    debt: offer.debt,
    status: offer.status
  })),
  outcome: pitch.outcome,
  startup: startup ? {
    id: startup.id,
    name: startup.name,
    sector: startup.sector,
    stage: startup.stage,
    metrics: startup.metrics,
    ask: startup.ask,
    deckUrl: startup.deckUrl
  } : null,
  createdAt: pitch.createdAt,
  updatedAt: pitch.updatedAt
});
