/* ESMAIRO Admin — overview view (spec §6): 8 KPI cards (click → filtered licenses),
   plan distribution, create button, quick license check (GET /check), quick actions,
   expiring watchlist + see-all, maintenance banner, error + retry. */
import { S, $, L, num, dateF, dtF, call, info, codesOf, match, AMAP, ltr } from '../utils.js';
import { toast, emptyBox, stateBox } from '../ui.js';
import { ic } from '../icons.js';
import { setTab, loadCfg } from '../app.js';

const API = window.AdminAPI;

function kpiData() {
  const cnt = { active: 0, soon: 0, expired: 0, unl: 0, trial: 0, susp: 0 };
  S.users.forEach((u) => {
    if (u.susp) { cnt.susp++; return; }
    const i = info(u); cnt[i.st] = (cnt[i.st] || 0) + 1;
    if (u.tr && !u.paid) cnt.trial++;
  });
  const ov = kpiData.last || { stats: {} };
  const st = ov.stats || {};
  const soonD = Math.min(90, Math.max(1, parseInt(S.cfg.expiringSoonDays) || 7));
  return [
    { v: S.users.length, l: 'k.all', n: 'n.all', ic: '#i-grid', cc: '', go: ['users', 'all'] },
    { v: cnt.active, l: 'k.active', n: 'n.active', ic: '#i-check-c', cc: 'ok', go: ['users', 'active'] },
    { v: cnt.unl, l: 'k.unl', n: 'n.unl', ic: '#i-infinity', cc: 'violet', go: ['users', 'unl'] },
    { v: cnt.soon, l: 'k.soon', n: 'n.soon', ic: '#i-clock', cc: 'warn', go: ['users', 'soon'] },
    { v: cnt.susp, l: 'k.susp', n: 'n.susp', ic: '#i-ban', cc: 'danger', go: ['users', 'all'] },
    { v: cnt.expired, l: 'k.expired', n: 'n.expired', ic: '#i-x-c', cc: 'danger', go: ['users', 'expired'] },
    { v: st.checks24h || 0, l: 'k.chk24', n: 'n.chk24', ic: '#i-shield', cc: 'ok', go: ['users', 'all'] },
    { v: st.sessions || 0, l: 'k.sess', n: 'n.sess', ic: '#i-users', cc: 'warn', go: ['users', 'all'] }
  ];
}

async function loadWatch() {
  const box = $('#ovWatchList'); if (!box) return;
  const errBox = $('#ovErr');
  try {
    const r = await call('overview');
    if (errBox) errBox.classList.add('hide');
    if (!r || !r.ok) throw new Error('bad');
    kpiData.last = r;
    // watchlist (spec: expiring soon + see all)
    const w = $('#ovWatchList');
    if (w) {
      w.textContent = '';
      const list = r.expiring || [];
      if (!list.length) w.appendChild(hp('span', { class: 'muted', text: L('c.emptySub') }));
      const soonD = Math.min(90, Math.max(1, parseInt(S.cfg.expiringSoonDays) || 7));
      list.forEach((e) => {
        const d = Math.ceil((e.exp - Date.now()) / 86400000);
        w.appendChild(hp('div', { class: 'item-row', style: 'cursor:pointer', on: { click: () => { S.flt = 'soon'; setTab('users'); } } },
          hp('div', { class: 'item-row-main' },
            hp('div', { class: 'item-row-title', text: e.name, attrs: { dir: 'auto' } }),
            hp('div', { class: 'item-row-sub' }, hp('bdi', { class: 'mono tabular', text: dateF(e.exp) }))),
          hp('span', { class: d <= soonD ? 'badge badge-warn' : 'badge badge-info' },
            ic('i-clock', 'xs'), hp('span', { text: num(d) + ' ' + L('u.days') }))));
      });
    }
    // recent audit (existing feature)
    const rec = $('#ovRecent');
    if (rec) {
      rec.textContent = '';
      const recent = r.recent || [];
      if (!recent.length) rec.appendChild(hp('span', { class: 'muted', text: L('audit.none') }));
      recent.forEach((e) => {
        const ok = e.o === 1 || e.o === 'ok';
        rec.appendChild(hp('div', { class: 'item-row' },
          hp('div', { class: 'item-row-main' },
            hp('div', { class: 'item-row-title', text: L(AMAP[e.a] || e.a) }),
            hp('div', { class: 'item-row-sub' },
              hp('bdi', { class: 'mono', attrs: { dir: 'auto' }, text: e.tg || '—' }),
              hp('span', { class: 'muted', text: ' · ' }),
              hp('bdi', { class: 'mono tabular', text: dtF(e.ts) }))),
          hp('span', { class: ok ? 'badge badge-ok' : 'badge badge-danger' },
            ic(ok ? 'i-check-c' : 'i-x-c', 'xs'), hp('span', { text: ok ? L('m.ok') : L('m.bad') }))));
      });
    }
    renderKpis();
    renderDist();
    renderBanner();
  } catch (e) {
    if (errBox) {
      errBox.textContent = '';
      errBox.classList.remove('hide');
      errBox.appendChild(stateBox(L('err.net'), () => { errBox.classList.add('hide'); loadWatch(); }));
    }
    renderKpis();
    renderDist();
    renderBanner();
  }
}

