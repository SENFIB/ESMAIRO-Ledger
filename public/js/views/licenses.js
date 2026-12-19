/* ESMAIRO Admin — licenses view (spec §6): search + status/plan filters + sort,
   table with checkbox column (select-all in header), bulk bar when selected,
   pagination [10,25,50,100] + pageOf + prev/next, export menu (format + includeContact),
   create modal, details drawer with full action set, status badges, copy, refresh. */
import { S, $, $$, L, errT, num, dateF, en, DAY, call, info, stTxt, stIcon, match, codesOf, SORTS, KP, logA } from '../utils.js';
import { toast, askInput, askConfirm, emptyBox, openDrawer, closeDrawer, copy } from '../ui.js';
import { badge } from '../utils.js';
import { ic } from '../icons.js';
import { reload } from '../app.js';

/* ---------- stats strip ---------- */
export function renderStats() {
  const box = $('#stats'); if (!box) return;
  const c = { all: S.users.length, active: 0, expired: 0, soon: 0, unl: 0 };
  S.users.forEach((u) => { const i = info(u); if (i.st === 'expired') c.expired++; else c.active++; if (i.st === 'soon') c.soon++; if (i.st === 'unl') c.unl++; });
  box.textContent = '';
  KP.forEach(([k, lk, nk, icon, cc]) => {
    box.appendChild(hl('div', {
      class: 'kpi-card' + (S.flt === k ? ' active' : ''), dataset: { f: k }, role: 'button', tabindex: '0',
      on: { click: () => { S.flt = k; S.page = 0; renderStats(); renderUsers(); } }
    },
      hl('div', { class: 'kpi-top' }, hl('span', { class: 'kpi-label', text: L(lk) }), hl('span', { class: 'kpi-icon ' + cc }, ic(icon, 'sm'))),
      hl('div', { class: 'kpi-value', text: num(c[k]) }),
      hl('div', { class: 'kpi-foot', text: L(nk) })));
  });
}
function hl(tag, props) {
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
  for (let i = 2; i < arguments.length; i++) ap(e, arguments[i]);
  return e;
}
function ap(e, c) {
  if (c == null || c === false) return;
  if (Array.isArray(c)) { c.forEach((x) => ap(e, x)); return; }
  if (typeof c === 'string' || typeof c === 'number') { e.appendChild(document.createTextNode(String(c))); return; }
  e.appendChild(c);
}

/* ---------- table ---------- */
function filtered() {
  let list = S.users.map((u) => ({ u, i: info(u) }))
    .filter(({ u, i }) => match(i) && (!S.q || u.name.toLowerCase().includes(S.q) || codesOf(u).some((c) => c.code.toLowerCase().includes(S.q))));
  list.sort(SORTS[S.sort] || SORTS.created_desc);
  return list;
}

export function updSel() {
  const el = $('#selCnt'); if (el) el.textContent = num(S.usel.size);
  const bd = $('#bulkDel'); if (bd) bd.disabled = !S.usel.size;
  const bb = $('#bulkBar'); if (bb) bb.classList.toggle('hide', !S.usel.size);
}

