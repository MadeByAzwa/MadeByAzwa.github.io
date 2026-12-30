// Two places that only the endings go to: the servants' halls under the halaba, and home
import * as THREE from 'three';
import { TAU, brickTex, rng } from './util.js';
import { fuse } from './street.js';

export const CELL = 3.8, MAP = `###############
#C....#.......#
#####.#.###.#.#
#...#...#...#.#
#.#.###.#.###.#
#.#.....#.....#
#.#####.#####.#
#.....#.....#.#
#.###.###.#.#.#
#.#.....#.#...#
#.#.###.#.###.#
#...#...#...#.#
###.#.#####.#.#
#X..#.#.....#.#
#.###.#.###...#
#......S......#
###############`.split('\n');
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, n = 10) => new THREE.SphereGeometry(r, n, Math.ceil(n * .7));
export const at = (r, c) => ({ x: (7 - c) * CELL, z: (15 - r) * CELL }), cellOf = (x, z) => [Math.round(15 - z / CELL), Math.round(7 - x / CELL)], open = (r, c) => (MAP[r]?.[c] || '#') !== '#';
export const find = k => { for (let r = 0; r < MAP.length; r++) { const c = MAP[r].indexOf(k); if (c >= 0) return [r, c]; } };
export function path(a, b) { const Q = [a], from = { [a]: 0 }; while (Q.length) { const u = Q.shift(); if (u[0] === b[0] && u[1] === b[1]) { const L = []; for (let q = u; q; q = from[q]) L.push(q); return L.reverse(); } for (const [y, x] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const v = [u[0] + y, u[1] + x]; if (open(...v) && !(v in from)) { from[v] = u; Q.push(v); } } } return []; }
export function sees(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .7); for (let i = 1; i < n; i++) { const [r, c] = cellOf(ax + (bx - ax) * i / n, az + (bz - az) * i / n); if (!open(r, c)) return false; } return true; }

