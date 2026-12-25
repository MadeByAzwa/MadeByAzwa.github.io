// A mouse for people holding a controller: the left stick moves it, A clicks, the right stick scrolls, B goes back.
// It comes out whenever a menu or a maker is open, and puts itself away when the real mouse moves
import { clamp } from './util.js';

const $ = id => document.getElementById(id), z = v => Math.abs(v) < .18 ? 0 : v; let box, x = -1, y = -1, on = false, prev = [], over = null, held = null, moved = 0, spun = 0, used = 0;
const at = () => document.elementFromPoint(x, y), hot = e => e?.closest?.('button,select,input,textarea,a,label,[role=button]');
const fire = (e, type, o = {}) => { if (!e) return true; const P = type.startsWith('pointer'), q = { bubbles: true, cancelable: true, clientX: x, clientY: y, button: o.button || 0, buttons: o.up ? 0 : 1, pointerId: 1, pointerType: 'mouse', isPrimary: true, movementX: o.mx || 0, movementY: o.my || 0, view: window }; return e.dispatchEvent(P ? new PointerEvent(type, q) : new MouseEvent(type, q)); };
const slide = e => { const r = e.getBoundingClientRect(), a = +e.min || 0, b = +e.max || 100, s = +e.step || 1, k = clamp((x - r.left - 8) / (r.width - 16), 0, 1), v = String(Math.round((a + (getComputedStyle(e).direction === 'rtl' ? 1 - k : k) * (b - a)) / s) * s); if (v !== e.value) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
const turn = (e, d) => { const n = e.options.length; if (!n) return; e.selectedIndex = (e.selectedIndex + d + n) % n; e.dispatchEvent(new Event('change', { bubbles: true })); };
function scroller(e) { while (e && e !== document.body) { if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return e; e = e.parentElement; } return document.querySelector('.panel.on'); }
export const showing = () => on;
export function init() { box = document.createElement('div'); box.id = 'cur'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<svg width="38" height="44" viewBox="0 0 38 44"><path d="M4 3 L31 24 L19 25.5 L26 39 L19.5 42 L13 28.5 L4 36 Z" fill="#ffc848" stroke="#331a0b" stroke-width="3" stroke-linejoin="round"/></svg>'; document.body.append(box); addEventListener('mousemove', e => { if (e.isTrusted && (e.movementX || e.movementY) && on) { on = false; box.style.display = 'none'; mark(null); } }); addEventListener('resize', () => { x = clamp(x, 2, innerWidth - 4); y = clamp(y, 2, innerHeight - 4); }); }
function mark(e) { if (over === e) return; over?.classList?.remove('hov'); over = e; over?.classList?.add('hov'); }
export function hide() { if (on) { on = false; box.style.display = 'none'; mark(null); if (held) { fire(held, 'pointerup', { up: 1 }); held = null; } } prev = []; }
// Called every frame while a menu is open. pads: connected controllers. go: what B, bumpers and the rest should do here
export function tick(dt, pads, go) {
  if (!pads.length) { hide(); return; } let ax = 0, ay = 0, sx = 0, sy = 0; const b = []; for (const p of pads) { { const u = p.axes[0] || 0, v = p.axes[1] || 0, r = Math.hypot(u, v), k = r < .15 ? 0 : Math.min(1, (r - .15) / .8) / r; ax += u * k; ay += v * k; } sx += z(p.axes[2] || 0); sy += z(p.axes[3] || 0); p.buttons.forEach((q, i) => { b[i] = b[i] || q.pressed; }); }
  if (!prev.length) { prev = b.map(Boolean); if (!prev.length) prev = [false]; } const hit = i => b[i] && !prev[i], up = i => !b[i] && prev[i]; ax = clamp(ax, -1, 1); ay = clamp(ay, -1, 1); const busy = ax || ay || sy || b.some(Boolean);
  if (!on) { if (!busy) { prev = b.map(Boolean); return; } on = true; box.style.display = 'block'; if (x < 0) { x = innerWidth / 2; y = innerHeight / 2; } const f = document.activeElement; if (f && f !== document.body && f.id !== 'game') { const r = f.getBoundingClientRect(); if (r.width && r.top > 0 && r.bottom < innerHeight) { x = r.left + r.width / 2; y = r.top + r.height / 2; } } used = 0; }
  // Slow near the middle of the stick for aiming, quick at the edge, and a little sticky over buttons
  const m = Math.hypot(ax, ay), sp = (180 + 1050 * m * m) * (hot(at()) && m < .85 ? .62 : 1) * Math.max(.75, innerHeight / 900), dx = ax * sp * dt, dy = ay * sp * dt; if (m) { x = clamp(x + dx, 2, innerWidth - 4); y = clamp(y + dy, 2, innerHeight - 4); } box.style.transform = `translate(${x - 3}px,${y - 2}px)`; const e = at(); mark(hot(e));
  if (m) { const q = held || e; if (held?.type === 'range') slide(held); else { fire(q, 'pointermove', { mx: dx, my: dy }); fire(q, 'mousemove', { mx: dx, my: dy }); } }
  if (hit(0)) { const q = hot(e) || e; box.classList.add('dn'); if (q?.type === 'range') { held = q; slide(q); } else if (q?.tagName === 'SELECT') turn(q, 1); else { held = e; fire(e, 'pointerdown'); fire(e, 'mousedown'); if (/INPUT|TEXTAREA/.test(q?.tagName || '') && q.type !== 'checkbox') q.focus(); } }
  if (up(0)) { box.classList.remove('dn'); if (held && held.type !== 'range') { fire(held, 'pointerup', { up: 1 }); fire(held, 'mouseup', { up: 1 }); if (held === e || held.contains(e)) e.click(); } held = null; }
  if (hit(2)) { const q = hot(e); if (q?.tagName === 'SELECT') turn(q, -1); else { fire(e, 'pointerdown', { button: 2 }); fire(e, 'mousedown', { button: 2 }); fire(e, 'pointerup', { button: 2, up: 1 }); } }
  if (sy && !go.camera) { const s = scroller(e); if (s) s.scrollTop += sy * 1100 * dt; } go.camera?.(sx, sy, b, hit); if (hit(1)) go.back?.(); if (hit(9)) go.start?.(); prev = b.map(Boolean);
}
