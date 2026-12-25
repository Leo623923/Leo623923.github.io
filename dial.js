// The frequency scale: the same instrument everywhere, drawn in the engraved line of the spacecraft.
// base, shutter and glass are separate drawings so the glass can slide. mountDial() is the version that stands at the foot of a room.
export const PLACES = [
  { id: 'stars', o: 56.7, name: 'Neutron star search' }, { id: 'paintings', o: 49, name: 'Art' }, { id: 'universe', o: 37.2, name: 'The expanding universe' },
  { id: 'nmr', o: 24.3, name: 'Pulsed NMR' }, { id: 'film', o: 10, name: 'Magnet to Brain' }, { id: 'leo', o: 1.2, name: 'Leo Barassi' }];
export const dialX = (o) => (.70 + (59.5 - o) * 14.6 / 59.5) / 16;                      // octaves above one per second, to a fraction of the width
const K = '#171719', B = '#F0E9D8', V = '#D9432F', X = (o) => +(dialX(o) * 2400).toFixed(1);
const screw = (x, y, a, r = 13) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${B}" stroke="${K}" stroke-width="3"/><path d="M${x - r * .62} ${y}h${r * 1.24}" stroke="${K}" stroke-width="4" transform="rotate(${a} ${x} ${y})"/><path d="M${x - r * .5} ${y + r * .55}a${r * .75} ${r * .75} 0 0 0 ${r} 0" fill="none" stroke="${K}" stroke-width="1.4"/>`;
const SPECTRUM = ['#5b2bb0', '#2b3fd6', '#1c8fd0', '#2f9e4f', '#d8c832', '#e0862a', '#cf3a2a'];
export function dialBase() {
  let s = `<rect x="11" y="20" width="2378" height="260" rx="7" fill="${K}" stroke="${B}" stroke-width="3.5"/>`, d = '';
  for (let i = 0; i < 9; i++) { const w = (3.4 - i * .34).toFixed(2); s += `<path d="M22 ${29 + i * 3.9}H2378" stroke="${B}" stroke-width="${w * .5}" opacity="${.9 - i * .07}"/><path d="M22 ${271 - i * 3.4}H2378" stroke="${B}" stroke-width="${Math.max(.4, .95 - i * .09)}" opacity="${.42 - i * .035}"/>`; }   // light rakes down from above, as it does on the craft
  s += `<rect x="62" y="58" width="2276" height="184" fill="${K}" stroke="${B}" stroke-width="3"/><rect x="73" y="66" width="2254" height="168" fill="${B}"/>`;
  for (let i = 0; i < 7; i++) s += `<path d="M73 ${67.5 + i * 3.2}H2327" stroke="${K}" stroke-width="${(2.6 - i * .36).toFixed(2)}" opacity="${(.85 - i * .09).toFixed(2)}"/>`;   // the shadow the frame throws on the card
  for (let i = 0; i < 9; i++) d += `M${74 + i * 3} ${72 + i * 3}V233`; s += `<path d="${d}" stroke="${K}" stroke-width="1" opacity=".5"/>`;
  const x0 = X(49.5), w = (X(48.5) - x0) / 7; SPECTRUM.forEach((c, i) => { s += `<rect x="${(x0 + i * w).toFixed(1)}" y="66" width="${(w + .5).toFixed(1)}" height="168" fill="${c}"/>`; }); s += `<path d="M${x0} 66V234M${X(48.5)} 66V234" stroke="${K}" stroke-width="3"/>`;
  let a = '', b = '', c = ''; for (let o = 0; o <= 59; o++) { const p = `M${X(o)} 74v`; if (o % 10 === 0) a += p + 48; else if (o % 5 === 0) b += p + 34; else c += p + 20; } s += `<path d="${a}" stroke="${K}" stroke-width="6"/><path d="${b}" stroke="${K}" stroke-width="4"/><path d="${c}" stroke="${K}" stroke-width="3"/>`;
  s += `<path d="${[54.4, 38.5, 30.5, 14.3, 4.3].map((o) => `M${X(o)} 184v34`).join('')}" stroke="${K}" stroke-width="3"/>`;
  for (const o of [50, 40, 30, 20, 10, 0]) s += `<text x="${o === 50 ? X(o) - 16 : X(o)}" y="164" ${o === 50 ? 'text-anchor="end"' : ''} class="n">${o}</text>`;
  for (const [x, t] of [[208, 'X-ray'], [382, 'UV'], [694, 'Infrared'], [1025, 'Microwave'], [1471, 'Radio'], [1953, 'Sound'], [2216, 'Hand']]) s += `<text x="${x}" y="215">${t}</text>`;
  for (const [x, y, r] of [[37, 47, 24], [37, 253, 70], [2363, 47, -38], [2363, 253, 8]]) s += screw(x, y, r); return s;
}
export function dialShutter() { let s = `<rect x="123" y="50" width="54" height="200" fill="${B}" stroke="${K}" stroke-width="3.5"/>`; for (let i = 0; i < 12; i++) s += `<path d="M${128 + i * 4} 52V248" stroke="${K}" stroke-width="${(3 - Math.abs(i - 3) * .32).toFixed(2)}" opacity="${i < 8 ? .35 + i * .05 : .8}"/>`; return s + screw(150, 74, 30, 11) + screw(150, 226, 100, 11); }
export function dialGlass() {
  const grip = (y) => { let s = `<rect x="80" y="${y}" width="140" height="44" rx="4" fill="${B}" stroke="${K}" stroke-width="4"/>`, n = 26; for (let i = 1; i < n; i++) { const u = i / n, x = 80 + 140 * u, w = .7 + 3.2 * Math.pow(Math.abs(u - .36) / .64, 1.3); s += `<path d="M${x.toFixed(1)} ${y + 3}v38" stroke="${K}" stroke-width="${w.toFixed(2)}"/>`; } return s; };
  return `<rect x="92" y="46" width="116" height="208" fill="#fff" fill-opacity=".26" stroke="${K}" stroke-width="3"/><path d="M104 150L150 62M104 176L164 62M172 238L200 184" stroke="#fff" stroke-width="5" opacity=".75"/><path d="M150 46V254" stroke="${V}" stroke-width="5"/>${grip(3)}${grip(253)}`;
}
const svg = (cls, w, inner) => `<svg class="${cls}" viewBox="0 0 ${w} 300" preserveAspectRatio="none" aria-hidden="true" focusable="false">${inner}</svg>`;
export const dialArt = () => svg('b', 2400, dialBase()) + svg('s', 300, dialShutter()) + svg('c', 300, dialGlass());
const put = (el, o, hot) => { el.querySelector('.c').style.left = (dialX(o) - .0625) * 100 + '%'; el.querySelector('.s').style.left = (dialX(Math.abs(o - 49) < 1.4 && hot ? 47.05 : 49) - .0625) * 100 + '%'; };

