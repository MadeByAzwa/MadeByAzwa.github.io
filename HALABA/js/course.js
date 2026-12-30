// The old town inside the oval city wall: where every roof is, and how to get from one to the next.
// x, z: middle. w, l: size. h: height of the roof
const R0 = 24, noise = (x, z) => Math.sin(x * .071 + 1.3) * 1.1 + Math.cos(z * .083) * .9 + Math.sin((x - z) * .045) * .6;
let seed = 77; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// The marked route: up the ramp, around the back and down on the other side
const arcs = [10, 11.2, 12, 12.2, 15.4, 12, 12.2, 15.4, 12, 11.2, 10], rad = [28.4, 33, 38, 42, 44, 43, 44, 43, 41, 38, 33, 29], high = [6.6, 6.9, 7.8, 8.8, 8.2, 8.8, 7.8, 9, 8.4, 7.4, 8, 6.8];
let a = -Math.PI / 2 - .03; const total = arcs.reduce((s, v) => s + v, 0);
export const NODES = rad.map((r, i) => { if (i) a -= arcs[i - 1] / total * (Math.PI - .02); return { x: Math.sin(a) * r, z: Math.cos(a) * r, w: i % 2 ? 7 : 6.8, l: 7.6 + (i % 3) * .4, h: high[i], ry: a + Math.PI / 2 }; });
// Tall walls beside the two longest gaps, made for wall running
export const WALLS = [4, 7].map(i => { const p = NODES[i], q = NODES[i + 1], dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz), nx = -dz / d, nz = dx / d, s = Math.sign(nx * (p.x + q.x) + nz * (p.z + q.z)) || 1; return { x: (p.x + q.x) / 2 + nx * s * 2.5, z: (p.z + q.z) / 2 + nz * s * 2.5, w: d - 1, h: Math.max(p.h, q.h) + 6.5, ry: Math.atan2(-dz, dx) }; });

// The oval wall runs from one side of the colosseum to the other
export const COL = { x: 0, z: 135, r: 71 }, OVAL = { z: 26, a: 80, b: 96, h: 10.5, t: 3.4 };
// The road out to the camel camp: a is its direction, w half its width, homes the houses that line it
export const LANE = { a: 1, s: Math.sin(1), c: Math.cos(1), w: 3.7, gate: 92, end: 99, homes: [] }; for (let i = 0; i < 8; i++) for (const q of [-1, 1]) LANE.homes.push({ u: 29.4 + i * 7.55, q, w: 7.5, l: 6.4, h: 6.7 + (i * 5 + (q > 0 ? 3 : 0)) % 7 * .32 });
// The long hall out to the empty desert
export const WAY = { a: -1.1, s: Math.sin(-1.1), c: Math.cos(-1.1), w: 3.5, end: 72, wall: 88 };
export const oval = (x, z) => Math.hypot(x / OVAL.a, (z - OVAL.z) / OVAL.b); // 1 on the middle of the wall
const at = t => ({ x: Math.sin(t) * OVAL.a, z: OVAL.z + Math.cos(t) * OVAL.b }); const t0 = 1.02, END = { x: Math.sin(Math.PI * .75) * 69, z: COL.z + Math.cos(Math.PI * .75) * 69 }; // each end meets one of the colosseum's big round columns, never a window
export const SEGS = []; { const N = 58, L = []; for (let i = 0; i <= N; i++) L.push(at(t0 + (Math.PI * 2 - t0 * 2) * i / N)); const mid = (p, q) => [1, 2, 3].map(k => ({ x: p.x + (q.x - p.x) * k / 4, z: p.z + (q.z - p.z) * k / 4 })), far = { x: -END.x, z: END.z }; L.unshift(END, ...mid(END, L[0])); L.push(...mid(L[L.length - 1], far), far); for (let i = 0; i < L.length - 1; i++) { const p = L[i], q = L[i + 1], dx = q.x - p.x, dz = q.z - p.z; SEGS.push({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, len: Math.hypot(dx, dz) + .7, ry: Math.atan2(-dz, dx), tower: i % 6 === 3 && i > 5 && i < L.length - 6 }); } }

