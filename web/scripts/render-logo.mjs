// Renders the logo assets from the operator's source image with the headless Chromium that Playwright installs.
//   node web/scripts/render-logo.mjs [source.jpeg]
// Reads design/synthecene-logo-31.jpeg, makes the background transparent (flood fill from the edges, soft edge
// unmixing), and writes the transparent logo, the icon sizes, favicon.ico and a social card into web/public/.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname } from 'node:path';
import { homedir, tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '..', '..');
const source = process.argv[2] ?? join(repo, 'design', 'synthecene-logo-31.jpeg');
const outDir = process.env.OUT_DIR ?? join(repo, 'web', 'public');

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = join(homedir(), '.cache', 'ms-playwright');
  for (const d of existsSync(base) ? readdirSync(base).sort().reverse() : []) {
    if (!d.startsWith('chromium_headless_shell')) continue;
    for (const sub of readdirSync(join(base, d))) {
      const p = join(base, d, sub, 'chrome-headless-shell');
      if (existsSync(p)) return p;
    }
  }
  throw new Error('No headless Chromium found. Set CHROME_PATH or run: npx playwright install chromium');
}

const page = `<!doctype html><meta charset="utf-8"><body><textarea id="out"></textarea><script>
const SRC = "data:image/jpeg;base64,${readFileSync(source).toString('base64')}";
const img = new Image();
img.onload = () => { try { run(); } catch (e) { document.getElementById('out').textContent = 'ERROR ' + e.stack; } };
// The social card's text is drawn with Inter, loaded from the repository's own font files, so the result does not depend on
// which fonts the machine has. The image (and so the drawing) only starts once both weights are ready.
const FONTS = ${JSON.stringify([400, 600].map((w) => [w, readFileSync(join(repo, 'web', 'public', 'fonts', `inter-latin-${w}-normal.woff2`)).toString('base64')]))};
Promise.all(FONTS.map(([w, b64]) => new FontFace('Inter', 'url(data:font/woff2;base64,' + b64 + ')', { weight: String(w) }).load()))
  .then((faces) => { faces.forEach((f) => document.fonts.add(f)); img.src = SRC; })
  .catch((e) => { document.getElementById('out').textContent = 'ERROR font ' + e; });
function run() {
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0);
  const id = x.getImageData(0, 0, W, H), d = id.data;
  const isBg = (i) => { const r = d[i], g = d[i+1], b = d[i+2]; return Math.min(r, g, b) >= 215 && Math.max(r, g, b) - Math.min(r, g, b) <= 30; };
  const bg = new Uint8Array(W * H), stack = [];
  const push = (px, py) => { if (px < 0 || py < 0 || px >= W || py >= H) return; const k = py * W + px; if (bg[k] || !isBg(k * 4)) return; bg[k] = 1; stack.push(k); };
  for (let i = 0; i < W; i++) { push(i, 0); push(i, H - 1); }
  for (let j = 0; j < H; j++) { push(0, j); push(W - 1, j); }
  while (stack.length) { const k = stack.pop(), px = k % W, py = (k / W) | 0; push(px+1, py); push(px-1, py); push(px, py+1); push(px, py-1); }
  // soft edge: pixels within 2 px of the background are partly background; unmix them against a typical background colour
  const BG = [244, 246, 249], out = new Uint8ClampedArray(d.length), near = new Uint8Array(W * H);
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) { const k = py * W + px; if (bg[k]) continue;
    for (let dy = -2; dy <= 2 && !near[k]; dy++) for (let dx = -2; dx <= 2; dx++) { const qx = px + dx, qy = py + dy; if (qx >= 0 && qy >= 0 && qx < W && qy < H && bg[qy * W + qx]) { near[k] = 1; break; } } }
  for (let k = 0; k < W * H; k++) { const i = k * 4;
    if (bg[k]) { out[i] = out[i+1] = out[i+2] = 0; out[i+3] = 0; continue; }
    let a = 1, r = d[i], g = d[i+1], b = d[i+2];
    if (near[k]) { const m = Math.min(r, g, b); a = Math.min(1, Math.max(0.05, (BG[0] - m) / (BG[0] - 70)));
      r = Math.min(255, Math.max(0, (r - (1 - a) * BG[0]) / a)); g = Math.min(255, Math.max(0, (g - (1 - a) * BG[1]) / a)); b = Math.min(255, Math.max(0, (b - (1 - a) * BG[2]) / a)); }
    out[i] = r; out[i+1] = g; out[i+2] = b; out[i+3] = Math.round(a * 255); }
  const full = document.createElement('canvas'); full.width = W; full.height = H;
  full.getContext('2d').putImageData(new ImageData(out, W, H), 0, 0);
  // bounding box of what is left, then a square with 5% padding
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) if (out[(py * W + px) * 4 + 3] > 8) { if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
  const side = Math.round(Math.max(x1 - x0 + 1, y1 - y0 + 1) * 1.1), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const tight = (px, bgFill) => { const t = document.createElement('canvas'); t.width = t.height = px; const g = t.getContext('2d');
    if (bgFill) { g.fillStyle = bgFill; g.fillRect(0, 0, px, px); }
    let src = full, sx = cx - side / 2, sy = cy - side / 2, sw = side;
    // halve step by step for a clean downscale
    let cur = document.createElement('canvas'); cur.width = cur.height = side; cur.getContext('2d').drawImage(full, sx, sy, sw, sw, 0, 0, side, side);
    while (cur.width / 2 >= px) { const n = document.createElement('canvas'); n.width = n.height = Math.round(cur.width / 2); const ng = n.getContext('2d'); ng.imageSmoothingQuality = 'high'; ng.drawImage(cur, 0, 0, n.width, n.height); cur = n; }
    g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, px, px); return t; };
  const res = { 'logo-full.png': full.toDataURL('image/png'), 'logo.png': tight(1024).toDataURL('image/png') };
  for (const s of [16, 32, 48, 64, 192, 512]) res['icon-' + s + '.png'] = tight(s).toDataURL('image/png');
  res['apple-touch-icon.png'] = tight(180, '#ffffff').toDataURL('image/png');
  const card = document.createElement('canvas'); card.width = 1200; card.height = 630; const cg = card.getContext('2d');
  cg.fillStyle = '#ffffff'; cg.fillRect(0, 0, 1200, 630); cg.drawImage(tight(420), 150, 105, 420, 420);
  cg.fillStyle = '#1f1f1f'; cg.font = '600 84px Inter, system-ui, -apple-system, Roboto, sans-serif'; cg.textBaseline = 'middle'; cg.fillText('Synthecene', 600, 290);
  cg.fillStyle = '#595959'; cg.font = '400 34px Inter, system-ui, -apple-system, Roboto, sans-serif'; cg.fillText('AI accelerating good for the planet', 604, 378);
  res['social-card.png'] = card.toDataURL('image/png');
  document.getElementById('out').textContent = JSON.stringify(res);
}
</script>`;