export function renderUsers() {
  const all = filtered();
  const pages = Math.max(1, Math.ceil(all.length / S.pageSize));
  if (S.page >= pages) S.page = pages - 1;
  const start = S.page * S.pageSize;
  const page = all.slice(start, start + S.pageSize);
  S.uselVis = page.map(({ u }) => u.name);
  const box = $('#uList'); if (!box) return;
  box.textContent = '';
  const sa = $('#selAll');
  if (sa) { sa.checked = S.uselVis.length > 0 && S.uselVis.every((n) => S.usel.has(n)); sa.indeterminate = sa.checked === false && S.uselVis.some((n) => S.usel.has(n)); }
  if (!all.length) { box.appendChild(emptyBox(L('users.none'))); updatePageInfo(0, 0); return; }
  const tbl = hl('table', { class: 'table' });
  tbl.appendChild(hl('thead', {}, hl('tr', {},
    hl('th', {}, (() => { const c = hl('input', { type: 'checkbox', id: 'selAll' }); return c; })()),
    ['users.name', 'dr.holder', 'u.status', 'u.exp', 'u.left', 'u.created', 'u.lic'].map((k) => hl('th', { text: L(k) })))));
  const tb = hl('tbody', {});
  page.forEach(({ u, i }) => {
    const cs = codesOf(u);
    const cb = hl('input', { type: 'checkbox', class: 'uSel', dataset: { su: u.name } });
    cb.checked = S.usel.has(u.name);
    const tr = hl('tr', { class: 'clickable', dataset: { u: u.name } },
      hl('td', {}, cb),
      hl('td', {}, hl('b', { attrs: { dir: 'auto' }, text: u.name }), (u.tr && !u.paid) ? badge('b-warn', 'i-gift', L('u.trial')) : null),
      hl('td', { class: 'muted', attrs: { dir: 'auto' }, text: u.holder || '—' }),
      hl('td', {}, badge(i.st === 'active' ? 'b-ok' : i.st === 'soon' ? 'b-warn' : i.st === 'unl' ? 'b-unl' : 'b-bad', stIcon(i.st), stTxt(i.st))),
      hl('td', { class: 'tabular' }, (i.st === 'unl' || u.exp <= 0) ? '—' : dateF(u.exp)),
      hl('td', { class: 'tabular' }, i.st === 'unl' ? '∞' : i.st === 'expired' ? '—' : num(Math.ceil(i.days))),
      hl('td', { class: 'tabular' }, dateF(u.created)),
      hl('td', {}, cs.length ? hl('span', { class: 'key-cell' }, hl('span', { class: 'key-text', text: cs[0].code }), hl('button', { class: 'btn btn-ghost btn-sm', dataset: { cc: cs[0].code } }, ic('i-copy', 'xs'), L('c.copy'))) : hl('span', { class: 'muted', text: '—' })));
    tb.appendChild(tr);
  });
  tbl.appendChild(tb);
  const tw = hl('div', { class: 'table-wrap responsive-table' });
  tw.appendChild(tbl);
  box.appendChild(tw);
  /* mobile stacked cards (spec بخش۳) */
  const cards = hl('div', { class: 'mobile-cards' });
  page.forEach(({ u, i }) => {
    const cs = codesOf(u);
    cards.appendChild(hl('div', { class: 'lic-card', dataset: { u: u.name }, on: { click: (e) => { if (e.target.closest('button')) return; openDrawerUser(u.name); } } },
      hl('div', { class: 'lic-card-top' },
        hl('span', { class: 'key-text', attrs: { dir: 'auto' }, text: u.name }),
        cs.length ? hl('button', { class: 'btn btn-ghost btn-sm', dataset: { cc: cs[0].code }, style: 'min-height:32px' }, ic('i-copy', 'xs')) : null),
      hl('div', { class: 'row', style: 'gap:8px' },
        badge(i.st === 'active' ? 'b-ok' : i.st === 'soon' ? 'b-warn' : i.st === 'unl' ? 'b-unl' : 'b-bad', stIcon(i.st), stTxt(i.st)),
        (u.tr && !u.paid) ? badge('b-warn', 'i-gift', L('u.trial')) : null),
      hl('dl', { class: 'lic-card-meta' },
        hl('dt', { text: L('dr.holder') }), hl('dd', { text: u.holder || '—' }),
        hl('dt', { text: L('dr.exp') }), hl('dd', { class: 'tabular', text: (i.st === 'unl' || u.exp <= 0) ? '—' : dateF(u.exp) }),
        hl('dt', { text: L('dr.left') }), hl('dd', { class: 'tabular', text: i.st === 'unl' ? '∞' : i.st === 'expired' ? '—' : num(Math.ceil(i.days)) }))));
  });
  box.appendChild(cards);
  updatePageInfo(all.length, pages, start + 1, Math.min(all.length, start + S.pageSize));
}
function updatePageInfo(total, pages, a, b) {
  const p = $('#luPage');
  if (p) p.textContent = pages ? L('pg.range', { a: num(a || 1), b: num(b || 0), t: num(total) }) : '—';
  const pv = $('#luPrev'); if (pv) pv.disabled = S.page <= 0 || !pages;
  const nx = $('#luNext'); if (nx) nx.disabled = S.page >= pages - 1 || !pages;
  const sz = $('#luSize'); if (sz) sz.value = String(S.pageSize);
}

