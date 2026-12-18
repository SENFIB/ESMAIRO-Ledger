// panel-smoke.test.mjs — functional smoke of the rebuilt admin panel inside jsdom:
// boots the real shell + modules, fakes the API, signs in, renders every view,
// switches tabs/language/theme, opens drawer/create modal, and fails on any
// page error. Skips cleanly when jsdom is not installed (CI stays green).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function loadJsdom() {
  const candidates = ['/tmp/panel-smoke/node_modules/jsdom', join(root, 'node_modules/jsdom')];
  for (const c of candidates) {
    try { return createRequire(join(c, 'x.js'))('jsdom'); } catch (e) {}
  }
  try { return createRequire(import.meta.url)('jsdom'); } catch (e) { return null; }
}
const jsdom = loadJsdom();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const intervals = [];
const origSI = globalThis.setInterval;
globalThis.setInterval = (...a) => { const id = origSI(...a); intervals.push(id); return id; };
const cleanup = () => { intervals.forEach((id) => clearInterval(id)); globalThis.setInterval = origSI; };

test('panel smoke: boot → login → all views render, zero page errors', { skip: jsdom ? false : 'jsdom not installed' }, async (t2) => {
  t2.after(() => cleanup());
  const { JSDOM, VirtualConsole } = jsdom;
  const html = readFileSync(join(root, 'public/admin4.html'), 'utf8');
  const pageErrors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => pageErrors.push('jsdomError: ' + (e && e.message)));
  vc.on('error', (...a) => pageErrors.push('console.error: ' + a.join(' ')));
  const dom = new JSDOM(html, {
    url: 'https://esmairo-admin-ledger.test/admin',
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: vc
  });
  const w = dom.window;
  // expose browser globals for the ES modules
  const define = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
  define('window', w);
  define('document', w.document);
  define('location', w.location);
  define('history', w.history);
  define('navigator', w.navigator);
  define('localStorage', w.localStorage);
  define('sessionStorage', w.sessionStorage);
  define('addEventListener', w.addEventListener.bind(w));
  define('removeEventListener', w.removeEventListener.bind(w));
  define('requestAnimationFrame', (f) => w.requestAnimationFrame(f));
  define('cancelAnimationFrame', (id) => w.cancelAnimationFrame(id));
  w.addEventListener('error', (e) => pageErrors.push('window.error: ' + (e && e.message)));
  process.on('unhandledRejection', (e) => pageErrors.push('unhandledRejection: ' + (e && e.message && e.message)));

  const NOW = Date.now();
  const fixture = {
    users: [
      { name: 'lic-active', exp: NOW + 30 * 864e5, created: NOW - 2 * 864e5, holder: 'Ali', contact: 'a@b.cc', note: '' },
      { name: 'lic-soon', exp: NOW + 3 * 864e5, created: NOW - 9 * 864e5, holder: '', contact: '', note: '' },
      { name: 'lic-unl', exp: Date.UTC(2099, 0, 1), created: NOW - 40 * 864e5, holder: '', contact: '', note: '' },
      { name: 'lic-exp', exp: NOW - 2 * 864e5, created: NOW - 60 * 864e5, susp: 1, holder: '', contact: '', note: '' }
    ],
    codes: [
      { code: 'ESM-AAAA-1111-BBBB', days: 30, used: { by: 'lic-active', at: NOW - 864e5 } },
      { code: 'ESM-CCCC-2222-DDDD', days: 90 }
    ],
    orders: [
      { id: 'o1', u: 'buyer@mail.test', months: 3, amount: 7990000, created: NOW - 3600e3, st: 'wait' }
    ]
  };
  const cfg = {
    brand: 'SmokeLedger', brandEn: '', brandAr: '', power: 'قدرت', powerEn: '', powerAr: '',
    contact: '', site: '', plans: '{"3":{"irt":265000,"usdt":7.99}}',
    buy: '1', pass: '0', emailOrdersEnabled: 1, usdtAutoEnabled: 1, trialMode: 0, trialDays: 3,
    maintenanceMode: 0, maintenanceMessage: '', expiringSoonDays: 7, sessionTtlHours: 12,
    maxLoginAttempts: 5, checkRateLimitPerMin: 60, updatedAt: NOW
  };
  const resp = (obj, status = 200) => ({ ok: status < 400, status, json: async () => obj });
  const fetchMock = async (url) => {
    const u = String(url);
    if (u.startsWith('/api/admin/users')) return resp({ users: fixture.users });
    if (u.startsWith('/api/admin/codes')) return resp({ codes: fixture.codes });
    if (u.startsWith('/api/admin/orders')) return resp({ orders: fixture.orders });
    if (u.startsWith('/api/admin/audit')) return resp({ ok: 1, items: [{ ts: NOW, a: 'gen', tg: 'x', o: 1, d: '' }], total: 1, page: 1, totalPages: 1 });
    if (u.startsWith('/api/admin/overview')) return resp({
      ok: 1,
      stats: { total: 4, active: 1, soon: 1, expired: 1, unl: 1, trial: 0, free: 1, codes: 2, codesUsed: 1, orders: 1, ordersPaid: 0, ordersPending: 1, checks24h: 5, sessions: 2 },
      expiring: [{ name: 'lic-soon', exp: NOW + 3 * 864e5 }],
      recent: [{ ts: NOW, a: 'gen', tg: 'lic-active', o: 1 }]
    });
    if (u.startsWith('/api/admin/setCfg')) return resp({ ok: 1, cfg: Object.assign({}, cfg, { brand: 'SmokeLedger' }) });
    if (u.startsWith('/api/config')) return resp(cfg);
    if (u.startsWith('/health')) return resp({ ok: true, service: 'ESMAIRO Ledger', version: 4 });
    if (u.startsWith('/api/admin/')) return resp({ ok: 1 });
    return resp({ ok: true });
  };
  define('fetch', fetchMock);

  // boot the panel exactly like the browser (classic scripts first, then module)
  await import('../public/js/i18n.js');
  await import('../public/js/api.js');
  await import('../public/js/app.js');
  await sleep(40);

  const $ = (s) => w.document.querySelector(s);
  const $$ = (s) => [...w.document.querySelectorAll(s)];

  // login screen visible, status chip filled
  assert.ok(!$('#vLogin').classList.contains('hide'), 'login visible before auth');
  assert.ok($('#loginTxt').textContent.length > 0, 'status chip has text');
  assert.equal(w.document.documentElement.dir, 'rtl', 'default fa = rtl');

  // sign in
  $('#keyIn').value = 'smoke-admin-key';
  $('#keyGo').click();
  await sleep(80);
  assert.ok(!$('#vMain').classList.contains('hide'), 'shell visible after login');
  assert.ok($('#vLogin').classList.contains('hide'), 'login hidden after login');
  assert.ok(JSON.parse(w.sessionStorage.getItem('esmairo_hub_admin_session')).key === 'smoke-admin-key', 'session key stored per spec');

  // overview: 8 KPI cards + dist rows + watchlist + recent
  assert.equal($$('#ovKpi .stat').length, 8, '8 KPI cards');
  assert.equal($$('#ovDist .dist-row').length, 4, 'plan distribution rows');
  assert.ok($$('#ovWatchList .dist-row').length >= 1, 'watchlist rows');
  assert.ok($$('#ovRecent .dist-row').length >= 1, 'recent rows');
  assert.ok($('#ovMaint').classList.contains('hide'), 'no maintenance banner when off');

  // licenses: stats strip + table rows + pagination text + export menu + select-all
  assert.equal($$('#stats .stat').length, 5, 'stats strip KPIs');
  const rows = () => $$('#uList tbody tr');
  assert.equal(rows().length, 4, 'table shows all users (page 1 of 10)');
  assert.ok($('#uList table.tbl'), 'rendered as .tbl table');
  assert.ok($('#uList thead #selAll'), 'select-all lives in the header');
  assert.ok($('#luPage').textContent.includes('/'), 'pageOf rendered');
  assert.ok($('#expMenu'), 'export menu present');
  assert.ok($$('#uList .badge').length >= 4, 'status badges rendered');

  // pagination: shrink to 10 → already; check page controls exist and next disabled at end
  assert.equal($('#luNext').disabled, true, 'next disabled on last page');
  $('#luSize').value = '25';
  $('#luSize').dispatchEvent(new w.Event('change'));
  await sleep(20);
  assert.equal(rows().length, 4, 'pageSize 25 still shows all');

  // drawer with full actions
  rows()[0].querySelector('button[data-dr]').click();
  await sleep(20);
  assert.ok(!$('#drawer').classList.contains('hide'), 'drawer opens');
  assert.equal($$('#drawer .acts button').length, 10, 'drawer has the full action set');
  $('#drawerBack').click();
  await sleep(10);
  assert.ok($('#drawer').classList.contains('hide'), 'drawer closes');

  // search filters rows
  $('#q').value = 'unl';
  $('#q').dispatchEvent(new w.Event('input'));
  await sleep(20);
  assert.equal(rows().length, 1, 'search narrows to one row');
  $('#q').value = '';
  $('#q').dispatchEvent(new w.Event('input'));
  await sleep(20);

  // orders view
  assert.ok($('#oList .code'), 'order card rendered');
  assert.ok($('#oStats .info'), 'order stats rendered');

  // codes view
  assert.equal($$('#cList .code').length, 2, 'both codes rendered');

  // audit view via tab
  $('.tabs button[data-tab="audit"]').click();
  await sleep(30);
  assert.ok(!$('#tAudit').classList.contains('hide'), 'audit tab shown');
  assert.ok($('#auTbl thead th'), 'audit table header');
  assert.equal($$('#auTbl tbody tr').length, 1, 'audit row rendered');
  assert.ok(w.location.hash.includes('audit'), 'hash route = #/audit');

  // settings via tab
  $('.tabs button[data-tab="set"]').click();
  await sleep(40);
  assert.ok(!$('#tSet').classList.contains('hide'), 'settings tab shown');
  assert.ok(w.location.hash.includes('settings'), 'hash route = #/settings');
  assert.equal($('#s_brand').value, 'SmokeLedger', 'brand filled');
  assert.ok($$('#priceGrid .field').length >= 1, 'price grid filled');
  assert.ok($$('#sessInfo span').length >= 1, 'sessions card filled');
  assert.ok($$('#srvInfo span').length >= 1, 'server info card filled');
  assert.equal($('#s_maint').checked, false, 'maintenance switch reflects cfg');
  // card order: Public first (set.maintT heading), Security before Sessions
  const heads = $$('#tSet h3').map((h) => h.getAttribute('data-t'));
  assert.equal(heads[0], 'set.maintT', 'first card = Public (maintenance)');
  assert.ok(heads.indexOf('set.sessionsT') > heads.indexOf('set.security'), 'Sessions after Security');
  assert.ok(heads.indexOf('set.serverT') > heads.indexOf('set.sessionsT'), 'Server Info after Sessions');

  // create modal + month presets
  $('.tabs button[data-tab="users"]').click();
  await sleep(20);
  $('#newLicBtn').click();
  await sleep(10);
  assert.ok(!$('#modalCreate').classList.contains('hide'), 'create modal opens');
  assert.ok($('#gMonths'), 'month presets select present');
  $('#gMonths').value = '6';
  $('#gMonths').dispatchEvent(new w.Event('change'));
  assert.equal($('#gDays').value, '180', 'month preset maps to days');
  $('#mcClose').click();

  // language switch (en → ltr) and back
  const enBtn = $$('.topbar .lang-sw button').find((b) => b.dataset.lang === 'en');
  enBtn.click();
  await sleep(30);
  assert.equal(w.document.documentElement.dir, 'ltr', 'en = ltr');
  assert.ok(w.document.title.includes('SmokeLedger'), 'title uses brand');
  const faBtn = $$('.topbar .lang-sw button').find((b) => b.dataset.lang === 'fa');
  faBtn.click();
  await sleep(30);
  assert.equal(w.document.documentElement.dir, 'rtl', 'back to fa = rtl');

  // theme toggle
  const before = w.document.documentElement.dataset.theme;
  $('#thm').click();
  await sleep(10);
  assert.notEqual(w.document.documentElement.dataset.theme, before, 'theme toggles');
  assert.equal(w.localStorage.getItem('esmairo_hub_admin_theme'), w.document.documentElement.dataset.theme, 'theme key per spec');
  $('#thm').click();

  // logout clears the session
  $('#out').click();
  await sleep(20);
  assert.ok(!$('#vLogin').classList.contains('hide'), 'back to login after logout');
  assert.equal(w.sessionStorage.getItem('esmairo_hub_admin_session'), null, 'session cleared');

  // zero page errors
  assert.deepEqual(pageErrors, [], 'no page/console errors during the whole run');
  cleanup();
  w.close();
});
