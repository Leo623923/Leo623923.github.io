// Every place has an address, and this is the only file that moves between them.
import { fit } from './fit.js';
import { mountDial, PLACES } from './dial.js';
import { depart, has, noted } from './hand.js';
const ROOT = new URL('.', import.meta.url), body = document.body, $ = (s) => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// On the public site an address is a path (/nmr/). In the preview only the part after # reaches the address bar, so it is #nmr there.
export const PATHS = document.documentElement.hasAttribute('data-paths');
const MAP = { atlas: { t: 'Octaves, by Leo Barassi' }, stars: { t: 'The neutron star search', mod: 'xdin' }, paintings: { t: 'Art', art: true }, universe: { t: 'The expanding universe', mod: 'cosmos' }, nmr: { t: 'Pulsed NMR', mod: 'nmr' }, film: { t: 'Magnet to Brain', mod: 'tv' }, leo: { t: 'Leo Barassi', page: 'top' }, physics: { t: 'Leo Barassi, astrophysics', page: 'physics' }, finance: { t: 'Leo Barassi, finance', page: 'finance' }, cv: { t: 'Leo Barassi, CV and email', page: 'cv' } };
const OLD = { art: 'paintings', cosmos: 'universe', brain: 'film', credits: 'leo' };
export const Oct = { room: null, busy: false, cur: 'atlas', A: null, calm };
const here = () => { const v = PATHS ? (location.pathname.slice(ROOT.pathname.length).split('/')[0] || location.hash.slice(1)) : location.hash.slice(1); return MAP[v] ? v : OLD[v] ?? 'atlas'; };
const url = (id) => PATHS ? new URL(id === 'atlas' ? '.' : id + '/', ROOT).href : '#' + id;
let shelf = null, from = null, line = Promise.resolve(), opts = null, told = false; const tops = {};   // told: someone pressed a link. Otherwise it was Back or Forward, and a page goes back to where it was

