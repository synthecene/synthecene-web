// Builds web/logo-preview/index.html from one evolve round folder: node build.mjs <round-dir>
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const dir = process.argv[2];
if (!dir) { console.error('usage: node build.mjs <round-dir>'); process.exit(1); }
const meta = JSON.parse(readFileSync(join(dir, 'meta.json'), 'utf8'));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const sized = (svg, px) => svg.replace(/width="128" height="128"/, `width="${px}" height="${px}"`);
const cards = meta.variants.map((v) => {
  const svg = readFileSync(join(dir, v.file), 'utf8');
  const lineage = v.parents.length ? `from ${v.parents.join(' + ')} by ${v.mutations.join(', ')}` : v.mutations.join(', ');
  return `<section class="card" id="v-${v.id}">
  <h2><span class="id">${v.id}</span> ${esc(v.name)}</h2>
  <div class="big">${sized(svg, 160)}</div>
  <div class="row light">${[16, 32, 64].map((p) => sized(svg, p)).join('')}</div>
  <div class="row dark">${[16, 32, 64].map((p) => sized(svg, p)).join('')}</div>
  <p>${esc(v.caption)}</p>
  <p class="lin">${esc(lineage)}</p>
</section>`;
}).join('\n');
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(meta.subject)}: round ${meta.round}</title>
<style>
body{margin:0;padding:24px;font:15px/1.4 Inter,system-ui,-apple-system,Roboto,sans-serif;color:#1f1f1f;background:#fff}
h1{font-size:20px;margin:0 0 4px}.sub{color:#595959;margin:0 0 20px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
.card{border:1px solid #d9d9d9;border-radius:12px;padding:14px}.card h2{font-size:15px;margin:0 0 8px}
.id{display:inline-block;min-width:22px;text-align:center;background:#1f1f1f;color:#fff;border-radius:6px;padding:0 6px;margin-right:6px}
.big{display:flex;justify-content:center;padding:8px 0}
.row{display:flex;align-items:center;justify-content:center;gap:18px;padding:10px;border-radius:8px;margin-top:6px}
.row.light{background:#fff;border:1px solid #eee}.row.dark{background:#2b2b2b}
.card p{margin:8px 0 0;color:#333}.card .lin{color:#595959;font-size:12px}
</style></head><body>
<h1>${esc(meta.subject)}: round ${meta.round}</h1>
<p class="sub">${meta.variants.length} variants. Each is shown large, then at 16, 32 and 64 px on white and on dark gray.</p>
<div class="grid">
${cards}
</div></body></html>
`;
writeFileSync(join(here, 'index.html'), page);
console.log(`wrote ${join(here, 'index.html')} (${meta.variants.length} variants)`);