export function halls(W, { dark } = {}) {
  const S = W.scene, r = rng(21), H = 3.7, L = [], n = MAP.length, m = MAP[0].length; S.background = new THREE.Color('#07060b'); S.fog = new THREE.Fog('#0a080e', dark ? 1.5 : 5, dark ? 11 : 34); W.lights(dark ? '#39405f' : '#7d74a0', dark ? '#0c0a10' : '#3a2a1e', dark ? .55 : .95, '#8f9ac0', dark ? .05 : .28, new THREE.Vector3(8, 40, 6), 34);
  const mid = at(8, 7), F = new THREE.PlaneGeometry(m * CELL, n * CELL).rotateX(-Math.PI / 2), T = brickTex('#7d6248', '#2e2118', '#a5835e', 15, 17), wallM = new THREE.MeshStandardMaterial({ map: brickTex('#9a7550', '#35241a', '#c09468', 1.4, 1.4), roughness: .95 }); W.add(F, new THREE.MeshStandardMaterial({ map: T, roughness: 1 }), mid.x, 0, mid.z, 0, W.root, false); W.add(F.clone().rotateX(Math.PI), new THREE.MeshStandardMaterial({ map: brickTex('#5b4532', '#20160f', '#735840', 15, 17), roughness: 1 }), mid.x, H, mid.z, 0, W.root, false);
  const cells = []; for (let y = 0; y < n; y++) for (let x = 0; x < m; x++) if (!open(y, x)) { const q = at(y, x); cells.push(q); W.col('b', q.x, q.z, { hw: CELL / 2, hd: CELL / 2, h: H + 3 }); } const I = new THREE.InstancedMesh(box(CELL, H, CELL), wallM, cells.length), M = new THREE.Matrix4(); cells.forEach((q, i) => I.setMatrixAt(i, M.makeTranslation(q.x, H / 2, q.z))); I.receiveShadow = true; I.frustumCulled = false; W.root.add(I);
  // arches where the halls turn, jars and sacks along the walls, torches here and there
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < m - 1; x++) { if (!open(y, x)) continue; const q = at(y, x), v = r(), side = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([a, b]) => !open(y + a, x + b)); if (open(y, x - 1) && open(y, x + 1) && !open(y - 1, x) && !open(y + 1, x) && x % 2) L.push([box(.5, .5, CELL), '#8a6a48', q.x, H - .25, q.z], [box(.6, H, .3), '#a07a52', q.x, H / 2, q.z - CELL / 2 + .1], [box(.6, H, .3), '#a07a52', q.x, H / 2, q.z + CELL / 2 - .1]); if (!side.length) continue; const [a, b] = side[r() * side.length | 0], ex = q.x - b * (CELL / 2), ez = q.z - a * (CELL / 2), tx = r() < .5 ? .9 : -.9, px = ex + b * .42 + a * tx, pz = ez + a * .42 + b * tx; if (v < .2) L.push([ball(.34, 12), '#a4552c', px, .36, pz], [rod(.13, .2, .26), '#a4552c', px, .72, pz], [rod(.2, .16, .07), '#e2c08e', px, .87, pz]); else if (v < .32) L.push([box(.7, .7, .7), '#7a5230', px, .35, pz, 0, v * 9], [box(.74, .08, .74), '#4a2f1a', px, .7, pz, 0, v * 9]); else if (v < .42) L.push([ball(.38, 10).scale(1, .8, 1), '#b99a6c', px, .3, pz]); if (!dark && (x * 3 + y * 5) % 7 === 0) { const d = Math.hypot(b, a); W.flame(ex + b * .12, 2.2, ez + a * .12, 1, '#ffab3d', [-b / d, -a / d, .12]); } }
  if (!dark) { for (const [y, x] of [[15, 3], [15, 11], [11, 9], [9, 5], [5, 5], [3, 11], [7, 11]]) { const q = at(y, x), l = new THREE.PointLight('#ffa850', 22, 13, 1.5); l.position.set(q.x, 2.5, q.z); S.add(l); } }
  { // the cell at the far end, with its barred door, and the stable door that leads out
    const c = at(...find('C')), D = W.cellDoor = new THREE.Group(); D.position.set(c.x - CELL / 2 - .3, 0, c.z - CELL / 2); W.root.add(D); const P = []; for (let i = 0; i < 8; i++) P.push([rod(.035, .035, 2.9, 6), '#2c2b33', 0, 1.45, .25 + i * .47]); for (const y of [.3, 1.6, 2.8]) P.push([box(.08, .1, CELL - .1), '#2c2b33', 0, y, CELL / 2]); P.push([box(.16, .3, .24), '#a87f2e', .04, 1.3, CELL - .5]); D.add(fuse(P)); W.cellCol = W.col('b', c.x - CELL / 2 - .3, c.z, { hw: .12, hd: CELL / 2, h: 4 }); L.push([box(1.1, .22, 2.1), '#6b4a2c', c.x + CELL / 2 - .7, .12, c.z], [box(1, .1, 1.9), '#a58b62', c.x + CELL / 2 - .7, .27, c.z]); const l = W.cellLight = new THREE.PointLight('#8fa6ff', dark ? 9 : 14, 9, 1.4); l.position.set(c.x, 2.9, c.z); S.add(l); L.push([box(.9, .5, .06), '#aebcff', c.x + CELL / 2 - .03, 2.9, c.z, 0, Math.PI / 2]);
    const e = at(...find('X')); L.push([box(.24, 3, 1.9), '#6b4223', e.x + CELL / 2 - .06, 1.5, e.z], [box(.3, .14, 2), '#2c2b33', e.x + CELL / 2 - .08, .8, e.z], [box(.3, .14, 2), '#2c2b33', e.x + CELL / 2 - .08, 2.1, e.z]); W.exitL = new THREE.PointLight('#7fb0ff', 16, 9, 1.4); W.exitL.position.set(e.x, 2.4, e.z); S.add(W.exitL); L.push([box(.05, 2.9, .09), '#cfe2ff', e.x + CELL / 2 - .2, 1.5, e.z - 1]); }
  W.root.add(fuse(L)); W.start = { ...at(...find('S')), yaw: 0 };
}

