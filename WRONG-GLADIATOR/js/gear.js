// Helmets, shields and weapons
import * as THREE from 'three';
import { canvasTex, mesh, rng, TAU, loft } from './util.js';
const std = (color, metalness, roughness, more) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...more });
const hammered = canvasTex(256, 256, (g, w, h) => { const r = rng(5); g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { const x = r() * w, y = r() * h, s = 4 + r() * 12; const q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, r() > .5 ? 'rgba(255,255,255,.22)' : 'rgba(40,40,40,.22)'); q.addColorStop(1, 'rgba(128,128,128,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, s * 2, s * 2); } }, 2, 2, false);
export const M = {
  gold: std('#d9a13c', 1, .3, { bumpMap: hammered, bumpScale: .6, roughnessMap: hammered }), bronze: std('#a8713a', 1, .42, { bumpMap: hammered, bumpScale: .8, roughnessMap: hammered }),
  iron: std('#8d8f94', 1, .45, { bumpMap: hammered, bumpScale: .8 }), steel: std('#d5dae0', 1, .22), dark: std('#0c0a09', .2, .9), wood: std('#6b4526', 0, .8), leather: std('#4a2c17', 0, .75),
  red: std('#a3161b', 0, .85, { side: THREE.DoubleSide }), black: std('#1d1a1c', 0, .9, { side: THREE.DoubleSide }), blue: std('#1f4f73', 0, .85, { side: THREE.DoubleSide }), white: std('#e9dfca', 0, .85, { side: THREE.DoubleSide })
};
// a tall horsehair plume: many thin blades along an arc
function plume(mat, R, h, from, to, n = 46) {
  const g = new THREE.Group(), pos = [], idx = [], r = rng(9);
  for (let k = 0; k < n * 3; k++) { const t = (k % n) / (n - 1), a = from + (to - from) * t, hh = h * (.8 + .2 * Math.sin(t * Math.PI)) * (.86 + r() * .2), x = (Math.floor(k / n) - 1) * .011 + (r() - .5) * .006, w = .009, b = pos.length / 3, la = a + .12 + r() * .08;
    for (const [rad, ang, ww] of [[R, a, w], [R + hh * .55, a + .03, w * 1.3], [R + hh, la, w * .5]]) { const y = Math.cos(ang) * rad, z = Math.sin(ang) * -rad; const ta = [0, Math.sin(ang) * ww * 1.6, Math.cos(ang) * ww * 1.6]; pos.push(x - .004, y + ta[1], z + ta[2], x + .004, y - ta[1], z - ta[2]); }
    idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4, b + 3, b + 5, b + 4); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); mesh(q, mat, 0, 0, 0, g); return g;
}
function eye(g, metal, x, y, z, ry) { // a round grille over each eye
  const e = new THREE.Group(); e.position.set(x, y, z); e.rotation.y = ry; g.add(e);
  mesh(new THREE.CircleGeometry(.03, 20), M.dark, 0, 0, .001, e); mesh(new THREE.TorusGeometry(.031, .005, 8, 24), metal, 0, 0, .002, e);
  for (const i of [-1, 0, 1]) { mesh(new THREE.CylinderGeometry(.0022, .0022, .058, 6), metal, i * .013, 0, .004, e); mesh(new THREE.CylinderGeometry(.0022, .0022, .058, 6).rotateZ(Math.PI / 2), metal, 0, i * .013, .004, e); }
}
export function helmet(kind) {
  const g = new THREE.Group(), metal = { hero: M.gold, brute: M.iron, recruit: M.bronze, secutor: M.steel }[kind] || M.bronze;
  const dome = new THREE.LatheGeometry([[.128, -.06], [.13, 0], [.127, .045], [.112, .09], [.084, .122], [.045, .14], [0, .146]].map(p => new THREE.Vector2(...p)), 32); dome.scale(.93, 1, 1.12); mesh(dome, metal, 0, 0, 0, g);
  if (kind === 'recruit') { // open face: cap, cheek plates, nose guard
    for (const s of [-1, 1]) { const c = mesh(new THREE.CylinderGeometry(.127, .108, .13, 10, 1, true, s > 0 ? .5 : -1.35, .85), new THREE.MeshStandardMaterial({ ...{}, color: '#a8713a', metalness: 1, roughness: .42, side: THREE.DoubleSide }), 0, -.105, 0, g); c.scale.set(.95, 1, 1.12); }
    const b = mesh(new THREE.TorusGeometry(.13, .007, 8, 36).rotateX(Math.PI / 2), M.gold, 0, -.045, 0, g); b.scale.set(.93, 1, 1.12); mesh(new THREE.BoxGeometry(.016, .075, .012), metal, 0, -.075, .147, g); mesh(new THREE.SphereGeometry(.018, 12, 10), M.gold, 0, .15, 0, g); return g;
  }
  // full visor
  const vis = new THREE.LatheGeometry([[.088, -.2], [.108, -.17], [.124, -.12], [.131, -.06], [.13, -.035]].map(p => new THREE.Vector2(...p)), 36); vis.scale(.95, 1, 1.13); mesh(vis, new THREE.MeshStandardMaterial({ color: metal.color, metalness: 1, roughness: .36, side: THREE.DoubleSide, bumpMap: hammered, bumpScale: .5 }), 0, 0, 0, g);
  const rim = mesh(new THREE.TorusGeometry(.09, .008, 8, 36).rotateX(Math.PI / 2), metal, 0, -.2, 0, g); rim.scale.set(.95, 1, 1.13);
  for (const s of [-1, 1]) eye(g, metal, s * .042, -.075, .1405, s * .3);
  const ridge = mesh(new THREE.BoxGeometry(.01, .15, .014), metal, 0, -.12, .142, g); ridge.rotation.x = .16;
  if (kind === 'secutor') { const f = new THREE.Shape(); f.moveTo(-.12, .0); f.quadraticCurveTo(-.1, .19, .03, .185); f.quadraticCurveTo(.13, .17, .15, .02); f.lineTo(.1, .02); f.quadraticCurveTo(.05, .12, -.05, .1); const e = mesh(new THREE.ExtrudeGeometry(f, { depth: .012, bevelSize: .003, bevelThickness: .003, bevelSegments: 2 }), metal, .006, 0, 0, g); e.rotation.y = Math.PI / 2; e.position.set(-.006, 0, 0); return g; }
  // wide brim, tilted up at the front
  const br = new THREE.LatheGeometry([[.12, 0], [.165, -.012], [.196, -.03], [.2, -.026], [.166, -.004], [.12, .012]].map(p => new THREE.Vector2(...p)), 44); br.scale(.92, 1, 1.12); const B = mesh(br, metal, 0, -.02, -.01, g); B.rotation.x = -.13; metal.side = THREE.DoubleSide;
  // crest box and plume
  const cr = mesh(new THREE.TorusGeometry(.148, .012, 8, 30, 2.7).rotateY(Math.PI / 2), metal, 0, -.002, 0, g); cr.rotation.x = -.22 ; cr.scale.set(1, 1, 1.06);
  const p = plume(kind === 'hero' ? M.red : M.black, .15, kind === 'hero' ? .17 : .1, -1.15, 1.75); g.add(p);
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(.012, 10, 8), kind === 'hero' ? M.steel : M.bronze, s * .122, -.03, .03, g);
  return g;
}
export function sword(long = 1, metal = M.gold) {
  const g = new THREE.Group(), L = .56 * long, pos = [], idx = [];
  // leaf blade with a raised spine
  const ring = [[.03, .012], [.027, .2], [.026, .5], [.03, .72], [.022, .88], [.001, 1]];
  ring.forEach(([w, t], i) => { const y = t * L, d = .0065 * (1 - t * .5); pos.push(-w, y, 0, 0, y, d, w, y, 0, 0, y, -d); if (i) { const a = (i - 1) * 4, b = i * 4; for (let j = 0; j < 4; j++) { const k = (j + 1) % 4; idx.push(a + j, a + k, b + j, a + k, b + k, b + j); } } });
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); const flat = q.toNonIndexed(); flat.computeVertexNormals(); const bl = mesh(flat, M.steel, 0, .075, 0, g); bl.material = M.steel.clone(); bl.material.side = THREE.DoubleSide;
  mesh(new THREE.BoxGeometry(.1, .022, .035), metal, 0, .068, 0, g); const gr = mesh(new THREE.CylinderGeometry(.014, .016, .11, 12), M.leather, 0, .005, 0, g); gr.castShadow = false; mesh(new THREE.SphereGeometry(.024, 14, 12), metal, 0, -.06, 0, g);
  g.userData.tip = new THREE.Vector3(0, L + .075, 0); g.userData.root = new THREE.Vector3(0, .14, 0); return g;
}
export function trident() {
  const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(.015, .017, 1.75, 10), M.wood, 0, .28, 0, g); mesh(new THREE.CylinderGeometry(.022, .02, .1, 12), M.iron, 0, 1.16, 0, g); mesh(new THREE.TorusGeometry(.085, .011, 8, 20, Math.PI).rotateZ(Math.PI), M.iron, 0, 1.3, 0, g); mesh(new THREE.CylinderGeometry(.011, .011, .12, 8), M.iron, 0, 1.24, 0, g);
  for (const s of [-1, 0, 1]) mesh(new THREE.ConeGeometry(.017, .24, 8), M.steel, s * .085, 1.4 + (s ? 0 : .04), 0, g); g.userData.tip = new THREE.Vector3(0, 1.5, 0); g.userData.root = new THREE.Vector3(0, .9, 0); return g;
}
function shieldArt(bg, fg, round) {
  return canvasTex(256, round ? 256 : 384, (g, w, h) => {
    const r = rng(3); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.strokeStyle = fg; const X = w / 2, Y = h / 2; g.lineWidth = 7;
    if (round) { for (let i = 0; i < 8; i++) { g.save(); g.translate(X, Y); g.rotate(i * TAU / 8); g.beginPath(); g.moveTo(0, -36); g.lineTo(13, -84); g.lineTo(0, -112); g.lineTo(-13, -84); g.fill(); g.restore(); } g.beginPath(); g.arc(X, Y, 119, 0, TAU); g.stroke(); }
    else { g.strokeRect(14, 14, w - 28, h - 28); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { g.save(); g.translate(X, Y + s * 52); g.scale(1, s); g.rotate((i - 2) * .42); g.beginPath(); g.ellipse(0, 62, 9, 52, 0, 0, TAU); g.fill(); g.restore(); } } for (const s of [-1, 1]) for (const t of [-1, 1]) { g.beginPath(); g.moveTo(X + s * 44, Y); g.lineTo(X + s * 96, Y + t * 26); g.lineTo(X + s * 80, Y); g.fill(); } }
    for (let i = 0; i < 90; i++) { g.globalAlpha = .1 + r() * .3; g.strokeStyle = r() > .4 ? '#1c120c' : '#e8d6b0'; g.lineWidth = .6 + r() * 1.6; const x = r() * w, y = r() * h, a = r() * TAU, l = 8 + r() * 44; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  });
}
const flatM = {};
export function shield(kind) {
  const g = new THREE.Group(), key = kind;
  if (kind === 'round') {
    flatM.r ||= new THREE.MeshStandardMaterial({ map: shieldArt('#1f4f5e', '#e3b25a', true), roughness: .6, metalness: .1, side: THREE.DoubleSide });
    const s = new THREE.SphereGeometry(.62, 36, 10, 0, TAU, 0, .52); const uv = s.attributes.uv, p = s.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + p.getX(i) / .63, .5 - p.getZ(i) / .63); s.rotateX(Math.PI / 2).translate(0, 0, -.55); mesh(s, flatM.r, 0, 0, 0, g); mesh(new THREE.TorusGeometry(.308, .012, 8, 44), M.bronze, 0, 0, -.012, g); mesh(new THREE.SphereGeometry(.07, 18, 12, 0, TAU, 0, 1.4).rotateX(Math.PI / 2), M.gold, 0, 0, .03, g); return g;
  }
  const [bg, fg] = { hero: ['#8e1a1c', '#e8bb58'], brute: ['#26382c', '#c8c2ae'], gold: ['#e8ddc4', '#a3161b'] }[kind] || ['#2a4a68', '#d9b36a'];
  flatM[key] ||= new THREE.MeshStandardMaterial({ map: shieldArt(bg, fg), roughness: .62, metalness: .05, side: THREE.DoubleSide });
  const R = .52, A = 1.12, H = .92; mesh(new THREE.CylinderGeometry(R, R, H, 18, 1, true, -A / 2, A), flatM[key], 0, 0, -R, g);
  for (const s of [-1, 1]) { const a = s * A / 2; mesh(new THREE.CylinderGeometry(.011, .011, H, 8), M.bronze, Math.sin(a) * R, 0, Math.cos(a) * R - R, g); mesh(new THREE.TorusGeometry(R, .011, 8, 20, A).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 + A / 2), M.bronze, 0, s * H / 2, -R, g); }
  mesh(new THREE.SphereGeometry(.085, 18, 12, 0, TAU, 0, 1.35).rotateX(Math.PI / 2), kind === 'gold' ? M.gold : M.bronze, 0, 0, -.015, g); return g;
}
export function net() {
  const t = canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.strokeStyle = '#c9b083'; g.lineWidth = 5; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } });
  const g = new THREE.CircleGeometry(1.15, 28, 0, TAU).rotateX(-Math.PI / 2); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, alphaTest: .4, side: THREE.DoubleSide, roughness: 1 }));
}