/* ---------- drawer + actions (spec بخش۳: action-sections + danger-zone) ---------- */
function drawerBtn(a, label, cls, icon) {
  return hl('button', { dataset: { a: a }, class: cls || 'btn btn-ghost btn-sm' }, icon ? ic(icon, 'xs') : null, label);
}
function drawerSections(u, i) {
  const ops = hl('div', { class: 'action-section', dataset: { u: u.name } },
    hl('h3', {}, ic('i-gear', 'xs'), L('dr.actions')),
    hl('div', { class: 'inline-row' },
      drawerBtn('add30', L('act.add30'), null, 'i-clock'),
      drawerBtn('custom', L('act.custom')),
      drawerBtn('exact', i.st === 'unl' ? L('act.toLimited') : L('act.exact')),
      drawerBtn('unl', L('act.unl'), null, 'i-infinity'),
      drawerBtn('pass', L('act.pass'), null, 'i-key'),
      drawerBtn('edit', L('act.edit'), null, 'i-user'),
      drawerBtn('rdev', L('act.rdev'), null, 'i-refresh-cw'),
      drawerBtn('verify', L('act.verify'), null, 'i-check-c')));
  const statusKids = [
    drawerBtn('revoke', L('act.revoke'), 'btn btn-danger btn-sm', 'i-ban')
  ];
  if (u.susp) statusKids.push(drawerBtn('unsusp', L('act.unsusp'), 'btn btn-ok btn-sm', 'i-refresh-cw'));
  const status = hl('div', { class: 'action-section', dataset: { u: u.name } },
    hl('h3', {}, ic('i-shield', 'xs'), L('u.status')),
    hl('div', { class: 'inline-row' }, statusKids));
  const del = hl('div', { class: 'action-section danger-zone', dataset: { u: u.name } },
    hl('h3', {}, ic('i-trash', 'xs'), L('act.del')),
    hl('div', { class: 'inline-row' },
      drawerBtn('del', L('act.del'), 'btn btn-danger-solid btn-sm', 'i-trash')));
  return [ops, status, del];
}

export function openDrawerUser(name) {
  const u = S.users.find((x) => x.name === name); if (!u) return;
  const i = info(u), cs = codesOf(u);
  const dr = openDrawer();
  if (!dr) return;
  dr.appendChild(hl('div', { class: 'drawer-head' },
    hl('div', { class: 'row', style: 'gap:8px;min-width:0;flex-wrap:wrap' },
      hl('h2', { class: 'key-text', style: 'font-size:16px;font-weight:700;margin:0;word-break:break-all', text: u.name }),
      badge(i.st === 'active' ? 'b-ok' : i.st === 'soon' ? 'b-warn' : i.st === 'unl' ? 'b-unl' : 'b-bad', stIcon(i.st), stTxt(i.st))),
    hl('button', { class: 'btn btn-ghost btn-icon btn-sm', on: { click: closeDrawer } }, ic('i-x'))));
  const body = hl('div', { class: 'drawer-body' });
  body.appendChild(hl('dl', { class: 'detail-kv' },
    hl('dt', { text: L('dr.created') }), hl('dd', { class: 'tabular', text: dateF(u.created) }),
    hl('dt', { text: L('dr.exp') }), hl('dd', { class: 'tabular', text: (i.st === 'unl' || u.exp <= 0) ? '—' : dateF(u.exp) }),
    hl('dt', { text: L('dr.left') }), hl('dd', { class: 'tabular', text: i.st === 'unl' ? L('st_unl') : i.st === 'expired' ? '—' : num(Math.ceil(i.days)) + ' ' + L('u.days') }),
    hl('dt', { text: L('dr.holder') }), hl('dd', { text: u.holder || '—' }),
    hl('dt', { text: L('dr.contact') }), hl('dd', { text: u.contact || '—' }),
    hl('dt', { text: L('dr.note') }), hl('dd', { text: u.note || '—' })));
  body.appendChild(hl('div', { class: 'action-section', dataset: { u: u.name } },
    hl('h3', {}, ic('i-key', 'xs'), L('dr.codesT')),
    cs.length
      ? hl('div', { class: 'key-cell', style: 'margin-top:8px' },
        hl('span', { class: 'key-text', text: cs[0].code }),
        hl('button', { class: 'btn btn-ghost btn-sm', dataset: { cc: cs[0].code } }, ic('i-copy', 'xs'), L('c.copy')))
      : hl('p', { class: 'muted', style: 'margin:8px 0 0', text: L('dr.noCodes') })));
  drawerSections(u, i).forEach((s) => body.appendChild(s));
  dr.appendChild(body);
}