export function atlas() { return Oct.A ? Promise.resolve(Oct.A) : Oct.loading ??= (body.classList.remove('cold'), import('./main.js').then(() => Oct.A)); }
export function go(id, el = null, o = null) { if (!MAP[id]) return; from = el; opts = o; told = true; if (here() === id) { show(id); return; } if (PATHS) { history.pushState(null, '', url(id)); show(id); } else location.hash = id; }
addEventListener(PATHS ? 'popstate' : 'hashchange', () => show(here()));
document.addEventListener('click', (e) => { const a = e.target.closest?.('[data-go]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(a.dataset.go, a, a.dataset.stop ? { stop: +a.dataset.stop } : a.dataset.at ? { at: a.dataset.at } : null); });

const show = (id) => (line = line.then(() => move(id)).catch((e) => { console.error(e); Oct.busy = false; }));
const tween = (ms, f) => new Promise((ok) => { if (calm) { f(1); return ok(); } const t = performance.now(), g = (n) => { const u = Math.min(1, (n - t) / ms); f(u); u < 1 ? requestAnimationFrame(g) : ok(); }; requestAnimationFrame(g); });
const box = (el) => { const b = el?.isConnected ? el.getBoundingClientRect() : null; return b && b.width && b.bottom > 0 && b.top < innerHeight ? b : null; };
const clip = (el, b, e) => { const q = 1 - e; el.style.clipPath = `inset(${Math.max(0, b.top) * q}px ${Math.max(0, innerWidth - b.right) * q}px ${Math.max(0, innerHeight - b.bottom) * q}px ${Math.max(0, b.left) * q}px)`; };
let lastEl = null;
async function move(id) {
  const p = MAP[id], was = Oct.cur, old = Oct.room, oldPage = MAP[was]?.page, el = from, o = opts ?? {}, back = !told; from = opts = null; told = false; if (oldPage) tops[was] = $('#plain').scrollTop;
  if (id === was && Oct.ready) return; Oct.ready = true; document.title = id === 'atlas' ? p.t : `${p.t}, Octaves`; Oct.busy = true;
  if (p.page && oldPage) { Oct.cur = id; jump(p.page); Oct.busy = false; return; }
  if (id === 'atlas' || p.needs) { const cold = !Oct.A; if (cold) body.classList.add('waiting'); try { await atlas(); } catch (e) { body.classList.add('still'); } body.classList.remove('waiting'); }
  const A = Oct.A; A?.leave(); const pair = `${was}>${id}`, cold = !Oct.first && (Oct.first = true) && was === 'atlas' && !calm ? noted(id) : null; let H = cold ? depart(cold, null, true) : !calm && el?.matches?.('.q-next') && has(pair) ? depart(pair, old) : null;
  if (id === 'atlas') {
    dropShelf(); if (old?.art && A) await A.closeDoor(old); else if (old) { const b = box(lastEl); if (b) await tween(480, (u) => { const e = u * u * (3 - 2 * u); clip(old.root, b, 1 - e); }); else await tween(320, (u) => { old.root.style.opacity = 1 - u; }); old.close(); }
    if (oldPage) closePage(); Oct.room = null; Oct.cur = id; Oct.busy = false; A?.wake(); (lastEl?.isConnected ? lastEl : $('#toc a'))?.focus({ preventScroll: true }); return; }
  lastEl = el ?? lastEl; let next = null, gone = false;
  if (H) { next = await hop(id, p, old, H); if (next === undefined) return; gone = true; }
  else if (p.page) { $('#plain').hidden = false; body.classList.add('reading'); jump(p.page, true, o.at); if (back && Oct.cur && tops[id]) $('#plain').scrollTop = tops[id]; }
  else if (p.art) { try { const { openArt } = await import('./art.js'); next = openArt(body, { stop: o.stop ?? 0, onClose: () => go('atlas'), onNext: (id) => go(id) }); next.art = true; if (was === 'atlas' && A && !old) await A.openDoor(next, el); else { next.root.style.opacity = 0; await Promise.race([next.ready, new Promise((k) => setTimeout(k, 2500))]); next.start(); await tween(420, (u) => { next.root.style.opacity = u; }); next.root.style.opacity = 1; } } catch (e) { return plainly(id, e, old); } }
  else { try { const m = await import(`./${p.mod}.js`); const b = was === 'atlas' ? box(el) : null; next = await m.open(body, { from: b, sheet: A?.sheet, calm, go, onClose: () => go('atlas'), flyTo: async (n) => { go('atlas'); for (let i = 0; i < 600 && !(Oct.cur === 'atlas' && Oct.A && !Oct.busy); i++) await new Promise((k) => setTimeout(k, 60)); Oct.A?.flyTo(n); }, ...o }); if (b) { clip(next.root, b, 0); land(next.root, o.at); next.start(); await tween(720, (u) => clip(next.root, b, 1 - Math.pow(1 - u, 3))); next.root.style.clipPath = ''; } else { next.root.style.opacity = 0; land(next.root, o.at); next.start(); await tween(380, (u) => { next.root.style.opacity = u; }); next.root.style.opacity = ''; } if (!o.at) next.root.focus({ preventScroll: true }); }
    catch (e) { return plainly(id, e, old); } }
  if (old && !gone) old.close(); if (oldPage) closePage(); Oct.room = next; Oct.cur = id; dropShelf(); shelf = mountDial(body, p.page ? 'leo' : id, (q) => go(q), { up: !!next?.shelfUp }); next?.onShelf?.(shelf); Oct.busy = false; body.classList.remove('cold'); if (p.page && !Oct.A) setTimeout(() => { if (MAP[Oct.cur]?.page) atlas().catch(() => {}); }, 400);
}
// the way through the door at the end of a room: its last picture is carried across while the next room is built behind it
async function hop(id, p, old, H) {
  try { const load = p.page ? null : import(p.art ? './art.js' : `./${p.mod}.js`); load?.catch(() => {}); await H.left; dropShelf(); old?.close(); let next = null, where, each = null;
    if (p.page) { $('#plain').hidden = false; body.classList.add('reading'); jump(p.page, true); const h = $('#plain h1'), L = $('.me-l'), I = $('.me-i'); h.style.opacity = 0; where = () => { const r = document.createRange(); r.selectNodeContents(h); const b = r.getBoundingClientRect(), wide = getComputedStyle(L).display !== 'contents'; return { x: b.left, y: b.top, w: b.width, h: b.height, right: wide ? L.getBoundingClientRect().right : 0, bottom: wide ? 0 : I.getBoundingClientRect().bottom }; }; each = (u) => { h.style.opacity = u < .62 ? 0 : Math.min(1, (u - .62) / .22); if (u >= 1) h.style.opacity = ''; }; }
    else { const m = await load, o = { calm, go, onClose: () => go('atlas') }; next = p.art ? m.openArt(body, { stop: 0, instant: true, onClose: o.onClose, onNext: (q) => go(q) }) : await m.open(body, o); if (p.art) { next.art = true; await Promise.race([next.ready, new Promise((k) => setTimeout(k, 4000))]); } next.start(); where = () => next.hand('in'); await new Promise((k) => setTimeout(k, 60)); }
    await H.land(where, each); H.close(); next?.root.focus({ preventScroll: true }); return next; }
  catch (e) { H.close(); plainly(id, e, null); return undefined; }
}
// a room that cannot open here (no 3D on this device): clear what it left behind and show the same project as plain text and pictures, without leaving a dead address in the history
const PLAIN = { stars: 'stars', paintings: 'art', universe: 'cosmos', film: 'brain', nmr: 'nmr' };
function plainly(id, e, old) { console.warn(e); document.querySelectorAll('.room,#art-world,#tv-room').forEach((n) => { if (n !== old?.root) n.remove(); }); body.classList.add('nogl', 'still'); Oct.busy = false; opts = { at: PLAIN[id] }; history.replaceState(null, '', url('leo')); return move('leo'); }
// a link can open a room at the part that proves the claim
function land(root, at) { const q = at && root.querySelector('#q-' + at); if (!q) return; root.scrollTop += q.getBoundingClientRect().top - root.getBoundingClientRect().top - 52 * fit(); const h = q.querySelector('h2') ?? q; h.tabIndex = -1; h.style.outline = 'none'; setTimeout(() => h.focus({ preventScroll: true }), 420); }
const dropShelf = () => { shelf?.close(); shelf = null; };
function jump(q, first, at) { const s = $('#plain'), view = q === 'finance' ? 'finance' : 'physics', top = !at && q !== 'cv'; if (top || first) { s.dataset.view = view; for (const a of s.querySelectorAll('.me-t a')) a.dataset.go === view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); } part(top ? 'top' : at ?? q, first); lit?.(); if (first || !top) s.querySelector('h1').focus({ preventScroll: true }); }
let lit = null;
function part(q, first) { const s = $('#plain'), soft = first || calm ? 'auto' : 'smooth'; if (q === 'top') s.scrollTo({ top: 0, behavior: soft }); else document.getElementById('p-' + q)?.scrollIntoView({ behavior: soft }); }
{ const s = $('#plain'), L = [...document.querySelectorAll('[data-part]')], on = lit = () => { let c = 'top'; for (const a of L) if (a.dataset.part !== 'top' && document.getElementById('p-' + a.dataset.part).getBoundingClientRect().top < innerHeight * .4) c = a.dataset.part; for (const a of L) a.toggleAttribute('aria-current', a.dataset.part === c); }; s?.addEventListener('scroll', on, { passive: true }); on(); for (const a of L) a.addEventListener('click', (e) => { e.preventDefault(); part(a.dataset.part); }); }
function closePage() { $('#plain').hidden = true; body.classList.remove('reading'); }
addEventListener('keydown', (e) => { if (e.code === 'Escape' && MAP[Oct.cur]?.page) go('atlas'); });
// the CV. A page inside the preview may not start a download by itself, so there it is handed over through the preview; on the public site the link is an ordinary file
const say = $('#say'); export const announce = (t) => { if (say) say.textContent = t; };

// a link straight to a room opens that room first, and leaves the heavy atlas until someone asks for it
const first = here(); if (PATHS && location.hash && MAP[first]) history.replaceState(null, '', url(first)); if (first === 'atlas') { atlas().then(() => { Oct.ready = true; }, () => { body.classList.add('still'); Oct.ready = true; }); } else { body.classList.add('cold'); show(first); }
export { PLACES };
