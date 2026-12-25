// The camel track: a closed loop through the old town. One comes with the game, and players can draw their own.
// Everything on it is measured as a distance along the middle and a distance to the right of it
import { oval, COL, SEGS, ROOFS } from './course.js';
const EASY = [[0, 47], [24, 47], [46, 43], [61, 26], [53, 5], [38, -10], [48, -27], [38, -46], [17, -38], [-6, -52], [-30, -46], [-40, -28], [-58, -18], [-63, 6], [-46, 20], [-45, 40], [-24, 47]]; // a gentle loop to start drawing from
const P0 = [[0, 46], [58.4, 65.2], [67.1, 42.5], [49.6, 37.5], [26.7, 31.6], [30.5, 12.4], [63.7, 1.5], [60.7, -18.2], [45.5, -33.4], [26.3, -50.4], [-12.4, -57], [-57.3, -19.5], [-64.5, 3.8], [-26.4, 16.9], [-31.3, 36.6], [-62.7, 30], [-68.1, 52.9], [-37.5, 61.1]];
export const WIDE = 5.6, N = 440; const turn = a => Math.atan2(Math.sin(a), Math.cos(a)); // half the width of the street
export function bend(P, soft) { // a smooth, evenly measured loop through a few points
  let L = []; for (let i = 0; i < P.length; i++) { const g = k => P[(i + k + P.length) % P.length], [a, b, c, d] = [g(-1), g(0), g(1), g(2)]; for (let k = 0; k < 40; k++) { const t = k / 40, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); L.push([f(0), f(1)]); } }
  const even = () => { const D = [0]; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; D.push(D[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); } const T = D[L.length], o = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * T; while (j < L.length - 1 && D[j + 1] < s) j++; const k = (s - D[j]) / (D[j + 1] - D[j] || 1), p = L[j], q = L[(j + 1) % L.length]; o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } L = o; return T; };
  even(); for (let r = 0; r < soft; r++) L = L.map((p, i) => { const a = L[(i + N - 1) % N], b = L[(i + 1) % N]; return [(a[0] + b[0] + 2 * p[0]) / 4, (a[1] + b[1] + 2 * p[1]) / 4]; }); const len = even();
  if (P === P0 || P === EASY) { const o = L.findIndex((p, i) => p[0] <= 0 && L[(i + 1) % N][0] > 0 && p[1] > 30); L = [...L.slice(o), ...L.slice(0, o)]; }
  const pts = L.map((p, i) => { const a = L[(i + N - 1) % N], b = L[(i + 1) % N]; return { x: p[0], z: p[1], a: Math.atan2(b[0] - a[0], b[1] - a[1]), k: 0 }; }), step = len / N, w = Math.max(2, Math.round(3.2 / step)); pts.forEach((p, i) => { p.k = turn(pts[(i + w) % N].a - pts[(i + N - w) % N].a) / (2 * w * step); }); return { pts, len }; // k: how sharply it bends to the left, per metre
}
export let PTS, LEN, LAPS = 4, HOUSES, own = null; let built = '';
export const along = (T, s, lat = 0) => { const u = ((s / T.len) % 1 + 1) % 1 * N, i = Math.min(N - 1, u | 0), f = u - i, p = T.pts[i], q = T.pts[(i + 1) % N], a = p.a + turn(q.a - p.a) * f; return { x: p.x + (q.x - p.x) * f - Math.cos(a) * lat, z: p.z + (q.z - p.z) * f + Math.sin(a) * lat, a, k: p.k + (q.k - p.k) * f }; };
export const at = (s, lat = 0) => along({ pts: PTS, len: LEN }, s, lat);
export const away = (x, z) => { let b = 1e9; for (let i = 0; i < N; i += 2) b = Math.min(b, Math.hypot(PTS[i].x - x, PTS[i].z - z)); return b; };
// Pick the track for the next race: one a player drew, or null for the old town
export function useTrack(t) { const T = t ? bend(t.p, 60) : bend(P0, 50), id = t ? JSON.stringify(t.p) : 'town'; PTS = T.pts; LEN = T.len; LAPS = t ? t.l : 4; own = t || null; if (id !== built) { built = id; HOUSES = houses(); } }
// The same loop with few enough points to drag around
export const starter = () => { const T = bend(EASY, 320); return Array.from({ length: 13 }, (_, i) => { const p = T.pts[Math.round(i / 13 * N) % N]; return [Math.round(p.x), Math.round(p.z)]; }); };
// Hurdles across part of the street and baskets of dates. The same for everyone in a race
export const FENCE = [{ lat: 0, w: WIDE * 2 }, { lat: -2.7, w: 5.4 }, { lat: 2.7, w: 5.4 }];
// Pieces a player puts on a track: 0-2 fences, 3 dates, 4 soft sand, 5 a gate, 6 a cart, 7 barrels
export const KINDS = [, , , , 'sand', 'gate', 'cart', 'roll'], piece = (k, s, lat, i = 0) => k === 'sand' ? { k, s, len: 9, lat: lat < 0 ? -2.7 : 2.7, w: 6 } : k === 'gate' ? { k, s, lat: Math.max(-2.6, Math.min(2.6, lat)) } : k === 'cart' ? { k, s, sp: .95 + i % 3 * .16, wake: 0 } : { k, s, len: 30, wake: 0 };
const clear = (X, H) => { for (const o of X) if (o.k === 'roll') for (const q of [...H, ...X]) { const d = ((q.s - o.s) % LEN + LEN) % LEN; if (q !== o && d > 0) o.len = Math.max(10, Math.min(o.len, d - 3)); } return X; }; // barrels stop before the next thing
export function course(seed) {
  if (own?.i.length) { const H = own.i.filter(q => q[0] < 3).map(q => ({ s: q[1] * LEN, ...FENCE[q[0]] })); return { H, D: own.i.filter(q => q[0] === 3).map(q => ({ s: q[1] * LEN, lat: q[2] })), X: clear(own.i.filter(q => q[0] > 3).map((q, i) => piece(KINDS[q[0]], q[1] * LEN, q[2], i)), H) }; } if (!own) return town(seed); let q = seed >>> 0; const r = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }, H = [], D = []; for (let s = 46; s < LEN - 30; s += 23 + r() * 9) { if (Math.abs(at(s).k) > .05) { D.push({ s, lat: (r() - .5) * 6 }); continue; } const t = r(); if (t < .3) H.push({ s, lat: 0, w: WIDE * 2 }); else if (t < .72) { const o = r() < .5 ? -1 : 1; H.push({ s, lat: o * 2.7, w: 5.4 }); if (r() < .6) D.push({ s: s + 1, lat: -o * 3 }); } else D.push({ s, lat: (r() - .5) * 7 }); } return { H, D, X: [] }; }
