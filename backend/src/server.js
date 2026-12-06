import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { Server } from 'socket.io';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import User from './models/User.js';
import Emergency from './models/Emergency.js';
import authRoutes from './routes/auth.js';
import noticeRoutes from './routes/notices.js';

const required = ['MONGODB_URI','JWT_SECRET'];
for (const key of required) if (!process.env[key]) throw new Error(`${key} is required`);
if (process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters.');
const origins = (process.env.CLIENT_ORIGINS || 'http://localhost:5173').split(',').map(s => s.trim()).filter(Boolean);
const corsOptions = { origin(origin, cb) { if (!origin || origins.includes(origin)) return cb(null, true); cb(new Error('Origin not allowed by CORS')); }, methods: ['GET','POST','PATCH','DELETE'], credentials: false };
const app = express(); const server = http.createServer(app);
const io = new Server(server, { cors: corsOptions, transports: ['websocket','polling'] });
app.use(helmet()); app.use(cors(corsOptions)); app.use(express.json({ limit: '1mb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));
app.get('/health', (req,res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'degraded', database: connected ? 'connected' : 'disconnected' });
});
app.get('/api/emergency/active', async (req, res, next) => {
  try { const alert = await Emergency.findOne({ active: true }).sort({ createdAt: -1 }).lean(); res.json(alert); }
  catch (error) { next(error); }
});
app.use((req,res,next) => { req.io = io; next(); });
app.use('/api/auth', authRoutes); app.use('/api/notices', noticeRoutes);
app.use((req,res) => res.status(404).json({ message: 'Route not found.' }));
app.use((err,req,res,next) => { console.error(err); res.status(err.status || 500).json({ message: process.env.NODE_ENV === 'production' ? 'Server error.' : err.message }); });

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(); // Public clients may receive board updates, but cannot publish events.
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || !user.active) return next(new Error('Unauthorized'));
    socket.user = { id: user.id, role: user.role }; next();
  } catch { next(new Error('Unauthorized')); }
});
io.on('connection', socket => {
  socket.on('EMERGENCY_ALERT', async (data, acknowledge = () => {}) => {
    if (!['admin', 'faculty'].includes(socket.user?.role)) return acknowledge({ ok: false, message: 'Staff login required.' });
    try {
      const title = String(data?.title || 'Emergency alert').trim().slice(0, 160);
      const content = String(data?.content || '').trim().slice(0, 2000);
      if (!content) return acknowledge({ ok: false, message: 'Alert message is required.' });
      await Emergency.updateMany({ active: true }, { active: false, clearedAt: new Date(), clearedBy: socket.user.id });
      const alert = await Emergency.create({ title, content, createdBy: socket.user.id });
      io.emit('EMERGENCY_ALERT', alert.toObject());
      acknowledge({ ok: true });
    } catch (error) { acknowledge({ ok: false, message: 'Could not publish emergency alert.' }); }
  });
  socket.on('CLEAR_EMERGENCY', async (acknowledge = () => {}) => {
    if (socket.user?.role !== 'admin') return acknowledge({ ok: false, message: 'Administrator access required.' });
    try { await Emergency.updateMany({ active: true }, { active: false, clearedAt: new Date(), clearedBy: socket.user.id }); io.emit('CLEAR_EMERGENCY'); acknowledge({ ok: true }); }
    catch { acknowledge({ ok: false, message: 'Could not clear emergency alert.' }); }
  });
});
await mongoose.connect(process.env.MONGODB_URI);
const port = Number(process.env.PORT || 5000);
server.listen(port, '0.0.0.0', () => console.log(`Notice Board API listening on ${port}`));
process.on('SIGTERM', async () => { server.close(); await mongoose.disconnect(); process.exit(0); });