async function setDays(name, N) {
  const u = S.users.find((x) => x.name === name); if (!u) return { err: 'nf' };
  if (N <= 0) return call('revoke', { u: name });
  const delta = N - Math.max(0, (u.exp - Date.now()) / DAY);
  return Math.abs(delta) < 0.001 ? { ok: 1 } : call('addDays', { u: name, days: delta });
}

export async function act(a, name) {
  let r = null, det = '';
  const u = S.users.find((x) => x.name === name), iu = u && info(u);
  const A = { add30: 'a.extend', custom: 'a.extend', exact: 'a.extend', unl: 'a.extend', pass: 'a.pass', revoke: 'a.revoke', del: 'a.delUser', edit: 'a.patch', unsusp: 'a.unsuspend', rdev: 'a.rdev', verify: 'a.patch' }[a] || 'a.extend';
  if (a === 'add30') { r = await call('addDays', { u: name, days: 30 }); det = '+30'; }
  else if (a === 'custom') {
    const v = await askInput({ title: L('act.custom'), text: L('pr.custom'), value: '30' });
    if (v === null) return;
    const d = parseInt(en(v)); if (!d) { toast(L('msg.numErr')); return; }
    r = await call('addDays', { u: name, days: d }); det = String(d);
  } else if (a === 'exact') {
    const unl = iu && iu.st === 'unl';
    const v = await askInput({ title: L('act.exact'), text: unl ? L('pr.exactU') : L('pr.exact'), value: String(iu && iu.days > 0 && iu.days !== Infinity ? Math.ceil(iu.days) : 30) });
    if (v === null) return;
    const d = parseInt(en(v)); if (isNaN(d) || d < 0) { toast(L('msg.numErr')); return; }
    r = await setDays(name, d); det = String(d);
  } else if (a === 'unl') {
    if (iu && iu.st === 'unl') { toast(L('msg.unlNow')); return; }
    r = await setDays(name, 36500); det = 'unlimited';
  } else if (a === 'pass') {
    const v = await askInput({ title: L('act.pass'), text: L('pr.pass', { n: name }) });
    if (v === null) return;
    r = await call('resetPass', { u: name, p: v }); det = '—';
  } else if (a === 'revoke') {
    if (!(await askConfirm({ title: L('act.revoke'), text: L('cf.revoke', { n: name }), danger: true }))) return;
    r = await call('revoke', { u: name });
  } else if (a === 'del') {
    if (!(await askConfirm({ title: L('act.del'), text: L('cf.delUser', { n: name }), danger: true, ok: L('act.del') }))) return;
    r = await call('delUser', { u: name });
  } else if (a === 'edit') {
    const cur = u || {};
    let v = await askInput({ title: L('act.edit'), text: L('pr.holder'), value: String(cur.holder || '') });
    if (v === null) return;
    const holder = v;
    v = await askInput({ title: L('act.edit'), text: L('pr.contact'), value: String(cur.contact || '') });
    if (v === null) return;
    const contact = v;
    v = await askInput({ title: L('act.edit'), text: L('pr.note'), value: String(cur.note || '') });
    if (v === null) return;
    r = await call('userPatch', { u: name, holder, contact, note: v }); det = 'info';
  } else if (a === 'unsusp') {
    if (!(await askConfirm({ title: L('act.unsusp'), text: L('cf.unsusp', { n: name }) }))) return;
    r = await call('unsuspend', { u: name }); det = 'restore';
  } else if (a === 'rdev') {
    if (!(await askConfirm({ title: L('act.rdev'), text: L('cf.rdev', { n: name }), danger: true }))) return;
    r = await call('resetSv', { u: name }); det = 'devices';
  } else if (a === 'verify') {
    const rv = await call('verifyUser', { u: name });
    if (rv.err) { toast(errT(rv.err)); return; }
    toast(L('msg.verifyOk', { s: stTxt(info(rv.user).st) }));
    return;
  }
  if (!r) return;
  if (r.err) { logA(A, name, 'fail', r.err); toast(errT(r.err)); return; }
  logA(A, name, 'ok', det); toast(L('msg.done')); S.usel.delete(name); updSel(); closeDrawer(); reload();
}

