import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const webDeployDir = path.join(rootDir, 'web-deploy');

const args = process.argv.slice(2);
let port = 4173;
let host = '127.0.0.1';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port' && args[i + 1]) port = Number(args[i + 1]);
  if (args[i] === '--host' && args[i + 1]) host = args[i + 1];
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const ASSET_EXT_RE = /\.(?:js|mjs|css|map|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|wasm|json|webmanifest|txt|xml)$/i;

function serveFile(res, filePath, statusCode = 200) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  const rawUrl = req.url || '/';
  const urlObj = new URL(rawUrl, `http://${host}:${port}`);
  let pathname;
  try {
    pathname = decodeURIComponent(urlObj.pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  // Exact Netlify trailing-slash redirects for sub-apps
  if (pathname === '/artelectrics' || pathname === '/artphysics') {
    const location = `${pathname}/${urlObj.search}`;
    res.writeHead(301, { Location: location });
    res.end();
    return;
  }

  const relPath = pathname.replace(/^\/+/, '');
  const resolved = path.resolve(webDeployDir, relPath);
  if (!resolved.startsWith(webDeployDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
    serveFile(res, resolved);
    return;
  }

  const dirIndex = path.join(resolved, 'index.html');
  if (fs.existsSync(dirIndex) && fs.statSync(dirIndex).isFile()) {
    serveFile(res, dirIndex);
    return;
  }

  if (ASSET_EXT_RE.test(pathname)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end(`Not Found: ${pathname}`);
    return;
  }

  // SPA fallback matching netlify.toml
  if (pathname.startsWith('/artelectrics/')) {
    const fallback = path.join(webDeployDir, 'artelectrics', 'index.html');
    if (fs.existsSync(fallback)) {
      serveFile(res, fallback);
      return;
    }
  } else if (pathname.startsWith('/artphysics/')) {
    const fallback = path.join(webDeployDir, 'artphysics', 'index.html');
    if (fs.existsSync(fallback)) {
      serveFile(res, fallback);
      return;
    }
  }

  const rootIndex = path.join(webDeployDir, 'index.html');
  if (fs.existsSync(rootIndex)) {
    serveFile(res, rootIndex);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('web-deploy/index.html not found. Run npm run build first.');
});

server.listen(port, host, () => {
  console.log(`ArtemiStudio preview server listening on http://localhost:${port}`);
});
