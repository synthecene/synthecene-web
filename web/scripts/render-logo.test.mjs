// Unit test of the logo render script: every file exists at the right pixel size, and two runs give identical bytes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'render-logo.mjs');
const run = () => { const out = mkdtempSync(join(tmpdir(), 'logo-')); execFileSync('node', [script], { env: { ...process.env, OUT_DIR: out }, stdio: 'pipe', timeout: 120000 }); return out; };
const size = (f) => { const b = readFileSync(f); assert.equal(b.readUInt32BE(12), 0x49484452, 'IHDR'); return [b.readUInt32BE(16), b.readUInt32BE(20), b[25]]; };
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
