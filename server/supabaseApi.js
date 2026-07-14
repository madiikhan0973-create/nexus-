import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import { supabase } from './supabaseClient.js';

const demoAccounts = [
  {
    name: 'Nexus Founder',
    email: 'nexus.google.demo@gmail.com',
    password: 'Nexus@12345',
    role: 'entrepreneur',
    profile: {
      organization: 'Nexus Labs',
      location: 'San Francisco',
      bio: 'Founder building an investor-ready venture workspace.',
      startupHistory: 'Built early-stage collaboration and deal-room products.',
      preferences: 'Looking for strategic investors, warm introductions, and structured follow-up.',
      sectors: ['AI', 'Fintech', 'SaaS'],
      ticketSize: 'Seed round',
    },
  },
  {
    name: 'Nexus Investor',
    email: 'investor.google.demo@gmail.com',
    password: 'Nexus@12345',
    role: 'investor',
    profile: {
      organization: 'Nexus Capital',
      location: 'New York',
      bio: 'Investor focused on high-trust founder collaboration.',
      investmentHistory: 'Backed B2B SaaS, fintech, and applied AI startups.',
      preferences: 'Prefers clear traction, clean documents, and scheduled follow-ups.',
      sectors: ['AI', 'Fintech', 'B2B SaaS'],
      ticketSize: '$25k - $250k',
    },
  },
];

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    _id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isTwoFactorEnabled: user.is_two_factor_enabled ?? user.isTwoFactorEnabled ?? true,
    profile: user.profile || {},
  };
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '12h' },
  );
}

function rowError(res, error, fallback = 'Database operation failed') {
  if (!error) return false;
  res.status(500).json({ message: error.message || fallback });
  return true;
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
    if (!token) return res.status(401).json({ message: 'Authentication required' });

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const { data, error } = await supabase
      .from('app_users')
      .select('*')
      .eq('id', payload.sub)
      .single();

    if (error || !data) return res.status(401).json({ message: 'Invalid session' });
    req.user = data;
    next();
  } catch {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }
    next();
  };
}

export async function seedDemoUsers() {
  for (const account of demoAccounts) {
    const { data: existing } = await supabase
      .from('app_users')
      .select('id')
      .eq('email', account.email)
      .maybeSingle();

    if (existing) continue;

    await supabase.from('app_users').insert({
      name: account.name,
      email: account.email,
      password_hash: await bcrypt.hash(account.password, 12),
      role: account.role,
      profile: account.profile,
      is_two_factor_enabled: true,
    });
  }
}

function transformMeeting(row) {
  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    host: publicUser(row.host),
    participant: publicUser(row.participant),
    start: row.start_time,
    end: row.end_time,
    status: row.status,
    agenda: row.agenda || '',
    roomId: row.room_id,
    createdAt: row.created_at,
  };
}

function transformDocument(row) {
  return {
    _id: row.id,
    id: row.id,
    title: row.title,
    uploadedBy: publicUser(row.uploadedBy),
    originalName: row.original_name,
    storedName: row.stored_name,
    mimeType: row.mime_type,
    size: row.size,
    version: row.version,
    status: row.status,
    signatures: row.signatures || [],
    createdAt: row.created_at,
  };
}

function transformTransaction(row) {
  return {
    _id: row.id,
    id: row.id,
    type: row.type,
    amount: Number(row.amount),
    currency: row.currency,
    provider: row.provider,
    status: row.status,
    reference: row.reference,
    note: row.note,
    createdAt: row.created_at,
  };
}

