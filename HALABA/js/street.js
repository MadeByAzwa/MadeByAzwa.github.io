// What stands in a racer's way besides fences: gates to thread, soft sand, carts that cross the street and barrels that roll down it.
// Where the moving ones are depends only on the race clock, so everyone in a race sees them in the same place
import * as THREE from 'three';
import { at, LEN, WIDE } from './track.js';
import { TAU, clamp } from './util.js';

export const GAP = 2.3, ROLL = 6.5; const LANES = [-3.5, 0, 3.5], mod = v => ((v % LEN) + LEN) % LEN, near = (a, b) => { const d = mod(a - b); return d > LEN / 2 ? d - LEN : d; }; // half the width of a gate, and how fast barrels roll
export const cartLat = (o, T) => T < o.wake ? 4.4 : Math.cos((T - o.wake) * o.sp) * 4.4;
const barrel = (o, i, T) => { const t = T - o.wake - i * 1.9; if (t < 0) return null; const d = t * ROLL % (o.len + 9); return d > o.len ? null : o.s + o.len - d; };

// ------------------------------------------------------------ Looks
const V = new THREE.Vector3(), Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), C = new THREE.Color(); let paint;
export function fuse(L) { // one mesh out of many painted parts
  const P = [], N = [], K = []; for (const [g0, col, x, y, z, rx = 0, ry = 0, rz = 0] of L) { const g = g0.index ? g0.toNonIndexed() : g0, p = g.attributes.position, n = g.attributes.normal; Q.setFromEuler(Eu.set(rx, ry, rz)); Mx.compose(new THREE.Vector3(x, y, z), Q, new THREE.Vector3(1, 1, 1)); C.set(col); for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(Mx); P.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).applyQuaternion(Q); N.push(V.x, V.y, V.z); K.push(C.r, C.g, C.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); const m = new THREE.Mesh(g, paint ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: 2 })); m.castShadow = m.receiveShadow = true; return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = r => new THREE.SphereGeometry(r, 12, 9);
const jar = (x, y, z, s, col) => [[ball(.32 * s), col, x, y + .34 * s, z], [rod(.13 * s, .2 * s, .26 * s), col, x, y + .7 * s, z], [rod(.19 * s, .15 * s, .07 * s), '#f0dcb4', x, y + .85 * s, z]];
function gate(o) {
  const L = [], cloth = ['#a3212e', '#0f7a80', '#f0b542'], span = [[-WIDE, o.lat - GAP], [o.lat + GAP, WIDE]]; for (const [a, b] of span) { const w = b - a; if (w < .3) continue; const n = Math.max(1, Math.round(w / 1.15)), c = w / n; for (let i = 0; i < n; i++) { const x = -(a + c * (i + .5)); L.push([box(c * .94, .95, 1.05), i % 2 ? '#8a5a30' : '#a06c3c', x, .48, 0], [box(c * .97, .1, 1.1), '#5b3418', x, .9, 0]); if ((i + o.s | 0) % 3) L.push([box(c * .8, .8, .9), '#b07a46', x, 1.36, 0, 0, .12], [box(c * .82, .09, .94), '#5b3418', x, 1.7, 0, 0, .12]); else L.push(...jar(x, .95, 0, 1.25, '#b0532a')); } }
  for (const e of [-1, 1]) L.push([rod(.09, .12, 5.4), '#6b4223', -(o.lat + e * GAP), 2.7, 0], [ball(.17), '#f0b542', -(o.lat + e * GAP), 5.45, 0]); L.push([box(GAP * 2, .06, .06), '#6b4223', -o.lat, 5.25, 0]); for (let i = 0; i < 7; i++) L.push([new THREE.ConeGeometry(.26, .62, 3), cloth[i % 3], -(o.lat + (i - 3) * .62), 4.9, 0, Math.PI]); return fuse(L);
}
function cart(o) { const L = [[box(2.3, .16, 1.5), '#8a5a30', 0, .95, 0], [box(2.3, .4, .08), '#a3212e', 0, 1.2, .74], [box(2.3, .4, .08), '#a3212e', 0, 1.2, -.74], [box(1.5, .09, .09), '#6b4223', 1.7, .85, .5], [box(1.5, .09, .09), '#6b4223', 1.7, .85, -.5], [rod(.05, .05, 1.8), '#3a2012', 0, .62, 0, Math.PI / 2], ...jar(-.6, 1.02, .2, 1.3, '#b0532a'), ...jar(.1, 1.02, -.25, 1.15, '#0f7a80'), ...jar(.7, 1.02, .22, 1.25, '#c98a2e')], g = new THREE.Group(); g.add(fuse(L)); o.wheels = [-1, 1].map(e => { const W = [[new THREE.TorusGeometry(.58, .07, 6, 20), '#5b3418', 0, 0, 0], [rod(.12, .12, .16), '#f0b542', 0, 0, 0, Math.PI / 2]]; for (let i = 0; i < 4; i++) W.push([box(1.1, .07, .06), '#8a5a30', 0, 0, 0, 0, 0, i * Math.PI / 4]); const w = fuse(W); w.position.set(-.1, .64, e * .88); g.add(w); return w; }); return g; }
function sand(o) { const n = 28, P = [], K = [], X = [], c = o.lat, edge = new THREE.Color('#d8ab66'), mid = new THREE.Color('#f6dca6'); const put = (a, k) => { const s = o.s + o.len / 2 + Math.sin(a) * o.len / 2 * k, l = clamp(c + Math.cos(a) * o.w / 2 * k, -WIDE, WIDE), q = at(s, l), y = .05 + (1 - k) * .28 + (k < 1 && k > 0 ? Math.sin(a * 5) * .05 : 0); P.push(q.x, y, q.z); C.copy(mid).lerp(edge, k); K.push(C.r, C.g, C.b); }; const R = [.33, .66, 1]; put(0, 0); for (const k of R) for (let i = 0; i < n; i++) put(i / n * TAU, k); for (let i = 0; i < n; i++) { const j = (i + 1) % n; X.push(0, 1 + i, 1 + j); for (let r = 0; r < 2; r++) { const a = 1 + r * n, b = a + n; X.push(a + i, b + i, b + j, a + i, b + j, a + j); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(X); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: 2 })); m.receiveShadow = true; return m; }
const cask = () => { const L = [[rod(.5, .42, .55, 14), '#8a5a30', .275, 0, 0, 0, 0, Math.PI / 2], [rod(.42, .5, .55, 14), '#8a5a30', -.275, 0, 0, 0, 0, Math.PI / 2]]; for (const x of [-.42, 0, .42]) L.push([rod(x ? .47 : .53, x ? .47 : .53, .09, 14), '#2e2320', x, 0, 0, 0, 0, Math.PI / 2]); for (const e of [-1, 1]) L.push([box(.03, .16, .7), '#f0dcb4', e * .56, 0, 0]); return fuse(L); };
export function build(X, root) { for (const o of X) { if (o.k === 'sand') o.g = sand(o); else if (o.k === 'gate') { const q = at(o.s); o.g = gate(o); o.g.position.set(q.x, 0, q.z); o.g.rotation.y = q.a; } else if (o.k === 'cart') o.g = cart(o); else { o.g = new THREE.Group(); o.B = LANES.map(() => { const m = cask(); o.g.add(m); return m; }); } root.add(o.g); } }
export function move(X, T) {
  for (const o of X) if (o.k === 'cart') { const l = cartLat(o, T), q = at(o.s, l), r = l / .64; o.g.position.set(q.x, 0, q.z); o.g.rotation.y = q.a + (o.face = T < o.wake || Math.sin((T - o.wake) * o.sp) > 0 ? 0 : Math.PI); for (const w of o.wheels) w.rotation.z = o.face ? -r : r; }
    else if (o.k === 'roll') o.B.forEach((m, i) => { const s = barrel(o, i, T); m.visible = s !== null; if (s === null) return; const q = at(s, LANES[i]); m.position.set(q.x, .52 + Math.abs(Math.sin(s * 1.1)) * .1, q.z); m.rotation.set(0, q.a, 0); m.rotateX(s / .5 * -1); });
}

