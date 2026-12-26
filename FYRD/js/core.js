// Shared helpers: maths, ground height, colliders, textures
import * as THREE from 'three';
export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);
export const angDiff = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export function rng(seed) { return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

export const YEAR = { s: 0 }; // 0 autumn, 1 winter, 2 spring, 3 summer
export const DOCK_X = 0, SHORE = 117, WATER_Y = -0.8;
export const laneX = z => Math.sin(z * .05) * 5 * smooth((102 - z) / 14) * smooth((z - 6) / 12);
export function villageGround(x, z) {
  let h = Math.sin(x * .21 + 1) * Math.cos(z * .17) * .16 + Math.sin(x * .07 - z * .05) * .22;
  h *= smooth((z - 7) / 8);
  h += smooth((Math.abs(x) - 24) / 26) * 6;                 // valley sides
  h += smooth((-z - 8) / 20) * 4;
  if (z > 104) h = lerp(h, -2.4, smooth((z - 106) / 22));   // down to the water
  return h;
}
// What people stand on: the ground, or the dock over the water
export function villageFloor(x, z) {
  const g = villageGround(x, z);
  return Math.abs(x - DOCK_X) < 1.5 && z > 110 && z < 127 ? Math.max(g, .12) : g;
}

// Every level sets its own ground here
export const TR = { ground: villageGround, floor: villageFloor };
export const groundY = (x, z) => TR.ground(x, z), floorY = (x, z) => TR.floor(x, z);

// Rotated rectangles that push people out and block the camera
export const colliders = [];
export function addBox(x, z, w, d, rot = 0, h = 3) {
  const c = { x, z, hw: w / 2, hd: d / 2, c: Math.cos(rot), s: Math.sin(rot), h, on: true };
  colliders.push(c); return c;
}
export function collide(p, r) {
  for (const b of colliders) {
    if (!b.on) continue;
    const dx = p.x - b.x, dz = p.z - b.z;
    if (Math.abs(dx) + Math.abs(dz) > (b.hw + b.hd) * 1.5 + r + 1) continue;
    const lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
    const qx = clamp(lx, -b.hw, b.hw), qz = clamp(lz, -b.hd, b.hd);
    const ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez); let ox = 0, oz = 0;
    if (d > r) continue;
    if (d > 1e-5) { ox = ex / d * (r - d); oz = ez / d * (r - d); }
    else {
      const px = b.hw - Math.abs(lx), pz = b.hd - Math.abs(lz);
      if (px < pz) ox = Math.sign(lx || 1) * (px + r); else oz = Math.sign(lz || 1) * (pz + r);
    }
    p.x += ox * b.c + oz * b.s; p.z += -ox * b.s + oz * b.c;
  }
}
export function blocked(x, y, z, pad = .15) {
  for (const b of colliders) {
    if (!b.on || y > b.h + groundY(b.x, b.z)) continue;
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx * b.c - dz * b.s) < b.hw + pad && Math.abs(dx * b.s + dz * b.c) < b.hd + pad) return true;
  }
  return false;
}

// Closest points of two segments; returns squared distance, parameters and points
const _d1 = V(), _d2 = V(), _r = V();
export const segOut = () => ({ s: 0, t: 0, a: V(), b: V() });
export function segSeg(p1, q1, p2, q2, out) {
  _d1.subVectors(q1, p1); _d2.subVectors(q2, p2); _r.subVectors(p1, p2);
  const a = _d1.lengthSq(), e = _d2.lengthSq(), f = _d2.dot(_r), c = _d1.dot(_r), b = _d1.dot(_d2), den = a * e - b * b;
  let s = den > 1e-9 ? clamp((b * f - c * e) / den, 0, 1) : 0;
  let t = e > 1e-9 ? (b * s + f) / e : 0;
  if (t < 0 || e < 1e-9) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
  out.s = s; out.t = t;
  out.a.copy(p1).addScaledVector(_d1, s); out.b.copy(p2).addScaledVector(_d2, t);
  return out.a.distanceToSquared(out.b);
}

export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 4;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Joins geometries, each with one flat colour, to keep draw calls low
export function merge(list) {
  let n = 0;
  const gs = list.map(([g, col]) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return [q, new THREE.Color(col)]; });
  const p = new Float32Array(n * 3), no = new Float32Array(n * 3), c = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const [g, col] of gs) {
    const k = g.attributes.position.count;
    p.set(g.attributes.position.array, o * 3); no.set(g.attributes.normal.array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
    for (let i = 0; i < k; i++) { c[(o + i) * 3] = col.r; c[(o + i) * 3 + 1] = col.g; c[(o + i) * 3 + 2] = col.b; }
    o += k;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(no, 3));
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
export const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z);
export const cyl = (r0, r1, h, x = 0, y = 0, z = 0, n = 8) => new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y, z);
export const ball = (r, sx, sy, sz, x = 0, y = 0, z = 0, a = 14, b = 10) => new THREE.SphereGeometry(r, a, b).scale(sx, sy, sz).translate(x, y, z);
