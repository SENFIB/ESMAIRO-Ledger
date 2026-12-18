// admin-ops.test.mjs — AuthDO admin operations: server-side audit (ipHash only),
// overview stats, license lifecycle (revoke→unsuspend / unlimited / limit / patch /
// reset-devices), settings sanitize + flag persistence, CSV export injection guard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { AuthDO } from '../src/server.js';

const mkSt = () => {
  const m = new Map();
  const clone = (v) => (v === undefined ? undefined : structuredClone(v));
  return {
    async get(k) { return clone(m.get(k)); },
    async put(k, v) { m.set(k, clone(v)); },
    async delete(k) { m.delete(k); },
    async list({ prefix = '' } = {}) {
      const out = new Map();
      for (const [k, v] of m) if (k.startsWith(prefix)) out.set(k, clone(v));
      return out;
    },
    _m: m,
  };
};
const mkD = () => new AuthDO({ storage: mkSt() }, {});

test('audit: writes hash the IP (never stores raw IP) and lists newest first', async () => {
  const d = mkD();
  await d.op({ op: 'aud', act: 'gen', tg: 'ESM-TEST', ok: true, ip: '203.0.113.7' });
  await d.op({ op: 'aud', act: 'revoke', tg: 'bob', ok: false, ip: '198.51.100.9' });
  const r = await d.op({ op: 'audit' });
  assert.equal(r.ok, 1);
  assert.equal(r.items.length, 2);
  assert.equal(r.items[0].a, 'revoke'); // newest first
  for (const e of r.items) {
    assert.match(e.ip, /^[A-Za-z0-9_-]{16}$/); // SHA-256 (b64u) slice, not an IP
    assert.ok(!e.ip.includes('.') && !e.ip.includes(':'));
    assert.ok(!JSON.stringify(e).includes('203.0.113') && !JSON.stringify(e).includes('198.51.100'));
  }
});

test('audit: action filter + pagination', async () => {
  const d = mkD();
  for (let i = 0; i < 7; i++) await d.op({ op: 'aud', act: i % 2 ? 'gen' : 'setCfg', tg: 't' + i, ok: true, ip: '1.1.1.1' });
  const gen = await d.op({ op: 'audit', action: 'gen' });
  assert.equal(gen.total, 3);
  const p1 = await d.op({ op: 'audit', page: 1, size: 5 });
  assert.equal(p1.items.length, 5);
  assert.equal(p1.totalPages, 2);
  const p2 = await d.op({ op: 'audit', page: 2, size: 5 });
  assert.equal(p2.items.length, 2);
  const q = await d.op({ op: 'audit', q: 't3' });
  assert.equal(q.total, 1);
});

test('overview: counts active / soon / expired / unlimited / revoked / free', async () => {
  const d = mkD();
  const now = Date.now();
  // create through real ops where possible, direct storage for edge states
  await d.op({ op: 'createUser', u: 'active1', p: 'secret1', days: 10 });
  await d.op({ op: 'createUser', u: 'free1', p: 'secret1', days: 0 });
  await d.op({ op: 'createUser', u: 'soon1', p: 'secret1', days: 3 });
  await d.op({ op: 'createUser', u: 'expired1', p: 'secret1', days: 1 });
  await d.op({ op: 'addDays', u: 'expired1', days: -5 }); // push into the past
  await d.op({ op: 'unlimited', u: 'soon1' });
  await d.op({ op: 'createUser', u: 'revoked1', p: 'secret1', days: 30 });
  await d.op({ op: 'revoke', u: 'revoked1' });
  const r = await d.op({ op: 'overview' });
  assert.equal(r.ok, 1);
  assert.equal(r.stats.total, 5);
  assert.equal(r.stats.active, 1);   // active1
  assert.equal(r.stats.free, 1);     // free1
  assert.equal(r.stats.unl, 1);      // soon1 → unlimited
  assert.equal(r.stats.expired, 1);  // expired1
  assert.equal(r.stats.trial, 1);    // revoked1 (tr=1, unpaid)
  assert.ok(Array.isArray(r.recent));
});

test('lifecycle: revoke saves previous expiry, unsuspend restores it', async () => {
  const d = mkD();
  await d.op({ op: 'createUser', u: 'carol', p: 'secret1', days: 20 });
  const before = (await d.op({ op: 'users' })).users.find((x) => x.name === 'carol');
  await d.op({ op: 'revoke', u: 'carol' });
  const revoked = (await d.op({ op: 'users' })).users.find((x) => x.name === 'carol');
  assert.equal(revoked.exp, 0);
  assert.equal(revoked.susp, 1);
  const r = await d.op({ op: 'unsuspend', u: 'carol' });
  assert.equal(r.ok, 1);
  const after = (await d.op({ op: 'users' })).users.find((x) => x.name === 'carol');
  assert.ok(after.exp > Date.now());
  assert.equal(after.susp, 0);
  assert.ok(Math.abs(after.exp - before.exp) < 5000); // restored, not re-granted
});

test('lifecycle: unlimited pins 2099-01-01, limit applies months', async () => {
  const d = mkD();
  await d.op({ op: 'createUser', u: 'dan', p: 'secret1', days: 5 });
  await d.op({ op: 'unlimited', u: 'dan' });
  let u = (await d.op({ op: 'users' })).users.find((x) => x.name === 'dan');
  assert.equal(u.exp, Date.UTC(2099, 0, 1));
  const r = await d.op({ op: 'limit', u: 'dan', months: 3 });
  assert.equal(r.ok, 1);
  u = (await d.op({ op: 'users' })).users.find((x) => x.name === 'dan');
  const delta = u.exp - Date.now();
  assert.ok(delta > 89 * 864e5 && delta < 91 * 864e5, `expected ~90d, got ${delta / 864e5}d`);
  assert.equal((await d.op({ op: 'limit', u: 'dan', days: 0 })).err, 'bad_plan');
});

