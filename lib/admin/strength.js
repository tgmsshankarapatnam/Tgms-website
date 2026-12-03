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

const DEFAULT_STRENGTH = {
  year: '2026–27',
  groups: [
    {
      title: 'School · Classes VI–X',
      rows: [['VI', 48, 33], ['VII', 55, 21], ['VIII', 63, 34], ['IX', 51, 46], ['X', 55, 39]]
    },
    {
      title: 'Junior College · First Year (Intermediate)',
      rows: [['MPC', 18, 28], ['BiPC', 4, 37], ['CEC', 15, 16], ['ACE', 7, 10]]
    },
    {
      title: 'Junior College · Second Year (Intermediate)',
      rows: [['MPC', 16, 33], ['BiPC', 0, 39], ['CEC', 15, 11]]
    }
  ],
  sections: [['IX A', 49], ['IX B', 50], ['X A', 46], ['X B', 48], ['I CEC', 31], ['II CEC', 25]]
};

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, PUT, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });

  if (req.method === 'GET') {
    if (isSupabaseConfigured()) {
      try {
        const data = await getOrSeedProfileRecord(supabase);
        if (data && data.values) {
          let val = data.values;
          if (typeof val === 'string') {
            try { val = JSON.parse(val); } catch {}
          }
          if (val.strength && val.strength.groups) {
            return res.status(200).json({ data: val.strength });
          }
        }
      } catch (e) {
        console.warn('Strength fetch warning:', e.message);
      }
    }

    const local = readLocalSchoolData();
    if (local?.strength) return res.status(200).json({ data: local.strength });
    return res.status(200).json({ data: DEFAULT_STRENGTH });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    const strengthData = body.strength || body;

    if (!strengthData || !Array.isArray(strengthData.groups)) {
      return res.status(400).json({ error: 'Invalid strength data structure' });
    }

    if (isSupabaseConfigured()) {
      try {
        const existing = await getOrSeedProfileRecord(supabase);
        let currentValues = existing?.values || {};
        if (typeof currentValues === 'string') {
          try { currentValues = JSON.parse(currentValues); } catch {}
        }

        currentValues.strength = strengthData;
        const { error } = await upsertProfileValues(supabase, currentValues, existing?.revision || 1);
        if (error) throw error;

        // Sync normalized relational tables: student_strength and section_strength
        const year = strengthData.year || '2026–27';
        const rowsToInsert = [];
        let idx = 1;
        for (const group of strengthData.groups || []) {
          const groupType = /Classes VI|High School/i.test(group.title)
            ? 'high_school'
            : /First Year/i.test(group.title)
              ? 'intermediate_1'
              : 'intermediate_2';
          for (const r of group.rows || []) {
            rowsToInsert.push({
              academic_year: year,
              group_type: groupType,
              class_name: String(r[0]),
              boys: Number(r[1]) || 0,
              girls: Number(r[2]) || 0,
              order_index: idx++,
              is_active: true
            });
          }
        }
        if (rowsToInsert.length) {
          const del = await supabase.from('student_strength').delete().eq('academic_year', year);
          if (del.error) throw del.error;
          const ins = await supabase.from('student_strength').insert(rowsToInsert);
          if (ins.error) throw ins.error;
        }

        if (Array.isArray(strengthData.sections)) {
          const secRows = strengthData.sections.map((s, sIdx) => ({
            academic_year: year,
            section_name: String(s[0]),
            total_students: Number(s[1]) || 0,
            order_index: sIdx + 1,
            is_active: true
          }));
          const delS = await supabase.from('section_strength').delete().eq('academic_year', year);
          if (delS.error) throw delS.error;
          if (secRows.length) {
            const insS = await supabase.from('section_strength').insert(secRows);
            if (insS.error) throw insS.error;
          }
        }
      } catch (err) {
        return res.status(500).json({ error: err.message });
      }
    }

    writeLocalSchoolData({ strength: strengthData });

    return res.status(200).json({
      success: true,
      message: 'Student enrolment & strength updated successfully',
      data: strengthData
    });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
