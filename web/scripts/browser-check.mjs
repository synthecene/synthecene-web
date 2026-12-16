// Headless-browser check of the built site: node scripts/browser-check.mjs (run `npm run build` first).
import { chromium } from 'playwright-core';
import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { get as httpGet } from 'node:http';
import { startServer } from './serve-dist.mjs';

function findChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = join(homedir(), '.cache', 'ms-playwright');
  for (const d of existsSync(base) ? readdirSync(base).sort().reverse() : []) {
    if (!d.startsWith('chromium_headless_shell')) continue;
    for (const sub of readdirSync(join(base, d))) { const p = join(base, d, sub, 'chrome-headless-shell'); if (existsSync(p)) return p; }
  }
  throw new Error('No headless Chromium found. Set CHROME_PATH or run: npx playwright install chromium');
}

const server = await startServer(0);
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ executablePath: findChrome(), args: ['--no-sandbox'] });
const problems = [];
const need = (ok, msg) => { if (!ok) problems.push(msg); };
const messages = [];
const foreign = new Set();
const open = async (size = { width: 1280, height: 800 }) => {
  const ctx = await browser.newContext({ viewport: size });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') messages.push(`${m.type()}: ${m.text()}`); });
  page.on('request', (r) => { const u = new URL(r.url()); if (!u.href.startsWith('data:') && u.origin !== origin) foreign.add(u.origin); });
  page.on('pageerror', (e) => messages.push('pageerror: ' + e.message));
  return page;
};

const routes = [['/', 'Synthecene'], ['/about', 'About'], ['/products', 'Products'], ['/contact', 'Contact']];
let page = await open();
for (const [path, h1] of routes) {
  const res = await page.goto(origin + path);
  need(res.status() === 200, `${path} did not load directly (status ${res.status()})`);
  need((await page.locator('main h1').first().innerText()) === h1, `${path}: expected h1 "${h1}"`);
  const titles = await page.title();
  need(titles.includes('Synthecene'), `${path}: title "${titles}" has no site name`);
}
// not-found
await page.goto(origin + '/no/such/page');
need((await page.locator('main h1').innerText()) === 'Page not found', 'unknown route should show the not-found view');
need((await page.locator('meta[name=robots]').getAttribute('content')) === 'noindex', 'not-found must be noindex');
// home is centered
await page.goto(origin + '/');
const box = await page.locator('main h1').boundingBox();
need(Math.abs(box.x + box.width / 2 - 640) < 3, 'home heading is not horizontally centered');
need(box.y > 300 && box.y < 520, `home heading is not vertically centered (y=${Math.round(box.y)})`);
// navigation: current item is bold and marked
await page.goto(origin + '/products');
const cur = page.locator('nav a[aria-current="page"]');
need((await cur.count()) === 1 && (await cur.innerText()) === 'Products', 'Products must be the current nav item on /products');
need(Number(await cur.evaluate((e) => getComputedStyle(e).fontWeight)) >= 600, 'current nav item must be bold');
// focus moves to the h1 after a route change
await page.click('nav a[href="/about"]');
await page.waitForTimeout(150);
need(await page.evaluate(() => document.activeElement?.tagName === 'H1'), 'focus should move to the h1 after navigation');
// Products says Coming soon and keeps the waitlist form; try it against the stub
await page.goto(origin + '/products');
need((await page.locator('main').innerText()).includes('Coming soon'), 'Products should say Coming soon');
await page.getByLabel('Email').fill('not-an-email');
await page.getByRole('button', { name: 'Join the waitlist' }).click();
await page.waitForTimeout(200);
need((await page.locator('input[type=email]').getAttribute('aria-invalid')) === 'true', 'invalid email must set aria-invalid');
need(Boolean(await page.locator('input[type=email]').getAttribute('aria-describedby')), 'invalid email must be linked to its message with aria-describedby');
await page.getByLabel('Email').fill('Jane@Example.com');
await page.getByRole('button', { name: 'Join the waitlist' }).click();
await page.getByText('Thanks, you are on the list.').waitFor({ timeout: 3000 }).catch(() => problems.push('success message did not appear'));
// 320 px reflow
await page.close();
page = await open({ width: 320, height: 640 });
for (const [path] of routes) {
  await page.goto(origin + path);
  const w = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  need(w[0] <= w[1], `${path}: horizontal scroll at 320 px (${w[0]} > ${w[1]})`);
}
await page.goto(origin + '/');
for (const name of ['About', 'Products', 'Contact']) {
  const b = await page.locator('nav').getByRole('link', { name }).boundingBox();
  need(b && b.x >= 0 && b.x + b.width <= 320, `nav link ${name} is not fully visible at 320 px`);
}
// response headers
const head = await (await fetch(origin + '/')).headers;
need(/script-src 'self'/.test(head.get('content-security-policy') ?? ''), 'CSP header missing on the served site');
// Host redirects: fetch() cannot set Host, so use node:http. Each alias must 301 to https://synthecene.ai, keeping the path.
const getWithHost = (host, path) => new Promise((ok, fail) => {
  const req = httpGet({ host: '127.0.0.1', port: server.address().port, path, headers: { host } }, (res) => { res.resume(); ok(res); });
  req.on('error', fail);
});
for (const host of ['www.synthecene.ai', 'synthecene.com', 'www.synthecene.com']) {
  const res = await getWithHost(host, '/about').catch((e) => ({ statusCode: 0, headers: {}, error: String(e) }));
  need(res.statusCode === 301 && res.headers.location === 'https://synthecene.ai/about',
    `${host} must 301 to https://synthecene.ai/about, got ${res.statusCode} ${res.headers.location ?? res.error ?? ''}`);
}
const primary = await getWithHost('synthecene.ai', '/about').catch(() => ({ statusCode: 0 }));
need(primary.statusCode === 200, 'synthecene.ai must serve the app, got ' + primary.statusCode);
await browser.close(); server.close();
need(foreign.size === 0, 'requests to other origins: ' + [...foreign].join(', '));
const csp = messages.filter((m) => /Content Security Policy|Refused to/i.test(m));
need(csp.length === 0, 'CSP violations: ' + csp.join(' | '));
need(messages.length === 0, 'console errors or warnings: ' + messages.join(' | '));
if (problems.length) { console.error('browser check failed:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log('browser check passed');
