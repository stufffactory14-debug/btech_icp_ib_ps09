import assert from 'node:assert/strict';
import test from 'node:test';
import { generateScorecard } from './scorecard.service.js';

test('compiles shark feedback, deal valuation, improvements, and a PDF buffer', () => {
  const scorecard = generateScorecard({
    _id: 'pitch-1',
    phase: 'DEAL',
    outcome: { status: 'DEAL', offerId: 'offer-1' },
    offers: [{
      _id: 'offer-1',
      status: 'ACCEPTED',
      type: 'EQUITY',
      amount: 100000,
      equityPct: 10
    }],
    evals: {
      alpha: { scores: { team: 8 }, feedback: 'Strong execution plan.' }
    },
    improvements: ['Clarify the target customer.', 'Show unit economics.', 'Tie spend to milestones.']
  }, {
    metrics: { monthlyRevenue: 10000 }
  });

  assert.equal(scorecard.perShark[0].sharkKey, 'alpha');
  assert.equal(scorecard.valuationSummary.postMoney, 1000000);
  assert.equal(scorecard.valuationSummary.annualRevenueMultiple, 1000 / 120);
  assert.equal(scorecard.improvements.length, 3);
  assert.equal(scorecard.pdfBuffer.subarray(0, 8).toString('ascii'), '%PDF-1.4');
  assert.match(scorecard.pdfBuffer.toString('ascii'), /%%EOF/);
});
