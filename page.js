// A room opened from its own address, without the atlas. Links are ordinary links.
import { fit } from './fit.js';
import { mountDial } from './dial.js';
import { depart, has, note, noted } from './hand.js';
const id = document.documentElement.dataset.room, up = (q) => { location.href = q === 'atlas' ? '../' : `../${q}/`; }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const from = calm ? null : noted(id), H = from ? depart(from, null, true) : null;
const { open } = await import({ stars: './xdin.js', universe: './cosmos.js' }[id] ?? `./${id}.js`), room = await open(document.body, { calm, go: up, onClose: () => up('atlas') });
room.start(); { const at = location.hash.slice(1), q = at && room.root.querySelector('#q-' + CSS.escape(at)); if (q) room.root.scrollTop += q.getBoundingClientRect().top - 52 * fit(); } room.onShelf?.(mountDial(document.body, id, up, { up: room.shelfUp }));
document.addEventListener('click', (e) => { const a = e.target.closest('[data-go]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); const pair = `${id}>${a.dataset.go}`, out = !calm && a.matches('.q-next') && has(pair) ? depart(pair, room) : null; if (!out) return up(a.dataset.go); out.left.then(() => { note(pair); up(a.dataset.go); }); });
if (H) H.land(() => room.hand?.('in')).then(() => H.close());
// coming back with the browser's Back button can restore this page with the picture still over it
addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
