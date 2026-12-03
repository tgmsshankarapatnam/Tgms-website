import { supabase, isSupabaseConfigured } from '../lib/supabase.js';
import { setCorsAndNoCache, parseBody } from '../lib/constants.js';

function makeRefNumber() {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `TGMS-SHK-${year}-${suffix}`;
}

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'POST, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = parseBody(req);
  const studentName = String(body.studentName || '').trim();
  const fatherName = String(body.fatherName || '').trim();
  const phone = String(body.phone || '').trim();
  const targetClass = String(body.targetClass || '').trim();

  if (!studentName || !fatherName || !/^\d{10}$/.test(phone) || !targetClass) {
    return res.status(400).json({
      error: 'Student name, parent name, 10-digit mobile number, and target class are required.'
    });
  }

  if (!body.consent) {
    return res.status(400).json({ error: 'Consent is required to submit an inquiry.' });
  }

  const refNumber = makeRefNumber();

  if (isSupabaseConfigured()) {
    try {
      const { data, error } = await supabase
        .from('admission_inquiries')
        .insert([{
          request_id: body.requestId ? String(body.requestId).slice(0, 64) : null,
          reference_number: refNumber,
          student_name: studentName.slice(0, 150),
          dob: String(body.dob || '').trim().slice(0, 30) || null,
          gender: String(body.gender || '').trim().slice(0, 30) || null,
          target_class: targetClass.slice(0, 80),
          caste_category: String(body.casteCategory || '').trim().slice(0, 40) || null,
          father_name: fatherName.slice(0, 150),
          mother_name: String(body.motherName || '').trim().slice(0, 150) || null,
          phone,
          email: String(body.email || '').trim().slice(0, 150) || null,
          previous_school: String(body.previousSchool || '').trim().slice(0, 200) || null,
          address: String(body.address || '').trim().slice(0, 600) || null,
          consent_given: true,
          status: 'new'
        }])
        .select('reference_number')
        .single();

      if (error) {
        if (error.code === '23505' && body.requestId) {
          const existing = await supabase
            .from('admission_inquiries')
            .select('reference_number')
            .eq('request_id', String(body.requestId).slice(0, 64))
            .maybeSingle();
          if (existing?.data?.reference_number) {
            return res.status(200).json({
              ok: true,
              appNumber: existing.data.reference_number
            });
          }
        }
        throw error;
      }

      return res.status(201).json({
        ok: true,
        appNumber: data?.reference_number || refNumber,
        message: 'Admission inquiry recorded successfully.'
      });
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Could not record inquiry' });
    }
  }

  return res.status(200).json({
    ok: true,
    appNumber: refNumber,
    message: 'Admission inquiry recorded (offline preview).'
  });
}
