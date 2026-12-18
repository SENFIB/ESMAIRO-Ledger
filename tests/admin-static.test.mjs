// admin-static.test.mjs — static checks for the admin panel (per spec: no innerHTML,
// no foreign product names, EN/FA/AR translation-key completeness, JS syntax).
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// normalize: Windows runners check files out with CRLF
const nl = (src) => src.replace(/\r\n/g, '\n');
const html = nl(readFileSync(join(root, 'public/admin4.html'), 'utf8'));
const apiJs = nl(readFileSync(join(root, 'public/js/api.js'), 'utf8'));
const require = createRequire(import.meta.url);
const I18N = require(join(root, 'public/js/i18n.js'));

let failed = 0;
const ok = (cond, msg) => { if (cond) console.log('  ✓ ' + msg); else { failed++; console.log('  ✗ ' + msg); } };

console.log('[1] no innerHTML / outerHTML / document.write');
ok(!/\.innerHTML\s*=/.test(html) && !/\.outerHTML\s*=/.test(html) && !/document\.write\s*\(/.test(html),
   'admin4.html has no innerHTML/outerHTML/document.write assignments');
ok(!/\.innerHTML\s*=/.test(apiJs), 'api.js has no innerHTML');

console.log('[2] no foreign product names (Excel/Word/PowerPoint/Access/Google/…)');
const banned = /\b(excel|word|powerpoint|access|outlook|onenote|onedrive|google|wps|libreoffice|photoshop|dropbox|notion|slack)\b/i;
// scan markup + scripts only; CSS properties like word-break are not product names
const htmlNoStyle = html.replace(/<style>[\s\S]*?<\/style>/g, '');
for (const [name, src] of [['admin4.html', htmlNoStyle], ['js/api.js', apiJs]]) {
  const m = src.match(banned);
  ok(!m, name + ' free of banned names' + (m ? ' (found: ' + m[0] + ')' : ''));
}

console.log('[3] EN/FA/AR translation-key completeness');
const langs = Object.keys(I18N);
ok(langs.includes('fa') && langs.includes('en') && langs.includes('ar'), 'languages: ' + langs.join(', '));
const sets = Object.fromEntries(langs.map(l => [l, Object.keys(I18N[l]).sort()]));
const fa = sets.fa;
for (const l of ['en', 'ar']) {
  const missing = fa.filter(k => !sets[l].includes(k));
  const extra = sets[l].filter(k => !fa.includes(k));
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
// literal translate calls inside the inline script: L('key')
const scriptSrc = (html.match(/<script>\n([\s\S]*?)\n<\/script>/) || [])[1] || '';
for (const m of scriptSrc.matchAll(/\bL\('([\w.]+)'/g)) used.add(m[1]);
const unknown = [...used].filter(k => !/^(err\.|st_)$/.test(k) && !(k in I18N.fa));
ok(unknown.length === 0, `${used.size} used keys all present in fa` + (unknown.length ? ' — unknown: ' + unknown.join(',') : ''));
// dynamic key families that L() builds by concatenation
const dyn = ['st_active', 'st_soon', 'st_expired', 'st_unl',
  'err.taken', 'err.bad_username', 'err.short_pass', 'err.nf', 'err.net',
  'err.unauthorized', 'err.server', 'err.done', 'err.rate'];
const dynMissing = dyn.filter(k => !(k in I18N.fa));
ok(dynMissing.length === 0, 'dynamic key families present' + (dynMissing.length ? ' — missing: ' + dynMissing.join(',') : ''));
// also check they exist in en/ar (equality already guarantees it, belt & braces)

console.log('[5] JS syntax (node --check)');
function check(src, label) {
  const tmp = join(tmpdir(), 'admin-static-check-' + process.pid + '.js');
  writeFileSync(tmp, src);
  const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
  rmSync(tmp, { force: true });
  ok(r.status === 0, label + (r.status === 0 ? '' : ' — ' + (r.stderr || '').split('\n')[0]));
}
ok(scriptSrc.length > 1000, 'inline script extracted (' + scriptSrc.length + ' chars)');
check(scriptSrc, 'inline admin script parses');
check(apiJs, 'js/api.js parses');
check(nl(readFileSync(join(root, 'public/js/i18n.js'), 'utf8')), 'js/i18n.js parses');

console.log('[6] no console output of secrets');
ok(!/console\.(log|debug|info|warn|error)\s*\(/.test(scriptSrc) && !/console\.(log|debug|info|warn|error)\s*\(/.test(apiJs),
   'no console.* calls in admin scripts (key never logged)');

console.log('[7] no external CDN/resources (spec: vanilla, self-hosted, no CDN)');
const extRes = [];
for (const m of html.matchAll(/<link[^>]+href="(https?:\/\/[^"]+)"/g)) extRes.push(m[0]);
for (const m of html.matchAll(/<script[^>]+src="(https?:\/\/[^"]+)"/g)) extRes.push(m[0]);
ok(extRes.length === 0, 'no external <link>/<script> resources' + (extRes.length ? ' — found: ' + extRes.join(' | ') : ''));
const styleBlocks = [...html.matchAll(/<style>[\s\S]*?<\/style>/g)].map(m => m[0]).join('\n');
const cssExt = styleBlocks.match(/url\(\s*['"]?https?:/g) || [];
ok(cssExt.length === 0, 'no external url() in inline CSS' + (cssExt.length ? ' — ' + cssExt.join(',') : ''));
ok(existsSync(join(root, 'public/fonts/vazirmatn/Vazirmatn-font-face.css')), 'self-hosted Vazirmatn font css present');
ok(existsSync(join(root, 'public/fonts/vazirmatn/fonts/webfonts/Vazirmatn-Regular.woff2')), 'self-hosted Vazirmatn woff2 files present');

console.log(failed === 0 ? '\nADMIN STATIC: ALL PASS' : `\nADMIN STATIC: ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
