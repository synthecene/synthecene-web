// Repository rules the design asks for: no innerHTML, bypassSecurityTrust* or [innerHTML] bindings in the app source.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const banned = [/innerHTML/, /outerHTML/, /bypassSecurityTrust/, /\[href\]\s*=/, /\[src\]\s*=/, /document\.write/];
const bad = [];
const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); statSync(p).isDirectory() ? walk(p) : /\.(ts|html)$/.test(n) && !/\.spec\.ts$/.test(n) && check(p); } };
const check = (p) => { const s = readFileSync(p, 'utf8'); for (const re of banned) if (re.test(s)) bad.push(`${p}: ${re}`); };
walk(root);
if (bad.length) { console.error('lint rules failed:\n- ' + bad.join('\n- ')); process.exit(1); }
console.log('lint rules passed');
