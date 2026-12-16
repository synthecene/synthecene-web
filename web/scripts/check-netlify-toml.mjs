// Static check of netlify.toml against the design: node scripts/check-netlify-toml.mjs
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseToml } from './lib/toml-lite.mjs';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'netlify.toml');
const t = parseToml(readFileSync(file, 'utf8'));
const problems = [];
const need = (ok, msg) => { if (!ok) problems.push(msg); };

need(t.build?.base === undefined, 'no [build] base: paths are repo-root relative');
need(t.build?.publish === 'web/dist/web/browser', 'publish must be web/dist/web/browser');
need(t.functions?.directory === 'netlify/functions', 'functions directory must be netlify/functions');
need(t.functions?.node_bundler === 'esbuild', 'node_bundler must be esbuild');
need(t.build?.environment?.NODE_VERSION === '22', 'NODE_VERSION must be 22');

const r = t.redirects ?? [];
for (const host of ['https://www.synthecene.ai/*', 'https://synthecene.com/*', 'https://www.synthecene.com/*']) {
  const x = r.find((e) => e.from === host);
  need(x && x.to === 'https://synthecene.ai/:splat' && x.status === 301 && x.force === true || (x && x.to === 'https://synthecene.ai/:splat' && x.status === 301 && String(x.force) === 'true'),
    `${host} must redirect to https://synthecene.ai/:splat with 301 and force = true`);
}
const last = r[r.length - 1];
need(last && last.from === '/*' && last.to === '/index.html' && last.status === 200, 'the SPA rewrite /* to /index.html (200) must be the last redirect');
need(r.filter((e) => e.from === '/*').length === 1, 'exactly one catch-all rewrite');

const all = (t.headers ?? []).find((h) => h.for === '/*')?.values ?? {};
const csp = all['Content-Security-Policy'] ?? '';
const directive = (name) => (csp.split(';').map((s) => s.trim()).find((s) => s.startsWith(name + ' ')) ?? '');
need(directive('script-src') === "script-src 'self'", "script-src must be exactly 'self' (no unsafe-inline)");
need(directive('style-src') === "style-src 'self' 'unsafe-inline'", "style-src must be 'self' 'unsafe-inline' (Angular Material injects styles)");
for (const d of ["default-src 'self'", "img-src 'self' data:", "font-src 'self'", "connect-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", 'upgrade-insecure-requests'])
  need(csp.split(';').map((s) => s.trim()).includes(d), `CSP is missing: ${d}`);
need(all['Strict-Transport-Security'] === 'max-age=31536000', 'HSTS must be max-age=31536000 only (no subdomains, no preload)');
need(all['X-Content-Type-Options'] === 'nosniff', 'X-Content-Type-Options must be nosniff');
need(all['Referrer-Policy'] === 'strict-origin-when-cross-origin', 'Referrer-Policy must be strict-origin-when-cross-origin');
need(all['Permissions-Policy'] === 'camera=(), microphone=(), geolocation=()', 'Permissions-Policy must switch camera, microphone and geolocation off');
need(!Object.keys(all).some((k) => k.toLowerCase().startsWith('access-control-')), 'no CORS headers');

if (problems.length) { console.error('netlify.toml check failed:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('netlify.toml check passed');
