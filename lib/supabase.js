import { createClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(raw) {
  const cleaned = String(raw || '').trim().replace(/^['"]|['"]$/g, '');
  if (!cleaned) return '';
  try {
    const u = new URL(cleaned);
    // Supabase JS expects project origin only (e.g. https://<ref>.supabase.co), never /rest/v1/
    return u.origin;
  } catch {
    return cleaned.replace(/\/rest\/v1\/?.*$/i, '').replace(/\/+$/, '');
  }
}

const supabaseUrl = normalizeSupabaseUrl(process.env.SUPABASE_URL);
const supabaseKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '').trim().replace(/^['"]|['"]$/g, '');

export const isSupabaseConfigured = () => Boolean(supabaseUrl && supabaseKey);

const fetchWithTimeout = (url, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 4500);
  return fetch(url, { ...options, signal: options.signal || controller.signal })
    .finally(() => clearTimeout(timeout));
};

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseKey, {
      auth: { persistSession: false },
      global: { fetch: fetchWithTimeout }
    })
  : null;
