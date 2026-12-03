import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { setCorsAndNoCache, parseBody } from '../lib/constants.js';

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = parseBody(req);
  if (body.website) {
    // Honeypot triggered: silently accept without saving
    return res.status(200).json({ ok: true, message: 'Feedback received' });
  }

  const message = String(body.message || '').trim();
  if (message.length < 5) {
    return res.status(400).json({ error: 'Please write at least 5 characters of feedback.' });
  }

  const allowedRoles = ['Parent', 'Student', 'Teacher', 'Visitor'];
  const role = allowedRoles.includes(body.role) ? body.role : 'Visitor';

  if (isSupabaseConfigured()) {
    try {
      const { error } = await supabase
        .from('feedback')
        .insert([{
          request_id: body.requestId ? String(body.requestId).slice(0, 64) : null,
          name: String(body.name || '').trim().slice(0, 120) || 'Anonymous',
          role,
          contact: String(body.contact || '').trim().slice(0, 120),
          message: message.slice(0, 2000),
          consent_given: body.consent !== false,
          status: 'unread'
        }]);

      if (error) throw error;
      return res.status(200).json({ ok: true, message: 'Feedback received successfully' });
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Database error' });
    }
  }

  return res.status(200).json({ ok: true, message: 'Feedback received (offline preview)' });
}
