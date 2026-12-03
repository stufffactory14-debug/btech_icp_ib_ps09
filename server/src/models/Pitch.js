import mongoose from 'mongoose';

const offerSchema = new mongoose.Schema({
  sharkIds: { type: [String], default: [] },
  type: { type: String, enum: ['EQUITY', 'DEBT', 'ROYALTY', 'MIXED'], required: true },
  amount: { type: Number, default: 0 },
  equityPct: { type: Number, default: 0 },
  royalty: { type: Number, default: 0 },
  debt: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['ACTIVE', 'ACCEPTED', 'REJECTED', 'COUNTERED', 'WITHDRAWN'],
    default: 'ACTIVE'
  },
  history: { type: [mongoose.Schema.Types.Mixed], default: [] }
}, { _id: true });

const pitchSchema = new mongoose.Schema({
  startupId: { type: mongoose.Schema.Types.ObjectId, ref: 'Startup', required: true },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  mode: { type: String, enum: ['LIVE', 'PRACTICE'], required: true },
  phase: {
    type: String,
    enum: ['LOBBY', 'PITCH', 'QNA', 'OFFERS', 'NEGOTIATION', 'DEAL', 'NO_DEAL', 'CLOSED'],
    default: 'LOBBY'
  },
  transcript: [{
    speaker: { type: String, required: true },
    text: { type: String, required: true },
    at: { type: Date, default: Date.now }
  }],
  questionsAsked: { type: Number, default: 0, min: 0 },
  evals: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
  offers: { type: [offerSchema], default: [] },
  outcome: {
    status: { type: String, default: '' },
    offerId: { type: mongoose.Schema.Types.ObjectId },
    valuation: { type: Number, default: 0 }
  },
  tokens: { type: Number, default: 0, min: 0 },
  costPaise: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

export default mongoose.models.Pitch || mongoose.model('Pitch', pitchSchema);
