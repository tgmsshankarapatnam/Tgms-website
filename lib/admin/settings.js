import { supabase, isSupabaseConfigured } from '../supabase.js';
import {
  SCHOOL_DEFAULTS,
  isAuthenticated,
  setCorsAndNoCache,
  parseBody,
  safeEqual,
  verifyPassword,
  hashPassword
} from '../constants.js';

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = parseBody(req);
  const { current_password, new_password, confirm_password } = body;

  if (!current_password || !new_password || !confirm_password) {
    return res.status(400).json({ error: 'All password fields are required' });
  }
  if (new_password !== confirm_password) {
    return res.status(400).json({ error: 'Passwords do not match' });
  }
  if (String(new_password).length < 8) {
    return res.status(400).json({ error: 'Password must be at least 8 characters' });
  }
  if (!isSupabaseConfigured()) {
    return res.status(503).json({ error: 'Database not configured. Change ADMIN_PASSWORD in your hosting environment instead.' });
  }

  const adminEmail = (process.env.ADMIN_EMAIL || SCHOOL_DEFAULTS.email).toLowerCase().trim();
  const envPassword = process.env.ADMIN_PASSWORD || '';

  try {
    const { data: user } = await supabase
      .from('admin_users')
      .select('id, password_hash')
      .eq('email', adminEmail)
      .maybeSingle();

    // Previously the current password went unchecked when ADMIN_PASSWORD was unset.
    const currentOk =
      (user && verifyPassword(current_password, user.password_hash)) ||
      (envPassword && safeEqual(current_password, envPassword));
    if (!currentOk) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const password_hash = hashPassword(new_password);
    const { error } = user
      ? await supabase.from('admin_users').update({ password_hash }).eq('id', user.id)
      : await supabase.from('admin_users').insert([{ email: adminEmail, password_hash, role: 'superadmin' }]);
    if (error) throw error;
  } catch (e) {
    console.error('Failed to update admin_users table:', e);
    return res.status(500).json({ error: 'Could not update password. Please try again.' });
  }

  return res.status(200).json({
    success: true,
    requiresEnvUpdate: Boolean(envPassword),
    message: envPassword
      ? 'Password updated. ADMIN_PASSWORD is also set in the hosting environment and keeps working until you change it there.'
      : 'Password updated.'
  });
}
