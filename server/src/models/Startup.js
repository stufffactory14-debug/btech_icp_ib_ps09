import mongoose from 'mongoose';

const startupSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  sector: { type: String, required: true, trim: true },
  stage: { type: String, required: true, trim: true },
  metrics: {
    monthlyRevenue: { type: Number, required: true, min: 0 },
    grossMarginPct: { type: Number, required: true, min: 0, max: 100 },
    users: { type: Number, required: true, min: 0 },
    growthPct: { type: Number, required: true, min: 0 },
    cac: { type: Number, required: true, min: 0 },
    ltv: { type: Number, required: true, min: 0 }
  },
  ask: {
    amount: { type: Number, required: true, min: 0 },
    equityPct: { type: Number, required: true, min: 0, max: 49 }
  },
  deckUrl: { type: String, default: '' },
  deckText: { type: String, default: '' },
  aiProfileConfirmed: { type: Boolean, default: false }
}, { timestamps: true });

export default mongoose.models.Startup || mongoose.model('Startup', startupSchema);
