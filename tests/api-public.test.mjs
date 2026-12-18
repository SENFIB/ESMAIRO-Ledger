// api-public.test.mjs — spec A2 public endpoints: /health, /meta (no admin email),
// /check|/verify (device seats + reclaim + rate limit + maintenance), /order/fa
// (exact subject, 1/24h/IP, gates) and /order/usdt/verify (TronGrid match, replay 409,
// instant ESMA2 key issue). Runs the real worker.fetch with a mocked DO + mocked fetch.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { AuthDO, b64u } from '../src/server.js';

const USDT_ADDR = 'T999999999999999999999999999999999'; // valid base58 (T + 33)
const TRC20 = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const TX_OK = 'a1'.repeat(32); // 64 hex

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

async function mkEnv(over = {}) {
  const env = {
    ADMIN_KEY: 'k',
    USDT_ADDRESS: USDT_ADDR,
    ADMIN_NOTIFY_EMAIL: 'notify-secret@test.invalid',
    ...over,
  };
  // ephemeral signing key so /order/usdt/verify can actually sign (shape-checked only,
  // because esma2Verify verifies against the shipped LIC_PUB constant)
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const raw = new Uint8Array(await crypto.subtle.exportKey('pkcs8', kp.privateKey));
  let bin = ''; for (const b of raw) bin += String.fromCharCode(b);
  env.LIC_PRIV = btoa(bin);
  const doInst = new AuthDO({ storage: mkSt() }, env);
  env.AUTH = { idFromName: () => ({}), get: () => ({ fetch: (u, o) => doInst.fetch(new Request(String(u), o)) }) };
  env._do = doInst;
  await doInst.op({ op: 'setCfg' }); // resets the module-level getCfg cache to THIS env
  return env;
}

const call = async (env, path, init = {}) => {
  const r = await worker.fetch(new Request('https://w.test' + path, init), env);
  let j = null; try { j = await r.json(); } catch {}
  return { status: r.status, j };
};
const get = (env, path, ip = '1.1.1.1') =>
  call(env, path, { headers: { 'cf-connecting-ip': ip } });
const post = (env, path, payload, ip = '1.1.1.1') =>
  call(env, path, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip }, body: JSON.stringify(payload) });

function fakeFetch(routes) {
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, opts) => {
    const u = String(url);
    for (const [prefix, handler] of routes) if (u.startsWith(prefix)) return handler(u, opts);
    return { ok: false, json: async () => ({}) };
  };
  return () => { globalThis.fetch = orig; };
}

test('GET /health → ok + service + version', async () => {
  const env = await mkEnv();
  const { status, j } = await get(env, '/health');
  assert.equal(status, 200);
  assert.equal(j.ok, true);
  assert.equal(j.service, 'ESMAIRO Ledger');
  assert.equal(j.version, 4);
});

test('GET /meta → pricing/branding/flags, never leaks the notify email', async () => {
  const env = await mkEnv();
  const { status, j } = await get(env, '/meta');
  assert.equal(status, 200);
  assert.equal(j.service, 'ESMAIRO Ledger');
  assert.equal(j.pricing.network, 'TRC20');
  assert.equal(j.pricing.usdtTrc20Wallet, USDT_ADDR);
  assert.equal(j.pricing.toman['1'], 99000);
  assert.equal(j.pricing.toman['12'], 890000);
  assert.equal(j.pricing.usdt['3'], 7.99);
  assert.equal(j.pricing.purchasesEnabled, true);
  assert.equal(j.pricing.emailOrdersEnabled, true);
  assert.equal(j.pricing.usdtAutoEnabled, true);
  assert.equal(j.pricing.trialMode, false);
  assert.equal(j.pricing.trialDays, 3);
  assert.ok(j.branding.fa && j.branding.en && j.branding.ar);
  assert.ok(!JSON.stringify(j).includes('notify-secret'), 'admin email must never appear in /meta');
});

