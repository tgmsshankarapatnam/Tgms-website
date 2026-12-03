import { supabase, isSupabaseConfigured } from '../supabase.js';
import {
  isAuthenticated,
  setCorsAndNoCache,
  parseBody,
  getOrSeedProfileRecord,
  upsertProfileValues,
  readLocalSchoolData,
  writeLocalSchoolData,
  normalizeFacultyCategory
} from '../constants.js';

async function syncFacultyToSchoolProfile() {
  if (!isSupabaseConfigured()) return;
  try {
    const { data: facultyRows } = await supabase
      .from('faculty')
      .select('*')
      .order('order_index', { ascending: true });

    if (!facultyRows) return;

    const profileRecord = await getOrSeedProfileRecord(supabase);
    let values = profileRecord?.values || {};
    if (typeof values === 'string') {
      try { values = JSON.parse(values); } catch {}
    }

    const seenFaculty = new Set();
    const activeFaculty = [];
    for (const f of facultyRows) {
      if (f.is_active === false) continue;
      const key = (f.name || f.id || '').trim().toLowerCase();
      if (!key || seenFaculty.has(key)) continue;
      seenFaculty.add(key);
      f.category = normalizeFacultyCategory(f.category, f.designation);
      activeFaculty.push(f);
    }

    values.facultyList = activeFaculty;
    const mapRow = f => [f.name, f.designation + (f.subject ? ' / ' + f.subject : ''), f.qualification || ''];
    values.faculty = activeFaculty.filter(f => f.category === 'teaching').map(mapRow);
    values.guest = activeFaculty.filter(f => f.category === 'guest').map(mapRow);
    values.vocational = activeFaculty.filter(f => f.category === 'vocational').map(mapRow);
    values.support = activeFaculty.filter(f => f.category === 'support').map(mapRow);

    values.staffPhotos = values.staffPhotos || {};
    activeFaculty.forEach(f => {
      if (f.photo_url) values.staffPhotos[f.name] = f.photo_url;
    });

    const princ = activeFaculty.find(f => /principal/i.test(f.designation));
    if (princ) {
      values.principal = values.principal || {};
      values.principal.name = princ.name;
      values.principal.designation = princ.designation;
      values.principal.qualification = princ.qualification;
      if (princ.photo_url) values.principalPhoto = princ.photo_url;
    }

    await upsertProfileValues(supabase, values, profileRecord?.revision || 1);

    writeLocalSchoolData({
      facultyList: activeFaculty,
      faculty: values.faculty,
      guest: values.guest,
      vocational: values.vocational,
      support: values.support,
      staffPhotos: values.staffPhotos,
      principal: values.principal,
      principalPhoto: values.principalPhoto
    });
  } catch (err) {
    console.warn('Sync faculty notice:', err.message);
  }
}

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (!isSupabaseConfigured()) return res.status(503).json({ error: 'Database not configured' });

  if (req.method === 'GET') {
    let { data, error } = await supabase
      .from('faculty')
      .select('*')
      .order('order_index', { ascending: true })
      .order('is_active', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });

    // Auto-seed from school_profiles / local school-data.json on first run so Admin matches Public site
    if (!data || data.length === 0) {
      try {
        const profileRec = await getOrSeedProfileRecord(supabase);
        let pVal = profileRec?.values || {};
        if (typeof pVal === 'string') {
          try { pVal = JSON.parse(pVal); } catch {}
        }
        if (!pVal._seededFaculty) {
          const local = readLocalSchoolData() || {};
          const sourceList = (Array.isArray(pVal.facultyList) && pVal.facultyList.length)
            ? pVal.facultyList
            : (Array.isArray(local.facultyList) ? local.facultyList : []);

          if (sourceList.length > 0) {
            const seedRows = sourceList
              .filter(f => f && f.name)
              .map((f, idx) => ({
                name: String(f.name).trim(),
                category: normalizeFacultyCategory(f.category, f.designation),
                designation: String(f.designation || 'Faculty').trim(),
                subject: f.subject ? String(f.subject).trim() : null,
                qualification: f.qualification ? String(f.qualification).trim() : null,
                photo_url: f.photo_url || null,
                order_index: Number.isFinite(Number(f.order_index)) ? Number(f.order_index) : idx,
                is_active: f.is_active !== false
              }));

            if (seedRows.length > 0) {
              const inserted = await supabase.from('faculty').insert(seedRows).select();
              if (!inserted.error && Array.isArray(inserted.data)) {
                data = inserted.data;
              }
            }
          }
          pVal._seededFaculty = true;
          await upsertProfileValues(supabase, pVal, profileRec?.revision || 1);
        }
      } catch (seedErr) {
        console.warn('Faculty auto-seed notice:', seedErr.message);
      }
    }

    if (Array.isArray(data)) {
      data.forEach(f => {
        f.category = normalizeFacultyCategory(f.category, f.designation);
      });
    }
    return res.status(200).json({ data: data || [] });
  }

  if (req.method === 'POST') {
    const body = parseBody(req);
    if (Array.isArray(body.bulk)) {
      const rows = body.bulk
        .filter(item => item && item.name)
        .map((item, idx) => ({
          name: String(item.name).trim(),
          designation: String(item.designation || 'Faculty').trim(),
          subject: String(item.subject || '').trim() || null,
          qualification: String(item.qualification || '').trim() || null,
          category: normalizeFacultyCategory(item.category, item.designation),
          order_index: Number(item.order_index) || idx,
          is_active: true
        }));
      if (!rows.length) return res.status(400).json({ error: 'No valid faculty rows provided' });
      const { data, error } = await supabase.from('faculty').insert(rows).select();
      if (error) return res.status(500).json({ error: error.message });
      await syncFacultyToSchoolProfile();
      return res.status(201).json({ data, count: data.length });
    }

    const { name, designation, subject, qualification, photo_url, order_index, is_active, category } = body;
    if (!name) return res.status(400).json({ error: 'Name is required' });
    const cat = normalizeFacultyCategory(category, designation);

    const insertPayload = {
      name,
      designation: designation || 'Faculty',
      subject: subject || null,
      qualification: qualification || null,
      photo_url: photo_url || null,
      order_index: order_index || 0,
      is_active: is_active !== undefined ? is_active : true,
      category: cat
    };

    const { data, error } = await supabase.from('faculty').insert([insertPayload]).select().single();
    if (error) return res.status(500).json({ error: error.message });
    await syncFacultyToSchoolProfile();
    return res.status(201).json({ data });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    const { id, ...fields } = body;
    if (!id) return res.status(400).json({ error: 'id is required' });
    const updates = {};
    for (const key of ['name', 'category', 'designation', 'subject', 'qualification', 'photo_url', 'order_index', 'is_active']) {
      if (fields[key] !== undefined) updates[key] = fields[key];
    }
    if (updates.category) updates.category = normalizeFacultyCategory(updates.category, updates.designation);

    const { data, error } = await supabase.from('faculty').update(updates).eq('id', id).select().single();
    if (error) return res.status(500).json({ error: error.message });
    await syncFacultyToSchoolProfile();
    return res.status(200).json({ data });
  }

  if (req.method === 'DELETE') {
    const body = parseBody(req);
    const id = body.id || req.query.id;
    if (!id) return res.status(400).json({ error: 'id is required' });
    const { error } = await supabase.from('faculty').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    await syncFacultyToSchoolProfile();
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
