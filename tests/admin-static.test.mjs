// admin-static.test.mjs — static checks for the rebuilt modular admin panel (spec §8):
// shell has no inline script/CSP-safe, no innerHTML, no foreign product names,
// EN/FA/AR translation-key completeness across shell + modules, JS syntax, no console,
// no external CDN resources, session key only in sessionStorage.
import { readFileSync, writeFileSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nl = (src) => src.replace(/\r\n/g, '\n');
const html = nl(readFileSync(join(root, 'public/admin4.html'), 'utf8'));
const require = createRequire(import.meta.url);
const I18N = require(join(root, 'public/js/i18n.js'));

const jsDir = join(root, 'public/js');
const jsFiles = [
  'api.js', 'i18n.js', 'app.js', 'utils.js', 'ui.js', 'icons.js'
].map((f) => join(jsDir, f));
const viewsDir = join(jsDir, 'views');
const viewFiles = readdirSync(viewsDir).filter((f) => f.endsWith('.js')).map((f) => join(viewsDir, f));
const allJs = [...jsFiles, ...viewFiles];
const srcOf = {};
for (const f of allJs) srcOf[f] = nl(readFileSync(f, 'utf8'));

let failed = 0;
const ok = (cond, msg) => { if (cond) console.log('  ✓ ' + msg); else { failed++; console.log('  ✗ ' + msg); } };

console.log('[1] no innerHTML / outerHTML / document.write');
for (const [name, src] of [['admin4.html', html], ...allJs.map((f) => [f.replace(root + '/', ''), srcOf[f]])]) {
  const m = src.match(/\.innerHTML\s*=|\.outerHTML\s*=|document\.write\s*\(/);
  ok(!m, name + ' free of innerHTML/outerHTML/document.write' + (m ? ' (found: ' + m[0] + ')' : ''));
}

console.log('[2] no foreign product names (Excel/Word/PowerPoint/Access/Google/…)');
const banned = /\b(excel|word|powerpoint|access|outlook|onenote|onedrive|google|wps|libreoffice|photoshop|dropbox|notion|slack)\b/i;
const htmlNoStyle = html.replace(/<style>[\s\S]*?<\/style>/g, '');
for (const [name, src] of [['admin4.html', htmlNoStyle], ['js/api.js', srcOf[join(jsDir, 'api.js')]]]) {
  const m = src.match(banned);
  ok(!m, name + ' free of banned names' + (m ? ' (found: ' + m[0] + ')' : ''));
}

console.log('[3] EN/FA/AR translation-key completeness');
const langs = Object.keys(I18N);
ok(langs.includes('fa') && langs.includes('en') && langs.includes('ar'), 'languages: ' + langs.join(', '));
const sets = Object.fromEntries(langs.map((l) => [l, Object.keys(I18N[l]).sort()]));
const fa = sets.fa;
for (const l of ['en', 'ar']) {
  const missing = fa.filter((k) => !sets[l].includes(k));
  const extra = sets[l].filter((k) => !fa.includes(k));
  ok(missing.length === 0 && extra.length === 0,
     `${l} key set identical to fa (${fa.length} keys)` +
     (missing.length ? ' — missing: ' + missing.join(',') : '') +
     (extra.length ? ' — extra: ' + extra.join(',') : ''));
}

console.log('[4] every used key exists in the dictionary');
const used = new Set();
for (const re of [/data-t="([\w.]+)"/g, /data-t-ph="([\w.]+)"/g, /data-t-title="([\w.]+)"/g]) {
  for (const m of html.matchAll(re)) used.add(m[1]);
}
for (const f of allJs) {
  const src = srcOf[f];
  for (const re of [/data-t="([\w.]+)"/g, /data-t-ph="([\w.]+)"/g, /data-t-title="([\w.]+)"/g]) {
    for (const m of src.matchAll(re)) used.add(m[1]);
  }
  // L('key') / t('key') literals
  for (const m of src.matchAll(/\b[LT]\(\s*'([\w.]+)'/g)) used.add(m[1]);
  // kpi label/note literals: l: 'k.all' / n: 'n.all'
  for (const m of src.matchAll(/\b(?:l|n|lk|nk):\s*'([\w.]+)'/g)) used.add(m[1]);
  // AMAP values from utils
  if (f.endsWith('utils.js')) {
    const am = src.match(/export const AMAP = \{([\s\S]*?)\};/);
    if (am) for (const m of am[1].matchAll(/'([\w.]+)'/g)) used.add(m[1]);
  }
}
const unknown = [...used].filter((k) => !/^(err\.|st_)$/.test(k) && !(k in I18N.fa));
ok(unknown.length === 0, `${used.size} used keys all present in fa` + (unknown.length ? ' — unknown: ' + unknown.join(',') : ''));
// dynamic key families that L() builds by concatenation
const dyn = ['st_active', 'st_soon', 'st_expired', 'st_unl',
  'err.taken', 'err.bad_username', 'err.short_pass', 'err.nf', 'err.net',
  'err.unauthorized', 'err.server', 'err.done', 'err.rate',
  'font0', 'font1', 'font2', 'font3'];
const dynMissing = dyn.filter((k) => !(k in I18N.fa));
ok(dynMissing.length === 0, 'dynamic key families present' + (dynMissing.length ? ' — missing: ' + dynMissing.join(',') : ''));

console.log('[5] JS syntax (node --check) per module');
function check(src, label) {
  const tmp = join(tmpdir(), 'admin-static-check-' + process.pid + '-' + Math.random().toString(36).slice(2) + '.mjs');
  writeFileSync(tmp, src);
  const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
  rmSync(tmp, { force: true });
  ok(r.status === 0, label + (r.status === 0 ? '' : ' — ' + (r.stderr || '').split('\n').filter(Boolean)[0]));
}
for (const f of allJs) check(srcOf[f], f.replace(root + '/', '') + ' parses');

console.log('[6] no console output of secrets');
let consoleHits = [];
for (const f of allJs) {
  const m = srcOf[f].match(/console\.(log|debug|info|warn|error)\s*\(/);
  if (m) consoleHits.push(f.replace(root + '/', '') + ':' + m[0]);
}
ok(consoleHits.length === 0, 'no console.* calls in panel scripts (key never logged)' + (consoleHits.length ? ' — ' + consoleHits.join(', ') : ''));

console.log('[7] no external CDN/resources (spec: vanilla, self-hosted, no CDN)');
const extRes = [];
for (const m of html.matchAll(/<link[^>]+href="(https?:\/\/[^"]+)"/g)) extRes.push(m[0]);
for (const m of html.matchAll(/<script[^>]+src="(https?:\/\/[^"]+)"/g)) extRes.push(m[0]);
ok(extRes.length === 0, 'no external <link>/<script> resources' + (extRes.length ? ' — found: ' + extRes.join(' | ') : ''));
const styleFiles = [join(root, 'public/admin4.css')];
for (const f of styleFiles) {
  const css = nl(readFileSync(f, 'utf8'));
  const cssExt = css.match(/url\(\s*['"]?https?:/g) || [];
  ok(cssExt.length === 0, 'no external url() in admin4.css' + (cssExt.length ? ' — ' + cssExt.join(',') : ''));
}
ok(existsSync(join(root, 'public/fonts/vazirmatn/Vazirmatn-font-face.css')), 'self-hosted Vazirmatn font css present');
ok(existsSync(join(root, 'public/fonts/estedad/Estedad-Regular.woff2')), 'self-hosted Estedad font files present');

console.log('[8] shell & security structure (spec §4/§6/§7)');
ok(html.includes('<meta http-equiv="Content-Security-Policy" content="script-src \'self\'">'), 'CSP meta: script-src \'self\'');
ok(html.includes('<meta name="theme-color" content="#070d19">'), 'theme-color meta kept');
ok(html.includes('rel="manifest" href="/admin-app.json"'), 'manifest link kept');
const scriptTags = [...html.matchAll(/<script[^>]*>/g)].map((m) => m[0]);
ok(scriptTags.length === 3 && scriptTags.every((t) => t.includes('src=')), 'no inline <script> in shell (i18n + api + module app)');
ok(html.includes('<script type="module" src="/js/app.js"></script>'), 'module entry /js/app.js');
for (const v of ['login.js', 'overview.js', 'licenses.js', 'audit.js', 'settings.js', 'codes.js', 'orders.js']) {
  ok(existsSync(join(viewsDir, v)), 'view present: views/' + v);
}
const utilsSrc = srcOf[join(jsDir, 'utils.js')];
ok(utilsSrc.includes('sessionStorage.setItem(K.session'), 'session saved via sessionStorage');
ok(!utilsSrc.includes('localStorage.setItem(K.session'), 'session NEVER in localStorage');
ok(utilsSrc.includes("esmairo_hub_admin_session"), 'session key name per spec (esmairo_hub_admin_session)');
ok(html.includes('esmairo-admin') || html.includes('admin-app.json'), 'admin entry intact');

console.log('[9] every class used in shell/JS has CSS coverage (no unstyled components)');
{
  const css = nl(readFileSync(join(root, 'public/admin4.css'), 'utf8'));
  const cssClasses = new Set([...css.matchAll(/\.([a-zA-Z][a-zA-Z0-9_-]*)/g)].map((m) => m[1]));
  const used = new Set();
  const collect = (src) => {
    for (const m of src.matchAll(/class="([^"]+)"/g)) m[1].split(/\s+/).forEach((c) => c && used.add(c));
    for (const m of src.matchAll(/class:\s*'([^']+)'/g)) m[1].split(/\s+/).forEach((c) => c && used.add(c));
    for (const m of src.matchAll(/class:\s*"([^"]+)"/g)) m[1].split(/\s+/).forEach((c) => c && used.add(c));
  };
  collect(html);
  for (const f of allJs) collect(srcOf[f]);
  const missing = [...used].filter((c) => !c.startsWith('i-') && !cssClasses.has(c)).sort();
  ok(missing.length === 0, 'all used classes styled' + (missing.length ? ' (missing: ' + missing.join(', ') + ')' : ' (' + used.size + ' classes)'));
}

console.log(failed === 0 ? '\nADMIN STATIC: ALL PASS' : `\nADMIN STATIC: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
