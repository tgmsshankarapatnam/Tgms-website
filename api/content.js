import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import {
  PROFILE_KEY,
  setCorsAndNoCache,
  parseBody,
  readLocalSchoolData,
  writeLocalSchoolData,
  getOrSeedProfileRecord,
  upsertProfileValues,
  normalizeFacultyCategory,
  isAuthenticated
} from '../lib/constants.js';

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, PUT, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    if (isSupabaseConfigured()) {
      try {
        const [profileRes, facultyRes, galleryRes, noticesRes, strengthRes, sectionRes, resourcesRes] = await Promise.all([
          getOrSeedProfileRecord(supabase),
          supabase.from('faculty').select('*').eq('is_active', true).order('order_index', { ascending: true }),
          supabase.from('gallery_items').select('*').eq('is_active', true).order('order_index', { ascending: true }).order('created_at', { ascending: false }),
          supabase.from('notices').select('*').eq('is_active', true).order('created_at', { ascending: false }),
          supabase.from('student_strength').select('*').eq('is_active', true).order('order_index', { ascending: true }),
          supabase.from('section_strength').select('*').eq('is_active', true).order('order_index', { ascending: true }),
          supabase.from('school_resources').select('*').eq('is_active', true).order('order_index', { ascending: true })
        ]);

        let profileValues = profileRes?.values || readLocalSchoolData() || {};
        if (typeof profileValues === 'string') {
          try { profileValues = JSON.parse(profileValues); } catch {}
        }

        // Remove deprecated alumni data
        delete profileValues.alumni;

        // Live Faculty Sync
        if (facultyRes.data && facultyRes.data.length > 0) {
          const seenFaculty = new Set();
          const facultyRows = [];
          for (const f of facultyRes.data) {
            if (!f || f.is_active === false) continue;
            const key = (f.name || f.id || '').trim().toLowerCase();
            if (!key || seenFaculty.has(key)) continue;
            seenFaculty.add(key);
            f.category = normalizeFacultyCategory(f.category, f.designation);
            facultyRows.push(f);
          }

          profileValues.facultyList = facultyRows;

          const mapRow = f => [
            f.name,
            f.designation + (f.subject ? ' / ' + f.subject : ''),
            f.qualification || ''
          ];

          profileValues.faculty = facultyRows.filter(f => f.category === 'teaching').map(mapRow);
          profileValues.guest = facultyRows.filter(f => f.category === 'guest').map(mapRow);
          profileValues.vocational = facultyRows.filter(f => f.category === 'vocational').map(mapRow);
          profileValues.support = facultyRows.filter(f => f.category === 'support').map(mapRow);

          profileValues.staffPhotos = profileValues.staffPhotos || {};
          facultyRows.forEach(f => {
            if (f.photo_url) profileValues.staffPhotos[f.name] = f.photo_url;
          });

          const princ = facultyRows.find(f => /principal/i.test(f.designation));
          if (princ) {
            profileValues.principal = profileValues.principal || {};
            profileValues.principal.name = princ.name;
            profileValues.principal.designation = princ.designation;
            profileValues.principal.qualification = princ.qualification;
            if (princ.photo_url) profileValues.principalPhoto = princ.photo_url;
          }
        } else {
          profileValues.guest = profileValues.guest || [];
          profileValues.vocational = profileValues.vocational || [];
          profileValues.support = profileValues.support || [];
        }

        // Live Gallery Sync (excluding faculty portraits)
        if (Array.isArray(galleryRes.data) && galleryRes.data.length > 0) {
          const facultyPhotoUrls = new Set();
          (profileValues.facultyList || []).forEach(f => {
            if (f?.photo_url) facultyPhotoUrls.add(String(f.photo_url).trim().toLowerCase());
          });
          if (profileValues.principalPhoto) facultyPhotoUrls.add(String(profileValues.principalPhoto).trim().toLowerCase());
          if (profileValues.staffPhotos) {
            Object.values(profileValues.staffPhotos).forEach(u => {
              if (u) facultyPhotoUrls.add(String(u).trim().toLowerCase());
            });
          }

          profileValues.gallery = galleryRes.data
            .filter(g => {
              if (!g || !g.image_url) return false;
              const url = String(g.image_url).trim().toLowerCase();
              if (facultyPhotoUrls.has(url)) return false;
              if (url.includes('/school-media/faculty/') || url.includes('/faculty/')) return false;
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
        }

        // Live Notices & Flash News Sync
        if (Array.isArray(noticesRes.data)) {
          const mappedNotices = noticesRes.data
            .filter(n => n && n.title)
            .map(n => ({
              id: n.id,
              title: n.title,
              detail: n.detail || n.title,
              category: n.category || 'general',
              priority: n.priority || 'normal',
              attachment_url: n.attachment_url || '',
              date: n.date || new Date().toISOString().slice(0, 10)
            }));
          profileValues.notices = mappedNotices;
          profileValues.flashNews = mappedNotices;
        }

        // Live Normalized Student Strength Sync (if populated in relational tables)
        if (Array.isArray(strengthRes.data) && strengthRes.data.length > 0 && !profileValues.strength) {
          const year = strengthRes.data[0].academic_year || '2026–27';
          const byGroup = {
            high_school: { title: 'School · Classes VI–X', rows: [] },
            intermediate_1: { title: 'Junior College · First Year (Intermediate)', rows: [] },
            intermediate_2: { title: 'Junior College · Second Year (Intermediate)', rows: [] }
          };
          strengthRes.data.forEach(r => {
            if (byGroup[r.group_type]) {
              byGroup[r.group_type].rows.push([r.class_name, r.boys, r.girls]);
            }
          });
          profileValues.strength = {
            year,
            groups: Object.values(byGroup).filter(g => g.rows.length > 0),
            sections: Array.isArray(sectionRes.data)
              ? sectionRes.data.map(s => [s.section_name, s.total_students])
              : []
          };
        }

        // Live School Resources Sync (if present in school_resources table)
        if (Array.isArray(resourcesRes.data) && resourcesRes.data.length > 0) {
          const mapType = {
            facility: 'facilities',
            cocurricular: 'cocurricular',
            extracurricular: 'extracurricular',
            innovation: 'innovation',
            govt_order: 'govtOrders',
            download: 'downloads'
          };
          const grouped = {};
          for (const r of resourcesRes.data) {
            const key = mapType[r.section_type];
            if (!key) continue;
            grouped[key] = grouped[key] || [];
            grouped[key].push({
              id: r.id,
              title: r.title,
              subject: r.subtitle_or_subject || '',
              text: r.description || '',
              ref: r.reference_code || '',
              date: r.resource_date || '',
              url: r.url || '',
              photo: r.photo_url || ''
            });
          }
          for (const [k, arr] of Object.entries(grouped)) {
            if (arr.length && (!Array.isArray(profileValues[k]) || profileValues[k].length === 0)) {
              profileValues[k] = arr;
            }
          }
        }

        const fallback = readLocalSchoolData();
        if (!profileValues.strength && fallback?.strength) profileValues.strength = fallback.strength;
        if (!profileValues.results && fallback?.results) profileValues.results = fallback.results;
        if (!profileValues.principalPress && fallback?.principalPress) profileValues.principalPress = fallback.principalPress;
        if (!profileValues.gallery && Array.isArray(fallback?.gallery)) profileValues.gallery = fallback.gallery;
        profileValues.showAdmissionSeats = Boolean(profileValues.showAdmissionSeats);

        // Public data: let Vercel's edge cache serve it for a few seconds and
        // refresh in the background, so visitors don't wait on 7 database
        // queries every page load. Admin edits show up within ~20 seconds.
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=20, stale-while-revalidate=600');

        return res.status(200).json({
          values: {
            [PROFILE_KEY]: JSON.stringify(profileValues)
          },
          revision: profileRes?.revision || 1
        });
      } catch (err) {
        console.error('Supabase query error in api/content:', err);
      }
    }

    const localData = readLocalSchoolData() || {};
    delete localData.alumni;
    return res.status(200).json({
      values: {
        [PROFILE_KEY]: JSON.stringify(localData)
      },
      revision: 1
    });
  }

  if (req.method === 'PUT') {
    // Writing the whole school profile is an admin-only operation.
    if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
    if (!isSupabaseConfigured()) {
      return res.status(503).json({
        error: 'Supabase is not configured yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to your environment variables.'
      });
    }

    try {
      const body = parseBody(req);
      const valuesObj = body.values || {};
      const profileData = valuesObj[PROFILE_KEY] || valuesObj;
      const parsed = typeof profileData === 'string' ? JSON.parse(profileData) : profileData;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return res.status(400).json({ error: 'Invalid profile payload' });
      }
      delete parsed.alumni;

      const { data, error } = await upsertProfileValues(supabase, parsed, body.revision || 1);
      if (error) {
        return res.status(500).json({ error: error.message });
      }

      writeLocalSchoolData(parsed);

      return res.status(200).json({
        success: true,
        revision: data.revision,
        data
      });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
