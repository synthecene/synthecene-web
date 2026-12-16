// Serves web/logo-preview over a unix socket (preview protocol): node serve.mjs <socket-path>
import { createServer } from 'node:http';
import { readFileSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const sock = process.argv[2];
if (!sock) { console.error('usage: node serve.mjs <socket-path>'); process.exit(1); }
rmSync(sock, { force: true });
const here = dirname(fileURLToPath(import.meta.url));
createServer((req, res) => {
  if (req.url === '/' || req.url === '/index.html') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(readFileSync(join(here, 'index.html')));
  } else { res.writeHead(404); res.end('not found'); }
}).listen(sock, () => console.log('listening on', sock));