export function createSupabaseApi() {
  const router = Router();
  const uploadDir = path.resolve('server/uploads');
  fs.mkdirSync(uploadDir, { recursive: true });

  const upload = multer({
    storage: multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, uploadDir),
      filename: (_req, file, cb) => {
        const safeExt = path.extname(file.originalname).replace(/[^.\w]/g, '').slice(0, 12);
        cb(null, `${uuid()}${safeExt}`);
      },
    }),
    limits: { fileSize: Number(process.env.MAX_UPLOAD_MB || 10) * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
      const allowed = [
        'application/pdf',
        'text/plain',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'image/png',
        'image/jpeg',
      ];
      cb(null, allowed.includes(file.mimetype));
    },
  });

  router.post('/auth/register', async (req, res) => {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !['investor', 'entrepreneur'].includes(role)) {
      return res.status(422).json({ message: 'Valid name, email, password, and role are required' });
    }
    if (String(password).length < 8) {
      return res.status(422).json({ message: 'Password must be at least 8 characters' });
    }

    const { data: existing, error: existingError } = await supabase
      .from('app_users')
      .select('id')
      .eq('email', String(email).toLowerCase())
      .maybeSingle();
    if (rowError(res, existingError)) return;
    if (existing) return res.status(409).json({ message: 'Email is already registered' });

    const { data: user, error } = await supabase
      .from('app_users')
      .insert({
        name,
        email: String(email).toLowerCase(),
        password_hash: await bcrypt.hash(password, 12),
        role,
        profile: {},
        is_two_factor_enabled: true,
      })
      .select('*')
      .single();

    if (rowError(res, error)) return;
    res.status(201).json({ token: signToken(user), user: publicUser(user) });
  });

  router.post('/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const { data: user, error } = await supabase
      .from('app_users')
      .select('*')
      .eq('email', String(email || '').toLowerCase())
      .maybeSingle();

    if (error || !user || !(await bcrypt.compare(password || '', user.password_hash))) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({ token: signToken(user), user: publicUser(user), requires2FA: true });
  });

  router.post('/auth/2fa/request', async (req, res) => {
    const email = String(req.body.email || '').toLowerCase();
    const code = process.env.MOCK_OTP_CODE || '123456';
    const { error } = await supabase.from('otps').insert({
      email,
      code_hash: await bcrypt.hash(code, 10),
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      used: false,
    });
    if (rowError(res, error)) return;
    res.json({ message: 'Verification code created' });
  });

  router.post('/auth/2fa/verify', async (req, res) => {
    const email = String(req.body.email || '').toLowerCase();
    const { data: otp, error } = await supabase
      .from('otps')
      .select('*')
      .eq('email', email)
      .eq('used', false)
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !otp) return res.status(400).json({ message: 'OTP expired or missing' });
    if (!(await bcrypt.compare(req.body.code || '', otp.code_hash))) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    await supabase.from('otps').update({ used: true }).eq('id', otp.id);
    res.json({ message: 'Two-factor verification complete' });
  });

  router.get('/auth/me', requireAuth, (req, res) => {
    res.json({ user: publicUser(req.user) });
  });

  router.get('/auth/users', requireAuth, async (req, res) => {
    let query = supabase.from('app_users').select('*').neq('id', req.user.id).order('created_at', { ascending: false }).limit(50);
    if (req.query.role) query = query.eq('role', req.query.role);
    const { data, error } = await query;
    if (rowError(res, error)) return;
    res.json({ users: data.map(publicUser) });
  });

  router.get('/profile', requireAuth, (req, res) => {
    res.json({ profile: req.user.profile || {}, user: publicUser(req.user) });
  });

  router.get('/profile/investor-gate', requireAuth, requireRole('investor'), (_req, res) => {
    res.json({ message: 'Investor protected route verified' });
  });

  router.get('/profile/entrepreneur-gate', requireAuth, requireRole('entrepreneur'), (_req, res) => {
    res.json({ message: 'Entrepreneur protected route verified' });
  });

  router.put('/profile', requireAuth, async (req, res) => {
    const profile = {
      ...(req.user.profile || {}),
      ...req.body,
    };
    const { data, error } = await supabase
      .from('app_users')
      .update({ profile, updated_at: new Date().toISOString() })
      .eq('id', req.user.id)
      .select('*')
      .single();
    if (rowError(res, error)) return;
    res.json({ message: 'Profile updated', user: publicUser(data) });
  });

  async function hasConflict(userId, start, end, ignoreMeetingId) {
    let query = supabase
      .from('meetings')
      .select('id')
      .in('status', ['pending', 'accepted'])
      .or(`host_id.eq.${userId},participant_id.eq.${userId}`)
      .lt('start_time', end.toISOString())
      .gt('end_time', start.toISOString())
      .limit(1);

    if (ignoreMeetingId) query = query.neq('id', ignoreMeetingId);
    const { data, error } = await query;
    if (error) throw error;
    return data.length > 0;
  }

  async function attachMeetingUsers(rows) {
    const ids = [...new Set(rows.flatMap((row) => [row.host_id, row.participant_id]).filter(Boolean))];
    if (!ids.length) return rows.map(transformMeeting);

    const { data: users, error } = await supabase.from('app_users').select('*').in('id', ids);
    if (error) throw error;
    const byId = new Map(users.map((user) => [user.id, user]));

    return rows.map((row) =>
      transformMeeting({
        ...row,
        host: byId.get(row.host_id),
        participant: byId.get(row.participant_id),
      }),
    );
  }

  router.get('/meetings', requireAuth, async (req, res) => {
    const { data, error } = await supabase
      .from('meetings')
      .select('*')
      .or(`host_id.eq.${req.user.id},participant_id.eq.${req.user.id}`)
      .order('start_time', { ascending: true });

    if (rowError(res, error)) return;
    try {
      res.json({ meetings: await attachMeetingUsers(data) });
    } catch (err) {
      rowError(res, err);
    }
  });

  router.post('/meetings', requireAuth, async (req, res) => {
    try {
      const start = new Date(req.body.start);
      const end = new Date(req.body.end);
      const participantId = req.body.participantId;

      if (!req.body.title || !participantId || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return res.status(422).json({ message: 'Title, participant, start, and end are required' });
      }
      if (end <= start) return res.status(400).json({ message: 'End time must be after start time' });
      if (participantId === req.user.id) return res.status(400).json({ message: 'Choose a different participant' });

      const { data: participant, error: participantError } = await supabase
        .from('app_users')
        .select('*')
        .eq('id', participantId)
        .single();
      if (rowError(res, participantError)) return;
      if (!participant) return res.status(404).json({ message: 'Participant not found' });

      if ((await hasConflict(req.user.id, start, end)) || (await hasConflict(participantId, start, end))) {
        return res.status(409).json({ message: 'Calendar conflict detected' });
      }

      const { data: meeting, error } = await supabase
        .from('meetings')
        .insert({
          title: req.body.title,
          host_id: req.user.id,
          participant_id: participantId,
          start_time: start.toISOString(),
          end_time: end.toISOString(),
          agenda: req.body.agenda || '',
          room_id: uuid(),
          status: 'pending',
        })
        .select('*')
        .single();

      if (rowError(res, error)) return;
      const [withUsers] = await attachMeetingUsers([meeting]);
      res.status(201).json({ meeting: withUsers });
    } catch (err) {
      rowError(res, err);
    }
  });

  router.patch('/meetings/:id/respond', requireAuth, async (req, res) => {
    try {
      const status = req.body.status;
      if (!['accepted', 'rejected'].includes(status)) {
        return res.status(422).json({ message: 'Status must be accepted or rejected' });
      }

      const { data: meeting, error } = await supabase
        .from('meetings')
        .select('*')
        .eq('id', req.params.id)
        .single();
      if (rowError(res, error)) return;
      if (meeting.participant_id !== req.user.id) {
        return res.status(403).json({ message: 'Only the invited participant can respond' });
      }

      if (status === 'accepted') {
        const conflict = await hasConflict(req.user.id, new Date(meeting.start_time), new Date(meeting.end_time), meeting.id);
        if (conflict) return res.status(409).json({ message: 'Calendar conflict detected' });
      }

      const { data: updated, error: updateError } = await supabase
        .from('meetings')
        .update({ status })
        .eq('id', meeting.id)
        .select('*')
        .single();
      if (rowError(res, updateError)) return;
      const [withUsers] = await attachMeetingUsers([updated]);
      res.json({ meeting: withUsers });
    } catch (err) {
      rowError(res, err);
    }
  });

  router.patch('/meetings/:id/cancel', requireAuth, async (req, res) => {
    const { data: meeting, error } = await supabase
      .from('meetings')
      .select('*')
      .eq('id', req.params.id)
      .single();
    if (rowError(res, error)) return;
    if (![meeting.host_id, meeting.participant_id].includes(req.user.id)) {
      return res.status(403).json({ message: 'Not allowed to cancel this meeting' });
    }

    const { data: updated, error: updateError } = await supabase
      .from('meetings')
      .update({ status: 'cancelled' })
      .eq('id', meeting.id)
      .select('*')
      .single();
    if (rowError(res, updateError)) return;
    res.json({ meeting: transformMeeting({ ...updated, host: req.user, participant: req.user }) });
  });

  router.get('/video/rooms/:roomId', requireAuth, async (req, res) => {
    try {
      const { data: meeting, error } = await supabase
        .from('meetings')
        .select('*')
        .eq('room_id', req.params.roomId)
        .single();
      if (rowError(res, error)) return;
      if (![meeting.host_id, meeting.participant_id].includes(req.user.id)) {
        return res.status(403).json({ message: 'You are not invited to this room' });
      }
      const [withUsers] = await attachMeetingUsers([meeting]);
      res.json({ room: { roomId: meeting.room_id, meeting: withUsers } });
    } catch (err) {
      rowError(res, err);
    }
  });

  async function attachDocumentUploaders(rows) {
    const ids = [...new Set(rows.map((row) => row.uploaded_by).filter(Boolean))];
    if (!ids.length) return rows.map(transformDocument);

    const { data: users, error } = await supabase.from('app_users').select('*').in('id', ids);
    if (error) throw error;
    const byId = new Map(users.map((user) => [user.id, user]));

    return rows.map((row) =>
      transformDocument({
        ...row,
        uploadedBy: byId.get(row.uploaded_by),
      }),
    );
  }

  router.get('/documents', requireAuth, async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('uploaded_by', req.user.id)
        .order('created_at', { ascending: false });

      if (rowError(res, error)) return;
      res.json({ documents: await attachDocumentUploaders(data) });
    } catch (err) {
      rowError(res, err);
    }
  });

  router.post('/documents', requireAuth, upload.single('document'), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ message: 'Document file is required' });

      const { count, error: countError } = await supabase
        .from('documents')
        .select('id', { count: 'exact', head: true })
        .eq('uploaded_by', req.user.id)
        .eq('original_name', req.file.originalname);
      if (rowError(res, countError)) return;

      const { data: doc, error } = await supabase
        .from('documents')
        .insert({
          title: req.body.title || req.file.originalname,
          uploaded_by: req.user.id,
          original_name: req.file.originalname,
          stored_name: req.file.filename,
          mime_type: req.file.mimetype,
          size: req.file.size,
          version: Number(count || 0) + 1,
          status: req.body.status || 'review',
          signatures: [],
        })
        .select('*')
        .single();

      if (rowError(res, error)) return;
      const [withUploader] = await attachDocumentUploaders([doc]);
      res.status(201).json({ document: withUploader });
    } catch (err) {
      rowError(res, err);
    }
  });

  router.get('/documents/:id/file', requireAuth, async (req, res) => {
    const { data: doc, error } = await supabase
      .from('documents')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (rowError(res, error)) return;
    if (doc.uploaded_by !== req.user.id && !(doc.signatures || []).some((sig) => sig.signer?.id === req.user.id)) {
      return res.status(403).json({ message: 'Not allowed to access this document' });
    }

    const filePath = path.join(uploadDir, doc.stored_name);
    if (!fs.existsSync(filePath)) return res.status(404).json({ message: 'File missing from storage' });
    res.setHeader('Content-Type', doc.mime_type);
    res.setHeader('Content-Disposition', `inline; filename="${doc.original_name.replace(/"/g, '')}"`);
    fs.createReadStream(filePath).pipe(res);
  });

  router.post('/documents/:id/sign', requireAuth, async (req, res) => {
    try {
      if (!req.body.signatureData || String(req.body.signatureData).length < 20) {
        return res.status(422).json({ message: 'Signature data is required' });
      }

      const { data: doc, error } = await supabase
        .from('documents')
        .select('*')
        .eq('id', req.params.id)
        .single();
      if (rowError(res, error)) return;

      const nextSignature = {
        signer: publicUser(req.user),
        signatureData: req.body.signatureData,
        signedAt: new Date().toISOString(),
      };
      const signatures = (doc.signatures || [])
        .filter((sig) => sig.signer?.id !== req.user.id)
        .concat(nextSignature);

      const { data: updated, error: updateError } = await supabase
        .from('documents')
        .update({ signatures, status: 'signed' })
        .eq('id', doc.id)
        .select('*')
        .single();
      if (rowError(res, updateError)) return;
      const [withUploader] = await attachDocumentUploaders([updated]);
      res.json({ document: withUploader });
    } catch (err) {
      rowError(res, err);
    }
  });

  router.get('/payments/transactions', requireAuth, async (req, res) => {
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .eq('user_id', req.user.id)
      .order('created_at', { ascending: false });

    if (rowError(res, error)) return;
    res.json({ transactions: data.map(transformTransaction) });
  });

  async function createTransaction(req, res, type) {
    const amount = Number(req.body.amount);
    if (!Number.isFinite(amount) || amount < 1) {
      return res.status(422).json({ message: 'Valid amount is required' });
    }

    const provider = req.body.provider || 'stripe_sandbox';
    const { data, error } = await supabase
      .from('transactions')
      .insert({
        user_id: req.user.id,
        counterparty_id: req.body.counterpartyId || null,
        type,
        amount,
        currency: req.body.currency || 'USD',
        provider,
        status: amount > 50000 ? 'pending' : 'completed',
        reference: `${provider === 'paypal_sandbox' ? 'PAYPAL' : 'STRIPE'}-${uuid().slice(0, 8).toUpperCase()}`,
        note: req.body.note || '',
      })
      .select('*')
      .single();

    if (rowError(res, error)) return;
    res.status(201).json({ transaction: transformTransaction(data) });
  }

  router.post('/payments/deposit', requireAuth, async (req, res) => {
    await createTransaction(req, res, 'deposit');
  });

  router.post('/payments/withdraw', requireAuth, async (req, res) => {
    await createTransaction(req, res, 'withdraw');
  });

  router.post('/payments/transfer', requireAuth, async (req, res) => {
    await createTransaction(req, res, 'transfer');
  });

  return router;
}
