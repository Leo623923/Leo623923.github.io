// The site is laid out for a window of 1440 by 810. In a larger one everything grows with it: type, spacing and drawings together. --u in rooms.css is the same number.
export const fit = () => Math.max(1, Math.min(innerWidth / 1440, innerHeight / 810));
export const dots = () => Math.min(devicePixelRatio || 1, 2) * fit();                   // pixels in a drawing for each unit of the layout
// and a window that changes size keeps the reader's place: which part is at the top, and how far through it
if (globalThis.document) {
  let was = fit(); const at = new WeakMap(), PARTS = 'section,.p-zoom,.q-end,.c-end,.s-end';
  const mark = (r) => { let p = null; for (const e of r.querySelectorAll?.(PARTS) ?? []) { const b = e.getBoundingClientRect(); if (b.height && b.top <= innerHeight * .2) p = { e, k: -b.top / b.height }; } at.set(r, p); };
  document.addEventListener('scroll', (e) => mark(e.target), { capture: true, passive: true });
  addEventListener('resize', () => { const m = fit(); if (m === was) return; was = m; for (const r of document.querySelectorAll('.room,#plain')) { const p = at.get(r); if (p?.e.isConnected) { const b = p.e.getBoundingClientRect(); r.scrollTop += b.top + p.k * b.height; } } });
}
