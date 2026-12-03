// dev-server.js — Local development server for Tgmsshankarapatnam
// Serves static files and executes Vercel Serverless Functions in api/

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env variables
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  envContent.split(/\r?\n/).forEach(line => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith('#')) {
      const idx = trimmed.indexOf('=');
      if (idx > -1) {
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim();
        process.env[key] = val;
      }
    }
  });
}

const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.pdf': 'application/pdf',
  '.jfif': 'image/jpeg'
};

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host}`);
  let pathname = reqUrl.pathname;

  // Enhance res with helper methods (compatible with Vercel serverless functions)
  res.status = function(code) {
    res.statusCode = code;
    return res;
  };
  res.json = function(data) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(data));
    return res;
  };

  // Enhance req with query
  req.query = Object.fromEntries(reqUrl.searchParams.entries());

  // Handle API routes
  if (pathname.startsWith('/api/')) {
    let bodyData = '';
    let tooLarge = false;
    req.on('data', chunk => {
      if (tooLarge) return;
      bodyData += chunk;
      if (bodyData.length > 15 * 1024 * 1024) {
        tooLarge = true;
        res.status(413).json({ error: 'Payload too large' });
      }
    });
    req.on('end', async () => {
      if (tooLarge) return;
      if (bodyData) {
        try {
          req.body = JSON.parse(bodyData);
        } catch {
          req.body = bodyData;
        }
      } else {
        req.body = {};
      }

      // Resolve API handler file
      let apiRel = pathname.replace(/^\/api\//, '');
      if (apiRel.endsWith('/')) apiRel = apiRel.slice(0, -1);
      let apiFile = path.join(__dirname, 'api', apiRel + '.js');

      // Support Vercel dynamic route: api/admin/[route].js
      if (!fs.existsSync(apiFile) && apiRel.startsWith('admin/')) {
        const dynamicFile = path.join(__dirname, 'api', 'admin', '[route].js');
        if (fs.existsSync(dynamicFile)) {
          apiFile = dynamicFile;
          req.query.route = apiRel.replace(/^admin\//, '');
        }
      }

      if (!fs.existsSync(apiFile)) {
        res.status(404).json({ error: `API route not found: ${pathname}` });
        return;
      }

      try {
        const module = await import(pathToFileURL(apiFile).href + `?t=${Date.now()}`);
        const handler = module.default;
        if (typeof handler === 'function') {
          await handler(req, res);
        } else {
          res.status(500).json({ error: 'Handler function not exported' });
        }
      } catch (err) {
        console.error('API Error:', err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
      }
    });
    return;
  }

  // Handle Static Routes & Aliases
  if (pathname === '/admin') {
    res.writeHead(301, { 'Location': '/admin/' });
    res.end();
    return;
  }
  if (pathname === '/admin/') {
    pathname = '/admin/index.html';
  } else if (pathname === '/css/admin.css') {
    pathname = '/admin/css/admin.css';
  } else if (pathname === '/') {
    pathname = '/index.html';
  }

  // Never serve secrets (.env), server source, or anything outside the project root.
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad request');
    return;
  }
  const BLOCKED = /(^|\/)\.|^\/(lib|api|node_modules|scratch|graphify-out)\/|^\/(dev-server\.js|package(-lock)?\.json|supabase_schema\.sql|vercel\.json|README\.md)$/i;
  let filePath = path.resolve(__dirname, '.' + pathname);
  if (!filePath.startsWith(__dirname) || BLOCKED.test(pathname)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  // Fallback to index.html for client routes, but 404 for missing assets
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    if (path.extname(pathname)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    filePath = path.join(__dirname, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500);
      res.end('Error loading file');
    } else {
      res.writeHead(200, {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache, no-store, must-revalidate'
      });
      res.end(content);
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n======================================================`);
  console.log(`Tgmsshankarapatnam Website & Admin Portal is running!`);
  console.log(`🔗 Website:      http://localhost:${PORT}/`);
  console.log(`🔐 Admin Portal: http://localhost:${PORT}/admin`);
  console.log(`======================================================\n`);
});

