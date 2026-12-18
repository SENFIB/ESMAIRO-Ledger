/* ESMAIRO Admin — API layer: every network call of the panel lives here. */
(function (root) {
  'use strict';

  // Where the backend answers. Empty string = SAME ORIGIN (default: the admin
  // page is served by the same worker that exposes /api/*).
  // To point at another host set e.g. DEFAULT_API_URL = "https://api.example.com".
  var DEFAULT_API_URL = '';

  // Public key of ESMA2 license codes (ECDSA P-256). Public by design.
  var LIC_PUB = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEX58jSETzbRhKGe+Iq+XtxsMfPTOHSkHblR/KwnMquuah7TVioYzLZMIliwrYMsINhGSaO7nDC/7op6YebBvoNQ==';
  var LIC_PUB_OLD = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEDLnuoDJ2EybC9alkxlQ4oZmGhl/w+SnLSqspRSA8vGyHOaieeiMyZRkKwrLUDs2UJ9XYyNQtTdDLQu5xCCMXjg==';

  function apiUrl(path) { return DEFAULT_API_URL + path; }

  function b64uRaw(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  /** POST JSON. Always returns an object; {err:'net'} on failure, {err:'unauthorized'} on 401. */
  async function post(path, body, adminKey) {
    try {
      var headers = { 'content-type': 'application/json' };
      if (adminKey) headers['x-admin-key'] = adminKey;
      var r = await fetch(apiUrl(path), { method: 'POST', headers: headers, body: JSON.stringify(body || {}) });
      if (r.status === 401) return { err: 'unauthorized' };
      if (r.status === 429) return { err: 'rate' };
      return await r.json();
    } catch (e) { return { err: 'net' }; }
  }

  /** GET JSON or null. */
  async function get(path) {
    try { return await (await fetch(apiUrl(path), { cache: 'no-store' })).json(); }
    catch (e) { return null; }
  }

  /** One admin operation: POST /api/admin/<op> with the x-admin-key header (CSRF-safe: custom header, no cookies). */
  function adminOp(op, body, adminKey) { return post('/api/admin/' + op, body, adminKey); }

  function getConfig() { return get('/api/config'); }

  /**
   * Verify an ESMA2 license code locally (offline, no server round-trip).
   * Returns {ok:true, exp:'YYYY-MM-DD'} | {expired:true, exp} | {bad:true} | {notCode:true}
   */
  async function verifyEsma2(code) {
    try {
      var m = /^ESMA2-([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(String(code || '').trim());
      if (!m) return { notCode: true };
      if (!root.crypto || !root.crypto.subtle) return { bad: true };
      var payload = b64uRaw(m[1]);
      var sig = b64uRaw(m[2]);
      var pubs = [LIC_PUB, LIC_PUB_OLD], good = false;
      for (var pi = 0; pi < pubs.length && !good; pi++) {
        try {
          var key = await root.crypto.subtle.importKey('spki', b64uRaw(pubs[pi]), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
          good = await root.crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, sig, payload);
        } catch (e) { good = false; }
      }
      if (!good) return { bad: true };
      var p = JSON.parse(new TextDecoder().decode(payload));
      if (!p || !p.exp) return { bad: true };
      var exp = String(p.exp);
      var today = new Date(), pad = function (n) { return String(n).padStart(2, '0'); };
      var iso = today.getFullYear() + '-' + pad(today.getMonth() + 1) + '-' + pad(today.getDate());
      if (exp < iso) return { expired: true, exp: exp };
      return { ok: true, exp: exp };
    } catch (e) { return { bad: true }; }
  }

  /** ESM-XXXX-XXXX-XXXX / ESMA2-… → ESM-ABCD…XYZ (for JSON exports). */
  function maskKey(k) {
    k = String(k || '');
    if (k.length <= 12) return k.slice(0, 4) + '••••';
    return k.slice(0, 10) + '…' + k.slice(-4);
  }

  var API = {
    DEFAULT_API_URL: DEFAULT_API_URL,
    post: post, get: get, adminOp: adminOp, getConfig: getConfig,
    verifyEsma2: verifyEsma2, maskKey: maskKey
  };
  root.AdminAPI = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
