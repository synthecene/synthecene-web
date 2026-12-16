// Serves web/logo-preview/index.html at / and files under web/public at /public/ over a unix socket
// (preview protocol): node serve.mjs <socket-path>
import { createServer } from 'node:http';
import { readFileSync, rmSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const sock = process.argv[2];
if (!sock) { console.error('usage: node serve.mjs <socket-path>'); process.exit(1); }
rmSync(sock, { force: true });
const here = dirname(fileURLToPath(import.meta.url));
const pub = resolve(here, '..', 'public');
const types = { '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.html': 'text/html; charset=utf-8' };
createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/' || url === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(readFileSync(join(here, 'index.html')));
  }
  if (url.startsWith('/public/')) {
    const f = resolve(pub, '.' + url.slice('/public'.length));
    if ((f === pub || f.startsWith(pub + sep)) && existsSync(f) && statSync(f).isFile()) {
      res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
      return res.end(readFileSync(f));
    }
  }
  res.writeHead(404); res.end('not found');
}).listen(sock, () => console.log('listening on', sock));
