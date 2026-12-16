// Serves the built site the way Netlify would: node scripts/serve-dist.mjs [port]
// Applies the headers and the host redirects and SPA rewrite from netlify.toml; /.netlify/functions/waitlist is a stub.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseToml } from './lib/toml-lite.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const dist = resolve(here, '..', 'dist', 'web', 'browser');
const toml = parseToml(readFileSync(join(here, '..', '..', 'netlify.toml'), 'utf8'));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };
const globToRe = (g) => new RegExp('^' + g.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');

export function startServer(port = 0) {
  if (!existsSync(join(dist, 'index.html'))) throw new Error('No build found at ' + dist + '. Run `npm run build` first.');
  const server = createServer((req, res) => {
    const host = (req.headers.host || '').split(':')[0];
    let url;
    try { url = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400); return res.end(); }
    for (const r of toml.redirects ?? []) {
      const m = /^https:\/\/([^/]+)\/\*$/.exec(r.from);
      if (m && m[1] === host) { res.writeHead(r.status, { location: r.to.replace(':splat', url.slice(1)) }); return res.end(); }
    }
    const headers = {};
    for (const h of toml.headers ?? []) if (globToRe(h.for).test(url)) Object.assign(headers, h.values);
    if (url === '/.netlify/functions/waitlist') {
      res.writeHead(req.method === 'POST' ? 200 : 405, { ...headers, 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ok: req.method === 'POST' }));
    }
    let file = resolve(dist, '.' + url);
    if (!(file === dist || file.startsWith(dist + sep))) { res.writeHead(403); return res.end(); }
    let status = 200;
    if (!existsSync(file) || statSync(file).isDirectory()) { file = join(dist, 'index.html'); }
    res.writeHead(status, { ...headers, 'content-type': types[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  // A string starting with / is a unix socket path (preview protocol); a number is a TCP port.
  return new Promise((ok) => (typeof port === 'string' ? server.listen(port, () => ok(server)) : server.listen(port, '127.0.0.1', () => ok(server))));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = process.argv[2] || '8888';
  const s = await startServer(arg.startsWith('/') ? arg : Number(arg));
  console.log('serving', dist, 'on', typeof s.address() === 'string' ? s.address() : 'http://127.0.0.1:' + s.address().port);
}
