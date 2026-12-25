// The handovers. The last picture of one room becomes the first picture of the next.
// Each has three parts: it leaves the old room (a), holds while the next one loads (h), and lands where the next room draws it (b).
// A room says where its picture is with hand(). Nothing here runs with reduced motion, or from any link but the one at the end of a room.
import { fit, dots } from './fit.js';
import { proton } from './proton.js';
import { NAME, NAME_W, NAME_I } from './name.js';
const K = '#171719', B = '#F0E9D8', U = '#1717A6', C = '#4149E8', V = '#D9432F', A = '#D8E34A';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, blend = (p, q, t) => Object.fromEntries(Object.keys(q).map((k) => [k, mix(p?.[k] ?? q[k], q[k], t)]));
const fill = (x, w, h, c, a) => { if (a <= 0) return; x.globalAlpha = a; x.fillStyle = c; x.fillRect(0, 0, w, h); x.globalAlpha = 1; };

// 1. The empty plate is an empty canvas. It is carried down the hall and hung, and then it is painted
function canvas(x, w, h, S) { const m = Math.min(h * .60, w * .95), hold = { cx: w / 2, cy: h * .47, w: m * .8, h: m, rim: m * .052 }, { part, u, from, to, t } = S; let q = blend(from, hold, part === 'a' ? ss(.10, 1, u) : 1), back = part === 'a' ? ss(0, .22, u) : 1, on = 1;
  if (part === 'b') { if (to) q = blend(hold, { cx: to.x + to.w / 2, cy: to.y + to.h / 2, w: to.w, h: to.h, rim: 0 }, ss(0, .70, u)); back = 1 - ss(.10, .62, u); on = 1 - ss(.74, 1, u); }
  fill(x, w, h, U, back); if (on <= 0) return; x.globalAlpha = on; if (part !== 'b') q.cy += Math.sin(t * 1.6) * 3 * (part === 'a' ? u : 1); const l = q.cx - q.w / 2, o = q.cy - q.h / 2, r = q.rim;
  x.save(); if (r > .5) { x.shadowColor = '#0a0a4d'; x.shadowBlur = 34; x.shadowOffsetY = 14; x.fillStyle = K; x.fillRect(l - r, o - r, q.w + 2 * r, q.h + 2 * r); x.shadowColor = 'transparent'; if (r > 3) { x.strokeStyle = B; x.lineWidth = 1.4; x.strokeRect(l - r / 2, o - r / 2, q.w + r, q.h + r); } }
  x.fillStyle = B; x.fillRect(l, o, q.w, q.h); x.beginPath(); x.rect(l, o, q.w, q.h); x.clip(); x.globalAlpha = on * .10; x.strokeStyle = K; x.lineWidth = 1; x.beginPath(); const g = Math.max(2.5, q.h / 110); for (let a = g; a < q.w; a += g) { x.moveTo(l + a, o); x.lineTo(l + a, o + q.h); } for (let a = g; a < q.h; a += g) { x.moveTo(l, o + a); x.lineTo(l + q.w, o + a); } x.stroke(); x.restore(); x.globalAlpha = 1; }

// 3. The one proton left at the start of time. The next room closes round it, it shrinks to a point, and the point draws the quiet line that waits for a pulse
function spin(x, w, h, S) { const { part, u, from, to, t } = S, sm = w < 760, hold = { cx: w / 2, cy: h * (sm ? .56 : .575), r: Math.min(w, h) * .085 }, turn = (from?.turn ?? 0) + t * 1.15, til = from?.til ?? .42, y = to?.y ?? hold.cy; let q = blend(from && { cx: from.cx, cy: from.cy, r: from.r }, hold, part === 'a' ? ss(.12, 1, u) : 1);
  if (part === 'a') { fill(x, w, h, V, ss(0, .25, u)); const R = ss(.18, 1, u); if (R > 0) { x.fillStyle = C; x.beginPath(); x.arc(q.cx, q.cy, Math.hypot(w, h) * R * R, 0, 7); x.fill(); } proton(x, q.cx, q.cy, q.r, turn, til); return; }
  if (part === 'h') { fill(x, w, h, C, 1); proton(x, q.cx, q.cy, q.r, turn, til); return; }
  fill(x, w, h, C, 1 - ss(.80, 1, u)); const s = ss(0, .42, u), r = q.r * (1 - s), cy = mix(q.cy, y, s), l = ss(.36, .84, u), on = 1 - ss(.88, 1, u), dot = 8 * ss(.16, .34, u) * (1 - ss(.70, .86, u)); x.globalAlpha = on; if (l > 0) { x.strokeStyle = B; x.lineWidth = sm ? 3 : 5; x.beginPath(); x.moveTo(mix(q.cx, 0, l), cy); x.lineTo(mix(q.cx, w, l), cy); x.stroke(); } proton(x, q.cx, cy, r, turn, til * (1 - s)); if (dot > 0) { x.fillStyle = B; x.beginPath(); x.arc(q.cx, cy, dot, 0, 7); x.fill(); } x.globalAlpha = 1; }