export function mountDial(host, cur, go, { up = false } = {}) {
  const here = PLACES.find((p) => p.id === cur), nav = document.createElement('nav'); nav.className = 'shelf'; nav.setAttribute('aria-label', 'Places, by frequency'); nav.classList.toggle('up', up);
  nav.innerHTML = `<a class="end" href="#atlas" data-go="atlas">Atlas</a><div class="win"><div class="dial">${dialArt()}${PLACES.map((p) => `<a href="#${p.id}" data-go="${p.id}" style="left:${dialX(p.o) * 100}%"${p.id === cur ? ' aria-current="page"' : ''}><span>${p.name}</span></a>`).join('')}</div></div><a class="end" href="#cv" data-go="cv">CV</a>`;
  host.append(nav); const dial = nav.querySelector('.dial'), win = nav.querySelector('.win'); put(dial, here.o, true);
  const centre = () => { if (win.scrollWidth > win.clientWidth + 2) win.scrollLeft = dialX(here.o) * dial.offsetWidth - win.clientWidth / 2; }; requestAnimationFrame(centre); addEventListener('resize', centre);
  for (const a of dial.querySelectorAll('a')) { const p = PLACES.find((q) => q.id === a.dataset.go); for (const [n, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) a.addEventListener(n, () => put(dial, v ? p.o : here.o, true)); }
  nav.addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); if (!a) { if (!nav.classList.contains('up')) nav.classList.toggle('peek'); return; } if (e.metaKey || e.ctrlKey) return; e.preventDefault(); if (a.closest('.dial') && matchMedia('(hover:none)').matches && !nav.classList.contains('up') && !nav.classList.contains('peek')) { nav.classList.add('peek'); return; } go(a.dataset.go); });
  return { nav, up(v) { nav.classList.toggle('up', v); if (v) nav.classList.remove('peek'); }, close() { removeEventListener('resize', centre); nav.remove(); } };
}
