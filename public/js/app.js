/* ESMAIRO Admin — app shell (spec §6): hash routes, theme, language, session,
   sidebar+header, auto-refresh 60s, boot. Views own their pages. */
import { S, $, $$, L, errT, num, K, LOCALE, call, sessLoad, sessSave, sessClear, applyLook, setLook, themeNow, logAClear, h } from './utils.js';
import { toast, confirmDialog, closeDrawer, emptyBox } from './ui.js';
import * as VLogin from './views/login.js';
import * as VOverview from './views/overview.js';
import * as VLic from './views/licenses.js';
import * as VAudit from './views/audit.js';
import * as VSet from './views/settings.js';
import * as VCodes from './views/codes.js';
import * as VOrders from './views/orders.js';

/* ---------- routes (spec §6: #/overview|licenses|audit|settings + retained codes/orders) ---------- */
const TABS = { overview: '#tOverview', users: '#tUsers', codes: '#tCodes', orders: '#tOrders', audit: '#tAudit', set: '#tSet' };
const HASH2TAB = { overview: 'overview', licenses: 'users', users: 'users', codes: 'codes', orders: 'orders', audit: 'audit', settings: 'set', set: 'set' };
const TAB2HASH = { overview: 'overview', users: 'licenses', codes: 'codes', orders: 'orders', audit: 'audit', set: 'settings' };
let cur = 'overview';

export function setTab(name) {
  if (!TABS[name]) name = 'overview';
  cur = name;
  $$('.nav-item').forEach((x) => x.classList.toggle('active', x.dataset.tab === name));
  Object.keys(TABS).forEach((k) => { const el = $(TABS[k]); if (el) el.classList.toggle('hide', k !== name); });
  if (name === 'audit') VAudit.render();
  if (name === 'overview') VOverview.render();
  try { const want = '#/' + TAB2HASH[name]; if (location.hash !== want) history.replaceState(null, '', want); } catch (e) {}
}
function onHash() {
  const raw = (location.hash || '').replace(/^#\/?/, '');
  const tab = HASH2TAB[raw];
  if (tab && tab !== cur) setTab(tab);
}
addEventListener('hashchange', onHash);

/* ---------- data ---------- */
export async function load() {
  const [u, c, o] = await Promise.all([call('users'), call('codes'), call('orders')]);
  S.lastErr = (u && u.err) || '';
  if (!u || !u.users) return false;
  S.users = u.users; S.codes = (c && c.codes) || []; S.orders = (o && o.orders) || [];
  return true;
}
export async function reload() { if (await load()) renderAll(); else logout(); }

export function renderAll() {
  const st = $('#stamp');
  if (st) st.textContent = L('top.stamp') + ' ' + new Date().toLocaleTimeString(LOCALE[S.LANG], { hour: '2-digit', minute: '2-digit' });
  VLic.renderStats(); VLic.renderUsers(); VOrders.render(); VCodes.render(); VOverview.render(); VAudit.render();
}

/* ---------- auth (key lives only in sessionStorage) ---------- */
export function showMain(on) {
  const a = $('#vLogin'), b = $('#vMain');
  if (a) a.classList.toggle('hide', on);
  if (b) b.classList.toggle('hide', !on);
  if (on) { const hn = (location.hash || '').replace(/^#\/?/, ''); setTab(HASH2TAB[hn] || 'overview'); }
}
export function logout() {
  S.key = '';
  sessClear();
  logAClear(); // the audit log belongs to this admin session
  showMain(false);
}
export async function enter() {
  const inp = $('#keyIn');
  const k = inp ? inp.value.trim() : '';
  if (!k) return;
  S.key = k;
  const err = $('#keyErr'); if (err) { err.textContent = ''; err.classList.add('hide'); }
  if (await load()) {
    sessSave(k);
    showMain(true);
    renderAll();
    await loadCfg(); VSet.fillCfg();
    VLic.logLoginOk();
  } else {
    S.key = '';
    if (S.lastErr === 'rate') { VLogin.rateCountdown(30); if (err) { err.textContent = errT('rate'); err.classList.remove('hide'); } }
    else if (err) { err.textContent = errT('unauthorized'); err.classList.remove('hide'); }
    VLic.logLoginFail();
  }
}

/* ---------- brand / config ---------- */
const CK = ['brand', 'brandEn', 'brandAr', 'power', 'powerEn', 'powerAr', 'contact', 'site'];
export function showBrand() {
  const b = S.cfg.brand || 'ESMAIRO Admin Ledger';
  $$('.bn').forEach((x) => { x.textContent = b; });
  const ttl = $('#ttl');
  if (ttl) ttl.textContent = b + ' · ' + L('ttl.suffix');
  document.title = b + ' · ' + L('ttl.suffix'); // brand stays the program name (standing rule)
  const pvB = $('#pvB'); if (pvB) pvB.textContent = b;
  const pvP = $('#pvP'); if (pvP) pvP.textContent = S.cfg.power || 'قدرت گرفته از اسمایرو';
}
export async function loadCfg() {
  const c = await window.AdminAPI.getConfig();
  S.connOk = !!c;
  if (c) {
    CK.forEach((k) => { S.cfg[k] = c[k] || ''; });
    Object.assign(S.cfg, c);
  }
  VLogin.updateStatus(c);
  showBrand();
  return c;
}

/* ---------- language ---------- */
export function applyLang() {
  const html = document.documentElement;
  html.lang = S.LANG; html.dir = S.LANG === 'en' ? 'ltr' : 'rtl';
  $$('[data-t]').forEach((e) => { e.textContent = L(e.dataset.t); });
  $$('[data-t-ph]').forEach((e) => { e.placeholder = L(e.dataset.tPh); });
  $$('[data-t-title]').forEach((e) => { e.title = L(e.dataset.tTitle); e.setAttribute('aria-label', L(e.dataset.tTitle)); });
  $$('.lang-select').forEach((s) => { s.value = S.LANG; });
  try { localStorage.setItem(K.lang, S.LANG); } catch (e) {}
  showBrand();
  const main = $('#vMain');
  if (main && !main.classList.contains('hide')) renderAll();
}
export function setLang(l) {
  if (!window.I18N[l] || l === S.LANG) return;
  S.LANG = l;
  applyLang();
}

/* ---------- shell wiring ---------- */
function wireShell() {
  const appShell = $('#appShell');
  const sbO = (v) => { if (appShell) appShell.classList.toggle('nav-open', v); };
  const menuBtn = $('#menuBtn'); if (menuBtn) menuBtn.onclick = () => sbO(true);
  const sbClose = $('#sbClose'); if (sbClose) sbClose.onclick = () => sbO(false);
  const sbBack = $('#sbBack'); if (sbBack) sbBack.onclick = () => sbO(false);
  const sideNav = $('.sidebar-nav');
  if (sideNav) sideNav.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (b) setTab(b.dataset.tab);
    sbO(false);
  });
  $$('.lang-select').forEach((sel) => {
    sel.onchange = () => setLang(sel.value);
  });
  const toggleTheme = () => setLook({ th: themeNow() === 'dark' ? 'light' : 'dark' });
  const thm = $('#thm'); if (thm) thm.onclick = toggleTheme;
  const thmL = $('#thmLogin'); if (thmL) thmL.onclick = toggleTheme;
  const out = $('#out'); if (out) out.onclick = logout;
  const refresh = $('#refresh');
  if (refresh) refresh.onclick = () => { reload(); loadCfg().then(() => VSet.fillCfg()); toast(L('msg.refreshed')); };
  // '/' focuses the visible search box (doc بخش۸)
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || !S.key) return;
    const t = e.target;
    const tag = t && t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    e.preventDefault();
    let inp = null;
    for (const i of $$('input[type="search"]')) {
      const sec = i.closest('section');
      if (sec && !sec.classList.contains('hide')) { inp = i; break; }
    }
    if (!inp) { setTab('users'); inp = $('#q'); }
    if (inp) { inp.focus(); if (inp.select) inp.select(); }
  });
  // esc closes overlays (spec §2.3)
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const ask = $('#overlayAsk');
    if (ask && !ask.classList.contains('hide')) { const c = $('#askCancel'); if (c) c.click(); return; }
    const mc = $('#modalCreate');
    if (mc && !mc.classList.contains('hide')) { VLic.closeCreate(); return; }
    const dr = $('#drawer');
    if (dr && !dr.classList.contains('hide')) closeDrawer();
  });
  // pwa install + service worker (kept from the current panel)
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.dp = e; const inst = $('#inst'); if (inst) inst.hidden = false; });
  const inst = $('#inst');
  if (inst) inst.onclick = async () => { if (!S.dp) return; S.dp.prompt(); await S.dp.userChoice; S.dp = null; inst.hidden = true; };
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/admin-sw.js', { scope: '/admin' }).catch(() => {});
}

