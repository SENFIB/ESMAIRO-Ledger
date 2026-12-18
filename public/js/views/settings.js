/* ESMAIRO Admin — settings view (spec §6, card order in markup):
   Public(maintenance+message+confirm) · Defaults · Branding · pricing(toman+USDT 1/3/6/12…)
   · Security(switches) · Sessions · Server Info — save with saving state + toast (PATCH cfg). */
import { S, $, $$, L, errT, en, call, logA, resetLook, setLook, FONTS, ACC, K } from '../utils.js';
import { toast, askConfirm } from '../ui.js';
import { showBrand } from '../app.js';

const CK = ['brand', 'brandEn', 'brandAr', 'power', 'powerEn', 'powerAr', 'contact', 'site'];
const PLAN_MS = [1, 3, 6, 9, 12];
const PLAN_DEF_USD = { 1: 2.99, 3: 7.99, 6: 14.99, 9: 20.99, 12: 26.99 };
const PLAN_DEF_IRT = { 1: 99000, 3: 265000, 6: 499000, 9: 699000, 12: 890000 };
let lastMaint = false;

function priceObj() { try { const o = JSON.parse(S.cfg.plans || '{}'); return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {}; } catch (e) { return {}; } }

export function fillPrices() {
  const g = $('#priceGrid'); if (!g) return;
  const o = priceObj();
  g.textContent = '';
  PLAN_MS.forEach((m) => {
    const tm = (o[m] && o[m].irt != null) ? o[m].irt : PLAN_DEF_IRT[m];
    const usd = (o[m] && o[m].usdt != null) ? o[m].usdt : PLAN_DEF_USD[m];
    const mkIn = (id, val, ph, step) => {
      const i = document.createElement('input');
      i.id = id; i.type = 'number'; i.min = '0'; if (step) i.step = step;
      i.value = String(val); i.placeholder = ph; i.style.flex = '1'; i.style.minWidth = '0';
      return i;
    };
    const lab = document.createElement('label');
    lab.textContent = m + ' ' + L('set.mo');
    const row = document.createElement('div');
    row.style.display = 'flex'; row.style.gap = '6px';
    row.appendChild(mkIn('pTm_' + m, tm, L('set.tm')));
    row.appendChild(mkIn('pUsd_' + m, usd, L('set.usd'), '0.01'));
    const f = document.createElement('div'); f.className = 'field';
    f.appendChild(lab); f.appendChild(row);
    g.appendChild(f);
  });
}

export function fillToggles() {
  const set = (id, on) => { const e = $(id); if (e) e.checked = !!on; };
  set('#s_buy', S.cfg.buy !== '0');
  set('#s_pass', S.cfg.pass === '1');
  set('#s_emailOrders', !(S.cfg.emailOrdersEnabled === 0 || S.cfg.emailOrdersEnabled === '0'));
  set('#s_usdtAuto', !(S.cfg.usdtAutoEnabled === 0 || S.cfg.usdtAutoEnabled === '0'));
  set('#s_trial', S.cfg.trialMode === 1 || S.cfg.trialMode === '1');
  set('#s_maint', S.cfg.maintenanceMode === 1 || S.cfg.maintenanceMode === '1');
  lastMaint = !!($('#s_maint') && $('#s_maint').checked);
  const num = (id, v, d) => { const e = $(id); if (e) e.value = (v != null && v !== '') ? v : d; };
  num('#s_trialDays', S.cfg.trialDays, 3);
  num('#s_soonDays', S.cfg.expiringSoonDays, 7);
  num('#s_ttl', S.cfg.sessionTtlHours, 12);
  num('#s_maxLogin', S.cfg.maxLoginAttempts, 5);
  num('#s_checkRate', S.cfg.checkRateLimitPerMin, 60);
  const mm = $('#s_maintMsg'); if (mm) mm.value = S.cfg.maintenanceMessage || '';
}

export function fillCfg() {
  CK.forEach((k) => { const e = $('#s_' + k); if (e) e.value = S.cfg[k] || ''; });
  fillPrices();
  fillToggles();
  fillSessions();
  fillServerInfo();
}

/* ---------- Sessions card (spec §6) ---------- */
function fillSessions() {
  const box = $('#sessInfo'); if (!box) return;
  box.textContent = '';
  let ts = 0;
  try { const raw = sessionStorage.getItem(K.session); if (raw) ts = (JSON.parse(raw).ts) || 0; } catch (e) {}
  const row = (k, v) => {
    const w = document.createElement('span'); w.className = 'row'; w.style.gap = '6px';
    const a = document.createElement('span'); a.className = 'muted'; a.textContent = k;
    const b = document.createElement('b'); b.textContent = v;
    w.appendChild(a); w.appendChild(b); return w;
  };
  box.appendChild(row(L('top.stamp'), ts ? new Date(ts).toLocaleString() : '—'));
  box.appendChild(row(L('top.lang'), S.LANG));
  box.appendChild(row(L('top.theme'), document.documentElement.dataset.theme || 'dark'));
}

/* ---------- Server Info card (spec §6) ---------- */
export async function fillServerInfo() {
  const box = $('#srvInfo'); if (!box) return;
  box.textContent = '';
  const row = (k, v) => {
    const w = document.createElement('span'); w.className = 'row'; w.style.gap = '6px';
    const a = document.createElement('span'); a.className = 'muted'; a.textContent = k;
    const b = document.createElement('b'); b.textContent = v;
    w.appendChild(a); w.appendChild(b); return w;
  };
  let ver = '—';
  try { const r = await fetch('/health', { cache: 'no-store' }); const j = await r.json(); if (j && j.version) ver = String(j.version); } catch (e) {}
  box.appendChild(row('service', 'ESMAIRO Ledger'));
  box.appendChild(row('version', ver));
  box.appendChild(row(L('st.connOn'), S.connOk ? L('login.on') : L('login.off')));
  box.appendChild(row(L('top.stamp'), S.cfg.updatedAt ? new Date(S.cfg.updatedAt).toLocaleString() : '—'));
  const maint = Number(S.cfg.maintenanceMode) === 1;
  box.appendChild(row(L('set.maintT'), maint ? L('set.maintOn') : '—'));
}

