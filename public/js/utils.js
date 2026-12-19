/* ESMAIRO Admin — shared utilities + panel state (spec §7: h(), formatting, i18n, api wrapper). */
import { ic } from './icons.js';

export const $ = (s) => document.querySelector(s);
export const $$ = (s) => [...document.querySelectorAll(s)];

const I18N = window.I18N;
const API = window.AdminAPI;

export const LOCALE = { fa: 'fa-IR', en: 'en-GB', ar: 'ar-EG' };
export const DAY = 864e5, UNL = 20000, SOON = 7, ORD = 3 * 36e5;

/* storage keys — session ONLY in sessionStorage (spec §7); prefs in localStorage */
export const K = {
  lang: 'sen-adm-lang',
  look: 'sen-adm-look',
  theme: 'esmairo_hub_admin_theme',   // spec §6
  session: 'esmairo_hub_admin_session', // spec §7 {key, ts}
  legacySession: 'sen-ak',            // migrated once
  audit: 'sen-adm-audit',
  gen: 'sen-adm-gen'
};

/* ---------- shared mutable state ---------- */
export const S = {
  LANG: localStorage.getItem(K.lang) || 'fa',
  key: '',
  lastErr: '',
  users: [],
  codes: [],
  orders: [],
  cfg: {},
  flt: 'all',
  q: '',
  sort: 'created_desc',
  usel: new Set(),
  uselVis: [],
  page: 0,
  pageSize: 10,
  auPage: 0,
  genDays: 30,
  connOk: null,
  dp: null,
  audit: []
};
if (!I18N[S.LANG]) S.LANG = 'fa';
try { S.audit = JSON.parse(localStorage.getItem(K.audit)) || []; } catch (e) { S.audit = []; }
try { S.genDays = parseInt(localStorage.getItem(K.gen)) || 30; } catch (e) { S.genDays = 30; }

/* ---------- session (sessionStorage only, never URL/localStorage/log) ---------- */
export function sessLoad() {
  let raw = null;
  try { raw = sessionStorage.getItem(K.session); } catch (e) { raw = null; }
  if (!raw) {
    try {
      const legacy = sessionStorage.getItem(K.legacySession);
      if (legacy) { sessSave(legacy); try { sessionStorage.removeItem(K.legacySession); } catch (e) {} return legacy; }
    } catch (e) {}
    return '';
  }
  try {
    const o = JSON.parse(raw);
    const v = o && typeof o === 'object' ? o.key : String(o || '');
    return v || '';
  } catch (e) { return ''; }
}
export function sessSave(key) {
  try { sessionStorage.setItem(K.session, JSON.stringify({ key: key, ts: Date.now() })); } catch (e) {}
}
export function sessClear() {
  try { sessionStorage.removeItem(K.session); sessionStorage.removeItem(K.legacySession); } catch (e) {}
}

/* ---------- i18n ---------- */
export const L = (k, v) => {
  let s = (I18N[S.LANG] && I18N[S.LANG][k] != null) ? I18N[S.LANG][k] : I18N.fa[k];
  if (v) for (const k2 in v) s = s.split('{' + k2 + '}').join(v[k2]);
  return s;
};
export const t = L; // spec §7 naming (same dictionary)
export const errT = (k) => I18N[S.LANG]['err.' + k] != null ? L('err.' + k) : L('err.server');
export const num = (n) => Number(n).toLocaleString(LOCALE[S.LANG]);
export const dateF = (ms) => new Date(ms).toLocaleDateString(LOCALE[S.LANG], { year: 'numeric', month: 'long', day: 'numeric' });
export const dtF = (ms) => new Date(ms).toLocaleString(LOCALE[S.LANG], { year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });
export const en = (s) => String(s).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
/** LTR isolation helpers for keys/codes/versions (spec §6). */
export const ltr = (s) => String(s);
export function ltrEl(s, cls) { return h('bdi', { class: (cls || 'mono'), attrs: { dir: 'ltr' }, text: String(s) }); }

