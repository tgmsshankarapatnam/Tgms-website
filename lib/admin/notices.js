import { supabase, isSupabaseConfigured } from '../supabase.js';
import {
  isAuthenticated,
  setCorsAndNoCache,
  parseBody,
  getOrSeedProfileRecord,
  upsertProfileValues,
  writeLocalSchoolData
} from '../constants.js';

async function syncNoticesToSchoolProfile() {
  if (!isSupabaseConfigured()) return;
  try {
    const { data: items } = await supabase
      .from('notices')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (!items) return;

    const profileRecord = await getOrSeedProfileRecord(supabase);
    let values = profileRecord?.values || {};
    if (typeof values === 'string') {
      try { values = JSON.parse(values); } catch {}
    }

    const formattedNotices = items.map(n => ({
      id: n.id,
      title: n.title,
      detail: n.detail || n.title,
      category: n.category || 'general',
      priority: n.priority || 'normal',
      attachment_url: n.attachment_url || '',
      date: n.date || new Date().toISOString().slice(0, 10)
    }));

    values.notices = formattedNotices;
    values.flashNews = formattedNotices;

    await upsertProfileValues(supabase, values, profileRecord?.revision || 1);
    writeLocalSchoolData({ notices: formattedNotices, flashNews: formattedNotices });
  } catch (err) {
    console.warn('Sync notices notice:', err.message);
  }
}

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (!isSupabaseConfigured()) return res.status(503).json({ error: 'Database not configured' });

  if (req.method === 'GET') {
    const all = req.query.all === 'true';
    let query = supabase.from('notices').select('*').order('created_at', { ascending: false });
    if (!all) query = query.eq('is_active', true);
    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ data });
  }

  if (req.method === 'POST') {
    const body = parseBody(req);
    const { title, detail, date, is_active, category, priority, attachment_url } = body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    const payload = {
      title,
      detail: detail || null,
      date: date || new Date().toISOString().slice(0, 10),
      category: ['general', 'admissions', 'exams', 'events', 'urgent'].includes(category) ? category : 'general',
      priority: priority === 'high' ? 'high' : 'normal',
      attachment_url: attachment_url || null,
      is_active: is_active !== undefined ? is_active : true
    };
    const { data, error } = await supabase.from('notices').insert([payload]).select().single();
    if (error) return res.status(500).json({ error: error.message });

    await syncNoticesToSchoolProfile();
    return res.status(201).json({ data });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    const { id, title, detail, date, is_active, category, priority, attachment_url } = body;
    if (!id) return res.status(400).json({ error: 'id is required' });
    const updates = {};
    if (title !== undefined) updates.title = title;
    if (detail !== undefined) updates.detail = detail;
    if (date) updates.date = date;
    if (category !== undefined) {
      updates.category = ['general', 'admissions', 'exams', 'events', 'urgent'].includes(category) ? category : 'general';
    }
    if (priority !== undefined) updates.priority = priority === 'high' ? 'high' : 'normal';
    if (attachment_url !== undefined) updates.attachment_url = attachment_url;
    if (is_active !== undefined) updates.is_active = is_active;

    const { data, error } = await supabase.from('notices').update(updates).eq('id', id).select().single();
    if (error) return res.status(500).json({ error: error.message });

    await syncNoticesToSchoolProfile();
    return res.status(200).json({ data });
  }

  if (req.method === 'DELETE') {
    const body = parseBody(req);
    const id = body.id || req.query.id;
    if (!id) return res.status(400).json({ error: 'id is required' });
    const { error } = await supabase.from('notices').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });

    await syncNoticesToSchoolProfile();
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