/* ---------- save (spec: saving state + toast) ---------- */
async function save() {
  const btn = $('#sSave'); if (!btn) return;
  // maintenance switch needs a confirm (spec §6 Public card)
  const maintEl = $('#s_maint');
  if (maintEl && maintEl.checked && !lastMaint) {
    if (!(await askConfirm({ title: L('set.maintT'), text: L('set.maintNote'), ok: L('set.maintOn') }))) {
      maintEl.checked = lastMaint;
      return;
    }
  }
  btn.disabled = true;
  const old = btn.textContent;
  btn.textContent = L('set.save') + '…';
  const b = {};
  CK.forEach((k) => { const e = $('#s_' + k); b[k] = e ? e.value : ''; });
  const site = (b.site || '').trim();
  if (site && !/^https?:\/\/[^\s"']{3,}$/i.test(site)) { toast(L('set.siteErr')); btn.disabled = false; btn.textContent = old; return; }
  b.site = site;
  b.buy = ($('#s_buy') && $('#s_buy').checked) ? '1' : '0';
  b.pass = ($('#s_pass') && $('#s_pass').checked) ? '1' : '0';
  b.emailOrdersEnabled = ($('#s_emailOrders') && $('#s_emailOrders').checked) ? '1' : '0';
  b.usdtAutoEnabled = ($('#s_usdtAuto') && $('#s_usdtAuto').checked) ? '1' : '0';
  b.trialMode = ($('#s_trial') && $('#s_trial').checked) ? '1' : '0';
  b.maintenanceMode = (maintEl && maintEl.checked) ? '1' : '0';
  b.maintenanceMessage = ($('#s_maintMsg') || {}).value || '';
  b.trialDays = ($('#s_trialDays') || {}).value;
  b.expiringSoonDays = ($('#s_soonDays') || {}).value;
  b.sessionTtlHours = ($('#s_ttl') || {}).value;
  b.maxLoginAttempts = ($('#s_maxLogin') || {}).value;
  b.checkRateLimitPerMin = ($('#s_checkRate') || {}).value;
  const prices = {};
  PLAN_MS.forEach((m) => {
    const tm = en(($('#pTm_' + m) || {}).value || ''), usd = en(($('#pUsd_' + m) || {}).value || '');
    if (tm !== '' || usd !== '') prices[m] = { irt: parseInt(tm) || 0, usdt: parseFloat(usd) || 0 };
  });
  b.plans = JSON.stringify(prices);
  const r = await call('setCfg', b);
  btn.disabled = false;
  btn.textContent = old;
  if (r.err || !r.cfg) { logA('a.cfg', '—', 'fail', r.err || 'server'); toast(errT(r.err)); return; }
  CK.forEach((k) => { S.cfg[k] = r.cfg[k] || ''; });
  Object.assign(S.cfg, r.cfg);
  lastMaint = !!(maintEl && maintEl.checked);
  fillCfg();
  showBrand();
  logA('a.cfg', '—', 'ok');
  toast(L('set.saved'));
}

/* ---------- wiring ---------- */
export function wire() {
  // appearance prefs (existing feature, same controls)
  const sw = $('#lAc');
  if (sw) {
    sw.textContent = '';
    ACC.forEach((c) => {
      const i = document.createElement('i');
      i.dataset.c = c; i.style.background = c;
      sw.appendChild(i);
    });
    const col = document.createElement('input');
    col.type = 'color'; col.id = 'lCol'; col.title = L('set.color');
    col.setAttribute('data-t-title', 'set.color');
    sw.appendChild(col);
    sw.onclick = (e) => { const i = e.target.closest('i'); if (i) setLook({ ac: i.dataset.c }); };
    col.oninput = (e) => setLook({ ac: e.target.value });
  }
  const ft = $('#lFt');
  if (ft) {
    ft.textContent = '';
    FONTS.forEach((f, i) => {
      const o = document.createElement('option');
      o.value = String(i); o.setAttribute('data-t', f[0]); o.textContent = L(f[0]);
      ft.appendChild(o);
    });
    ft.onchange = (e) => setLook({ ft: +e.target.value });
  }
  const lTh = $('#lTh'); if (lTh) lTh.onclick = (e) => { const b = e.target.closest('button'); if (b) setLook({ th: b.dataset.v }); };
  const lSz = $('#lSz'); if (lSz) lSz.onclick = (e) => { const b = e.target.closest('button'); if (b) setLook({ sz: +b.dataset.v }); };
  const lReset = $('#lReset');
  if (lReset) lReset.onclick = () => { resetLook(); toast(L('msg.reset')); };
  const sSave = $('#sSave'); if (sSave) sSave.onclick = save;
  const sg = $('#sGenDays');
  if (sg) sg.onchange = (e) => {
    S.genDays = Math.min(3650, Math.max(1, parseInt(e.target.value) || 30));
    try { localStorage.setItem(K.gen, String(S.genDays)); } catch (e) {}
  };
  const sessOut = $('#sessOut'); if (sessOut) sessOut.onclick = () => { import('../app.js').then((m) => m.logout()); };
}
