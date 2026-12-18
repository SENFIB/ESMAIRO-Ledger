/* ESMAIRO Admin — UI primitives (spec §7): toast, openModal/askOverlay, confirmDialog,
   openDrawer, skeletonRows, stateBox — all built from the existing design system. */
import { h, clear, $, L } from './utils.js';
import { ic } from './icons.js';

/** toast (ok/bad/warn/info via message only — single toast node, same as before). */
export function toast(m) {
  const s = $('#toast span');
  if (!s) return;
  s.textContent = m;
  s.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => s.classList.remove('on'), 2200);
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
    okb.classList.toggle('danger', !!o.danger);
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
  try { await navigator.clipboard.writeText(txt); toast(L('msg.copied')); } catch (e) { toast(L('msg.copyFail')); }
}

/** openDrawer primitive — caller passes content nodes. */
export function openDrawer() {
  const dr = $('#drawer');
  if (!dr) return null;
  clear(dr);
  dr.classList.remove('hide');
  return dr;
}
export function closeDrawer() {
  const dr = $('#drawer');
  if (dr) dr.classList.add('hide');
}

/** loading skeleton rows (same glass surfaces, no new visuals). */
export function skeletonRows(n) {
  const wrap = h('div', {});
  for (let i = 0; i < (n || 5); i++) wrap.appendChild(h('div', { class: 'glass', style: 'height:44px;margin:8px 0;opacity:.6' }));
  return wrap;
}

/** stateBox — empty/error state with optional retry (existing .state-box look). */
export function stateBox(msg, onRetry) {
  const b = h('div', { class: 'state-box' },
    h('span', { class: 'st-ic' }, ic('i-info')),
    h('b', { text: msg }));
  if (onRetry) b.appendChild(h('button', { class: 'btn btn-ghost btn-sm', text: L('top.refresh'), on: { click: onRetry } }));
  return b;
}

/** emptyBox — the panel's standard empty state (kept identical). */
export function emptyBox(msg) {
  return h('div', { class: 'state-box' },
    h('span', { class: 'st-ic' }, ic('i-search')),
    h('b', { text: msg }),
    h('p', { text: L('c.emptySub') }));
}
