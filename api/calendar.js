import fs from 'fs';
import path from 'path';
import { setCorsAndNoCache } from '../lib/constants.js';

export default async function handler(req, res) {
  setCorsAndNoCache(res, 'GET, OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const p = path.join(process.cwd(), 'data', 'academic-calendar.json');
    if (fs.existsSync(p)) {
      const json = JSON.parse(fs.readFileSync(p, 'utf-8'));
      return res.status(200).json({
        events: Array.isArray(json.events) ? json.events : [],
        source: 'academic-calendar.json'
      });
    }
  } catch {}

  return res.status(200).json({ events: [], source: 'empty' });
}
