import { supabase, isSupabaseConfigured } from '../supabase.js';
import {
  SCHOOL_DEFAULTS,
  isAuthenticated,
  setCorsAndNoCache,
  parseBody,
  getOrSeedProfileRecord,
  upsertProfileValues,
  readLocalSchoolData,
  writeLocalSchoolData
} from '../constants.js';

const DEFAULT_MESSAGE = {
  title: 'Principal’s Message',
  teluguTitle: 'ప్రిన్సిపాల్ సందేశం',
  text: 'Welcome to Tgmsshankarapatnam (Telangana Model School & Junior College, Shankarapatnam). Our institution is dedicated to nurturing young minds with high-quality English medium education, modern scientific inquiry, and strong ethical values. With modern laboratories, digital classrooms, and 100% free education provided by the Government of Telangana, we empower every student to achieve excellence.',
  teluguText: 'శంకరపట్నం తెలంగాణ మోడల్ స్కూల్ & జూనియర్ కళాశాలకు స్వాగతం. నాణ్యమైన ఆంగ్ల మాధ్యమ విద్య, నైతిక విలువలు, శాస్త్రీయ దృక్పథాన్ని పెంపొందించడమే మా లక్ష్యం. అత్యాధునిక ప్రయోగశాలలు, డిజిటల్ తరగతులు మరియు రాష్ట్ర ప్రభుత్వ 100% ఉచిత విద్యా సదుపాయాలతో విద్యార్థులను భావి భారత పౌరులుగా తీర్చిదిద్దుతున్నాము.',
  importantTitle: `${SCHOOL_DEFAULTS.principalDesignation} · ${SCHOOL_DEFAULTS.principalName}`,
  importantText: 'Admissions for Classes VI to XII are conducted through the state CGG entrance portal. Textbooks, uniforms, and mid-day meals are 100% free.',
  image: '',
  imageAlt: 'Principal address and parent-teacher meeting',
  imageCaption: `${SCHOOL_DEFAULTS.principalName}, ${SCHOOL_DEFAULTS.principalDesignation} addressing parents and students.`,
  links: [
    { label: 'TG Model Schools Portal', url: 'https://telanganams.cgg.gov.in/TGMSWEB20/#/' },
    { label: 'Academic Calendar 2026–27', url: '#calendar' }
  ]
};

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, PUT, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });

  if (req.method === 'GET') {
    if (isSupabaseConfigured()) {
      try {
        const { data: dbMsg } = await supabase
          .from('principal_messages')
          .select('*')
          .eq('is_active', true)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (dbMsg) {
          return res.status(200).json({
            data: {
              title: dbMsg.title || DEFAULT_MESSAGE.title,
              teluguTitle: dbMsg.telugu_title || DEFAULT_MESSAGE.teluguTitle,
              text: dbMsg.message || DEFAULT_MESSAGE.text,
              teluguText: dbMsg.telugu_message || DEFAULT_MESSAGE.teluguText,
              importantTitle: dbMsg.important_title || DEFAULT_MESSAGE.importantTitle,
              importantText: dbMsg.important_text || DEFAULT_MESSAGE.importantText,
              image: dbMsg.image_url || DEFAULT_MESSAGE.image,
              imageAlt: dbMsg.image_alt || dbMsg.image_caption || DEFAULT_MESSAGE.imageAlt,
              imageCaption: dbMsg.image_caption || DEFAULT_MESSAGE.imageCaption,
              links: Array.isArray(dbMsg.links) ? dbMsg.links : DEFAULT_MESSAGE.links
            }
          });
        }

        const profileRec = await getOrSeedProfileRecord(supabase);
        if (profileRec && profileRec.values) {
          let val = profileRec.values;
          if (typeof val === 'string') {
            try { val = JSON.parse(val); } catch {}
          }
          if (val.principalPress) {
            return res.status(200).json({ data: Object.assign({}, DEFAULT_MESSAGE, val.principalPress) });
          }
        }
      } catch (err) {
        console.warn('Principal message fetch error:', err.message);
      }
    }

    const local = readLocalSchoolData();
    if (local?.principalPress) {
      return res.status(200).json({ data: Object.assign({}, DEFAULT_MESSAGE, local.principalPress) });
    }
    return res.status(200).json({ data: DEFAULT_MESSAGE });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    const payload = {
      title: (body.title || 'Principal’s Message').trim(),
      teluguTitle: (body.teluguTitle || '').trim(),
      text: (body.text || '').trim(),
      teluguText: (body.teluguText || '').trim(),
      importantTitle: (body.importantTitle || 'Principal Important Message').trim(),
      importantText: (body.importantText || '').trim(),
      image: (body.image || '').trim(),
      imageAlt: (body.imageAlt || '').trim(),
      imageCaption: (body.imageCaption || '').trim(),
      links: Array.isArray(body.links)
        ? body.links
            .filter(l => l && l.label && l.url)
            .map(l => ({ label: String(l.label).trim().slice(0, 120), url: String(l.url).trim().slice(0, 500) }))
        : []
    };

    if (isSupabaseConfigured()) {
      try {
        // Save the profile copy first: it is what the public site reads.
        const profileRecord = await getOrSeedProfileRecord(supabase);
        let values = profileRecord?.values || {};
        if (typeof values === 'string') {
          try { values = JSON.parse(values); } catch {}
        }
        values.principalPress = payload;
        const up = await upsertProfileValues(supabase, values, profileRecord?.revision || 1);
        if (up.error) throw up.error;

        const ins = await supabase.from('principal_messages').insert([{
          title: payload.title,
          telugu_title: payload.teluguTitle,
          message: payload.text,
          telugu_message: payload.teluguText,
          important_title: payload.importantTitle,
          important_text: payload.importantText,
          image_url: payload.image,
          image_alt: payload.imageAlt,
          image_caption: payload.imageCaption,
          links: payload.links,
          is_active: true
        }]).select('id').single();
        if (ins.error) throw ins.error;
        // Only retire older messages once the new one is stored.
        await supabase.from('principal_messages').update({ is_active: false }).eq('is_active', true).neq('id', ins.data.id);
      } catch (err) {
        console.warn('Principal message Supabase update error:', err.message);
        return res.status(500).json({ error: 'Could not save the principal message: ' + err.message });
      }
    }

    writeLocalSchoolData({ principalPress: payload });
    return res.status(200).json({ success: true, data: payload });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