// Fill the rest of the oval with houses close enough to jump between
const every = NODES.slice(); { const free = (x, z, s) => { const d = Math.hypot(x, z); if (d < R0 + 2.4 + s * .72 || oval(x, z) > .93 - s * .004 || Math.hypot(x - COL.x, z - COL.z) < COL.r + 4 + s * .7 || (z > 0 && Math.abs(x) < 11 + s * .72)) return false; if (SEGS.some(w => Math.hypot(w.x - x, w.z - z) < s * .72 + 5.2)) return false; if (WALLS.some(w => Math.hypot(w.x - x, w.z - z) < w.w / 2 + s * .6 + .5)) return false; return every.every(q => Math.hypot(q.x - x, q.z - z) > (Math.max(q.w, q.l) + s) * .56 + 2.1); };
  for (const [step, tries, big] of [[10.6, 9, 8], [6, 5, 6.6], [4, 3, 5.6]]) for (let gx = -76; gx <= 76; gx += step) for (let gz = -66; gz <= 112; gz += step) for (let k = 0; k < tries; k++) { const x = gx + (rnd() - .5) * step, z = gz + (rnd() - .5) * step, s = big + (rnd() - .4) * 1.2; if (!free(x, z, s)) continue; every.push({ x, z, w: s, l: s + (rnd() - .5), h: Math.max(6.4, 8 + noise(x, z) + (rnd() - .5) * .9), ry: Math.atan2(x, z) + (rnd() - .5) * .25 }); break; } }

export const ALL = every, ROOFS = every.filter(n => { { const u = n.x * WAY.s + n.z * WAY.c, v = n.x * WAY.c - n.z * WAY.s; if (u > 0 && u < WAY.wall + 4 && Math.abs(v) < WAY.w + 1.6 + Math.max(n.w, n.l) * .62) return false; } const u = n.x * LANE.s + n.z * LANE.c, v = n.x * LANE.c - n.z * LANE.s, m = Math.max(n.w, n.l) * .6; return u < 0 || u > 90 + m || Math.abs(v) > LANE.w + 6.4 + m + .3; }); for (const n of LANE.homes) { const v = n.q * (LANE.w + n.l / 2); ROOFS.push({ x: n.u * LANE.s + v * LANE.c, z: n.u * LANE.c - v * LANE.s, w: n.l, l: n.w, h: n.h, ry: LANE.a }); }
// Which roofs are a jump apart, and the first step of the shortest way between any two
const gap = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) - (Math.max(p.w, p.l) + Math.max(q.w, q.l)) / 2, across = (p, q) => { for (let k = 1; k < 8; k++) { const x = p.x + (q.x - p.x) * k / 8, z = p.z + (q.z - p.z) * k / 8; if (Math.hypot(x, z) < R0 + 1 || (z > 0 && Math.abs(x) < 7)) return true; } return false; };
export const NEAR = ROOFS.map((p, i) => ROOFS.map((q, j) => j).filter(j => j !== i && gap(p, ROOFS[j]) < 8 && Math.abs(p.h - ROOFS[j].h) < 4.5 && !across(p, ROOFS[j]))); for (let i = 0; i < NODES.length - 1; i++) { if (!NEAR[i].includes(i + 1)) NEAR[i].push(i + 1); if (!NEAR[i + 1].includes(i)) NEAR[i + 1].push(i); }
const maps = {}; export function way(to) { if (maps[to]) return maps[to]; const d = ROOFS.map(() => 1e9), nx = ROOFS.map(() => -1), Q = [to]; d[to] = 0; while (Q.length) { const i = Q.shift(); for (const j of NEAR[i]) if (d[j] > 1e8) { d[j] = d[i] + 1; nx[j] = i; Q.push(j); } } return maps[to] = { d, nx }; }
export const local = (n, x, z) => { const dx = x - n.x, dz = z - n.z, c = Math.cos(n.ry), s = Math.sin(n.ry); return [dx * c - dz * s, dx * s + dz * c]; };