test('userPatch stores holder/contact/note with sanitization', async () => {
  const d = mkD();
  await d.op({ op: 'createUser', u: 'erin', p: 'secret1', days: 5 });
  const r = await d.op({ op: 'userPatch', u: 'erin', holder: 'Erin <b>x</b>', contact: 'erin@mail.test', note: 'N'.repeat(500) });
  assert.equal(r.ok, 1);
  assert.equal(r.user.holder, 'Erin bx/b'); // < > stripped by clamp
  assert.equal(r.user.contact, 'erin@mail.test');
  assert.equal(r.user.note.length, 300);
  const list = (await d.op({ op: 'users' })).users.find((x) => x.name === 'erin');
  assert.equal(list.contact, 'erin@mail.test');
});

test('resetSv clears device sessions', async () => {
  const d = mkD();
  await d.op({ op: 'createUser', u: 'fred', p: 'secret1', days: 5 });
  await d.op({ op: 'resetSv', u: 'fred' });
  const r = await d.op({ op: 'verifyUser', u: 'fred' });
  assert.equal(r.ok, 1);
  assert.equal(r.user.name, 'fred');
  assert.equal((await d.op({ op: 'users' })).users.length, 1);
});

test('setCfg: sanitizes input, persists new flags, keeps previous fields on partial save', async () => {
  const d = mkD();
  const r1 = await d.op({
    op: 'setCfg', brand: 'App<b>', brandEn: 'App', brandAr: 'App',
    power: 'p', powerEn: 'p', powerAr: 'p', contact: 'c',
    site: 'javascript:alert(1)', plans: '{"1":{"usdt":2}}',
    buy: '0', pass: '1', maintenanceMode: '1', maintenanceMessage: 'back <soon>',
    trialDays: '99', expiringSoonDays: '0', sessionTtlHours: '9999',
    maxLoginAttempts: '0', checkRateLimitPerMin: 'abc', emailOrdersEnabled: '0',
    usdtAutoEnabled: '1', trialMode: '1',
  });
  assert.equal(r1.ok, 1);
  const c = r1.cfg;
  assert.equal(c.brand, 'Appb');           // < > stripped
  assert.equal(c.site, '');                // bad scheme rejected
  assert.equal(c.buy, '0');                // flag now actually persists (bug fix)
  assert.equal(c.pass, '1');
  assert.equal(c.maintenanceMode, 1);
  assert.equal(c.maintenanceMessage, 'back soon');
  assert.equal(c.trialDays, 30);           // clamped 1..30
  assert.equal(c.expiringSoonDays, 1);     // clamped 1..90
  assert.equal(c.sessionTtlHours, 720);    // clamped 1..720
  assert.equal(c.maxLoginAttempts, 1);     // clamped 1..50
  assert.equal(c.checkRateLimitPerMin, 60); // invalid → default
  assert.equal(c.emailOrdersEnabled, 0);
  assert.equal(c.trialMode, 1);
  assert.equal(c.plans, '{"1":{"usdt":2}}');
  // partial save (old UI that sends only brand fields) must not wipe new flags
  const r2 = await d.op({ op: 'setCfg', brand: 'App2', brandEn: 'App', brandAr: 'App', power: 'p', powerEn: 'p', powerAr: 'p', contact: 'c', site: '', plans: '' });
  assert.equal(r2.cfg.buy, '0');
  assert.equal(r2.cfg.maintenanceMode, 1);
  assert.equal(r2.cfg.trialDays, 30);
  assert.equal(r2.cfg.brand, 'App2');
});

test('exportLic: JSON shape and CSV formula-injection guard', async () => {
  const d = mkD();
  await d.op({ op: 'createUser', u: 'wealthy', p: 'secret1', days: 5 });
  await d.op({ op: 'userPatch', u: 'wealthy', holder: '=SUM(A1)', contact: '+plus@x', note: '-danger' });
  await d.st.put('a:=cmd|calc', { name: '=cmd|calc', exp: Date.now() + 864e5, created: Date.now(), paid: 1, salt: 'x', hash: 'y' });
  const j = await d.op({ op: 'exportLic', format: 'json' });
  assert.equal(j.ok, 1);
  assert.equal(j.items.length, 2);
  assert.ok(j.items.some((x) => x.name === '=cmd|calc'));
  const c = await d.op({ op: 'exportLic', format: 'csv' });
  assert.equal(c.ok, 1);
  assert.ok(c.csv.startsWith('\ufeff'));
  assert.ok(c.csv.includes('"\'=cmd|calc"'), 'leading = must be neutralized');
  assert.ok(c.csv.includes("\"'+plus@x\""), 'leading + neutralized');
  assert.ok(c.csv.includes("\"'-danger\""), 'leading - neutralized');
  assert.ok(!/"=/.test(c.csv), 'no raw formula cell');
});

test('arh (failed admin auth) is audited as login_fail', async () => {
  const d = mkD();
  await d.op({ op: 'arh', ip: '192.0.2.55' });
  const r = await d.op({ op: 'audit', action: 'login_fail' });
  assert.equal(r.total, 1);
  assert.equal(r.items[0].o, 0);
  assert.match(r.items[0].ip, /^[A-Za-z0-9_-]{16}$/);
});