/* ---------- auto-refresh (spec §6: every 60s, toggleable, only valid session + visible page) ---------- */
let autoOn = true;
let autoT = null;
function autoTick() {
  if (!S.key) return;
  if (document.visibilityState !== 'visible') return;
  reload();
  loadCfg();
}
function startAutoRefresh() {
  autoT = setInterval(autoTick, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && S.key && autoOn) reload();
  });
  const b = $('#autoRef');
  if (b) b.onclick = () => {
    autoOn = !autoOn;
    b.setAttribute('aria-pressed', String(autoOn));
    b.classList.toggle('btn-primary', autoOn);
    b.classList.toggle('btn-ghost', !autoOn);
    if (autoOn) { autoT = setInterval(autoTick, 60000); toast(L('top.auto') + ' ✓'); }
    else { clearInterval(autoT); autoT = null; toast(L('top.auto') + ' ✗', 'info'); }
  };
}

/* ---------- boot ---------- */
export function boot() {
  wireShell();
  VLogin.wire({ enter: enter, recheck: () => loadCfg() });
  VLic.wire();
  VAudit.wire();
  VSet.wire();
  VCodes.wire();
  VOrders.wire();
  VOverview.wire();
  applyLang();
  applyLook();
  loadCfg().then(() => VSet.fillCfg());
  const sg = $('#sGenDays'); if (sg) sg.value = String(S.genDays);
  S.key = sessLoad();
  if (S.key) {
    (async () => {
      if (await load()) { showMain(true); renderAll(); await loadCfg(); VSet.fillCfg(); }
      else logout();
    })();
  }
  onHash();
  startAutoRefresh();
}
boot();
