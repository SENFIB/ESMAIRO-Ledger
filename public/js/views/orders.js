/* ESMAIRO Admin — orders view (retained feature): stats + list with approve/delete. */
import { S, $, L, errT, num, dtF, ORD, call, logA } from '../utils.js';
import { toast, askConfirm, emptyBox } from '../ui.js';
import { badge } from '../utils.js';
import { ic } from '../icons.js';
import { reload } from '../app.js';

export function render() {
  const paid = S.orders.filter((o) => o.st === 'paid');
  const sum = paid.reduce((a, o) => a + (o.tx === 'manual' ? 0 : o.amount / 1e6), 0);
  const pend = S.orders.filter((o) => o.st !== 'paid' && Date.now() - o.created < ORD).length;
  const st = $('#oStats');
  if (st) {
    st.textContent = '';
    const info = document.createElement('div'); info.className = 'info';
    const mk = (label, val) => {
      const sp = document.createElement('span');
      sp.appendChild(document.createTextNode(label + ': '));
      const b = document.createElement('b'); b.textContent = val;
      sp.appendChild(b); return sp;
    };
    info.appendChild(mk(L('ord.paid'), num(paid.length)));
    const recv = mk(L('ord.received'), sum.toFixed(3) + ' USDT');
    const rcvB = recv.querySelector('b'); if (rcvB) rcvB.setAttribute('dir', 'ltr');
    info.appendChild(recv);
    info.appendChild(mk(L('ord.pend'), num(pend)));
    st.appendChild(info);
  }
  const box = $('#oList'); if (!box) return;
  box.textContent = '';
  if (!S.orders.length) { box.appendChild(emptyBox(L('ord.none'))); return; }
  S.orders.forEach((o) => {
    const b = o.st === 'paid' ? badge('b-ok', 'i-check-c', L('ord.paidB'))
      : Date.now() - o.created >= ORD ? badge('b-bad', 'i-x-c', L('ord.expiredB'))
      : badge('b-warn', 'i-clock', L('ord.waitB'));
    let tx = null;
    if (o.tx) tx = o.tx === 'manual'
      ? Object.assign(document.createElement('span'), { className: 'muted', textContent: L('ord.manual') })
      : Object.assign(document.createElement('code'), { textContent: String(o.tx).slice(0, 10) + '…' });
    const card = document.createElement('div'); card.className = 'code';
    const left = document.createElement('div');
    const who = document.createElement('b'); who.setAttribute('dir', 'auto'); who.textContent = o.u;
    left.appendChild(who);
    left.appendChild(document.createTextNode(' · ' + num(o.months) + ' ' + L('ord.months') + ' · '));
    const amt = document.createElement('code'); amt.setAttribute('dir', 'ltr'); amt.textContent = (o.amount / 1e6).toFixed(3) + ' USDT';
    left.appendChild(amt);
    left.appendChild(document.createElement('br'));
    const when = document.createElement('span'); when.className = 'muted';
    when.textContent = dtF(o.created) + (tx ? ' · ' : '');
    left.appendChild(when);
    if (tx) left.appendChild(tx);
    const right = document.createElement('div'); right.className = 'row';
    right.appendChild(b);
    if (o.st !== 'paid') {
      const okB = document.createElement('button'); okB.dataset.ok = o.id; okB.className = 'btn btn-ghost btn-sm';
      okB.appendChild(ic('i-check', 'xs')); okB.appendChild(document.createTextNode(L('ord.ok')));
      right.appendChild(okB);
    }
    const delB = document.createElement('button'); delB.dataset.od = o.id; delB.className = 'btn btn-danger btn-sm';
    delB.appendChild(ic('i-trash', 'xs')); delB.appendChild(document.createTextNode(L('ord.del')));
    right.appendChild(delB);
    card.appendChild(left); card.appendChild(right);
    box.appendChild(card);
  });
}

export function wire() {
  const box = $('#oList');
  if (box) box.addEventListener('click', async (e) => {
    const k = e.target.closest('button[data-ok]');
    if (k) {
      if (!(await askConfirm({ title: L('ord.ok'), text: L('cf.orderOk') }))) return;
      const r = await call('orderOk', { id: k.dataset.ok });
      if (r.err) { logA('a.orderOk', String(k.dataset.ok), 'fail', r.err); toast(errT(r.err)); return; }
      logA('a.orderOk', String(k.dataset.ok), 'ok'); toast(L('msg.done')); reload(); return;
    }
    const d = e.target.closest('button[data-od]');
    if (d) {
      if (!(await askConfirm({ title: L('ord.del'), text: L('cf.delOrder'), danger: true }))) return;
      const r = await call('delOrder', { id: d.dataset.od });
      if (r.err) { logA('a.delOrder', String(d.dataset.od), 'fail', r.err); toast(errT(r.err)); return; }
      logA('a.delOrder', String(d.dataset.od), 'ok'); toast(L('msg.done')); reload();
    }
  });
}
