/* ESMAIRO Admin — login view (spec §6): brand card, key input + eye, status chip
   (checking/online/offline/maintenance), refresh, rate-limit countdown, lang + theme. */
import { S, $, $$, L, errT } from '../utils.js';
import { toast } from '../ui.js';

let recheck = null;
let enterFn = null;
let rateT = null;

export function wire({ enter, recheck: rc }) {
  enterFn = enter;
  recheck = rc;
  const go = $('#keyGo');
  const form = go && go.closest('form');
  if (form) form.onsubmit = (e) => { e.preventDefault(); submit(); };
  else if (go) go.onclick = submit;
  const eyeB = $('#keyEye');
  if (eyeB) eyeB.onclick = () => {
    const i = $('#keyIn'); if (!i) return;
    const show = i.type === 'password';
    i.type = show ? 'text' : 'password';
    eyeB.setAttribute('aria-label', show ? L('login.eyeHide') : L('login.eyeShow'));
    eyeB.title = show ? L('login.eyeHide') : L('login.eyeShow');
    const use = eyeB.querySelector('use');
    if (use) use.setAttribute('href', show ? '#i-eye-off' : '#i-eye');
  };
  const statusRe = $('#statusRe');
  if (statusRe) statusRe.onclick = () => { setChip('checking'); if (recheck) recheck(); };
  setTimeout(() => { const i = $('#keyIn'); if (i) i.focus(); }, 40);
}

async function submit() {
  const btn = $('#keyGo');
  const err = $('#keyErr');
  if (btn && btn.disabled) return;
  if (err) { err.textContent = ''; err.classList.add('hide'); }
  const lbl = btn && btn.querySelector('span');
  if (btn) btn.disabled = true;
  if (lbl) lbl.textContent = L('login.go') + '…';
  try {
    await enterFn();
  } finally {
    if (btn) btn.disabled = false;
    if (lbl) lbl.textContent = L('login.go');
  }
}

/** chip states: checking | online | offline | maintenance */
function setChip(state) {
  const dot = $('#loginDot'), txt = $('#loginTxt');
  if (!dot || !txt) return;
  dot.className = 'dot ' + (state === 'online' ? 'ok' : state === 'maintenance' ? 'warn' : state === 'offline' ? 'bad' : '');
  if (state === 'checking') dot.removeAttribute('data-icon');
  else dot.setAttribute('data-icon', state === 'online' ? 'i-check-c' : state === 'maintenance' ? 'i-alert' : 'i-x-c');
  txt.textContent = state === 'checking' ? L('login.checking')
    : state === 'maintenance' ? L('set.maintOn')
    : state === 'online' ? L('login.on')
    : L('login.off');
}

/** called by app.loadCfg with the /api/config payload (null = unreachable). */
export function updateStatus(cfg) {
  if (!cfg) { setChip('offline'); return; }
  if (Number(cfg.maintenanceMode) === 1) { setChip('maintenance'); return; }
  setChip('online');
}

/** rate-limit countdown (spec §6): seconds on the login button. */
export function rateCountdown(sec) {
  const btn = $('#keyGo');
  if (!btn) return;
  clearInterval(rateT);
  let n = sec || 30;
  const err = $('#keyErr');
  btn.disabled = true;
  const tick = () => {
    if (err) { err.textContent = L('err.rate') + ' (' + n + ')'; err.classList.remove('hide'); }
    if (n <= 0) {
      clearInterval(rateT);
      btn.disabled = false;
      if (err) { err.textContent = ''; err.classList.add('hide'); }
      return;
    }
    n--;
  };
  tick();
  rateT = setInterval(tick, 1000);
}