/* ---------- create modal ---------- */
export function openCreate() {
  const g = $('#sGenDays');
  const gd = $('#gDays');
  if (g && g.value && gd) gd.value = g.value;
  const m = $('#modalCreate'); if (m) m.classList.remove('hide');
}
export function closeCreate() { const m = $('#modalCreate'); if (m) m.classList.add('hide'); }

function saveGenDays(v) {
  S.genDays = Math.min(3650, Math.max(1, parseInt(v) || 30));
  try { localStorage.setItem('sen-adm-gen', String(S.genDays)); } catch (e) {}
}

async function genGo() {
  const btn = $('#gGo'); if (!btn) return;
  btn.disabled = true;
  const err = $('#gErr'); if (err) err.textContent = '';
  const days = parseInt(en(($('#gDays') || {}).value || '')) || 30;
  const count = parseInt(en(($('#gCount') || {}).value || '')) || 1;
  saveGenDays(days);
  if (($('#gMode') || {}).value === 'sign') {
    const r = await call('gen', { days: days, count: count, signed: 1 });
    btn.disabled = false;
    if (!r.codes) { const e = r.err === 'no_key' ? L('make.noKey') : errT(r.err); if (err) err.textContent = e; logA('a.gen', days + 'd×' + count, 'fail', r.err || ''); toast(e); return; }
    const o = $('#gOut'); o.value = r.codes.join('\n'); o.classList.remove('hide');
    const gc = $('#gCopy'); if (gc) gc.classList.remove('hide');
    const gcred = $('#gCred'); if (gcred) gcred.classList.add('hide');
    logA('a.gen', days + 'd×' + count, 'ok', String(r.codes.length) + ' ESMA2'); toast(L('msg.genOk'));
    return;
  }
  let uname = (($('#gUser') || {}).value || '').trim();
  let pass = (($('#gPass') || {}).value || '').trim();
  if (!uname) uname = 'lic-' + Math.random().toString(36).slice(2, 8);
  if (!pass) pass = Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 6);
  const r1 = await call('createUser', { u: uname, p: pass, days: days });
  if (r1.err) { btn.disabled = false; if (err) err.textContent = errT(r1.err); logA('a.user', uname, 'fail', r1.err); return; }
  logA('a.user', uname, 'ok', days + 'd');
  const r = await call('gen', { days: days, count: count });
  btn.disabled = false;
  if (!r.codes) { logA('a.gen', days + 'd×' + count, 'fail', r.err || ''); toast(errT(r.err)); return; }
  const o = $('#gOut'); o.value = r.codes.join('\n'); o.classList.remove('hide');
  const gc = $('#gCopy'); if (gc) gc.classList.remove('hide');
  const cu = $('#gCredUser'), cp = $('#gCredPass'), gcred = $('#gCred');
  if (cu) cu.textContent = uname; if (cp) cp.textContent = pass; if (gcred) gcred.classList.remove('hide');
  logA('a.gen', days + 'd×' + count, 'ok', String(r.codes.length)); toast(L('msg.genOk')); reload();
}

