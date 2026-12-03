import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  season: { type: Number, required: true },
  panel: [{
    sharkKey: { type: String, required: true },
    budgetLeft: { type: Number, required: true, min: 0 }
  }],
  audienceCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
  pitches: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Pitch' }]
}, { timestamps: true });

export default mongoose.models.Event || mongoose.model('Event', eventSchema);