// 4. The line that spiked goes on running, and shrinks onto the glass of a television that has not been switched on yet
function trace(x, w, h, S) { const { part, u, from, to, t } = S, k = Math.min(1, w / 1200), hy = h * .5, a = part === 'a' ? ss(0, 1, u) : 1, y0 = mix(from?.y ?? hy, hy, a); let b = part === 'b' ? ss(0, .58, u) : 0, x0 = 0, x1 = w, y = y0; if (b && to) { x0 = mix(0, to.x, b); x1 = mix(w, to.x + to.w, b); y = mix(y0, to.y + to.h / 2, b); }
  fill(x, w, h, `rgb(${mix(23, 6, a)},${mix(23, 13, a)},${mix(25, 30, a)})`, part === 'a' ? ss(0, .3, u) : part === 'h' ? 1 : 1 - ss(.10, .66, u));
  const off = part === 'b' ? ss(.70, .90, u) : 0, dim = part === 'b' ? 1 - ss(.92, 1, u) : 1, sc = (x1 - x0) / w, amp = mix((from?.amp ?? h * .30), h * .22, a) * mix(1, .7, b) * (b ? mix(1, sc, b) : 1) * (1 - ss(0, 1, off)), wd = 46 * k * mix(1, 1.5, a), c = ((.84 * w + t * w * .42) % (w * 1.12)) - w * .04, m = (x0 + x1) / 2, hw = (x1 - x0) / 2 * (1 - off), col = a < 1 ? 1 : 0;
  const f = (q) => { const z = (q - c) / wd; if (z <= 0 || z >= 1) return 0; return z < .30 ? -amp * ss(0, .30, z) : z < .62 ? mix(-amp, amp * .32, ss(.30, .62, z)) : amp * .32 * (1 - ss(.62, 1, z)); }; if (dim <= 0) return; x.globalAlpha = dim; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = A; x.lineWidth = mix(Math.max(3.4, 6 * k), Math.max(2, 6 * k * Math.max(sc, .5)), b) + off * 2; x.beginPath(); const n = Math.ceil(w / 1.5); for (let i = 0; i <= n; i++) { const q = i / n * w; x.lineTo(m + (q / w * 2 - 1) * hw, y + f(q)); } x.stroke(); if (off > 0) { x.fillStyle = '#fff'; x.beginPath(); x.arc(m, y, 5 * ss(0, .6, off) * dim, 0, 7); x.fill(); } x.globalAlpha = 1; }

const P = typeof Path2D === 'undefined' ? null : new Path2D('M0 0' + NAME);
function sign(x, w, h, S) { const { part, u, from, to } = S, low = w < 820 || w < h, hold = from ?? { x: low ? w * .07 : w * .24, y: h * .52, k: (low ? w * .86 : w * .52) / NAME_W }; let q = hold, ink = 1, bg = part === 'a' ? ss(0, .8, u) : 1, X = w, Y = h, end = 1;
  if (part === 'b' && to) { const g = ss(0, .56, u), k2 = Math.min(to.w / NAME_W, to.h / 250); q = { x: mix(hold.x, to.x + (to.w - NAME_W * k2) / 2, g), y: mix(hold.y, to.y + to.h / 2 + 100 * k2, g), k: mix(hold.k, k2, g) }; ink = 1 - ss(.66, .94, u); if (to.right) X = mix(w, to.right, ss(.08, .62, u)); else Y = mix(h, to.bottom, ss(.08, .62, u)); end = 1 - ss(.58, .84, u); }
  if (bg > 0) { x.globalAlpha = bg * end; x.fillStyle = K; x.fillRect(0, 0, X, Y); x.globalAlpha = 1; } if (ink <= 0) return; x.save(); x.globalAlpha = ink; x.translate(q.x, q.y); x.transform(q.k, 0, -.14 * q.k, q.k, 0, 0); x.lineWidth = clamp(9 * q.k * 1.1, 2.2, 7) / q.k; x.lineCap = x.lineJoin = 'round'; const c = part === 'b' ? ss(.2, .6, u) : 0; x.strokeStyle = `rgb(${mix(216, 240, c)},${mix(227, 233, c)},${mix(74, 216, c)})`; x.stroke(P); x.restore(); x.globalAlpha = ink; x.fillStyle = x.strokeStyle = `rgb(${mix(216, 240, c)},${mix(227, 233, c)},${mix(74, 216, c)})`; x.beginPath(); x.arc(q.x + (NAME_I + 20) * q.k, q.y - 142 * q.k, Math.max(1.6, 9 * q.k), 0, 7); x.fill(); x.globalAlpha = 1; }

