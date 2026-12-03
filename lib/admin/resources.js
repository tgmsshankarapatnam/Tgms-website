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

const SECTION_MAP = {
  facilities: 'facility',
  cocurricular: 'cocurricular',
  extracurricular: 'extracurricular',
  innovation: 'innovation',
  govtOrders: 'govt_order',
  downloads: 'download'
};

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, PUT, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (!isSupabaseConfigured()) {
    if (req.method === 'GET') {
      const val = readLocalSchoolData() || {};
      return res.status(200).json({
        data: {
          facilities: Array.isArray(val.facilities) ? val.facilities : [],
          cocurricular: Array.isArray(val.cocurricular) ? val.cocurricular : [],
          extracurricular: Array.isArray(val.extracurricular) ? val.extracurricular : [],
          innovation: Array.isArray(val.innovation) ? val.innovation : [],
          govtOrders: Array.isArray(val.govtOrders) ? val.govtOrders : [],
          downloads: Array.isArray(val.downloads) ? val.downloads : [],
          homeBannerLinks: Array.isArray(val.homeBannerLinks) ? val.homeBannerLinks : [],
          seatsConfig: val.seatsConfig || {
            college: [['MPC', 40], ['BiPC', 40], ['CEC', 40], ['ACE', 40]],
            school: [['Class 6', 100], ['Class 7', 100], ['Class 8', 100], ['Class 9', 100], ['Class 10', 100]]
          },
          showAdmissionSeats: Boolean(val.showAdmissionSeats)
        }
      });
    }
    return res.status(503).json({ error: 'Database not configured' });
  }

  if (req.method === 'GET') {
    const profileRecord = await getOrSeedProfileRecord(supabase);
    let val = profileRecord?.values || {};
    if (typeof val === 'string') {
      try { val = JSON.parse(val); } catch {}
    }
    const local = readLocalSchoolData() || {};
    const pickArr = key => (Array.isArray(val[key]) && val[key].length ? val[key] : (Array.isArray(local[key]) ? local[key] : []));

    return res.status(200).json({
      data: {
        facilities: pickArr('facilities'),
        cocurricular: pickArr('cocurricular'),
        extracurricular: pickArr('extracurricular'),
        innovation: pickArr('innovation'),
        govtOrders: pickArr('govtOrders'),
        downloads: pickArr('downloads'),
        homeBannerLinks: pickArr('homeBannerLinks'),
        seatsConfig: val.seatsConfig || local.seatsConfig || {
          college: [['MPC', 40], ['BiPC', 40], ['CEC', 40], ['ACE', 40]],
          school: [['Class 6', 100], ['Class 7', 100], ['Class 8', 100], ['Class 9', 100], ['Class 10', 100]]
        },
        showAdmissionSeats: val.showAdmissionSeats !== undefined ? Boolean(val.showAdmissionSeats) : Boolean(local.showAdmissionSeats)
      }
    });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    const existing = await getOrSeedProfileRecord(supabase);
    let currentValues = existing?.values || {};
    if (typeof currentValues === 'string') {
      try { currentValues = JSON.parse(currentValues); } catch {}
    }

    const keys = [
      'facilities', 'cocurricular', 'extracurricular',
      'innovation', 'govtOrders', 'downloads',
      'homeBannerLinks', 'seatsConfig', 'showAdmissionSeats'
    ];
    for (const k of keys) {
      if (body[k] !== undefined) currentValues[k] = body[k];
    }

    const { data, error } = await upsertProfileValues(supabase, currentValues, existing?.revision || 1);
    if (error) return res.status(500).json({ error: error.message });

    // Sync normalized school_resources rows per updated section. The profile above is
    // the source of truth for the public site, so a failure here is reported, not fatal.
    const syncErrors = [];
    for (const [profileKey, dbType] of Object.entries(SECTION_MAP)) {
      if (Array.isArray(body[profileKey])) {
        const del = await supabase.from('school_resources').delete().eq('section_type', dbType);
        if (del.error) { syncErrors.push(dbType + ': ' + del.error.message); continue; }
        const rows = body[profileKey]
          .filter(item => item && item.title)
          .map((item, idx) => ({
            section_type: dbType,
            title: String(item.title).trim(),
            subtitle_or_subject: String(item.subject || '').trim() || null,
            description: String(item.text || '').trim() || null,
            reference_code: String(item.ref || '').trim() || null,
            resource_date: String(item.date || '').trim() || null,
            url: String(item.url || '').trim() || null,
            photo_url: String(item.photo || '').trim() || null,
            order_index: idx + 1,
            is_active: true
          }));
        if (rows.length) {
          const ins = await supabase.from('school_resources').insert(rows);
          if (ins.error) syncErrors.push(dbType + ': ' + ins.error.message);
        }
      }
    }

    writeLocalSchoolData(local => {
      const next = { ...local };
      for (const k of keys) {
        if (body[k] !== undefined) next[k] = body[k];
      }
      return next;
    });

    if (syncErrors.length) console.warn('school_resources sync notice:', syncErrors.join('; '));
    return res.status(200).json({ success: true, data, warnings: syncErrors });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
