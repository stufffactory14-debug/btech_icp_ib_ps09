import mongoose from 'mongoose';

const sharkSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  avatar: { type: String, default: '' },
  personaPrompt: { type: String, required: true },
  sectors: { type: [String], default: [] },
  riskAppetite: { type: Number, required: true, min: 1, max: 5 },
  valuationDiscipline: { type: Number, required: true, min: 1, max: 5 },
  maxSingleDeal: { type: Number, required: true, min: 0 },
  defaultBudget: { type: Number, required: true, min: 0 },
  tone: { type: String, required: true },
  voiceId: { type: String, default: '' }
}, { timestamps: true });

export default mongoose.models.Shark || mongoose.model('Shark', sharkSchema);
