import { supabase, isSupabaseConfigured } from '../supabase.js';
import { isAuthenticated, setCorsAndNoCache, getOrSeedProfileRecord, readLocalSchoolData } from '../constants.js';

async function safeCount(query) {
  try {
    const { count, error } = await query;
    if (error) return 0;
    return count || 0;
  } catch {
    return 0;
  }
}

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });
  if (!isSupabaseConfigured()) {
    const local = readLocalSchoolData() || {};
    let total_students = 694;
    if (local.strength && Array.isArray(local.strength.groups)) {
      let sum = 0;
      local.strength.groups.forEach(g => (g.rows || []).forEach(r => { sum += (Number(r[1]) || 0) + (Number(r[2]) || 0); }));
      if (sum > 0) total_students = sum;
    }
    return res.status(200).json({
      total_notices: (local.notices || []).length,
      active_notices: (local.notices || []).length,
      total_faculty: (local.facultyList || []).length,
      total_gallery: (local.gallery || []).length,
      total_inquiries: 0,
      new_inquiries_today: 0,
      total_admissions: 0,
      new_admissions: 0,
      total_students
    });
  }

  const today = new Date().toISOString().split('T')[0];

  const [
    total_notices,
    active_notices,
    total_faculty,
    total_gallery,
    total_inquiries,
    new_inquiries_today,
    total_admissions,
    new_admissions
  ] = await Promise.all([
    safeCount(supabase.from('notices').select('*', { count: 'exact', head: true })),
    safeCount(supabase.from('notices').select('*', { count: 'exact', head: true }).eq('is_active', true)),
    safeCount(supabase.from('faculty').select('*', { count: 'exact', head: true }).eq('is_active', true)),
    safeCount(supabase.from('gallery_items').select('*', { count: 'exact', head: true })),
    safeCount(supabase.from('feedback').select('*', { count: 'exact', head: true })),
    safeCount(supabase.from('feedback').select('*', { count: 'exact', head: true }).gte('created_at', `${today}T00:00:00.000Z`)),
    safeCount(supabase.from('admission_inquiries').select('*', { count: 'exact', head: true })),
    safeCount(supabase.from('admission_inquiries').select('*', { count: 'exact', head: true }).eq('status', 'new'))
  ]);

  let total_students = 694;
  let effective_faculty = total_faculty;
  let effective_gallery = total_gallery;
  try {
    const pRecord = await getOrSeedProfileRecord(supabase);
    const local = readLocalSchoolData() || {};
    let val = pRecord?.values || {};
    if (typeof val === 'string') {
      try { val = JSON.parse(val); } catch {}
    }
    if (val.strength && Array.isArray(val.strength.groups)) {
      let sum = 0;
      val.strength.groups.forEach(g => {
        (g.rows || []).forEach(r => {
          sum += (Number(r[1]) || 0) + (Number(r[2]) || 0);
        });
      });
      if (sum > 0) total_students = sum;
    }
    if (effective_faculty === 0 && !val._seededFaculty) {
      effective_faculty = (val.facultyList || local.facultyList || []).length;
    }
    if (effective_gallery === 0 && !val._seededGallery) {
      effective_gallery = (val.gallery || local.gallery || []).length;
    }
  } catch {}

  return res.status(200).json({
    total_notices,
    active_notices,
    total_faculty: effective_faculty,
    total_gallery: effective_gallery,
    total_inquiries,
    new_inquiries_today,
    total_admissions,
    new_admissions,
    total_students
  });
}
