import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['FOUNDER', 'HOST', 'ADMIN'], default: 'FOUNDER', required: true },
  teamMembers: { type: [String], default: [] }
}, { timestamps: true });

export default mongoose.models.User || mongoose.model('User', userSchema);
