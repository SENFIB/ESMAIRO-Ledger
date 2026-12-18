/* ESMAIRO Admin — internal icon set (sprite lives in admin4.html as <symbol>s). */
export const NS = 'http://www.w3.org/2000/svg';

/** Build an <svg><use href="#name"></svg> icon node. */
export function ic(name, cls) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('class', 'ic ' + (cls || ''));
  s.setAttribute('aria-hidden', 'true');
  const u = document.createElementNS(NS, 'use');
  u.setAttribute('href', '#' + name);
  s.appendChild(u);
  return s;
}