test('/check: seats (cap 3), DEVICE_SLOT_TAKEN, reclaim=1 frees the oldest seat, /verify alias', async () => {
  const env = await mkEnv();
  const g = await env._do.op({ op: 'gen', days: 30, count: 1 });
  const code = g.codes[0];
  for (const did of ['win-1', 'win-2', 'win-3']) {
    const r = await get(env, `/check?key=${code}&did=${did}`);
    assert.equal(r.status, 200, JSON.stringify(r.j));
    assert.equal(r.j.ok, true);
    assert.equal(r.j.plan, 'pro');
    assert.match(r.j.expires, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(r.j.days >= 29);
  }
  const taken = await get(env, `/check?key=${code}&did=win-4`);
  assert.equal(taken.status, 409);
  assert.equal(taken.j.error, 'DEVICE_SLOT_TAKEN');
  const reclaimed = await get(env, `/check?key=${code}&did=win-4&reclaim=1`);
  assert.equal(reclaimed.status, 200);
  assert.equal(reclaimed.j.ok, true);
  const alias = await get(env, `/verify?key=${code}&did=win-4`);
  assert.equal(alias.status, 200);
  assert.equal(alias.j.ok, true);
  const bad = await get(env, '/check');
  assert.equal(bad.status, 400);
});

test('/check: per-IP rate limit from checkRateLimitPerMin', async () => {
  const env = await mkEnv();
  await env._do.op({ op: 'setCfg', checkRateLimitPerMin: '2' });
  const g = await env._do.op({ op: 'gen', days: 30, count: 1 });
  const code = g.codes[0];
  assert.equal((await get(env, `/check?key=${code}&did=d1`, '9.9.9.9')).status, 200);
  assert.equal((await get(env, `/check?key=${code}&did=d2`, '9.9.9.9')).status, 200);
  const third = await get(env, `/check?key=${code}&did=d3`, '9.9.9.9');
  assert.equal(third.status, 429);
  assert.equal(third.j.error, 'rate');
  // other IP unaffected
  assert.equal((await get(env, `/check?key=${code}&did=d1`, '8.8.8.8')).status, 200);
});

test('/check: maintenanceMode → 503 with the admin message', async () => {
  const env = await mkEnv();
  await env._do.op({ op: 'setCfg', maintenanceMode: '1', maintenanceMessage: 'در حال تعمیر' });
  const r = await get(env, '/check?key=ESM-XXXX-XXXX-XXXX');
  assert.equal(r.status, 503);
  assert.equal(r.j.error, 'maintenance');
  assert.equal(r.j.msg, 'در حال تعمیر');
});

test('/order/fa: exact Persian subject, 1 order/24h/IP, gates, no email leak', async () => {
  const env = await mkEnv();
  const subjects = [];
  const restore = fakeFetch([
    ['https://formsubmit.co/', (u, o) => {
      subjects.push(JSON.parse(o.body)._subject);
      return { ok: true, json: async () => ({ success: 'true' }) };
    }],
  ]);
  try {
    const r = await post(env, '/order/fa', { email: 'buyer@mail.test', months: 3, note: 'سلام' }, '5.5.5.5');
    assert.equal(r.status, 200, JSON.stringify(r.j));
    assert.equal(r.j.ok, 1);
    assert.equal(subjects.length, 1);
    assert.equal(subjects[0], 'خرید اشتراک برنامه ESMAIRO Ledger - 3 ماهه');
    assert.ok(!JSON.stringify(r.j).includes('notify-secret'), 'response must not leak admin email');
    // 1 / 24h / IP
    const again = await post(env, '/order/fa', { email: 'buyer@mail.test', months: 3 }, '5.5.5.5');
    assert.equal(again.status, 429);
    // different IP still fine
    const other = await post(env, '/order/fa', { email: 'other@mail.test', months: 1 }, '6.6.6.6');
    assert.equal(other.status, 200);
    // bad email / bad plan
    assert.equal((await post(env, '/order/fa', { email: 'nope', months: 3 }, '7.7.7.7')).status, 400);
    assert.equal((await post(env, '/order/fa', { email: 'x@y.zz', months: 7 }, '7.7.7.8')).status, 400);
    // purchases disabled → 503 (still inside the fake-fetch window)
    await env._do.op({ op: 'setCfg', buy: '0' });
    const off = await post(env, '/order/fa', { email: 'b@b.cc', months: 3 }, '6.6.6.7');
    assert.equal(off.status, 503);
    assert.equal(off.j.error, 'disabled');
  } finally { restore(); }
});

test('/order/fa: missing ADMIN_NOTIFY_EMAIL → 503 no_notify', async () => {
  const env = await mkEnv({ ADMIN_NOTIFY_EMAIL: '' });
  const r = await post(env, '/order/fa', { email: 'a@b.cc', months: 1 });
  assert.equal(r.status, 503);
  assert.equal(r.j.error, 'no_notify');
});

test('/order/usdt/verify: TronGrid match → instant ESMA2 key; duplicate txid → 409', async () => {
  const env = await mkEnv();
  const tx = TX_OK;
  const restore = fakeFetch([
    ['https://api.trongrid.io/', () => ({
      ok: true,
      json: async () => ({ data: [{
        transaction_id: tx, to: USDT_ADDR, type: 'Transfer',
        value: String(Math.round(7.99 * 1e6)), // 3-month plan
        token_info: { address: TRC20 }, block_timestamp: Date.now(),
      }] }),
    })],
    ['https://formsubmit.co/', () => ({ ok: true, json: async () => ({ success: 'true' }) })],
  ]);
  try {
    const r = await post(env, '/order/usdt/verify', { txid: tx, months: 3, email: 'i@i.io' }, '2.2.2.2');
    assert.equal(r.status, 200, JSON.stringify(r.j));
    assert.equal(r.j.ok, 1);
    assert.equal(r.j.plan, 'pro');
    assert.equal(r.j.months, 3);
    assert.match(r.j.key, /^ESMA2-[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    assert.match(r.j.expires, /^\d{4}-\d{2}-\d{2}$/);
    // replay
    const dup = await post(env, '/order/usdt/verify', { txid: tx, months: 3 }, '2.2.2.3');
    assert.equal(dup.status, 409);
    assert.equal(dup.j.error, 'used_tx');
    // malformed txid
    assert.equal((await post(env, '/order/usdt/verify', { txid: 'zz', months: 3 }, '2.2.2.4')).status, 400);
    // valid txid shape but no matching transfer (amount mismatch)
    const miss = await post(env, '/order/usdt/verify', { txid: 'b2'.repeat(32), months: 1 }, '2.2.2.5');
    assert.equal(miss.status, 404);
    assert.equal(miss.j.error, 'tx_not_found');
  } finally { restore(); }
  // gates: purchases off
  await env._do.op({ op: 'setCfg', buy: '0' });
  const off = await post(env, '/order/usdt/verify', { txid: tx, months: 3 }, '2.2.2.6');
  assert.equal(off.status, 503);
});

test('/order/usdt/verify: no wallet configured → 503 disabled', async () => {
  const env = await mkEnv({ USDT_ADDRESS: '' });
  const r = await post(env, '/order/usdt/verify', { txid: TX_OK, months: 3 });
  assert.equal(r.status, 503);
  assert.equal(r.j.error, 'disabled');
});
