// Unit test of the logo render script: every file exists at the right pixel size, and two runs give identical bytes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'render-logo.mjs');
const run = () => { const out = mkdtempSync(join(tmpdir(), 'logo-')); execFileSync('node', [script], { env: { ...process.env, OUT_DIR: out }, stdio: 'pipe', timeout: 120000 }); return out; };
const size = (f) => { const b = readFileSync(f); assert.equal(b.readUInt32BE(12), 0x49484452, 'IHDR'); return [b.readUInt32BE(16), b.readUInt32BE(20), b[25]]; };
const TITLE_WIDTH = 478; // measured once with Inter 600 at 84 px
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');

test('renders every asset at the right size, with an alpha channel for the transparent ones, deterministically', () => {
  const a = run(), b = run();
  const expected = { 'logo/synthecene-logo.png': [1024, 1024], 'logo/synthecene-logo-full.png': [2048, 2048], 'favicon-32.png': [32, 32], 'icon-16.png': [16, 16],
    'icon-48.png': [48, 48], 'icon-64.png': [64, 64], 'icon-192.png': [192, 192], 'icon-512.png': [512, 512], 'apple-touch-icon.png': [180, 180], 'social-card.png': [1200, 630] };
  for (const [f, [w, h]] of Object.entries(expected)) {
    const [pw, ph, colorType] = size(join(a, f));
    assert.deepEqual([pw, ph], [w, h], f);
    if (f !== 'apple-touch-icon.png' && f !== 'social-card.png') assert.equal(colorType, 6, `${f} should be RGBA`);
    assert.equal(sha(join(a, f)), sha(join(b, f)), `${f} differs between runs`);
  }
  const ico = readFileSync(join(a, 'favicon.ico'));
  assert.equal(ico.readUInt16LE(4), 3, 'ico holds 16, 32 and 48');
  assert.equal(sha(join(a, 'favicon.ico')), sha(join(b, 'favicon.ico')));
});

// Decodes an 8-bit, non-interlaced RGB or RGBA PNG to { w, h, at(x, y) -> [r, g, b, a] }.
function decode(file) {
  const b = readFileSync(file);
  const w = b.readUInt32BE(16), h = b.readUInt32BE(20), type = b[25], bpp = type === 6 ? 4 : 3;
  assert.equal(b[24], 8, 'bit depth'); assert.ok(type === 6 || type === 2, 'colour type'); assert.equal(b[28], 0, 'not interlaced');
  const idat = []; for (let o = 8; o < b.length;) { const len = b.readUInt32BE(o), kind = b.toString('latin1', o + 4, o + 8); if (kind === 'IDAT') idat.push(b.subarray(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, px = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? px[y * stride + i - bpp] : 0, up = y ? px[(y - 1) * stride + i] : 0, c = i >= bpp && y ? px[(y - 1) * stride + i - bpp] : 0;
      const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c);
      const pred = f === 0 ? 0 : f === 1 ? a : f === 2 ? up : f === 3 ? (a + up) >> 1 : (pa <= pb && pa <= pc ? a : pb <= pc ? up : c);
      px[y * stride + i] = (line[i] + pred) & 255;
    }
  }
  return { w, h, at: (x, y) => { const o = y * stride + x * bpp; return [px[o], px[o + 1], px[o + 2], bpp === 4 ? px[o + 3] : 255]; } };
}
const count = (img, x0, y0, x1, y1, pred) => { let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (pred(img.at(x, y))) n++; return n; };

test('the pixels are right: transparent corners and a drawn logo on the icons, opaque white behind the card and the touch icon', () => {
  const out = run();
  for (const f of ['logo/synthecene-logo.png', 'icon-64.png', 'icon-192.png', 'icon-512.png']) {
    const img = decode(join(out, f));
    assert.equal(img.at(0, 0)[3], 0, `${f}: top-left corner is transparent`);
    assert.equal(img.at(img.w - 1, img.h - 1)[3], 0, `${f}: bottom-right corner is transparent`);
    const opaque = count(img, 0, 0, img.w, img.h, (p) => p[3] > 200);
    assert.ok(opaque > img.w * img.h * 0.1, `${f}: the logo covers a fair part of the icon (${opaque} opaque pixels)`);
  }
  const touch = decode(join(out, 'apple-touch-icon.png'));
  assert.deepEqual(touch.at(0, 0), [255, 255, 255, 255], 'touch icon corner is opaque white');
  assert.ok(count(touch, 0, 0, 180, 180, (p) => p[0] < 200) > 500, 'touch icon holds the logo');
  const card = decode(join(out, 'social-card.png'));
  assert.deepEqual(card.at(0, 0), [255, 255, 255, 255], 'card corner is opaque white');
  assert.ok(count(card, 150, 105, 570, 525, (p) => p[0] < 200) > 5000, 'card holds the logo');
  // The title is drawn in Inter 600 at 84 px, so its ink spans a known width whatever fonts the machine has.
  let x0 = 1200, x1 = 0;
  for (let y = 250; y < 330; y++) for (let x = 580; x < 1200; x++) if (card.at(x, y)[0] < 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; }
  const width = x1 - x0 + 1;
  assert.ok(Math.abs(width - TITLE_WIDTH) <= 6, `title ink is ${width} px wide, Inter gives ${TITLE_WIDTH}`);
});
