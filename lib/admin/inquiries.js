import { supabase, isSupabaseConfigured } from '../supabase.js';
import { isAuthenticated, setCorsAndNoCache, parseBody, sanitizeSearch } from '../constants.js';

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (!isSupabaseConfigured()) return res.status(503).json({ error: 'Database not configured' });

  if (req.method === 'GET') {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const search = sanitizeSearch(req.query.search);
    const offset = (page - 1) * limit;

    let countQuery = supabase.from('feedback').select('*', { count: 'exact', head: true });
    let dataQuery = supabase
      .from('feedback')
      .select('*')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (search) {
      const searchFilter = `name.ilike.%${search}%,contact.ilike.%${search}%,message.ilike.%${search}%`;
      countQuery = countQuery.or(searchFilter);
      dataQuery = dataQuery.or(searchFilter);
    }

    const [countResult, dataResult] = await Promise.all([countQuery, dataQuery]);
    if (countResult.error) return res.status(500).json({ error: countResult.error.message });
    if (dataResult.error) return res.status(500).json({ error: dataResult.error.message });

    const total = countResult.count || 0;
    return res.status(200).json({
      data: dataResult.data || [],
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1
    });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    if (!body.id) return res.status(400).json({ error: 'id is required' });
    const status = ['unread', 'reviewed', 'resolved'].includes(body.status) ? body.status : 'reviewed';
    const { data, error } = await supabase.from('feedback').update({ status }).eq('id', body.id).select().single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ data });
  }

  if (req.method === 'DELETE') {
    const body = parseBody(req);
    const id = body.id || req.query.id;
    if (!id) return res.status(400).json({ error: 'id is required' });
    const { error } = await supabase.from('feedback').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
