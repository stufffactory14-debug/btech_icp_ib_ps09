import mongoose from 'mongoose';

const scorecardSchema = new mongoose.Schema({
  pitchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pitch', required: true, unique: true },
  perShark: [{
    sharkKey: { type: String, required: true },
    scores: { type: mongoose.Schema.Types.Mixed, default: {} },
    feedback: { type: String, default: '' }
  }],
  summary: { type: String, default: '' },
  improvements: { type: [String], default: [] },
  pdfUrl: { type: String, default: '' }
}, { timestamps: true });

export default mongoose.models.Scorecard || mongoose.model('Scorecard', scorecardSchema);
