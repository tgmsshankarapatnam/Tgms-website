import { supabase, isSupabaseConfigured } from '../supabase.js';
import { isAuthenticated, setCorsAndNoCache, parseBody, sanitizeSearch } from '../constants.js';

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (!isSupabaseConfigured()) return res.status(200).json({ data: [], inquiries: [], total: 0 });

  if (req.method === 'GET') {
    const statusFilter = (req.query.status || '').trim();
    const search = sanitizeSearch(req.query.search);

    let query = supabase
      .from('admission_inquiries')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (statusFilter && ['new', 'contacted', 'verified', 'archived'].includes(statusFilter)) {
      query = query.eq('status', statusFilter);
    }
    if (search) {
      query = query.or(
        `student_name.ilike.%${search}%,father_name.ilike.%${search}%,phone.ilike.%${search}%,reference_number.ilike.%${search}%`
      );
    }

    const { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });

    const rows = data || [];
    const inquiries = rows.map(r => ({
      id: r.reference_number || r.id,
      dbId: r.id,
      studentName: r.student_name,
      dob: r.dob,
      gender: r.gender,
      targetClass: r.target_class,
      casteCategory: r.caste_category,
      fatherName: r.father_name,
      motherName: r.mother_name,
      phone: r.phone,
      email: r.email,
      previousSchool: r.previous_school,
      address: r.address,
      status: r.status,
      adminNotes: r.admin_notes,
      submittedAt: r.created_at
    }));

    return res.status(200).json({ data: rows, inquiries, total: rows.length });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    if (!body.id) return res.status(400).json({ error: 'id is required' });
    const updates = {};
    if (body.status && ['new', 'contacted', 'verified', 'archived'].includes(body.status)) {
      updates.status = body.status;
    }
    if (body.adminNotes !== undefined) {
      updates.admin_notes = String(body.adminNotes || '').slice(0, 1000);
    }
    if (!Object.keys(updates).length) return res.status(400).json({ error: 'Nothing to update' });
    const { data, error } = await supabase
      .from('admission_inquiries')
      .update(updates)
      .eq('id', body.id)
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ data });
  }

  if (req.method === 'DELETE') {
    const body = parseBody(req);
    const id = body.id || req.query.id;
    if (!id) return res.status(400).json({ error: 'id is required' });
    const { error } = await supabase.from('admission_inquiries').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