/* ---------- export ---------- */
function dl(name, mime, text) {
  try {
    const b = new Blob([text], { type: mime });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => { try { URL.revokeObjectURL(a.href); } catch (e) {} }, 3000);
    return true;
  } catch (e) { return false; }
}
function withContact() { const c = $('#expContact'); return !!(c && c.checked); }
export function exportCsv() {
  const inc = withContact();
  const head = ['name', 'status', 'days_left', 'expires', 'created', 'codes'].concat(inc ? ['holder', 'contact'] : []);
  const rows = [head];
  S.users.forEach((u) => {
    const i = info(u);
    const row = [u.name, i.st, i.st === 'unl' ? 'unlimited' : String(Math.max(0, Math.ceil(i.days))),
      (i.st === 'unl' || u.exp <= 0) ? '' : new Date(u.exp).toISOString().slice(0, 10),
      new Date(u.created).toISOString().slice(0, 10),
      codesOf(u).map((c) => c.code).join(' ')];
    if (inc) row.push(String(u.holder || ''), String(u.contact || ''));
    rows.push(row);
  });
  const esc = (x) => { x = String(x == null ? '' : x); return /^[=+\-@\t\r]/.test(x) ? "'" + x : x; };
  const csv = '\uFEFF' + rows.map((r) => r.map((x) => '"' + esc(x).replace(/"/g, '""') + '"').join(',')).join('\r\n');
  const ok = dl('esmairo-licenses.csv', 'text/csv;charset=utf-8', csv);
  logA('a.export', 'csv', ok ? 'ok' : 'fail', String(S.users.length));
  toast(ok ? L('msg.done') : L('err.net'));
}
export function exportJson() {
  const inc = withContact();
  const API = window.AdminAPI;
  const data = {
    exported_at: new Date().toISOString(),
    users: S.users.map((u) => {
      const o = { name: u.name, status: info(u).st, exp: u.exp > 0 ? new Date(u.exp).toISOString() : null, created: new Date(u.created).toISOString(), codes: codesOf(u).map((c) => API.maskKey(c.code)) };
      if (inc) { o.holder = u.holder || ''; o.contact = u.contact || ''; }
      return o;
    }),
    codes: S.codes.map((c) => ({ key: API.maskKey(c.code), days: c.days, used: !!c.used }))
  };
  const ok = dl('esmairo-licenses.json', 'application/json', JSON.stringify(data, null, 2));
  logA('a.export', 'json', ok ? 'ok' : 'fail', String(S.users.length));
  toast(ok ? L('msg.done') : L('err.net'));
}

/* ---------- login log helpers (called by app) ---------- */
export function logLoginOk() { logA('a.login', '—', 'ok'); }
export function logLoginFail() { logA('a.login', '—', 'fail', 'unauthorized'); }

/* ---------- wiring ---------- */
export function wire() {
  const q = $('#q');
  if (q) q.addEventListener('input', (e) => { S.q = e.target.value.trim().toLowerCase(); S.page = 0; renderUsers(); });
  const sortSel = $('#sortSel');
  if (sortSel) sortSel.onchange = (e) => { S.sort = e.target.value; S.page = 0; renderUsers(); };
  const luSize = $('#luSize');
  if (luSize) luSize.onchange = (e) => { S.pageSize = parseInt(e.target.value) || 10; S.page = 0; renderUsers(); };
  const luPrev = $('#luPrev'); if (luPrev) luPrev.onclick = () => { if (S.page > 0) { S.page--; renderUsers(); } };
  const luNext = $('#luNext'); if (luNext) luNext.onclick = () => { S.page++; renderUsers(); };
  const closeMenu = () => {
    const m = $('#expMenu'); if (m) m.classList.add('hide');
    const b = $('#expBtn'); if (b) b.setAttribute('aria-expanded', 'false');
  };
  const expBtn = $('#expBtn');
  if (expBtn) expBtn.onclick = (e) => {
    e.stopPropagation();
    const m = $('#expMenu'); if (!m) return;
    const open = m.classList.toggle('hide');
    expBtn.setAttribute('aria-expanded', String(!open));
  };
  document.addEventListener('click', (e) => {
    const m = $('#expMenu'); if (!m || m.classList.contains('hide')) return;
    if (!e.target.closest('.menu-wrap')) closeMenu();
  });
  const expCsv = $('#expCsv'); if (expCsv) expCsv.onclick = () => { exportCsv(); closeMenu(); };
  const expJson = $('#expJson'); if (expJson) expJson.onclick = () => { exportJson(); closeMenu(); };
  const newLic = $('#newLicBtn'); if (newLic) newLic.onclick = openCreate;
  const mcClose = $('#mcClose'); if (mcClose) mcClose.onclick = closeCreate;
  const mc = $('#modalCreate');
  if (mc) mc.onclick = (e) => { if (e.target === mc) closeCreate(); };
  const gMonths = $('#gMonths');
  if (gMonths) gMonths.onchange = (e) => {
    const m = parseInt(e.target.value);
    const gd = $('#gDays');
    if (m > 0 && gd) gd.value = String(m * 30); // MONTH_PRESETS → days (server contract is days-based)
  };
  const gDaysEl = $('#gDays');
  if (gDaysEl) gDaysEl.addEventListener('input', () => { const gm = $('#gMonths'); if (gm) gm.value = ''; });
  const gGo = $('#gGo'); if (gGo) gGo.onclick = genGo;
  const gMode = $('#gMode');
  const syncMode = () => {
    if (!gMode) return;
    const s = gMode.value === 'sign';
    const hint = $('#gSignHint'); if (hint) hint.style.display = s ? '' : 'none';
    const gu = $('#gUser'); if (gu) gu.disabled = s;
    const gp = $('#gPass'); if (gp) gp.disabled = s;
  };
  if (gMode) { gMode.onchange = syncMode; syncMode(); }
  const gCopy = $('#gCopy'); if (gCopy) gCopy.onclick = () => { const o = $('#gOut'); if (o) copy(o.value); };
  const gCredCopy = $('#gCredCopy');
  if (gCredCopy) gCredCopy.onclick = () => {
    const u = $('#gCredUser'), p = $('#gCredPass');
    copy((u ? u.textContent : '') + ' / ' + (p ? p.textContent : ''));
  };
  const bulkDel = $('#bulkDel');
  if (bulkDel) bulkDel.onclick = async () => {
    if (!S.usel.size) return;
    if (!(await askConfirm({ title: L('users.delSel'), text: L('cf.delSel', { n: num(S.usel.size) }), danger: true, ok: L('act.del') }))) return;
    let fail = 0;
    for (const n of [...S.usel]) { const r = await call('delUser', { u: n }); if (r && r.err) fail++; }
    S.usel.clear(); updSel(); reload();
    if (fail) toast(errT('some_fail')); else toast(L('msg.done'));
  };
  const uList = $('#uList');
  if (uList) uList.addEventListener('click', (e) => {
    const s = e.target.closest('input.uSel');
    if (s) { s.checked ? S.usel.add(s.dataset.su) : S.usel.delete(s.dataset.su); updSel(); return; }
    const c = e.target.closest('button[data-cc]');
    if (c) { copy(c.dataset.cc); return; }
    const tr = e.target.closest('tr.clickable[data-u]');
    if (tr) { openDrawerUser(tr.dataset.u); return; }
  });
  // select-all in header (delegated — the checkbox is re-created every render)
  const tableHost = $('#uList');
  if (tableHost) tableHost.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'selAll') {
      if (e.target.checked) S.uselVis.forEach((n) => S.usel.add(n));
      else S.uselVis.forEach((n) => S.usel.delete(n));
      renderUsers(); updSel();
    }
  });
  const drawer = $('#drawer');
  if (drawer) drawer.addEventListener('click', (e) => {
    const c = e.target.closest('button[data-cc]');
    if (c) { copy(c.dataset.cc); return; }
    const b = e.target.closest('button[data-a]');
    if (b) { const sec = b.closest('[data-u]'); if (sec) act(b.dataset.a, sec.dataset.u); }
  });
  const drawerBack = $('#drawerBack'); if (drawerBack) drawerBack.onclick = closeDrawer;
  // second create form (classic user modal) if present
  const cGo = $('#cGo');
  if (cGo) cGo.onclick = async () => {
    const err = $('#cErr'); if (err) err.textContent = '';
    const name = (($('#cName') || {}).value || '').trim();
    const r = await call('createUser', { u: name, p: ($('#cPass') || {}).value, days: parseInt(en(($('#cDays') || {}).value || '')) || 0 });
    if (r.err) { if (err) err.textContent = errT(r.err); logA('a.user', name || '—', 'fail', r.err); return; }
    logA('a.user', name, 'ok'); toast(L('msg.done')); reload();
  };
}
