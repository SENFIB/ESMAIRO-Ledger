/* ESMAIRO Admin — codes view (retained feature): filter chips, list, copy, delete. */
import { S, $, $$, L, errT, num, dateF, call, logA } from '../utils.js';
import { toast, askConfirm, emptyBox, copy } from '../ui.js';
import { badge } from '../utils.js';
import { ic } from '../icons.js';

let cflt = 'all';

export function setCflt(v) { cflt = v; $$('#cf button').forEach((x) => x.classList.toggle('active', x.dataset.cf === v)); render(); }

export function render() {
  const list = S.codes.filter((c) => cflt === 'all' || (cflt === 'free' && !c.used) || (cflt === 'used' && c.used));
  const box = $('#cList'); if (!box) return;
  box.textContent = '';
  if (!list.length) { box.appendChild(emptyBox(L('codes.none'))); return; }
  list.forEach((c) => {
    const st = c.used
      ? badge('b-bad', 'i-x-c', L('ov.resUsed') + ' · ' + c.used.by + ' · ' + dateF(c.used.at))
      : badge('b-ok', 'i-check-c', L('cf.free'));
    const row = document.createElement('div');
    row.className = 'code';
    const left = document.createElement('div');
    const codeEl = document.createElement('code'); codeEl.textContent = c.code;
    left.appendChild(codeEl);
    left.appendChild(document.createTextNode(' '));
    const meta = document.createElement('span'); meta.className = 'muted';
    meta.textContent = '· ' + num(c.days) + ' ' + L('codes.days');
    left.appendChild(meta);
    const right = document.createElement('div'); right.className = 'row';
    right.appendChild(st);
    const copyB = document.createElement('button'); copyB.dataset.cc = c.code; copyB.className = 'btn btn-ghost btn-sm';
    copyB.appendChild(ic('i-copy', 'xs')); copyB.appendChild(document.createTextNode(L('c.copy')));
    right.appendChild(copyB);
    const delB = document.createElement('button'); delB.dataset.cd = c.code; delB.className = 'btn btn-danger btn-sm';
    delB.appendChild(ic('i-trash', 'xs')); delB.appendChild(document.createTextNode(L('codes.del')));
    right.appendChild(delB);
    row.appendChild(left); row.appendChild(right);
    box.appendChild(row);
  });
}

export function wire() {
  const host = $('#tCodes');
  if (host) host.addEventListener('click', async (e) => {
    const f = e.target.closest('button[data-cf]');
    if (f) { cflt = f.dataset.cf; $$('#cf button').forEach((x) => x.classList.toggle('active', x === f)); render(); return; }
    const c = e.target.closest('button[data-cc]');
    if (c) { copy(c.dataset.cc); return; }
    const d = e.target.closest('button[data-cd]');
    if (d) {
      if (!(await askConfirm({ title: L('codes.del'), text: L('cf.delCode'), danger: true }))) return;
      const r = await call('delCode', { code: d.dataset.cd });
      if (r.err) { logA('a.delCode', d.dataset.cd, 'fail', r.err); toast(errT(r.err)); return; }
      logA('a.delCode', d.dataset.cd, 'ok'); toast(L('msg.done'));
      import('../app.js').then((m) => m.reload());
    }
  });
  const cf = $('#copyFree');
  if (cf) cf.onclick = () => {
    const l = S.codes.filter((c) => !c.used).map((c) => c.code);
    if (!l.length) { toast(L('codes.noFree')); return; }
    copy(l.join('\n'));
  };
}
