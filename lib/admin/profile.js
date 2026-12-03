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

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, PUT, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (!isSupabaseConfigured()) return res.status(503).json({ error: 'Database not configured' });

  if (req.method === 'GET') {
    const data = await getOrSeedProfileRecord(supabase);
    let rawVal = data?.values || {};
    if (typeof rawVal === 'string') {
      try { rawVal = JSON.parse(rawVal); } catch {}
    }
    const local = readLocalSchoolData() || {};
    const val = { ...local, ...rawVal };

    val.name = val.settings?.schoolTitle || val.name || SCHOOL_DEFAULTS.fullName;
    val.teluguName = val.settings?.teluguTitle || val.teluguName || SCHOOL_DEFAULTS.teluguName;
    val.udise = val.udiseCode || val.udise || SCHOOL_DEFAULTS.udiseCode;
    val.collegeCode = val.collegeCode || SCHOOL_DEFAULTS.collegeCode;
    val.principal = (val.principal && typeof val.principal === 'object' ? val.principal.name : val.principal) || SCHOOL_DEFAULTS.principalName;
    val.principalQualification = (val.principal && typeof val.principal === 'object' ? val.principal.qualification : val.principalQualification) || SCHOOL_DEFAULTS.principalQualification;
    val.email = (val.principal && typeof val.principal === 'object' ? val.principal.email : val.email) || SCHOOL_DEFAULTS.email;
    val.phone = (val.principal && typeof val.principal === 'object' ? val.principal.phone : val.phone) || SCHOOL_DEFAULTS.phone;
    val.address = val.address || SCHOOL_DEFAULTS.address;
    val.pinCode = val.pinCode || SCHOOL_DEFAULTS.pinCode;
    val.principalPhoto = val.principalPhoto || (val.staffPhotos && val.staffPhotos[val.principal]) || local.principalPhoto || '';
    val.campusPhotoUrl = val.campusPhotoUrl || local.campusPhotoUrl || '';
    val.showAdmissionSeats = val.showAdmissionSeats !== false;
    val.welcomeTitle = val.settings?.welcomeTitle || local.settings?.welcomeTitle || 'Tgmsshankarapatnam';
    val.welcomeDescription = val.settings?.welcomeDescription || local.settings?.welcomeDescription || '';
    val.youtubeUrl = val.settings?.youtubeUrl || local.settings?.youtubeUrl || '';

    return res.status(200).json({ data: { ...(data || {}), values: val } });
  }

  if (req.method === 'PUT') {
    const body = parseBody(req);
    const existing = await getOrSeedProfileRecord(supabase);
    let currentValues = existing?.values || {};
    if (typeof currentValues === 'string') {
      try { currentValues = JSON.parse(currentValues); } catch {}
    }

    const mergedValues = { ...currentValues, ...body };
    delete mergedValues.alumni;

    mergedValues.settings = mergedValues.settings || {};
    if (body.name) {
      mergedValues.name = body.name;
      mergedValues.settings.schoolTitle = body.name;
    }
    if (body.teluguName) {
      mergedValues.teluguName = body.teluguName;
      mergedValues.settings.teluguTitle = body.teluguName;
    }
    if (body.welcomeTitle !== undefined) mergedValues.settings.welcomeTitle = body.welcomeTitle;
    if (body.welcomeDescription !== undefined) mergedValues.settings.welcomeDescription = body.welcomeDescription;
    if (body.youtubeUrl !== undefined) mergedValues.settings.youtubeUrl = body.youtubeUrl;

    if (body.udise) {
      mergedValues.udise = body.udise;
      mergedValues.udiseCode = body.udise;
    }
    if (body.collegeCode) mergedValues.collegeCode = body.collegeCode;

    mergedValues.principal = typeof mergedValues.principal === 'object' && mergedValues.principal
      ? mergedValues.principal
      : { name: String(mergedValues.principal || SCHOOL_DEFAULTS.principalName) };

    if (body.principal) mergedValues.principal.name = body.principal;
    if (body.principalQualification) mergedValues.principal.qualification = body.principalQualification;
    if (body.email) mergedValues.principal.email = body.email;
    if (body.phone) mergedValues.principal.phone = body.phone;

    if (body.address) {
      mergedValues.address = body.address + (body.pinCode && !body.address.includes(body.pinCode) ? ' – ' + body.pinCode : '');
    }
    if (body.pinCode) mergedValues.pinCode = body.pinCode;

    if (body.principalPhoto !== undefined) {
      mergedValues.principalPhoto = body.principalPhoto;
      if (mergedValues.principal?.name) {
        mergedValues.staffPhotos = mergedValues.staffPhotos || {};
        mergedValues.staffPhotos[mergedValues.principal.name] = body.principalPhoto;
      }
    }
    if (body.campusPhotoUrl !== undefined) mergedValues.campusPhotoUrl = body.campusPhotoUrl;
    if (body.showAdmissionSeats !== undefined) mergedValues.showAdmissionSeats = Boolean(body.showAdmissionSeats);

    const { data, error } = await upsertProfileValues(supabase, mergedValues, existing?.revision || 0);
    if (error) return res.status(500).json({ error: error.message });

    writeLocalSchoolData(local => ({
      ...local,
      settings: mergedValues.settings,
      principal: mergedValues.principal,
      principalPhoto: mergedValues.principalPhoto || local.principalPhoto,
      campusPhotoUrl: mergedValues.campusPhotoUrl || local.campusPhotoUrl,
      showAdmissionSeats: mergedValues.showAdmissionSeats,
      address: mergedValues.address,
      udiseCode: mergedValues.udiseCode,
      collegeCode: mergedValues.collegeCode
    }));

    return res.status(200).json({ data });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
