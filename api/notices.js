import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { setCorsAndNoCache, parseBody, isAuthenticated } from '../lib/constants.js';

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    if (isSupabaseConfigured()) {
      try {
        const { data, error } = await supabase
          .from('notices')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false });

        if (!error && data) return res.status(200).json({ notices: data });
      } catch {}
    }
    return res.status(200).json({ notices: [] });
  }

  if (req.method === 'POST') {
    // Publishing notices (shown in the public flash-news ticker) is admin-only.
    if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
    if (!isSupabaseConfigured()) {
      return res.status(503).json({ error: 'Supabase not configured' });
    }
    const body = parseBody(req);
    if (!body.title) return res.status(400).json({ error: 'Title is required' });
    const { data, error } = await supabase
      .from('notices')
      .insert([{
        title: body.title,
        detail: body.detail || body.title,
        category: body.category || 'general',
        priority: body.priority || 'normal',
        date: body.date || new Date().toISOString().slice(0, 10),
        is_active: true
      }])
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({ notice: data });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
