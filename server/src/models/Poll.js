import mongoose from 'mongoose';

const pollSchema = new mongoose.Schema({
  pitchId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pitch', required: true },
  question: { type: String, required: true, trim: true },
  options: { type: [String], required: true },
  votes: { type: Map, of: Number, default: {} },
  voterHashes: { type: [String], default: [] }
}, { timestamps: true });

export default mongoose.models.Poll || mongoose.model('Poll', pollSchema);
