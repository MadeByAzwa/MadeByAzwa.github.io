// The camel track: a closed loop through the old town. One comes with the game, and players can draw their own.
// Everything on it is measured as a distance along the middle and a distance to the right of it
import { oval, COL, SEGS, ALL } from './course.js';
const EASY = [[0, 47], [24, 47], [46, 43], [61, 26], [53, 5], [38, -10], [48, -27], [38, -46], [17, -38], [-6, -52], [-30, -46], [-40, -28], [-58, -18], [-63, 6], [-46, 20], [-45, 40], [-24, 47]]; // a gentle loop to start drawing from
const P0 = [[0, 46], [58.4, 65.2], [67.1, 42.5], [49.6, 37.5], [26.7, 31.6], [30.5, 12.4], [63.7, 1.5], [60.7, -18.2], [45.5, -33.4], [26.3, -50.4], [-12.4, -57], [-57.3, -19.5], [-64.5, 3.8], [-26.4, 16.9], [-31.3, 36.6], [-62.7, 30], [-68.1, 52.9], [-37.5, 61.1]];
export const WIDE = 5.6; export let N = 440; const turn = a => Math.atan2(Math.sin(a), Math.cos(a)); // half the width of the street
export function bend(P, soft) { // a smooth, evenly measured loop through a few points
  let L = []; for (let i = 0; i < P.length; i++) { const g = k => P[(i + k + P.length) % P.length], [a, b, c, d] = [g(-1), g(0), g(1), g(2)]; for (let k = 0; k < 40; k++) { const t = k / 40, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); L.push([f(0), f(1)]); } }
  const even = () => { const D = [0]; for (let i = 0; i < L.length; i++) { const p = L[i], q = L[(i + 1) % L.length]; D.push(D[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); } const T = D[L.length], o = []; let j = 0; for (let i = 0; i < N; i++) { const s = i / N * T; while (j < L.length - 1 && D[j + 1] < s) j++; const k = (s - D[j]) / (D[j + 1] - D[j] || 1), p = L[j], q = L[(j + 1) % L.length]; o.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } L = o; return T; };
  even(); for (let r = 0; r < soft; r++) L = L.map((p, i) => { const a = L[(i + N - 1) % N], b = L[(i + 1) % N]; return [(a[0] + b[0] + 2 * p[0]) / 4, (a[1] + b[1] + 2 * p[1]) / 4]; }); const len = even();
  if (P === P0 || P === EASY) { const o = L.findIndex((p, i) => p[0] <= 0 && L[(i + 1) % N][0] > 0 && p[1] > 30); L = [...L.slice(o), ...L.slice(0, o)]; }
  const pts = L.map((p, i) => { const a = L[(i + N - 1) % N], b = L[(i + 1) % N]; return { x: p[0], z: p[1], a: Math.atan2(b[0] - a[0], b[1] - a[1]), k: 0 }; }), step = len / N, w = Math.max(2, Math.round(3.2 / step)); pts.forEach((p, i) => { p.k = turn(pts[(i + w) % N].a - pts[(i + N - w) % N].a) / (2 * w * step); }); return { pts, len }; // k: how sharply it bends to the left, per metre
}
export let PTS, LEN, LAPS = 4, HOUSES, own = null; let built = '';
export const along = (T, s, lat = 0) => { const N = T.pts.length, u = ((s / T.len) % 1 + 1) % 1 * N, i = Math.min(N - 1, u | 0), f = u - i, p = T.pts[i], q = T.pts[(i + 1) % N], a = p.a + turn(q.a - p.a) * f; const y = p.y || 0, y2 = q.y || 0; return { x: p.x + (q.x - p.x) * f - Math.cos(a) * lat, y: y + (y2 - y) * f, z: p.z + (q.z - p.z) * f + Math.sin(a) * lat, a, k: p.k + (q.k - p.k) * f, g: (y2 - y) / (T.len / N) }; };
export const at = (s, lat = 0) => along({ pts: PTS, len: LEN }, s, lat);
export const away = (x, z) => { let b = 1e9; for (let i = 0; i < PTS.length; i += 2) b = Math.min(b, Math.hypot(PTS[i].x - x, PTS[i].z - z)); return b; };
// Pick the track for the next race: one a player drew, or null for the old town
// Out in the open the loop goes up and down with the land. land: how high a stretch lies, and how much it rolls
export const SCALE = 5, LIFT = { peak: 34, erg: 7, dunes: 2, gorge: 0 }, ROLL = { peak: 5, erg: 6.5, dunes: 2.2, ruins: 1.2, salt: 0 };
export const zoneAt = (z, u) => { u = ((u % 1) + 1) % 1; let k = z[z.length - 1][0]; for (const q of z) if (u >= q[1]) k = q[0]; return k; };
function rise(T, t) {
  const n = T.pts.length, step = T.len / n, m = Math.max(2, Math.round(T.len / 175)), hill = t.h ?? 1; let Y = T.pts.map((p, i) => { const u = i / n, z = zoneAt(t.zones, u), w = Math.sin(u * Math.PI * 2 * m + 1) * .6 + Math.sin(u * Math.PI * 2 * (m * 2 + 1) + 2.2) * .28 + Math.sin(u * Math.PI * 2 * 3) * .3; let b = (LIFT[z] || 0) * hill; if (t.y) { let a = t.y[0], c = t.y[t.y.length - 1]; for (let j = 0; j < t.y.length - 1; j++) if (u >= t.y[j][0] && u <= t.y[j + 1][0]) { a = t.y[j]; c = t.y[j + 1]; } const f = (u - a[0]) / (c[0] - a[0] || 1); b = a[1] + (c[1] - a[1]) * f * f * (3 - 2 * f); } return b + (1 + w) * (ROLL[z] || 0) * hill; });
  const R = Math.max(1, Math.round(26 / step)); for (let r = 0; r < 3; r++) Y = Y.map((_, i) => { let a = 0; for (let j = -R; j <= R; j++) a += Y[(i + j + n) % n]; return a / (2 * R + 1); }); for (let r = 0; r < 60; r++) { let bad = 0; Y = Y.map((y, i) => { const a = Y[(i + n - 1) % n], b = Y[(i + 1) % n]; if (Math.abs(b - y) > step * .17 || Math.abs(a - y) > step * .17) { bad = 1; return (a + b + y) / 3; } return y; }); if (!bad) break; }
  T.pts.forEach((p, i) => { p.y = Y[i] < .05 ? 0 : Y[i]; }); T.high = Math.max(...Y); return T;
}
// The way of a road or of a track somebody drew out in the open, in metres
export function trace(t) { if (t.road) { N = Math.round(t.len / 4.6); let T = bend(t.p, 8); const k = t.len / T.len; T = bend(t.p.map(q => [q[0] * k, q[1] * k]), 8); N = 440; return rise(T, t); } N = 440; const P = t.p.map(q => [q[0] * SCALE, q[1] * SCALE]), a = bend(P, 6); N = Math.max(160, Math.min(1400, Math.round(a.len / 4.6))); const T = bend(P, 14); N = 440; return rise(T, t); }
export function useTrack(t) { if (t?.zones) { const T = trace(t); PTS = T.pts; LEN = T.len; LAPS = t.l; own = t; built = t.road || 'open'; HOUSES = []; return; } const T = t ? bend(t.p, 60) : bend(P0, 50), id = t ? JSON.stringify(t.p) : 'town'; PTS = T.pts; LEN = T.len; LAPS = t ? t.l : 4; own = t || null; if (id !== built) { built = id; HOUSES = houses(); } }
// The same loop with few enough points to drag around
export const starter = () => { const T = bend(EASY, 320); return Array.from({ length: 13 }, (_, i) => { const p = T.pts[Math.round(i / 13 * N) % N]; return [Math.round(p.x), Math.round(p.z)]; }); };
// Hurdles across part of the street and baskets of dates. The same for everyone in a race
export const FENCE = [{ lat: 0, w: WIDE * 2 }, { lat: -2.7, w: 5.4 }, { lat: 2.7, w: 5.4 }];
// Pieces a player puts on a track: 0-2 fences, 3 dates, 4 soft sand, 5 a gate, 6 a cart, 7 barrels, 8-10 rocks, 11 a hole, 12 falling rocks, 13 a dust devil, 14 goats, 15 a wave
export const BLOCK = { 0: FENCE[0], 1: FENCE[1], 2: FENCE[2], 8: { lat: 0, w: WIDE * 2, rock: 1 }, 9: { lat: -2.7, w: 5.4, rock: 1 }, 10: { lat: 2.7, w: 5.4, rock: 1 }, 11: { lat: 0, w: WIDE * 2, pit: 1 } };
export const KINDS = [, , , , 'sand', 'gate', 'cart', 'roll', , , , , 'fall', 'twist', 'goat', 'wave'], piece = (k, s, lat, i = 0) => k === 'sand' ? { k, s, len: 9, lat: lat < 0 ? -2.7 : 2.7, w: 6 } : k === 'gate' ? { k, s, lat: Math.max(-2.6, Math.min(2.6, lat)) } : k === 'cart' ? { k, s, sp: .95 + i % 3 * .16, wake: 0 } : k === 'fall' ? { k, s, lat: Math.max(-3.4, Math.min(3.4, lat)), at: s * .37 % 3.8 } : k === 'twist' ? { k, s, sp: .7 + i % 3 * .14, at: s * .7 } : k === 'goat' ? { k, s, sp: .62 + i % 3 * .1, wake: 0 } : k === 'wave' ? { k, s, len: 15, at: s * .29 % 5.2 } : { k, s, len: 30, wake: 0 };
const clear = (X, H) => { for (const o of X) if (o.k === 'roll') for (const q of [...H, ...X]) { const d = ((q.s - o.s) % LEN + LEN) % LEN; if (q !== o && d > 0) o.len = Math.max(10, Math.min(o.len, d - 3)); } return X; }; // barrels stop before the next thing
export function course(seed) {
  if (own?.i.length) { const H = own.i.filter(q => BLOCK[q[0]]).map(q => ({ s: q[1] * LEN, ...BLOCK[q[0]] })); return { H, D: own.i.filter(q => q[0] === 3).map(q => ({ s: q[1] * LEN, lat: q[2] })), X: clear(own.i.filter(q => KINDS[q[0]]).map((q, i) => piece(KINDS[q[0]], q[1] * LEN, q[2], i)), H) }; } if (!own) return town(seed); let q = seed >>> 0; const r = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; }, H = [], D = []; for (let s = 46; s < LEN - 30; s += 23 + r() * 9) { if (Math.abs(at(s).k) > .05) { D.push({ s, lat: (r() - .5) * 6 }); continue; } const t = r(); if (t < .3) H.push({ s, lat: 0, w: WIDE * 2 }); else if (t < .72) { const o = r() < .5 ? -1 : 1; H.push({ s, lat: o * 2.7, w: 5.4 }); if (r() < .6) D.push({ s: s + 1, lat: -o * 3 }); } else D.push({ s, lat: (r() - .5) * 7 }); } return { H, D, X: [] }; }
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
  const O = ALL.filter(q => away(q.x, q.z) > WIDE + 1.4 + Math.max(q.w, q.l) * .62); let q = 4242; const r = () => { q = (q * 1664525 + 1013904223) >>> 0; return q / 4294967296; };
  for (const [grid, tries, big] of [[8, 6, 7], [5.5, 5, 5.4], [4, 3, 4.2]]) for (let gx = -76; gx <= 76; gx += grid) for (let gz = -66; gz <= 112; gz += grid) for (let k = 0; k < tries; k++) { const x = gx + (r() - .5) * grid, z = gz + (r() - .5) * grid, s = big + (r() - .4) * 1.4; if (Math.hypot(x, z) < 26 + s * .72 || oval(x, z) > .93 - s * .004 || Math.hypot(x - COL.x, z - COL.z) < COL.r + 4 + s * .7 || away(x, z) < WIDE + 1.3 + s * .7 || SEGS.some(w => Math.hypot(w.x - x, w.z - z) < s * .72 + 4) || O.some(h => Math.hypot(h.x - x, h.z - z) < (Math.max(h.w, h.l) + s) * .54 + .5)) continue; let b = PTS[0], d = 1e9; for (const p of PTS) { const e = Math.hypot(p.x - x, p.z - z); if (e < d) { d = e; b = p; } } O.push({ x, z, w: s, l: s + (r() - .5), h: 5 + r() * 5 + (r() < .15 ? 4 : 0), ry: b.a + (r() - .5) * .16 }); break; }
  return O;
}
useTrack(null);
