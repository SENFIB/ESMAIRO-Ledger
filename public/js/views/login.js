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
  if (go) go.onclick = submit;
  const inp = $('#keyIn');
  if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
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
}

async function submit() {
  const btn = $('#keyGo');
  const err = $('#keyErr');
  if (btn && btn.disabled) return;
  if (err) err.textContent = '';
  if (btn) { btn.disabled = true; btn.textContent = L('login.go') + '…'; }
  try {
    await enterFn();
  } finally {
    if (btn) { btn.disabled = false; btn.textContent = L('login.go'); }
  }
}

/** chip states: checking | online | offline | maintenance */
function setChip(state) {
  const dot = $('#loginDot'), txt = $('#loginTxt');
  if (!dot || !txt) return;
  dot.className = 'dot ' + (state === 'online' ? 'on' : state === 'maintenance' ? 'warn' : state === 'offline' ? 'off' : 'checking');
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
  btn.disabled = true;
  const tick = () => {
    btn.textContent = L('err.rate') + ' (' + n + ')';
    if (n <= 0) { clearInterval(rateT); btn.disabled = false; btn.textContent = L('login.go'); return; }
    n--;
  };
  tick();
  rateT = setInterval(tick, 1000);
}