// Home. One warm room: a fire, bread, water, a window to the west. Everything here can lose its colours and get them back
export const THINGS = {
  bread: { x: 2.9, z: 1.1, c: '#d2402a', n: 'red' }, water: { x: -3.1, z: 1.7, c: '#2f8fd0', n: 'blue' }, sun: { x: 0, z: 4.1, c: '#f2b632', n: 'yellow' }, plant: { x: -3.2, z: -1.7, c: '#3f9a4c', n: 'green' }, cloth: { x: 3, z: -2.1, c: '#7a3fa0', n: 'purple' }
};
export function house(W) {
  const S = W.scene, R = 4.6, H = 3.3; S.background = new THREE.Color('#f0a052'); S.fog = new THREE.Fog('#f0a052', 60, 200); W.lights('#ffe0b4', '#8a5a34', 1.5, '#ffb45e', 1.9, new THREE.Vector3(-3, 16, 32), 9); W.hue = {}; const old = W.root, part = (k, f) => { const g = W.hue[k] = new THREE.Group(); old.add(g); W.root = g; f(g); W.root = old; };
  part('room', g => {
    const L = [[box(R * 2, .2, R * 2), '#c9a06a', 0, -.1, 0], [box(R * 2 + .4, .2, R * 2 + .4), '#8a5f38', 0, H + .1, 0], [box(.3, H, R * 2), '#d9ab74', R + .1, H / 2, 0], [box(.3, H, R * 2), '#d9ab74', -R - .1, H / 2, 0], [box(R * 2, H, .3), '#cf9f68', 0, H / 2, -R - .1]]; for (const s of [-1, 1]) L.push([box(R - 1.2, H, .3), '#cf9f68', s * (R + 1.2) / 2, H / 2, R + .1]); L.push([box(2.4, .95, .3), '#cf9f68', 0, .47, R + .1], [box(2.4, .6, .3), '#cf9f68', 0, H - .3, R + .1], [box(2.6, .1, .5), '#6b4223', 0, .98, R], [box(.07, 1.7, .08), '#6b4223', 0, 1.85, R + .1], [box(2.4, .07, .08), '#6b4223', 0, 1.95, R + .1]);
    for (let i = -2; i < 3; i++) L.push([rod(.09, .09, R * 2, 8).rotateX(Math.PI / 2), '#6b4223', i * 1.8, H - .1, 0]); L.push([box(1.5, 2.5, .12), '#6b4223', -1.6, 1.25, -R + .08], [box(1.7, .12, .16), '#4a2f1a', -1.6, 2.56, -R + .08], [ball(.06), '#c9a24a', -1.05, 1.2, -R + .2]);
    // the table, two beds, a shelf with bowls
    L.push([rod(1, 1, .08, 24), '#8a5a30', 0, .5, -.5], [rod(.12, .3, .5), '#6b4223', 0, .25, -.5]); for (const [x, z] of [[.55, -.2], [-.5, -.15], [.1, -1.05]]) L.push([rod(.17, .1, .08, 12), '#efe0bd', x, .58, z]); for (const [x, z] of [[1.5, .1], [-1.5, 0], [.1, -1.95], [0, .95]]) L.push([rod(.34, .36, .16, 14), '#b0532a', x, .08, z]);
    L.push([box(1.1, .3, 2.1), '#6b4223', R - .8, .15, -3.3, 0, 0], [box(1, .16, 2), '#efe0bd', R - .8, .38, -3.3], [box(1.8, .06, .3), '#6b4223', R - .1, 1.9, 2.8, 0, Math.PI / 2]); for (let i = 0; i < 4; i++) L.push([rod(.13, .08, .1, 10), '#c98a4a', R - .16, 1.98, 2.15 + i * .42]);
    // the fire
    L.push([box(1.7, .5, 1.1), '#8a6a4c', 1.7, .25, -R + .75], [box(.24, 1.3, 1), '#7a5a3e', .95, .65, -R + .7], [box(.24, 1.3, 1), '#7a5a3e', 2.45, .65, -R + .7], [box(1.8, .3, 1.1), '#8a6a4c', 1.7, 1.4, -R + .7], [box(1.1, H - 1.5, .8), '#7a5a3e', 1.7, 2.4, -R + .55], [rod(.03, .03, 1.5, 6).rotateZ(Math.PI / 2), '#2c2b33', 1.7, 1.12, -R + .95]); g.add(fuse(L)); for (const [x, z, hw, hd, h] of [[R + .1, 0, .3, R, 4], [-R - .1, 0, .3, R, 4], [0, -R - .1, R, .3, 4], [0, R + .1, R, .3, 4], [1.7, -R + .7, .95, .6, 3], [R - .8, -3.3, .6, 1.1, .55]]) W.col('b', x, z, { hw, hd, h }); W.col('c', 0, -.5, { r: .95, h: .54 }); });
  part('pot', g => { const p = W.pot = fuse([[ball(.3, 16).scale(1, .85, 1), '#3a3038', 0, 0, 0], [rod(.3, .27, .06, 16), '#4a3e46', 0, .2, 0], [rod(.24, .24, .02, 16), '#c9662a', 0, .21, 0], [new THREE.TorusGeometry(.27, .015, 5, 14, Math.PI), '#2c2b33', 0, .22, 0]]); p.position.set(1.7, .78, -R + .95); g.add(p); W.flame(1.7, .62, -R + .85, .9, '#ff8a2a', 'fire'); W.fireL = new THREE.PointLight('#ff8a3a', 16, 9, 1.5); W.fireL.position.set(1.7, .9, -R + 1.5); S.add(W.fireL); });
  part('bread', g => g.add(fuse([[box(1.3, .8, .8), '#7a5230', 3.7, .4, 1.1, 0, Math.PI / 2], [box(1.34, .05, .84), '#c4232f', 3.7, .82, 1.1, 0, Math.PI / 2], ...[0, 1, 2].map(i => [ball(.17, 12).scale(1.3, .55, 1), ['#d2402a', '#c8512e', '#dd5a36'][i], 3.65, .92, .72 + i * .37, 0, i]), [ball(.17, 12).scale(1.3, .55, 1), '#e06a40', 3.68, 1.06, 1.05]])));
  part('water', g => g.add(fuse([[ball(.42, 14), '#2f7fc4', -3.8, .5, 1.7], [rod(.17, .27, .3), '#2f7fc4', -3.8, .96, 1.7], [rod(.24, .2, .07), '#bfe4ff', -3.8, 1.12, 1.7], [rod(.36, .3, .12, 18), '#3a96da', -3.7, .06, 2.5], [rod(.33, .33, .02, 18), '#8fd4ff', -3.7, .12, 2.5], [new THREE.TorusGeometry(.4, .03, 6, 20).rotateX(Math.PI / 2), '#bfe4ff', -3.8, .56, 1.7]])));
  part('plant', g => { const L = [[rod(.34, .24, .5), '#2f7a3e', -3.9, .25, -1.7]]; for (let i = 0; i < 13; i++) { const a = i * 2.4, k = .3 + i % 4 * .16; L.push([ball(.17, 7).scale(1, .35, 1.7), ['#3f9a4c', '#57b05a', '#2f8040'][i % 3], -3.9 + Math.sin(a) * .27, .55 + k, -1.7 + Math.cos(a) * .27, .5, a]); } g.add(fuse(L)); });
  part('cloth', g => g.add(fuse([[box(.05, 1.5, 1.2), '#7a3fa0', R - .1, 1.75, -1.4], [box(.06, .14, 1.22), '#c58fe0', R - .11, 1.15, -1.4], [box(.06, .14, 1.22), '#c58fe0', R - .11, 2.3, -1.4], [box(.7, .2, .7), '#8b4fb4', R - .8, .56, -2.6], [rod(.025, .025, 1.5, 6).rotateX(Math.PI / 2), '#5b3418', R - .1, 2.53, -1.4]])));
  part('sun', g => { const sun = new THREE.Mesh(new THREE.CircleGeometry(4.6, 36), new THREE.MeshBasicMaterial({ color: '#ffdc62', fog: false })); sun.position.set(-9, 5, 60); sun.rotation.y = Math.PI; g.add(sun); const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5), new THREE.MeshBasicMaterial({ color: '#ffd257', transparent: true, opacity: .32, depthWrite: false, blending: THREE.AdditiveBlending })); beam.rotation.x = -Math.PI / 2; beam.position.set(.2, .025, 2.1); g.add(beam); });
  part('sky', g => { const m = new THREE.Mesh(new THREE.PlaneGeometry(190, 90), new THREE.ShaderMaterial({ side: 2, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float k;void main(){vec3 c=mix(vec3(1.,.62,.22),vec3(.86,.3,.12),smoothstep(.45,1.,u.y));float g=dot(c,vec3(.33));gl_FragColor=vec4(mix(vec3(g),c,k),1.);\n#include <colorspace_fragment>\n}' })); m.position.set(0, 12, 74); g.add(m); W.skyM = m.material; const L = [[box(170, 4, 60), '#c98a4a', 0, -3.4, 46]], r = rng(5); for (let i = 0; i < 24; i++) { const x = -50 + i * 4.4 + r() * 2, h = 2 + r() * 4; L.push([box(3.4, h, 3), ['#b5733c', '#c98d58', '#a5642f'][i % 3], x, h / 2 - 1.6, 40 + r() * 16]); if (i % 5 === 1) L.push([ball(1.3, 12), '#8a5a2a', x, h - 1.5, 44]); } g.add(fuse(L)); });
  // grey: every colour in the house goes away, and each group brings its own back
  W.tint = {}; for (const k in W.hue) { const U = W.tint[k] = { value: 1 }; W.hue[k].traverse(o => { if (!o.material || o.material === W.skyM) return; o.material = o.material.clone(); const m = o.material, was = m.onBeforeCompile; m.onBeforeCompile = (s, q) => { was?.call(m, s, q); s.uniforms.uTint = U; s.fragmentShader = 'uniform float uTint;\n' + s.fragmentShader.replace(/\}\s*$/, 'gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11))*.92),gl_FragColor.rgb,uTint);}'); }; m.customProgramCacheKey = () => 'tint' + (o.isMesh ? m.type : '') + (m.map ? 1 : 0); }); }
  W.start = { x: -1.6, z: -3.4, yaw: 0 }; W.R = 5;
}
