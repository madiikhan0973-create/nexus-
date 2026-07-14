import 'dotenv/config';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import { sanitizeInput } from './middleware/security.js';
import { createSupabaseApi, seedDemoUsers } from './supabaseApi.js';
import { supabase } from './supabaseClient.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const server = http.createServer(app);
const clientOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:3000';

const io = new Server(server, {
  cors: { origin: clientOrigin, credentials: true },
});

let databaseMode = 'starting';

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false,
  }),
);
app.use(cors({ origin: clientOrigin, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(sanitizeInput);
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  }),
);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: databaseMode === 'supabase_connected',
    database: databaseMode,
    modules: ['auth', 'profiles', 'meetings', 'video', 'documents', 'payments', 'security'],
  });
});

app.use('/api', createSupabaseApi());

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    socket.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    next(new Error('Invalid socket token'));
  }
});

io.on('connection', (socket) => {
  socket.on('join-room', ({ roomId }) => {
    if (!roomId) return;
    socket.join(roomId);
    socket.to(roomId).emit('peer-joined', { socketId: socket.id, user: socket.user });
    socket.emit('room-joined', { roomId, socketId: socket.id });
  });

  socket.on('signal', ({ roomId, signal }) => {
    if (!roomId || !signal) return;
    socket.to(roomId).emit('signal', { from: socket.id, signal });
  });

  socket.on('media-toggle', ({ roomId, kind, enabled }) => {
    if (!roomId || !kind) return;
    socket.to(roomId).emit('media-toggle', { from: socket.id, kind, enabled });
  });

  socket.on('leave-room', ({ roomId }) => {
    if (!roomId) return;
    socket.leave(roomId);
    socket.to(roomId).emit('peer-left', { socketId: socket.id });
  });
});

const distPath = path.resolve(__dirname, '../dist');
app.use(express.static(distPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) next();
  });
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
});

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing');

  const { error } = await supabase.from('app_users').select('id').limit(1);
  if (error) throw new Error(`Supabase connection failed: ${error.message}`);

  await seedDemoUsers();
  databaseMode = 'supabase_connected';

  const port = Number(process.env.PORT || 5000);
  server.listen(port, () => {
    console.log(`Nexus API listening on port ${port}`);
  });
}

start().catch((err) => {
  console.error(`Startup failed: ${err.message}`);
  process.exit(1);
});