// The old town: something every few strides, and more of it moving with every lap
const SECOND = 34, THIRD = 68;
function town(seed) {
  let q = seed >>> 0, last = ''; const r = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }, H = [], D = [], X = [], bag = []; let s = 44, n = 0;
  while (s < LEN - 24) {
    const o = r() < .5 ? -1 : 1, bent = [0, 5, 10].some(k => Math.abs(at(s + k).k) > .05); if (bent) { if (r() < .33) X.push(piece('sand', s, o)); else H.push({ s, lat: o * 2.7, w: 5.4 }); if (r() < .4) D.push({ s: s + 3, lat: -o * 3 }); s += 19 + r() * 5; continue; }
    if (!bag.length) bag.push('full', 'half', 'gate', 'cart', 'two', 'roll', 'cart', 'gate', 'sand', 'full'); let i = r() * bag.length | 0; if (bag[i] === last) i = (i + 1) % bag.length; const k = last = bag.splice(i, 1)[0]; let long = 0;
    if (k === 'full') H.push({ s, lat: 0, w: WIDE * 2 }); else if (k === 'two') { H.push({ s, lat: 0, w: WIDE * 2, two: 1 }, { s: s + 4, lat: 0, w: WIDE * 2, pair: 1 }); long = 5; } else if (k === 'half') { H.push({ s, lat: o * 2.7, w: 5.4 }, { s: s + 13, lat: -o * 2.7, w: 5.4 }); long = 13; }
    else if (k === 'roll') { const p = piece('roll', s, 0); p.wake = THIRD; X.push(p); long = 26; } else { const p = piece(k, s, k === 'gate' ? (r() - .5) * 5.2 : o, n); if (k === 'cart') p.wake = n % 2 ? 0 : SECOND; X.push(p); } n++;
    if (n % 3 === 0) D.push({ s: s + long + 8, lat: (r() - .5) * 7 }); s += long + 17 + r() * 6;
  } return { H, D, X: clear(X, H) };
}
// Houses that line the street. The rooftops from the other modes stay where the street leaves room for them
export function houses() {
  const O = ROOFS.filter(q => away(q.x, q.z) > WIDE + 1.4 + Math.max(q.w, q.l) * .62); let q = 4242; const r = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  for (const [grid, tries, big] of [[8, 6, 7], [5.5, 5, 5.4], [4, 3, 4.2]]) for (let gx = -76; gx <= 76; gx += grid) for (let gz = -66; gz <= 112; gz += grid) for (let k = 0; k < tries; k++) { const x = gx + (r() - .5) * grid, z = gz + (r() - .5) * grid, s = big + (r() - .4) * 1.4; if (Math.hypot(x, z) < 26 + s * .72 || oval(x, z) > .93 - s * .004 || Math.hypot(x - COL.x, z - COL.z) < COL.r + 4 + s * .7 || away(x, z) < WIDE + 1.3 + s * .7 || SEGS.some(w => Math.hypot(w.x - x, w.z - z) < s * .72 + 4) || O.some(h => Math.hypot(h.x - x, h.z - z) < (Math.max(h.w, h.l) + s) * .54 + .5)) continue; let b = PTS[0], d = 1e9; for (const p of PTS) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; b = p; } } O.push({ x, z, w: s, l: s + (r() - .5), h: 5 + r() * 5 + (r() < .15 ? 4 : 0), ry: b.a + (r() - .5) * .16 }); break; }
  return O;
}
useTrack(null);