/* ---------- DOM primitives ---------- */
export function h(tag, props) {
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
export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
/* legacy badge codes → v2.2 badge-* classes */
const BM = { 'b-ok': 'badge-ok', 'b-warn': 'badge-warn', 'b-bad': 'badge-danger', 'b-unl': 'badge-violet', 'b-info': 'badge-info' };
export const badge = (cls, icon, text) => h('span', { class: 'badge ' + (BM[cls] || cls) }, icon ? ic(icon, 'xs') : null, text);

/* ---------- license helpers ---------- */
export function info(u) {
  const now = Date.now(), left = (u.exp - now) / DAY;
  if (u.exp <= now) return { st: 'expired', days: 0 };
  if (left > UNL) return { st: 'unl', days: Infinity };
  const d = Math.ceil(left);
  return d <= SOON ? { st: 'soon', days: d } : { st: 'active', days: d };
}
export const stTxt = (st) => L('st_' + st);
export const stIcon = (st) => st === 'active' ? '#i-check-c' : st === 'soon' ? '#i-clock' : st === 'unl' ? '#i-infinity' : '#i-x-c';
export const match = (i) => S.flt === 'all' || (S.flt === 'active' && i.st !== 'expired') || S.flt === i.st;
export const codesOf = (u) => S.codes.filter((c) => c.used && String(c.used.by).toLowerCase() === u.name.toLowerCase());

export const SORTS = {
  created_desc: (a, b) => b.u.created - a.u.created, created_asc: (a, b) => a.u.created - b.u.created,
  expires_asc: (a, b) => (a.u.exp || 0) - (b.u.exp || 0), expires_desc: (a, b) => (b.u.exp || 0) - (a.u.exp || 0),
  name_asc: (a, b) => String(a.u.name).localeCompare(String(b.u.name)), name_desc: (a, b) => String(b.u.name).localeCompare(String(a.u.name))
};
export const KP = [['all', 'k.all', 'n.all', '#i-grid', ''], ['active', 'k.active', 'n.active', '#i-check-c', 'ok'], ['soon', 'k.soon', 'n.soon', '#i-clock', 'warn'], ['expired', 'k.expired', 'n.expired', '#i-x-c', 'danger'], ['unl', 'k.unl', 'n.unl', '#i-infinity', 'violet']];
export const AMAP = { gen: 'a.gen', addDays: 'a.extend', revoke: 'a.revoke', delUser: 'a.delUser', createUser: 'a.user', resetPass: 'a.pass', delCode: 'a.delCode', orderOk: 'a.orderOk', delOrder: 'a.delOrder', setCfg: 'a.cfg', userPatch: 'a.patch', unsuspend: 'a.unsuspend', unlimited: 'a.unlimited', limit: 'a.limit', resetSv: 'a.rdev', auditClear: 'a.auditClear', exportLic: 'a.export', login_fail: 'a.loginFail' };
export const AMAPR = Object.fromEntries(Object.entries(AMAP).map(([k, v]) => [v, k]));

/* ---------- api wrapper (all calls go through frozen api.js) ---------- */
export async function call(op, body) { return API.adminOp(op, body, S.key); }

/* ---------- prefs: font/accent/size + theme (spec §6 key) ---------- */
export const FONTS = [['font0', 'Estedad,system-ui,-apple-system,"Segoe UI",Tahoma,sans-serif'], ['font1', 'Vazirmatn,Tahoma,sans-serif'], ['font2', 'Tahoma,sans-serif'], ['font3', 'system-ui,-apple-system,"Segoe UI",sans-serif']];
export const ACC = ['#d4af37', '#4c8dff', '#2fbf86', '#ec5f8f', '#8b6cff', '#ff8a3d'];
export let look = {};
try { look = JSON.parse(localStorage.getItem(K.look)) || {}; } catch (e) { look = {}; }
const mix = (x, t2, p) => {
  const n = parseInt(x.slice(1), 16);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (t2 - v) * p).toString(16).padStart(2, '0')).join('');
};
export function themeNow() {
  let th = null;
  try { th = localStorage.getItem(K.theme); } catch (e) {}
  return th || look.th || 'dark';
}
export function applyLook() {
  const hEl = document.documentElement, s = hEl.style;
  const th = themeNow();
  hEl.dataset.theme = th;
  const mt = document.querySelector('meta[name=theme-color]');
  if (mt) mt.content = th === 'light' ? '#f1f5fb' : '#070d19';
  ['--accent', '--accent-hover', '--accent-2', '--accent-soft', '--accent-text', '--border-strong'].forEach((v) => s.removeProperty(v));
  if (look.ac) {
    const n = parseInt(look.ac.slice(1), 16), lr = (.2126 * (n >> 16) + .7152 * ((n >> 8) & 255) + .0722 * (n & 255)) / 255;
    s.setProperty('--accent', look.ac);
    s.setProperty('--accent-hover', mix(look.ac, 255, .18));
    s.setProperty('--accent-2', mix(look.ac, 255, .34));
    s.setProperty('--accent-soft', 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',.16)');
    s.setProperty('--border-strong', 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',.36)');
    s.setProperty('--accent-text', lr > .62 ? '#0f172a' : '#ffffff');
  }
  s.setProperty('--font', FONTS[look.ft || 0][1]);
  s.setProperty('--fs', [14, 15, 17][look.sz == null ? 1 : look.sz] + 'px');
  const on = (id, v) => $$(id + ' button').forEach((b) => b.classList.toggle('active', b.dataset.v === String(v)));
  on('#lTh', th); on('#lSz', look.sz == null ? 1 : look.sz);
  $$('#lAc i').forEach((i) => i.classList.toggle('active', i.dataset.c === look.ac));
  const lf = $('#lFt'); if (lf) lf.value = look.ft || 0;
}
export function setLook(o) {
  Object.assign(look, o);
  try { localStorage.setItem(K.look, JSON.stringify(look)); } catch (e) {}
  if (o.th != null) { try { localStorage.setItem(K.theme, o.th); } catch (e) {} }
  applyLook();
}
export function resetLook() {
  look = {};
  try { localStorage.removeItem(K.look); localStorage.removeItem(K.theme); } catch (e) {}
  applyLook();
}

/* ---------- misc ---------- */
export async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) { return false; }
}
export function debounce(fn, ms) {
  let t2 = null;
  return function () { const a = arguments, self = this; clearTimeout(t2); t2 = setTimeout(() => fn.apply(self, a), ms); };
}

/* ---------- local admin audit log (this browser, wiped on logout) ---------- */
export function logA(a, target, outcome, details) {
  S.audit.unshift({ t: Date.now(), a: a, tg: String(target == null ? '—' : target), o: outcome || 'ok', d: String(details || '') });
  if (S.audit.length > 300) S.audit.length = 300;
  try { localStorage.setItem(K.audit, JSON.stringify(S.audit)); } catch (e) {}
}
export function logAClear() {
  S.audit = [];
  try { localStorage.removeItem(K.audit); } catch (e) {}
}