const PAIR = { 'stars>paintings': [canvas, 800, 1600], 'universe>nmr': [spin, 1000, 1500], 'nmr>film': [trace, 800, 1700], 'film>leo': [sign, 550, 1500] };
export const has = (pair) => !!PAIR[pair];
const UNIT = (o) => { const m = fit(); return o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'turn' || k === 'til' ? v : v / m])); };
// room.hand() is asked once on the way out. `held` starts in the middle, for a page that was just loaded
export function depart(pair, room, held = false) {
  const [draw, ta, tb] = PAIR[pair] ?? []; if (!draw) return null; let from = null; try { from = UNIT(room?.hand?.()) ?? null; } catch (e) { /* it leaves from the middle instead */ } if (!from && !held) return null;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.className = 'handover'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); let w = 0, h = 0, was2 = 0, raf = 0, dead = false; const S = { part: held ? 'h' : 'a', u: 0, t: 0, from, to: null }; let was = performance.now(), rate = 1, get = null, each = null, done = null;
  const paint = () => { const m = fit(), d = dots(); if (w !== innerWidth / m || h !== innerHeight / m || d !== was2) { w = innerWidth / m; h = innerHeight / m; was2 = d; c.width = w * d; c.height = h * d; } x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); draw(x, w, h, S); };
  const at = (n) => { const dt = Math.max(0, n - was) * rate; was = Math.max(was, n); S.t += dt / 1000; const len = S.part === 'a' ? ta : S.part === 'b' ? tb : 0; if (len) { S.u = clamp(S.u + Math.min(dt, 120 * rate) / len); if (get) { try { S.to = UNIT(get()) ?? S.to; } catch (e) { /* keep the last place */ } } } paint(); each?.(S.u); if (len && S.u >= 1) { const ok = done; done = null; if (S.part === 'a') { S.part = 'h'; S.u = 0; } ok?.(); } };
  const tick = (n) => { if (dead) return; raf = requestAnimationFrame(tick); at(n); }; paint(); raf = requestAnimationFrame(tick);
  // anyone in a hurry can tap or press a key
  const hurry = () => { rate = 4; }; c.addEventListener('pointerdown', hurry); addEventListener('keydown', hurry);
  // a tab in the background gets no frames, so neither part waits for ever
  const wait = (ms) => new Promise((ok) => { done = ok; setTimeout(() => { if (done === ok) { done = null; ok(); } }, ms + 1500); });
  return { S, at, paint, canvas: c, left: held ? Promise.resolve() : wait(ta), land(where, f) { get = where; each = f; S.part = 'b'; S.u = 0; was = performance.now(); return wait(tb); }, close() { dead = true; cancelAnimationFrame(raf); each?.(1); removeEventListener('keydown', hurry); c.remove(); } };
}
// between two separate pages, the first leaves a note for the second
const KEY = 'octaves-handover';
export const note = (pair) => { try { sessionStorage.setItem(KEY, JSON.stringify([pair, Date.now()])); } catch (e) { /* it opens plainly */ } };
export const noted = (id) => { try { const v = JSON.parse(sessionStorage.getItem(KEY)); sessionStorage.removeItem(KEY); return v && v[0].endsWith('>' + id) && PAIR[v[0]] && Date.now() - v[1] < 9000 ? v[0] : null; } catch (e) { return null; } };
