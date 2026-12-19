/* ESMAIRO Admin — internal icon set (sprite lives in admin4.html as <symbol>s). */
export const NS = 'http://www.w3.org/2000/svg';

const SIZE = { sm: 'icon-sm', xs: 'icon-xs' };

/** Build an SVG icon node (class icon, optional icon-sm / icon-xs sizing). */
export function ic(name, cls) {
  const s = document.createElementNS(NS, 'svg');
  const extra = String(cls || '').split(/\s+/).filter(Boolean).map((c) => SIZE[c] || c).join(' ');
  s.setAttribute('class', ('icon ' + extra).trim());
  s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(NS, 'use');
  u.setAttribute('href', '#' + name);
  s.appendChild(u);
  return s;
}