/* tiny local alias so this module stays dependency-light */
function hp(tag, props) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'dataset') Object.assign(e.dataset, v);
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'on') for (const ev in v) e.addEventListener(ev, v[ev]);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (let i = 2; i < arguments.length; i++) {
    const c = arguments[i];
    if (c == null || c === false) continue;
    if (Array.isArray(c)) c.forEach((x) => e.appendChild(x));
    else if (typeof c === 'string' || typeof c === 'number') e.appendChild(document.createTextNode(String(c)));
    else e.appendChild(c);
  }
  return e;
}

function renderKpis() {
  const box = $('#ovKpi'); if (!box) return;
  box.textContent = '';
  kpiData().forEach((k) => {
    box.appendChild(hp('div', {
      class: 'kpi-card', role: 'button', tabindex: '0',
      on: {
        click: () => {
          if (k.go[1] && k.go[0] === 'users') { S.flt = k.go[1]; }
          if (k.go[0] === 'codes' && k.go[1]) import('./codes.js').then((m) => m.setCflt(k.go[1]));
          setTab(k.go[0]);
        }
      }
    },
      hp('div', { class: 'kpi-top' }, hp('span', { class: 'kpi-label', text: L(k.l) }), hp('span', { class: 'kpi-icon ' + k.cc }, ic(k.ic, 'sm'))),
      hp('div', { class: 'kpi-value', text: num(k.v) }),
      hp('div', { class: 'kpi-foot', text: L(k.n) })));
  });
}

function renderDist() {
  const dist = $('#ovDist'); if (!dist) return;
  dist.textContent = '';
  const cnt = { active: 0, soon: 0, unl: 0, expired: 0 };
  S.users.forEach((u) => { if (!u.susp) { const i = info(u); cnt[i.st] = (cnt[i.st] || 0) + 1; } });
  const total = Math.max(1, S.users.length);
  [['active', 'ok'], ['soon', 'warn'], ['unl', 'violet'], ['expired', 'danger']].forEach(([k, cc]) => {
    const v = cnt[k] || 0, pct = Math.round(v / total * 100);
    dist.appendChild(hp('div', {},
      hp('div', { class: 'bar-item-head' },
        hp('span', { class: 'muted', text: L('st_' + k) }),
        hp('strong', { class: 'tabular', text: num(v) })),
      hp('div', { class: 'bar-track' },
        hp('div', { class: 'bar-fill ' + cc, style: 'width:' + Math.max(v ? 4 : 0, pct) + '%' }))));
  });
}

