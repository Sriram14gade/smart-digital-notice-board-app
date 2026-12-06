import mongoose from 'mongoose';
const noticeSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  content: { type: String, required: true, trim: true, maxlength: 10000 },
  category: { type: String, enum: ['General','Exams','Events','Academics','Emergency'], default: 'General' },
  department: { type: String, default: 'All Departments', trim: true, maxlength: 100 },
  expiryDate: { type: Date, default: null },
  attachmentUrl: { type: String, default: '', maxlength: 2048 },
  published: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
noticeSchema.index({ published: 1, expiryDate: 1, createdAt: -1 });
export default mongoose.model('Notice', noticeSchema);