// ------------------------------------------------------------ Hits. Gives back what the camel ran into
export function touch(X, r, s0, T) {
  r.slog = false; for (const o of X) {
    if (o.k === 'sand') { const d = mod(r.s - o.s); if (d < o.len && r.y < .1 && Math.abs(r.lat - o.lat) < o.w / 2 * Math.sqrt(Math.max(0, 1 - (d / o.len * 2 - 1) ** 2))) r.slog = true; continue; }
    if (r.trip > 0) continue; if (o.k === 'gate') { const a = near(s0, o.s), b = near(r.s, o.s); if (a <= 0 && b > 0 && b < 9) { if (Math.abs(r.lat - o.lat) > GAP - .3 && r.y < 1.9) return o; r.thread = o; } }
    else if (o.k === 'cart') { if (Math.abs(near(r.s, o.s)) < 1.5 && Math.abs(r.lat - cartLat(o, T)) < 1.65 && r.y < 1.6) return o; }
    else for (let i = 0; i < 3; i++) { const s = barrel(o, i, T); if (s !== null && Math.abs(near(r.s, s)) < 1.25 && Math.abs(r.lat - LANES[i]) < .95 && r.y < .75) { o.B[i].rotateX(.6); return o; } }
  } return null;
}
// What a clever rider does about the next thing in the way: where to steer and when to jump. aim is how early to jump, in seconds
export function advice(H, X, r, T, aim = () => .36) {
  let best = null, bd = 34; const v = Math.max(8, r.v); for (const h of H) { const d = mod(h.s - r.s); if (d < bd && !h.pair) { bd = d; best = { o: h, d, lat: h.w > WIDE * 1.9 ? undefined : h.lat > 0 ? -3 : 3, jump: h.w > WIDE * 1.9 && d < v * (h.two ? .17 : aim(h)) }; } }
  for (const o of X) {
    if (o.k === 'roll') { for (let i = 0; i < 3; i++) { const s = barrel(o, i, T); if (s === null) continue; const d = mod(s - r.s); if (d < 30 && d < bd && Math.abs(r.lat - LANES[i]) < 1.7) { bd = d; best = { o, d, lat: LANES[i] + (r.lat > LANES[i] ? 1.75 : -1.75), jump: d < (v + ROLL) * aim(o) * .9 && Math.abs(r.lat - LANES[i]) < 1.2 }; } } continue; }
    const d = o.k === 'sand' && mod(r.s - o.s) < o.len ? 0 : mod(o.s - r.s); if (d >= bd) continue; bd = d; if (o.k === 'gate') best = { o, d, lat: o.lat }; else if (o.k === 'sand') best = { o, d, lat: o.lat > 0 ? -3.2 : 3.2 }; else { const l = cartLat(o, T + d / v); best = { o, d, lat: Math.abs(l) < 1.4 ? (cartLat(o, T + d / v + .2) > l ? -3.6 : 3.6) : l > 0 ? -2.6 : 2.6 }; }
  } return best;
}
