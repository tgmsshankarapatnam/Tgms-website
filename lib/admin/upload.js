import fs from 'fs';
import path from 'path';
import { supabase, isSupabaseConfigured } from '../supabase.js';
import { isAuthenticated, parseBody } from '../constants.js';

const ALLOWED_TYPES = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf'
};
const MAX_BYTES = 10 * 1024 * 1024;

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb'
    }
  }
};

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (!isAuthenticated(req)) return res.status(401).json({ error: 'Unauthorized' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const body = parseBody(req);
  const { data, name } = body;
  const folder = String(body.folder || 'general').toLowerCase().replace(/[^a-z0-9_-]/g, '') || 'general';

  if (!data || typeof data !== 'string') {
    return res.status(400).json({ error: 'No image data provided' });
  }

  // Parse Data URL: data:image/jpeg;base64,...
  const match = data.match(/^data:([a-zA-Z0-9]+\/[a-zA-Z0-9-.+]+);base64,(.+)$/);
  let contentType = 'image/jpeg';
  let base64Data = data;

  if (match) {
    contentType = match[1];
    base64Data = match[2];
  }

  contentType = contentType.toLowerCase();
  if (!ALLOWED_TYPES[contentType]) {
    return res.status(415).json({ error: 'Only JPG, PNG, WEBP, GIF images or PDF files can be uploaded.' });
  }

  const buffer = Buffer.from(base64Data, 'base64');
  if (!buffer.length || buffer.length > MAX_BYTES) {
    return res.status(413).json({ error: 'File is empty or larger than 10MB.' });
  }

  // Sanitize filename; the extension always follows the verified content type.
  const rawName = String(name || 'upload').toLowerCase().replace(/[^a-z0-9._-]/g, '-');
  const ext = ALLOWED_TYPES[contentType];
  const baseName = path.basename(rawName, path.extname(rawName)).replace(/\.+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'upload';
  const fileName = `${Date.now()}-${baseName}${ext}`;
  const storagePath = `${folder}/${fileName}`;

  // 1. Try Supabase Storage
  if (isSupabaseConfigured()) {
    try {
      // Ensure bucket exists
      const { data: buckets } = await supabase.storage.listBuckets();
      const hasBucket = buckets && buckets.some(b => b.name === 'school-media');
      if (!hasBucket) {
        await supabase.storage.createBucket('school-media', { public: true });
      }

      const { data: uploadResult, error: uploadError } = await supabase.storage
        .from('school-media')
        .upload(storagePath, buffer, {
          contentType: contentType,
          upsert: true
        });

      if (!uploadError && uploadResult) {
        const { data: urlData } = supabase.storage
          .from('school-media')
          .getPublicUrl(storagePath);

        if (urlData && urlData.publicUrl) {
          return res.status(200).json({
            success: true,
            url: urlData.publicUrl,
            storage: 'supabase',
            name: fileName
          });
        }
      } else if (uploadError) {
        console.warn('Supabase storage upload error:', uploadError.message);
      }
    } catch (e) {
      console.warn('Supabase storage exception:', e.message);
    }
  }

  // 2. Local Fallback (filesystem)
  try {
    const uploadDir = path.join(process.cwd(), 'images', 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    const localFilePath = path.join(uploadDir, fileName);
    fs.writeFileSync(localFilePath, buffer);

    return res.status(200).json({
      success: true,
      url: `/images/uploads/${fileName}`,
      storage: 'local',
      name: fileName
    });
  } catch (fsErr) {
    console.error('Local file save error:', fsErr);
    // 3. Fallback to data URL if file system fails
    return res.status(200).json({
      success: true,
      url: data,
      storage: 'inline',
      name: fileName
    });
  }
}

