import { supabase, isSupabaseConfigured } from '../supabase.js';
import {
  isAuthenticated,
  setCorsAndNoCache,
  parseBody,
  getOrSeedProfileRecord,
  upsertProfileValues,
  readLocalSchoolData,
  writeLocalSchoolData
} from '../constants.js';

async function syncGalleryToSchoolProfile() {
  if (!isSupabaseConfigured()) return;
  try {
    const { data: items } = await supabase
      .from('gallery_items')
      .select('*')
      .eq('is_active', true)
      .order('order_index', { ascending: true })
      .order('created_at', { ascending: false });

    if (!items) return;

    const profileRecord = await getOrSeedProfileRecord(supabase);
    let values = profileRecord?.values || {};
    if (typeof values === 'string') {
      try { values = JSON.parse(values); } catch {}
    }

    const { data: facultyRows } = await supabase.from('faculty').select('photo_url');
    const facultyUrls = new Set();
    (facultyRows || []).forEach(f => {
      if (f.photo_url) facultyUrls.add(String(f.photo_url).trim().toLowerCase());
    });

    values.gallery = items
      .filter(g => {
        if (!g.image_url) return false;
        const u = String(g.image_url).trim().toLowerCase();
        if (facultyUrls.has(u)) return false;
        if (u.includes('/school-media/faculty/') || u.includes('/faculty/')) return false;
        const meta = ((g.category || '') + ' ' + (g.title || '')).toLowerCase();
        return !/^(faculty|teacher|staff|principal)/i.test(meta);
      })
      .map(g => ({
        src: g.image_url,
        title: g.title,
        te: g.caption || g.title,
        category: g.category || 'Campus Gallery',
        gallery_type: g.gallery_type || (/campus|building|gate|ground|lab/i.test((g.category || '') + ' ' + (g.title || '')) ? 'campus' : 'school')
      }));

    await upsertProfileValues(supabase, values, profileRecord?.revision || 1);
    writeLocalSchoolData({ gallery: values.gallery });
  } catch (err) {
    console.warn('Sync gallery notice:', err.message);
  }
}

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });

  if (!isSupabaseConfigured()) {
    if (req.method === 'GET') {
      const local = readLocalSchoolData();
      const items = (local?.gallery || []).map((g, idx) => ({
        id: 'local-' + idx,
        title: g.title,
        image_url: g.src,
        category: g.category || 'School Photo Gallery',
        gallery_type: g.gallery_type || (/campus/i.test(g.category || '') ? 'campus' : 'school'),
        caption: g.te || g.title,
        is_active: true
      }));
      return res.status(200).json({ data: items });
    }
    return res.status(503).json({ error: 'Database not configured' });
  }

  if (req.method === 'GET') {
    let query = supabase
      .from('gallery_items')
      .select('*')
      .order('order_index', { ascending: true })
      .order('created_at', { ascending: false });
    if (req.query.category) query = query.eq('category', req.query.category);
    if (req.query.gallery_type) query = query.eq('gallery_type', req.query.gallery_type);
    let { data, error } = await query;
    if (error) return res.status(500).json({ error: error.message });

    // Auto-seed gallery from school_profiles / local school-data.json on first run
    if ((!data || data.length === 0) && !req.query.category && !req.query.gallery_type) {
      try {
        const profileRec = await getOrSeedProfileRecord(supabase);
        let pVal = profileRec?.values || {};
        if (typeof pVal === 'string') {
          try { pVal = JSON.parse(pVal); } catch {}
        }
        if (!pVal._seededGallery) {
          const local = readLocalSchoolData() || {};
          const sourceGallery = (Array.isArray(pVal.gallery) && pVal.gallery.length)
            ? pVal.gallery
            : (Array.isArray(local.gallery) ? local.gallery : []);

          if (sourceGallery.length > 0) {
            const seedRows = sourceGallery
              .filter(g => g && g.src)
              .map((g, idx) => ({
                title: String(g.title || 'Campus Photo').trim(),
                image_url: String(g.src).trim(),
                category: String(g.category || 'Campus Gallery').trim(),
                gallery_type: g.gallery_type === 'school' ? 'school' : (/campus|building|lab/i.test(g.category || '') ? 'campus' : 'school'),
                caption: g.te ? String(g.te).trim() : null,
                order_index: idx,
                is_active: true
              }));
            if (seedRows.length > 0) {
              const inserted = await supabase.from('gallery_items').insert(seedRows).select();
              if (!inserted.error && Array.isArray(inserted.data)) {
                data = inserted.data;
              }
            }
          }
          pVal._seededGallery = true;
          await upsertProfileValues(supabase, pVal, profileRec?.revision || 1);
        }
      } catch (seedErr) {
        console.warn('Gallery auto-seed notice:', seedErr.message);
      }
    }

    return res.status(200).json({ data: data || [] });
  }

  if (req.method === 'POST') {
    const body = parseBody(req);
    const { title, image_url, category, gallery_type, caption, is_active } = body;
    if (!image_url) return res.status(400).json({ error: 'image_url is required' });
    const cleanUrl = String(image_url).trim();
    if (cleanUrl.toLowerCase().includes('/faculty/') || cleanUrl.toLowerCase().includes('/school-media/faculty/')) {
      return res.status(400).json({ error: 'Faculty portrait photos cannot be added to Campus Gallery.' });
    }
    const gType = gallery_type || (/campus/i.test(category || '') ? 'campus' : 'school');
    const { data, error } = await supabase
      .from('gallery_items')
      .insert([{
        title: title || 'Campus Photo',
        image_url: cleanUrl,
        category: category || (gType === 'campus' ? 'Campus Gallery' : 'School Photo Gallery'),
        gallery_type: gType,
        caption: caption || null,
        is_active: is_active !== undefined ? is_active : true
      }])
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });

    await syncGalleryToSchoolProfile();
    return res.status(201).json({ data });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    const { id, ...fields } = body;
    if (!id) return res.status(400).json({ error: 'id is required' });
    const updates = {};
    for (const key of ['title', 'image_url', 'category', 'gallery_type', 'caption', 'is_active', 'order_index']) {
      if (fields[key] !== undefined) updates[key] = fields[key];
    }
    const { data, error } = await supabase.from('gallery_items').update(updates).eq('id', id).select().single();
    if (error) return res.status(500).json({ error: error.message });

    await syncGalleryToSchoolProfile();
    return res.status(200).json({ data });
  }

  if (req.method === 'DELETE') {
    const body = parseBody(req);
    const id = body.id || req.query.id;
    if (!id) return res.status(400).json({ error: 'id is required' });
    const { error } = await supabase.from('gallery_items').delete().eq('id', id);
    if (error) return res.status(500).json({ error: error.message });

    await syncGalleryToSchoolProfile();
    return res.status(200).json({ success: true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
