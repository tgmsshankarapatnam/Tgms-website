import { supabase, isSupabaseConfigured } from '../supabase.js';
import {
  SCHOOL_DEFAULTS,
  setCorsAndNoCache,
  parseBody,
  createSessionCookie,
  safeEqual,
  verifyPassword,
  isHashedPassword,
  hashPassword
} from '../constants.js';

// Simple in-memory throttle (per warm instance) to slow brute-force attempts.
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function clientKey(req) {
  const fwd = String(req.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  return fwd || req.socket?.remoteAddress || 'unknown';
}

function isThrottled(key) {
  const rec = attempts.get(key);
  if (!rec || Date.now() - rec.first > WINDOW_MS) return false;
  return rec.count >= MAX_ATTEMPTS;
}

function recordFailure(key) {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || now - rec.first > WINDOW_MS) attempts.set(key, { first: now, count: 1 });
  else rec.count += 1;
}

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const key = clientKey(req);
  if (isThrottled(key)) {
    return res.status(429).json({ error: 'Too many sign-in attempts. Please wait 15 minutes and try again.' });
  }

  const body = parseBody(req);
  const email = typeof body.email === 'string' ? body.email : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const adminEmail = (process.env.ADMIN_EMAIL || SCHOOL_DEFAULTS.email).toLowerCase().trim();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const normalizedInputEmail = email.toLowerCase().trim();

  // 1. Environment-configured admin (no hard-coded fallback password).
  if (adminPassword && normalizedInputEmail === adminEmail && safeEqual(password, adminPassword)) {
    attempts.delete(key);
    res.setHeader('Set-Cookie', createSessionCookie(normalizedInputEmail));
    return res.status(200).json({
      success: true,
      user: { email: normalizedInputEmail, role: 'superadmin' }
    });
  }

  // 2. Admin users stored in Supabase.
  if (isSupabaseConfigured()) {
    try {
      const { data: user } = await supabase
        .from('admin_users')
        .select('*')
        .eq('email', normalizedInputEmail)
        .maybeSingle();

      if (user && verifyPassword(password, user.password_hash)) {
        const updates = { last_login_at: new Date().toISOString() };
        if (!isHashedPassword(user.password_hash)) updates.password_hash = hashPassword(password);
        await supabase.from('admin_users').update(updates).eq('id', user.id);

        attempts.delete(key);
        res.setHeader('Set-Cookie', createSessionCookie(user.email));
        return res.status(200).json({
          success: true,
          user: { email: user.email, role: user.role }
        });
      }
    } catch (e) {
      console.error('Supabase admin login error:', e);
    }
  }

  recordFailure(key);
  return res.status(401).json({ error: 'Invalid credentials. Please check your email and password.' });
}
