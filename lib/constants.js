import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export const PROFILE_KEY = 'tgms_profile_tgmsshankarapatnam';
export const LEGACY_PROFILE_KEY = 'tgms_profile_tgms-somaram';

export const SCHOOL_DEFAULTS = {
  shortName: 'Tgmsshankarapatnam',
  fullName: 'Telangana Model School & Junior College, Shankarapatnam',
  teluguName: 'తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాల, శంకరపట్నం',
  hindiName: 'तेलंगाना मॉडल स्कूल एवं जूनियर कॉलेज, शंकरपट्टनम',
  email: 'tgmsshankarapatnam.knr@gmail.com',
  phone: '08727-285222',
  udiseCode: '36131100206',
  collegeCode: '15124',
  address: 'Shankarapatnam (Village & Mandal), Karimnagar District, Telangana – 505490',
  mandal: 'Shankarapatnam',
  district: 'Karimnagar',
  pinCode: '505490',
  principalName: 'Dr. Bandari Sampath Kumar',
  principalDesignation: 'Principal FAC',
  principalQualification: 'Ph.D. in Chemistry, B.Ed.'
};

// ── Admin session (HMAC-signed, stateless cookie) ──────────────────────────
export const SESSION_COOKIE = 'tgms_admin_session';
const SESSION_MAX_AGE = 60 * 60 * 24; // 24h

function sessionSecret() {
  // Prefer a dedicated secret; fall back to other server-only secrets so a
  // forgotten JWT_SECRET never leaves the cookie unsigned.
  return (
    process.env.JWT_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.ADMIN_PASSWORD ||
    ''
  );
}

function sign(payload) {
  return crypto.createHmac('sha256', sessionSecret()).update(payload).digest('base64url');
}

export function createSessionCookie(email) {
  const payload = Buffer.from(
    JSON.stringify({ e: email, x: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE })
  ).toString('base64url');
  const token = `${payload}.${sign(payload)}`;
  const secure = process.env.VERCEL || process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_MAX_AGE}${secure}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

function readCookie(req, name) {
  const header = req.headers?.cookie || '';
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1 && part.slice(0, idx).trim() === name) return part.slice(idx + 1).trim();
  }
  return '';
}

export function isAuthenticated(req) {
  if (!sessionSecret()) return false;
  const token = readCookie(req, SESSION_COOKIE);
  const dot = token.lastIndexOf('.');
  if (dot < 1) return false;
  const payload = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(sign(payload));
  if (given.length !== expected.length || !crypto.timingSafeEqual(given, expected)) return false;
  try {
    const { x } = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return typeof x === 'number' && x > Date.now() / 1000;
  } catch {
    return false;
  }
}

export function safeEqual(a, b) {
  const ba = Buffer.from(String(a ?? ''));
  const bb = Buffer.from(String(b ?? ''));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

// ── Password hashing (scrypt). Legacy plaintext rows are still accepted and
// upgraded to a hash on the next successful login. ─────────────────────────
export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function isHashedPassword(stored) {
  return String(stored || '').startsWith('scrypt$');
}

export function verifyPassword(password, stored) {
  if (!stored) return false;
  if (isHashedPassword(stored)) {
    const [, salt, hash] = String(stored).split('$');
    if (!salt || !hash) return false;
    return safeEqual(crypto.scryptSync(String(password), salt, 64).toString('hex'), hash);
  }
  return safeEqual(password, stored);
}

export function setCorsAndNoCache(res, methods = 'GET, POST, PUT, DELETE, OPTIONS') {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
}

export function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

// Strip characters that have meaning inside a PostgREST .or() filter so a
// search such as "Ravi, K" cannot break (or extend) the query.
export function sanitizeSearch(value, max = 80) {
  return String(value || '').replace(/[,()*%\\:"'.]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function readLocalSchoolData() {
  try {
    const p = path.join(process.cwd(), 'data', 'school-data.json');
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf-8'));
    }
  } catch {}
  return null;
}

export function writeLocalSchoolData(updater) {
  try {
    const p = path.join(process.cwd(), 'data', 'school-data.json');
    if (!fs.existsSync(p)) return;
    const current = JSON.parse(fs.readFileSync(p, 'utf-8'));
    const next = typeof updater === 'function' ? updater(current) : Object.assign({}, current, updater);
    if (next && 'alumni' in next) delete next.alumni;
    fs.writeFileSync(p, JSON.stringify(next, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Local school-data.json sync notice:', err.message);
  }
}

export async function getOrSeedProfileRecord(supabase) {
  let { data } = await supabase
    .from('school_profiles')
    .select('*')
    .eq('profile_key', PROFILE_KEY)
    .maybeSingle();

  if (!data) {
    const legacy = await supabase
      .from('school_profiles')
      .select('*')
      .eq('profile_key', LEGACY_PROFILE_KEY)
      .maybeSingle();
    if (legacy?.data) data = legacy.data;
  }

  return data || null;
}

export async function upsertProfileValues(supabase, values, prevRevision = 0) {
  const cleanValues = { ...values };
  delete cleanValues.alumni;

  const nextRevision = (Number(prevRevision) || 0) + 1;
  return supabase
    .from('school_profiles')
    .upsert({
      id: PROFILE_KEY,
      profile_key: PROFILE_KEY,
      school_name: cleanValues.settings?.schoolTitle || cleanValues.name || SCHOOL_DEFAULTS.fullName,
      udise_code: cleanValues.udiseCode || cleanValues.udise || SCHOOL_DEFAULTS.udiseCode,
      college_code: cleanValues.collegeCode || SCHOOL_DEFAULTS.collegeCode,
      mandal: SCHOOL_DEFAULTS.mandal,
      district: SCHOOL_DEFAULTS.district,
      values: cleanValues,
      revision: nextRevision,
      updated_at: new Date().toISOString()
    }, { onConflict: 'profile_key' })
    .select()
    .single();
}

export function normalizeFacultyCategory(category, designation) {
  if (category && ['teaching', 'guest', 'vocational', 'support'].includes(category)) {
    return category;
  }
  const d = String(designation || '').toUpperCase();
  if (d.includes('HBT') || d.includes('GUEST')) return 'guest';
  if (d.includes('VOCATIONAL') || d.includes('TRAINER')) return 'vocational';
  if (
    d.includes('SUPPORT') || d.includes('ATTENDER') || d.includes('WATCHMAN') ||
    d.includes('OFFICE') || d.includes('ASSISTANT') || d.includes('SWEEPER') ||
    d.includes('SCAVENGER') || d.includes('OPERATOR') || d.includes('RECORD') ||
    d.includes('PHYSICAL DIRECTOR') || d.includes('PD') || d.includes('STAFF')
  ) {
    return 'support';
  }
  return 'teaching';
}