const work = mkdtempSync(join(tmpdir(), 'render-logo-'));
const html = join(work, 'page.html');
writeFileSync(html, page);
const dom = execFileSync(findChrome(), ['--no-sandbox', '--disable-gpu', '--virtual-time-budget=60000', '--dump-dom', 'file://' + html], { maxBuffer: 512 * 1024 * 1024 }).toString();
const m = dom.match(/<textarea id="out">([\s\S]*?)<\/textarea>/);
if (!m || !m[1].trim().startsWith('{')) throw new Error('render failed: ' + (m ? m[1].slice(0, 400) : 'no output'));
const files = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
const png = (name) => Buffer.from(files[name].split(',')[1], 'base64');
mkdirSync(join(outDir, 'logo'), { recursive: true });
const put = { 'logo-full.png': 'logo/synthecene-logo-full.png', 'logo.png': 'logo/synthecene-logo.png', 'icon-16.png': 'icon-16.png', 'icon-32.png': 'favicon-32.png', 'icon-48.png': 'icon-48.png', 'icon-64.png': 'icon-64.png', 'icon-192.png': 'icon-192.png', 'icon-512.png': 'icon-512.png', 'apple-touch-icon.png': 'apple-touch-icon.png', 'social-card.png': 'social-card.png' };
for (const [k, v] of Object.entries(put)) writeFileSync(join(outDir, v), png(k));
// favicon.ico with 16, 32 and 48 px PNG entries
const sizes = [16, 32, 48], imgs = sizes.map((s) => png(`icon-${s}.png`));
const head = Buffer.alloc(6); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = 6 + 16 * sizes.length; const dir = [];
sizes.forEach((s, i) => { const e = Buffer.alloc(16); e[0] = s; e[1] = s; e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(imgs[i].length, 8); e.writeUInt32LE(off, 12); off += imgs[i].length; dir.push(e); });
writeFileSync(join(outDir, 'favicon.ico'), Buffer.concat([head, ...dir, ...imgs]));
console.log('wrote', Object.values(put).length + 1, 'files to', outDir);
