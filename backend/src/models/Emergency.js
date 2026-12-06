import mongoose from 'mongoose';

const emergencySchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  content: { type: String, required: true, trim: true, maxlength: 2000 },
  active: { type: Boolean, default: true, index: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  clearedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  clearedAt: { type: Date, default: null }
}, { timestamps: true });

export default mongoose.model('Emergency', emergencySchema);