function renderBanner() {
  const b = $('#ovMaint'); if (!b) return;
  const on = Number(S.cfg.maintenanceMode) === 1;
  b.classList.toggle('hide', !on);
  if (!on) return;
  b.textContent = '';
  b.appendChild(ic('i-alert', 'sm'));
  b.appendChild(hp('span', { attrs: { dir: 'auto', style: 'flex:1' }, text: L('set.maintOn') + ': ' + (S.cfg.maintenanceMessage || '—') }));
  b.appendChild(hp('button', { class: 'btn btn-warn btn-sm', text: L('nav.set'), on: { click: () => setTab('set') } }));
}

async function quickVerify() {
  const out = $('#ovVerifyOut'); if (!out) return;
  out.classList.add('hide');
  const v = ($('#ovVerifyIn') || {}).value || '';
  const val = v.trim();
  if (!val) return;
  const show = (cls, icon, lines) => {
    out.textContent = '';
    out.className = 'alert alert-' + ({ good: 'ok', bad: 'danger', warn: 'warn' }[cls] || 'info');
    out.appendChild(ic(icon, 'sm'));
    out.appendChild(hp('div', { attrs: { style: 'flex:1' } }, lines.map((x) => hp('div', { text: x }))));
  };
  // spec §6: quick check via GET /check (server), ESMA2 local verify as offline fallback
  let res = null;
  try {
    const r = await fetch('/check?key=' + encodeURIComponent(val), { cache: 'no-store' });
    if (r.status === 429) { show('bad', 'i-x-c', [L('err.rate')]); return; }
    if (r.status === 404 || r.status === 400 || r.status === 410) res = { fail: true };
    else if (r.ok) { const j = await r.json(); if (j && j.ok) { show('good', 'i-check-c', [L('ov.resValid'), L('ov.until') + ' ' + j.expires]); return; } res = { fail: true }; }
    else res = { fail: true };
  } catch (e) { res = null; }
  if (res && res.fail) { show('bad', 'i-x-c', [L('ov.resBad')]); return; }
  // fallback: local ESMA2 / codes (offline)
  const vr = await API.verifyEsma2(val);
  if (!vr.notCode) {
    if (vr.ok) show('good', 'i-check-c', [L('ov.resValid'), L('ov.until') + ' ' + vr.exp]);
    else if (vr.expired) show('bad', 'i-x-c', [L('ov.resExpired'), L('ov.until') + ' ' + vr.exp]);
    else show('bad', 'i-x-c', [L('ov.resBad')]);
    return;
  }
  const norm = (s) => String(s).replace(/[^A-Za-z0-9]/g, '').toLowerCase();
  const c = S.codes.find((x) => x.code.toLowerCase() === val.toLowerCase()) || S.codes.find((x) => norm(x.code) === norm(val));
  if (c) {
    if (c.used) show('warn', 'i-x-c', [L('ov.resUsed'), c.used.by + ' · ' + dateF(c.used.at), c.code]);
    else show('good', 'i-check-c', [L('ov.resFree'), c.code]);
    return;
  }
  show('bad', 'i-x-c', [L('ov.resBad')]);
}

export function wire() {
  const form = $('#ovVerifyForm');
  if (form) form.onsubmit = (e) => { e.preventDefault(); quickVerify(); };
  const qNew = $('#qNew'); if (qNew) qNew.onclick = () => import('./licenses.js').then((m) => m.openCreate());
  const qLic = $('#qLic'); if (qLic) qLic.onclick = () => setTab('users');
  const qExp = $('#qExp'); if (qExp) qExp.onclick = () => import('./licenses.js').then((m) => m.exportJson());
  const qSet = $('#qSet'); if (qSet) qSet.onclick = () => setTab('set');
  const seeAll = $('#ovWatchAll'); if (seeAll) seeAll.onclick = () => setTab('audit');
  const recAll = $('#ovRecentAll'); if (recAll) recAll.onclick = () => setTab('audit');
}

export function render() {
  renderKpis();
  renderDist();
  renderBanner();
  loadWatch();
}
