import { Router } from 'express';
import mongoose from 'mongoose';
import Notice from '../models/Notice.js';
import { requireAuth, allowRoles } from '../middleware/auth.js';
const router = Router();
const activeFilter = { published: true, $or: [{ expiryDate: null }, { expiryDate: { $gt: new Date() } }] };
router.get('/active', async (req, res, next) => {
  try {
    const filter = { ...activeFilter };
    if (req.query.department && req.query.department !== 'All Departments') filter.$and = [{ $or: [{ department: 'All Departments' }, { department: req.query.department }] }];
    res.json(await Notice.find(filter).sort({ createdAt: -1 }).limit(100).lean());
  } catch (e) { next(e); }
});
router.get('/', requireAuth, async (req, res, next) => {
  try { res.json(await Notice.find().sort({ createdAt: -1 }).limit(200).lean()); } catch (e) { next(e); }
});
router.post('/', requireAuth, allowRoles('admin','faculty'), async (req, res, next) => {
  try {
    const { title, content, category, department, expiryDate, attachmentUrl } = req.body;
    if (!String(title || '').trim() || !String(content || '').trim()) return res.status(400).json({ message: 'Title and content are required.' });
    const notice = await Notice.create({ title, content, category, department, expiryDate: expiryDate || null, attachmentUrl, createdBy: req.user.id });
    const plain = notice.toObject(); req.io.emit('NEW_NOTICE', plain); res.status(201).json(plain);
  } catch (e) { next(e); }
});
router.patch('/:id', requireAuth, allowRoles('admin','faculty'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid notice id.' });
    const allowed = ['title','content','category','department','expiryDate','attachmentUrl','published'];
    const update = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
    if (update.expiryDate === '') update.expiryDate = null;
    const existing = await Notice.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Notice not found.' });
    if (req.user.role !== 'admin' && String(existing.createdBy) !== req.user.id) return res.status(403).json({ message: 'You can only edit notices you created.' });
    const notice = await Notice.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
    if (!notice) return res.status(404).json({ message: 'Notice not found.' });
    const plain = notice.toObject(); req.io.emit('NOTICE_UPDATED', plain); res.json(plain);
  } catch (e) { next(e); }
});
router.delete('/:id', requireAuth, allowRoles('admin'), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid notice id.' });
    const notice = await Notice.findByIdAndDelete(req.params.id);
    if (!notice) return res.status(404).json({ message: 'Notice not found.' });
    req.io.emit('NOTICE_DELETED', req.params.id); res.json({ message: 'Notice deleted.' });
  } catch (e) { next(e); }
});
export default router;
