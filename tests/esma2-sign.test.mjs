// ESMA2 signing pipeline — exercises the REAL worker functions (imported from src/server.js):
//   esma2Sign(env, payload)  → "ESMA2-<b64u(payload)>.<b64u(sig)>"  (ECDSA P-256 / SHA-256)
//   esma2Verify(code)        → { exp } using the embedded LIC_PUB (dual-key: current + previous)
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { esma2Sign, esma2Verify, b64u, unb64u, LIC_PUB } from '../src/server.js';

const CODE_RE = /^ESMA2-[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

function freshKey() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  return {
    spki: publicKey.export({ type: 'spki', format: 'der' }).toString('base64'),
    pkcs8: privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64'),
  };
}

test('esma2Sign builds a well-formed code; foreign keys never verify against LIC_PUB', async () => {
  const { pkcs8, spki } = freshKey();
  const exp = new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10);
  const code = await esma2Sign({ LIC_PRIV: pkcs8 }, { exp, j: 't1' });
  assert.ok(code && CODE_RE.test(code), 'code matches ESMA2-<payload>.<sig>');

  // embedded production key must reject a code signed by a different key
  assert.equal(await esma2Verify(code), null);

  // …while the matching public key accepts it (same algorithm as the app's licVerify)
  const pub = await crypto.subtle.importKey('spki', unb64u(spki), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
  const m = /^ESMA2-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(code);
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, unb64u(m[2]), unb64u(m[1]));
  assert.equal(ok, true, 'matching public key verifies the signature');
});

test('production key round-trip (skipped when LIC-PRIVATE-KEY.txt is absent)', async (t) => {
  const p = fileURLToPath(new URL('../LIC-PRIVATE-KEY.txt', import.meta.url));
  if (!existsSync(p)) return t.skip('local production key not present');
  const pkcs8 = readFileSync(p, 'utf8').trim();
  const exp = new Date(Date.now() + 45 * 864e5).toISOString().slice(0, 10);
  const code = await esma2Sign({ LIC_PRIV: pkcs8 }, { exp });
  assert.ok(code && CODE_RE.test(code));
  const v = await esma2Verify(code);
  assert.ok(v, 'code verifies against the embedded LIC_PUB (signature OK end-to-end)');
  assert.equal(v.exp, exp, 'signed expiry round-trips exactly');
});

test('missing key and malformed codes are rejected cleanly', async () => {
  assert.equal(await esma2Sign({}, { exp: '2030-01-01' }), null);       // no LIC_PRIV → no_key path
  assert.equal(await esma2Sign({ LIC_PRIV: 'not-a-key' }, { exp: 'x' }), null);
  assert.equal(await esma2Verify('ESMA2-abc.def'), null);                // bad signature / payload
  assert.equal(await esma2Verify('ESM-1234-5678-9012'), null);          // legacy format ≠ ESMA2
  assert.equal(await esma2Verify(''), null);
});

test('b64u helpers round-trip (payload + signature encoding)', () => {
  const buf = crypto.randomBytes(48);
  const s = b64u(buf);
  assert.ok(!/[+/=]/.test(s), 'url-safe, unpadded');
  assert.deepEqual(Buffer.from(unb64u(s)), buf);
  assert.ok(LIC_PUB && LIC_PUB.length > 60, 'production public key embedded');
});
