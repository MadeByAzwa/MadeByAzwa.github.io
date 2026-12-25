// The oil fields outside the city: open sand, dunes, a camp in the middle and a rope around it all
import * as THREE from 'three';
import { TAU, rng, sandTex, hyp } from './util.js';
import { fuse } from './street.js';
import { camel } from './camel.js';

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .9, ...o }), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rod = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
export function build(W) {
  const R = W.R, r = rng(W.seed + 5); W.scene.fog = new THREE.Fog('#e9c794', 60, 330); W.stormFar = 30; W.sky('#2c80b4', '#93c6d2', '#ffe2ae', new THREE.Vector3(-50, 50, -40)); W.lights('#fff0d0', '#b98350', 2.1, '#ffe6b8', 3.2, new THREE.Vector3(-40, 60, -34), 56);
  W.floor(sandTex('#e6b877', '#b07b42', 1), '#ffe9c4');
  { // Dunes all the way to the horizon, flat where people dig
    const n = 96, m = 26, P = [], C = [], X = [], a = new THREE.Color('#f3cf92'), b = new THREE.Color('#c98a4c'), c = new THREE.Color(); for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const q = j / n * TAU, d = R + (i / m) ** 1.7 * 300, x = Math.sin(q) * d, z = Math.cos(q) * d, k = Math.min(1, (d - R) / 26), h = i ? Math.max(-.1, (Math.sin(x * .045 + Math.sin(z * .03) * 2) * 5 + Math.sin(z * .06 + x * .02) * 4 + 5) * k + (d - R) * .035) : -.02; P.push(x, h, z); c.copy(b).lerp(a, Math.min(1, h / 13 + .25)); C.push(c.r, c.g, c.b); if (i && j) { const w = n + 1, v = i * w + j; X.push(v - w - 1, v - 1, v, v - w - 1, v, v - w); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(X); g.computeVertexNormals(); W.add(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: 2 }), 0, 0, 0, 0, W.root, false);
  }
  { // The rope, with a cloth on every post
    const L = [], N = 44, col = ['#a3212e', '#0f7a80', '#f0b542']; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, x = Math.sin(a) * R, z = Math.cos(a) * R, x2 = Math.sin(b) * R, z2 = Math.cos(b) * R, l = hyp(x2 - x, z2 - z); L.push([rod(.07, .09, 1.7, 6), '#6b4223', x, .85, z], [new THREE.ConeGeometry(.2, .5, 4), col[i % 3], x, 1.9, z], [box(.05, .05, l), '#d8c08a', (x + x2) / 2, 1.25, (z + z2) / 2, 0, Math.atan2(x2 - x, z2 - z)]); } W.root.add(fuse(L)); }
  const free = (x, z, m) => W.cols.every(c => hyp(c.x - x, c.z - z) > m);
  { // The camp: a majlis, barrels and a camel that would rather be home
    W.add(new THREE.CircleGeometry(2.7, 28).rotateX(-Math.PI / 2), std('#a3212e'), -5, .03, -6, 0, W.root, false); W.majlis(-5, -6, .7, .9); W.flame(-5, .3, -6, 1, '#ffab3d', 'fire');
    const L = []; for (const [x, z] of [[2.6, -4.4], [3.6, -4], [3.1, -3.4]]) L.push([rod(.4, .4, 1.1, 14), '#2c4a52', x, .55, z], [rod(.42, .42, .08, 14), '#1a2c31', x, .85, z], [rod(.42, .42, .08, 14), '#1a2c31', x, .3, z]); W.root.add(fuse(L)); W.col('c', 3.1, -3.9, { r: 1, h: 1.1 });
    const c = W.pen = camel('#c9955a', ['#0f7a80', '#f0b542']); c.root.position.set(6.2, 0, -7); c.root.rotation.y = -.7; W.root.add(c.root); W.col('c', 6.2, -7, { r: 1.2, h: 2.6 });
  }
  const rock = [], palm = []; for (let i = 0; i < 60 && rock.length < 11; i++) { const a = r() * TAU, d = 12 + r() * (R - 17), x = Math.sin(a) * d, z = Math.cos(a) * d, s = 1 + r() * 1.5; if (!free(x, z, 9)) continue; for (let k = 0; k < 3; k++) rock.push([new THREE.DodecahedronGeometry(s * (1 - k * .25), 0), ['#b9824e', '#a8703f', '#c9955f'][k], x + (r() - .5) * s * 1.4, s * .35 * (1 + k * .5), z + (r() - .5) * s * 1.4, r() * 3, r() * 3]); W.col('c', x, z, { r: s * 1.05, h: s * 1.4 }); } W.root.add(fuse(rock));
  for (let i = 0; i < 40 && palm.length < 6; i++) { const a = r() * TAU, d = 14 + r() * (R - 18), x = Math.sin(a) * d, z = Math.cos(a) * d; if (!free(x, z, 7)) continue; const h = 4.4 + r() * 1.8, L = [[rod(.16, .27, h, 8), '#8a5a30', 0, h / 2, 0]]; for (let k = 0; k < 9; k++) { const q = k / 9 * TAU; L.push([new THREE.ConeGeometry(.3, 2.7, 4).scale(1, 1, .22).translate(0, 1.2, 0).rotateX(1.75).rotateY(q), k % 2 ? '#3c7a3c' : '#4d8f44', 0, h, 0]); } const g = fuse(L); g.position.set(x, 0, z); g.rotation.set((r() - .5) * .14, 0, (r() - .5) * .14); W.root.add(g); palm.push(g); W.col('c', x, z, { r: .4, h }); }
}
