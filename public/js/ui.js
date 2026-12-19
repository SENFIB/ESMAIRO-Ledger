/* ESMAIRO Admin — UI primitives (spec §7): toast, openModal/askOverlay, confirmDialog,
   openDrawer, skeletonRows, stateBox — v2.2 design system (toast-stack / drawer-overlay). */
import { h, clear, $, L } from './utils.js';
import { ic } from './icons.js';

const TOAST_ICON = { ok: 'i-check-c', bad: 'i-x-c', warn: 'i-alert', info: 'i-info' };
const TOAST_CLS = { ok: 'toast toast-ok', bad: 'toast toast-bad', warn: 'toast toast-warn', info: 'toast toast-info' };

/** toast — kind: ok|bad|warn|info (default ok), 4200ms, stacked in #toast-root. */
export function toast(m, kind) {
  const root = $('#toast-root');
  if (!root) return;
  const k = TOAST_ICON[kind] ? kind : 'ok';
  const el = h('div', { class: TOAST_CLS[k] },
    h('span', { class: 'toast-icon' }, ic(TOAST_ICON[k], 'sm')),
    h('span', { text: String(m) }),
    h('button', {
      class: 'toast-close', 'aria-label': 'close', title: L('c.close'),
      on: { click: () => el.remove() }
    }, ic('i-x', 'xs')));
  root.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

/** openModal-style prompt: {title,text,input,value,placeholder,ok,danger} → Promise<value|null> */
export function askOverlay(o) {
  return new Promise((res) => {
    const ov = $('#overlayAsk');
    if (!ov) { res(null); return; }
    $('#askTitle').textContent = o.title || '';
    $('#askText').textContent = o.text || '';
    const w = $('#askInputWrap'), inp = $('#askInput');
    w.classList.toggle('hide', !o.input);
    if (o.input) { inp.value = o.value || ''; inp.placeholder = o.placeholder || ''; }
    const okb = $('#askOk');
    okb.classList.toggle('btn-danger-solid', !!o.danger);
    okb.textContent = o.ok || L('m.ok');
    ov.classList.remove('hide');
    const done = (v) => {
      ov.classList.add('hide'); okb.onclick = null; $('#askCancel').onclick = null;
      ov.onclick = null; inp.onkeydown = null;
      document.removeEventListener('keydown', onKey);
      res(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') done(null); };
    okb.onclick = () => done(o.input ? inp.value : true);
    $('#askCancel').onclick = () => done(null);
    ov.onclick = (e) => { if (e.target === ov) done(null); };
    document.addEventListener('keydown', onKey);
    if (o.input) {
      setTimeout(() => { inp.focus(); inp.select(); }, 0);
      inp.onkeydown = (e) => { if (e.key === 'Enter') done(inp.value); };
    }
  });
}

/** confirmDialog — same visual as askOverlay, boolean result. */
export function confirmDialog(o) { return askOverlay(o); }
/** input prompt (same modal, input forced on). */
export function askInput(o) { return askOverlay(Object.assign({}, o, { input: true })); }
/** legacy names used across views */
export const askConfirm = confirmDialog;

/** copy helper with toasts (spec: msg.copied / msg.copyFail). */
export async function copy(txt) {
  try { await navigator.clipboard.writeText(txt); toast(L('msg.copied')); } catch (e) { toast(L('msg.copyFail'), 'bad'); }
}

/** openDrawer primitive — reveals overlay + panel together. */
export function openDrawer() {
  const dr = $('#drawer'), back = $('#drawerBack');
  if (!dr) return null;
  clear(dr);
  dr.classList.remove('hide');
  if (back) back.classList.remove('hide');
  return dr;
}
export function closeDrawer() {
  const dr = $('#drawer'), back = $('#drawerBack');
  if (dr) dr.classList.add('hide');
  if (back) back.classList.add('hide');
}

/** loading skeleton rows (spec §4: shimmer lines). */
export function skeletonRows(n) {
  const wrap = h('div', { class: 'item-list' });
  for (let i = 0; i < (n || 5); i++) wrap.appendChild(h('div', { class: 'skeleton', style: 'margin:10px 0' }));
  return wrap;
}

/** stateBox — empty/error state with optional retry (spec §4). */
export function stateBox(msg, onRetry) {
  const b = h('div', { class: 'state-box' },
    h('span', { class: 'state-icon' }, ic('i-info')),
    h('h3', { text: msg }));
  if (onRetry) b.appendChild(h('button', { class: 'btn btn-ghost btn-sm', text: L('top.refresh'), on: { click: onRetry } }));
  return b;
}

/** emptyBox — the panel's standard empty state. */
export function emptyBox(msg) {
  return h('div', { class: 'state-box' },
    h('span', { class: 'state-icon' }, ic('i-search')),
    h('h3', { text: msg }),
    h('p', { text: L('c.emptySub') }));
}
