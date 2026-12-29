// Languages. The game writes English everywhere; when Arabic is on, every line is swapped as it reaches the page
import { AR, FORMS } from './arabic.js';
import * as pads from './pads.js';
const D = new Map(), low = new Map(); for (const l of AR.split('\n')) { const i = l.indexOf('|'); D.set(l.slice(0, i), l.slice(i + 1)); low.set(l.slice(0, i).toLowerCase(), l.slice(i + 1)); }
let on = false; const cache = new Map(), RLM = '\u200f'; export const missing = new Set(); export const arabic = () => on;
function look(s, deep = 0) {
  if (!/[A-Za-z]{2}|^P\d$/.test(s)) return s; const e = D.get(s) || low.get(s.toLowerCase()); if (e) return e; if (deep > 5) return s;
  if (s.includes('·')) return s.split(/\s*·\s*/).map(x => look(x, deep + 1)).join('  ·  ');
  if (s.includes('\n')) return s.split('\n').map(x => look(x, deep + 1)).join('\n');
  for (const [r, to] of FORMS) { const m = s.match(r); if (m) { const g = m.map((x, i) => i && x ? look(x, deep + 1) : x); return typeof to === 'function' ? to(typeof m[2] === 'string' ? [m[0], g[1], m[2]] : g) : to.replace(/\$(\d)/g, (_, i) => g[i]); } }
  if (/, /.test(s)) { const dot = /[^.]\.$/.test(s), p = (dot ? s.slice(0, -1) : s).split(', '), q = p.map(x => D.get(x) || low.get(x.toLowerCase())); if (q.some(Boolean)) return p.map((x, i) => q[i] || look(x, 6)).join('، ') + (dot ? '.' : ''); }
  missing.add(s); return s;
}
export function tr(s) { if (!on || typeof s !== 'string') return s; let r = cache.get(s); if (r === undefined) { const t = s.trim(); if (!/[A-Za-z]/.test(t)) return s; const q = look(t); r = q === t ? s : RLM + s.match(/^\s*/)[0] + q + s.match(/\s*$/)[0]; if (cache.size > 4000) cache.clear(); cache.set(s, r); } return r; }
const from = new WeakMap(), to = new WeakMap(), SKIP = 'script,style,textarea,[data-raw]';
function text(n) { if (to.get(n) === n.data && from.has(n)) return; from.set(n, n.data); if (n.parentElement?.closest(SKIP)) return; const r = pads.swap(n.data, tr(n.data)); to.set(n, r); if (r !== n.data) n.data = r; }
function all(e) { if (e.nodeType === 3) { text(e); return; } if (e.nodeType !== 1 || e.matches(SKIP)) return; for (const a of ['placeholder', 'aria-label']) if (e.hasAttribute(a)) { const k = 'en_' + a; e[k] ??= e.getAttribute(a); e.setAttribute(a, tr(e[k])); } for (const c of [...e.childNodes]) all(c); }
const eye = new MutationObserver(L => { for (const m of L) { if (m.type === 'characterData') text(m.target); else for (const n of m.addedNodes) all(n); } });
export function setLang(id) {
  const next = id === 'ar'; if (next === on) return; on = next; again();
}
export function setPad(k) { if (pads.use(k)) again(); } // a controller was picked up (ps or xb), or put down (nothing)
function again() {
  const H = document.documentElement; eye.disconnect(); cache.clear(); H.lang = on ? 'ar' : 'en'; H.dir = on ? 'rtl' : 'ltr';
  const w = document.createTreeWalker(document.body, 4), L = []; while (w.nextNode()) L.push(w.currentNode); for (const n of L) { if (from.has(n) && to.get(n) === n.data) n.data = from.get(n); from.delete(n); to.delete(n); } all(document.body); if (on || pads.on()) eye.observe(document.body, { subtree: true, childList: true, characterData: true });
}
