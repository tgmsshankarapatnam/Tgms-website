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

const DEFAULT_RESULTS = {
  title: 'Board Examination Results & Academic Milestones',
  subtitle: 'Consistent pass percentages and competitive readiness across SSC and Intermediate examinations.',
  metrics: [
    { label: 'SSC Pass Track Record', value: '100%' },
    { label: 'Intermediate Pass Rate', value: '95%+' },
    { label: 'Highest SSC GPA', value: '9.8 GPA' },
    { label: 'Competitive Mentorship', value: 'EAPCET / NEET' }
  ],
  methodologyTitle: 'Academic Mentorship Methodology',
  methodologyText: 'Weekly slip tests, supervised evening study hours, remedial support classes, and model Board examination practice papers ensure steady progress for every student at Tgmsshankarapatnam.',
  yearWise: []
};

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, PUT, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });

  if (req.method === 'GET') {
    if (isSupabaseConfigured()) {
      try {
        const record = await getOrSeedProfileRecord(supabase);
        let val = record?.values || {};
        if (typeof val === 'string') {
          try { val = JSON.parse(val); } catch {}
        }
        if (val.results && typeof val.results === 'object') {
          return res.status(200).json({ data: { ...DEFAULT_RESULTS, ...val.results } });
        }
      } catch (e) {
        console.warn('Results fetch warning:', e.message);
      }
    }

    const local = readLocalSchoolData();
    return res.status(200).json({ data: { ...DEFAULT_RESULTS, ...(local?.results || {}) } });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    const resultsPayload = {
      title: String(body.title || DEFAULT_RESULTS.title).trim(),
      subtitle: String(body.subtitle || DEFAULT_RESULTS.subtitle).trim(),
      metrics: Array.isArray(body.metrics)
        ? body.metrics
            .filter(m => m && (m.label || m.value))
            .map(m => ({ label: String(m.label || '').trim(), value: String(m.value || '').trim() }))
        : DEFAULT_RESULTS.metrics,
      methodologyTitle: String(body.methodologyTitle || DEFAULT_RESULTS.methodologyTitle).trim(),
      methodologyText: String(body.methodologyText || DEFAULT_RESULTS.methodologyText).trim(),
      yearWise: Array.isArray(body.yearWise)
        ? body.yearWise
            .filter(r => r && (r.year || r.exam))
            .map(r => ({
              year: String(r.year || '').trim(),
              exam: String(r.exam || '').trim(),
              appeared: String(r.appeared || '').trim(),
              passed: String(r.passed || '').trim(),
              passPct: String(r.passPct || '').trim(),
              topScore: String(r.topScore || '').trim()
            }))
        : []
    };

    if (isSupabaseConfigured()) {
      try {
        const existing = await getOrSeedProfileRecord(supabase);
        let currentValues = existing?.values || {};
        if (typeof currentValues === 'string') {
          try { currentValues = JSON.parse(currentValues); } catch {}
        }
        currentValues.results = resultsPayload;
        const { error } = await upsertProfileValues(supabase, currentValues, existing?.revision || 1);
        if (error) return res.status(500).json({ error: error.message });
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }

    writeLocalSchoolData({ results: resultsPayload });
    return res.status(200).json({ success: true, data: resultsPayload });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
