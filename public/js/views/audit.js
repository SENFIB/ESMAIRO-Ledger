/* ESMAIRO Admin — audit view (spec §6): search + action/outcome filters,
   table time/action/target/details/actor/outcome, prev/next + pageOf, empty/error states. */
import { S, $, L, num, call, AMAP, AMAPR, logAClear } from '../utils.js';
import { toast, askConfirm, emptyBox } from '../ui.js';
import { badge, dtF } from '../utils.js';

const AU_PS = 10;

export async function render() {
  const qEl = $('#auQ');
  const q = qEl ? (qEl.value || '').trim() : '';
  const actEl = $('#auAction'), outEl = $('#auOut');
  const act = actEl ? actEl.value : '', out = outEl ? outEl.value : '';
  const r = await call('audit', { q, action: act ? AMAPR[act] : '', out, page: S.auPage + 1, size: AU_PS });
  const tbl = $('#auTbl'); if (!tbl) return;
  tbl.textContent = '';
  tbl.appendChild(mk('thead', {}, mk('tr', {},
    ['audit.time', 'audit.action', 'audit.target', 'audit.details', 'audit.outcome'].map((k) => mk('th', { text: L(k) })))));
  const tb = mk('tbody', {});
  if (!r || !r.ok) {
    const tr0 = mk('tr', {});
    tr0.appendChild(mk('td', { attrs: { colspan: '5' } }, emptyBox(L('err.net'))));
    tb.appendChild(tr0); tbl.appendChild(tb); return;
  }
  const items = (r.items || []).map((e) => ({ t: e.ts, a: AMAP[e.a] || e.a, tg: e.tg || '—', o: e.o === 1 ? 'ok' : 'fail', d: e.d || '' }));
  if (!items.length) {
    const tr0 = mk('tr', {});
    tr0.appendChild(mk('td', { attrs: { colspan: '5' } }, emptyBox(L('audit.none'))));
    tb.appendChild(tr0);
  }
  items.forEach((e) => {
    tb.appendChild(mk('tr', {},
      mk('td', { text: dtF(e.t) }),
      mk('td', {}, mk('b', { text: L(e.a) })),
      mk('td', { attrs: { dir: 'auto' }, text: e.tg }),
      mk('td', { attrs: { dir: 'auto' }, class: 'muted', text: e.d || '—' }),
      mk('td', {}, e.o === 'ok' ? badge('b-ok', 'i-check-c', L('audit.ok')) : badge('b-bad', 'i-x-c', L('audit.fail')))));
  });
  tbl.appendChild(tb);
  const pages = Math.max(1, r.totalPages || 1), page = Math.min(Math.max(1, r.page || 1), pages);
  S.auPage = page - 1;
  const pg = $('#auPage');
  if (pg) {
    const total = r.total || 0;
    const a = Math.min((page - 1) * AU_PS + 1, Math.max(total, 1));
    const b = Math.min(page * AU_PS, total);
    pg.textContent = L('pg.range', { a: num(a), b: num(b), t: num(total) });
  }
  const pv = $('#auPrev'); if (pv) pv.disabled = page <= 1;
  const nx = $('#auNext'); if (nx) nx.disabled = page >= pages;
}

function mk(tag, props) {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'attrs') for (const a in v) e.setAttribute(a, v[a]);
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

export function wire() {
  const q = $('#auQ');
  if (q) q.addEventListener('input', () => { S.auPage = 0; render(); });
  const a = $('#auAction'); if (a) a.onchange = () => { S.auPage = 0; render(); };
  const o = $('#auOut'); if (o) o.onchange = () => { S.auPage = 0; render(); };
  const pv = $('#auPrev'); if (pv) pv.onclick = () => { if (S.auPage > 0) { S.auPage--; render(); } };
  const nx = $('#auNext'); if (nx) nx.onclick = () => { S.auPage++; render(); };
  const clr = $('#auClear');
  if (clr) clr.onclick = async () => {
    if (!(await askConfirm({ title: L('audit.clear'), text: L('cf.clearAudit'), danger: true }))) return;
    const r = await call('auditClear');
    if (r && r.err) { toast(L('err.server')); return; }
    logAClear();
    S.auPage = 0;
    render();
    toast(L('msg.done'));
  };
}
