// Places: the village, Lunden and every battlefield, all built from one kit of parts
import { YEAR, THREE, V, rng, lerp, clamp, smooth, groundY, villageGround, villageFloor, TR, addBox, colliders, canvasTex, merge, box, cyl, ball, laneX, WATER_Y, DOCK_X } from './core.js';

let shared = null;
function textures() {
  if (shared) return shared; const R = rng(77), rr = (a, b) => a + R() * (b - a);
  const daub = canvasTex(256, 256, (g, w) => { g.fillStyle = '#9a8566'; g.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${R() < .5 ? '60,44,28' : '200,180,146'},${R() * .16})`; g.fillRect(R() * w, R() * w, 1 + R() * 9, 1 + R() * 2); } for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(40,28,18,.4)'; g.lineWidth = .8; g.beginPath(); let x = R() * w, y = R() * w; g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += rr(-14, 14), y += rr(-4, 18)); g.stroke(); } const q = g.createLinearGradient(0, 0, 0, w); q.addColorStop(0, 'rgba(20,14,10,.5)'); q.addColorStop(.35, 'rgba(20,14,10,0)'); q.addColorStop(.75, 'rgba(30,22,14,0)'); q.addColorStop(1, 'rgba(30,22,14,.75)'); g.fillStyle = q; g.fillRect(0, 0, w, w); });
  const straw = canvasTex(256, 256, (g, w) => { g.fillStyle = '#6b5636'; g.fillRect(0, 0, w, w); for (let i = 0; i < 5200; i++) { const s = R(); g.strokeStyle = `rgba(${s < .4 ? '38,28,16' : s < .8 ? '150,124,78' : '196,168,112'},${.18 + R() * .4})`; g.lineWidth = .6 + R() * 1.2; const x = R() * w, y = R() * w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-5, 5), y + rr(14, 38)); g.stroke(); } for (let y = 0; y < w; y += 64) { const q = g.createLinearGradient(0, y, 0, y + 18); q.addColorStop(0, 'rgba(12,8,4,.65)'); q.addColorStop(1, 'rgba(12,8,4,0)'); g.fillStyle = q; g.fillRect(0, y, w, 18); } });
  const plank = canvasTex(256, 256, (g, w) => { g.fillStyle = '#8a7a66'; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R() < .6 ? '34,24,16' : '190,170,140'},${R() * .22})`; g.fillRect(R() * w, 0 + R() * w, 1 + R(), 20 + R() * 120); } });
  const stone = canvasTex(256, 256, (g, w) => { g.fillStyle = '#5f5a52'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const c = 105 + R() * 50; g.fillStyle = `rgb(${c},${c * .96},${c * .88})`; g.fillRect(x * 46 + (y % 2) * 22 + 2, y * 32 + 2, 41 + R() * 3, 27 + R() * 3); } for (let i = 0; i < 2000; i++) { g.fillStyle = `rgba(30,28,24,${R() * .22})`; g.fillRect(R() * w, R() * w, 1 + R() * 4, 1 + R() * 4); } });
  const tex = canvasTex(512, 512, (g, w) => { g.fillStyle = '#b5aea4'; g.fillRect(0, 0, w, w); for (let i = 0; i < 9000; i++) { const c = R() < .55 ? 40 : 235; g.fillStyle = `rgba(${c},${c * .95},${c * .88},${R() * .17})`; g.beginPath(); g.ellipse(R() * w, R() * w, 1 + R() * 6, 1 + R() * 3, R() * 3, 0, 7); g.fill(); } }, 46, 74);
  const M = (map, o = {}) => new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: .95, ...o });
  return shared = { daub: M(daub), straw: M(straw, { side: THREE.DoubleSide }), wood: M(plank), stone: M(stone), ground: new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: .93 }), flat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }), blade: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), boat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide }) };
}

export function kit(S, seed = 77) {
  const mats = textures(), R = rng(seed), rr = (a, b) => a + R() * (b - a), fires = [], W = { fires, S, wt: { value: 0 } }, parts = { daub: [], straw: [], wood: [], stone: [], flat: [] };
  const put = (mat, list, x, z, rot, y = groundY(x, z)) => { for (const [g, c] of list) parts[mat].push([g.rotateY(rot).translate(x, y, z), c]); };
  const uv = (g, s) => { const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); u.setXY(i, (ax > az && ax > ay ? p.getZ(i) : p.getX(i)) * s, (ay > ax && ay > az ? p.getZ(i) : p.getY(i)) * s); } return g; };


  const slab = (w, len, th, ang, side, h, d, burnt) => { const g = new THREE.BoxGeometry(w, th, len, 10, 1, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i), p.getY(i) + Math.sin(p.getX(i) * 7 + p.getZ(i) * 5) * .035, p.getZ(i)); uv(g, .42); return g.rotateX(side * ang).translate(0, h + Math.sin(ang) * len / 2 - .12, side * (d / 2 + .5 - Math.cos(ang) * len / 2)); };
  function hut(x, z, rot, w, d, o = {}) {
    const h = o.open ? 2.45 : 2, burnt = o.burn || 0, tint = burnt > 1 ? '#3a322c' : burnt ? '#8c7c6a' : '#ffffff', wood = burnt > 1 ? '#1c1613' : '#5f4c39', y = groundY(x, z), base = -.4;
    const wall = (ww, dd, lx, lz) => put('daub', [[uv(new THREE.BoxGeometry(ww, h - base, dd).translate(lx, (h + base) / 2, lz), .45), tint]], x, z, rot, y);
    const t = .2, gap = 1.35;
    wall(w, t, 0, -d / 2); wall(t, d, -w / 2, 0); wall(t, d, w / 2, 0);
    if (o.open) { wall((w - gap) / 2, t, -(w + gap) / 4, d / 2); wall((w - gap) / 2, t, (w + gap) / 4, d / 2); put('daub', [[uv(box(gap, .55, t, 0, h - .25, d / 2), .45), tint]], x, z, rot, y); }
    else { wall(w, t, 0, d / 2); put('wood', [[uv(box(1.1, 1.75, .06, .1, .88, d / 2 + .12), 1), wood], [box(1.35, .12, .1, .1, 1.82, d / 2 + .14), wood]], x, z, rot, y); }
    const posts = []; for (const px of [-w / 2, w / 2]) for (const pz of [-d / 2, d / 2]) posts.push([uv(box(.24, h + .5, .24, px, h / 2 - .1, pz), 1), wood]);
    for (const pz of [-d / 2 - .02, d / 2 + .02]) { posts.push([uv(box(w + .5, .18, .22, 0, h, pz), 1), wood]); if (!o.open || pz < 0) for (const q of [-.28, .3]) posts.push([uv(box(.13, h, .1, w * q, h / 2, pz + Math.sign(pz) * .07), 1), wood]); }
    const ang = .82, len = (d / 2 + .5) / Math.cos(ang) + .1, top = h + Math.sin(ang) * len;
    posts.push([uv(box(w + 1, .16, .16, 0, top - .2, 0), 1), wood]);
    for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) posts.push([uv(box(.1, .1, len, 0, 0, 0).rotateX(s * ang).translate(i * w / 4.4, h + Math.sin(ang) * len / 2 - .32, s * (d / 2 + .5 - Math.cos(ang) * len / 2)), 1), wood]);
    put('wood', posts, x, z, rot, y);
    for (const s of [-1, 1]) { // gables
      const sh = new THREE.Shape([new THREE.Vector2(-d / 2, h - .1), new THREE.Vector2(d / 2, h - .1), new THREE.Vector2(0, h + Math.tan(ang) * d / 2)]); put('daub', [[uv(new THREE.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: false }).rotateY(Math.PI / 2).translate(s * w / 2 - .07, 0, 0), .45), tint]], x, z, rot, y);
    }
    const sc = burnt > 1 ? '#2b2420' : burnt ? '#7d6d5c' : '#d8ccb6', roof = [];
    if (burnt < 2) roof.push([slab(w + 1.1, len, .3, ang, 1, h, d), sc]); if (burnt < 2 || R() < .5) roof.push([slab(burnt > 1 ? w * .5 : w + 1.1, len, .3, ang, -1, h, d), sc]);
    if (burnt < 2) roof.push([uv(new THREE.CylinderGeometry(.27, .27, w + 1.2, 8).rotateZ(Math.PI / 2).translate(0, top - .08, 0), .42), sc]);
    for (let i = 0; i < (burnt > 1 ? 14 : 70); i++) { const s = i % 2 ? 1 : -1; if (o.open && s > 0) continue; roof.push([new THREE.ConeGeometry(.05, .42, 4).rotateX(Math.PI - s * .35).translate(rr(-w / 2 - .5, w / 2 + .5), h - .33, s * (d / 2 + .5)), sc]); }
    if (YEAR.s === 1 && burnt < 2) { const snow = new THREE.Color(1.75, 2.15, 2.95); put('daub', roof.splice(0, 3).map(([g]) => [g, snow]), x, z, rot, y); }
    put('straw', roof, x, z, rot, y);
    const L = (lx, lz) => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];
    if (o.open) { const cb = (ww, dd, lx, lz) => { const [a, b] = L(lx, lz); addBox(a, b, ww, dd, rot, 3); }; cb(w, t, 0, -d / 2); cb(t, d, -w / 2, 0); cb(t, d, w / 2, 0); cb((w - gap) / 2, t, -(w + gap) / 4, d / 2); cb((w - gap) / 2, t, (w + gap) / 4, d / 2); }
    else addBox(x, z, w + .2, d + .2, rot, 4);
    if (burnt) for (const [lx, ly, lz, s] of burnt > 1 ? [[-w * .25, 1.5, 0, 1.9], [w * .28, 1.2, .3, 1.7], [0, .1, d / 2 + .3, .8]] : [[w * .2, h + 1.1, d * .3, 1.5], [-w * .3, h + 1.6, 0, 1.2]]) { const [a, b] = L(lx, lz); fires.push({ x: a, y: y + ly, z: b, s }); }
  }

  const cart = (x, z, rot, tip) => { const l = [[uv(box(2.3, .1, 1.3, 0, .72, 0), 1), '#6b5540'], [uv(box(2.3, .4, .06, 0, .95, .64), 1), '#6b5540'], [uv(box(2.3, .4, .06, 0, .95, -.64), 1), '#6b5540'], [box(1.7, .08, .08, 1.9, .7, .4), '#5a4735'], [box(1.7, .08, .08, 1.9, .7, -.4), '#5a4735']]; for (const s of [-1, 1]) { l.push([new THREE.TorusGeometry(.56, .06, 6, 20).translate(-.2, .58, s * .78), '#4c3b2b']); for (let i = 0; i < 4; i++) l.push([box(1.06, .05, .05, 0, 0, 0, 0, 0, i * .785).translate(-.2, .58, s * .78), '#4c3b2b']); } for (const e of l) e[0].rotateX(tip); put('wood', l, x, z, rot); addBox(x, z, 2.4, 1.6, rot, 1.2); };

  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / .34), rot = Math.atan2(x1 - x0, z1 - z0); for (let i = 0; i <= n; i++) { if (R() < .07) continue; const t = i / n, x = lerp(x0, x1, t), z = lerp(z0, z1, t); put('wood', [[uv(cyl(.075, .06, 1.5 + R() * .4, 0, .6, 0, 6).rotateX(rr(-.08, .08)), 1), R() < .3 ? '#2d241d' : '#5c4a38']], x, z, 0); } addBox((x0 + x1) / 2, (z0 + z1) / 2, .25, L, rot, 1.6); };

  const barrel = (x, z) => { put('wood', [[uv(cyl(.26, .26, .72, 0, .36, 0, 12), 1), '#7a6048'], [new THREE.TorusGeometry(.27, .014, 5, 14).rotateX(Math.PI / 2).translate(0, .18, 0), '#2f2b28'], [new THREE.TorusGeometry(.27, .014, 5, 14).rotateX(Math.PI / 2).translate(0, .56, 0), '#2f2b28']], x, z, 0); addBox(x, z, .5, .5, 0, .7); };
  // the ground, painted by a function of position
  const ground = (w, d, cx, cz, paint, step = 1) => {
    const g = new THREE.PlaneGeometry(w, d, Math.round(w / step), Math.round(d / step)).rotateX(-Math.PI / 2).translate(cx, 0, cz), p = g.attributes.position, u = g.attributes.uv, col = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, groundY(x, z)); u.setXY(i, x * .0077, z * .0048); paint(c, x, z, Math.sin(x * 1.3 + z * .7) * .5 + Math.sin(x * .6 - z * 1.1) * .5); col.set([c.r, c.g, c.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mats.ground); m.receiveShadow = true; S.add(m);
  };
  const water = (w, d, cx, cz, y = WATER_Y) => {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 40, 40).rotateX(-Math.PI / 2).translate(cx, y, cz), new THREE.MeshStandardMaterial({ color: '#1b2428', roughness: .16, metalness: .35, transparent: true, opacity: .93 }));
  water.material.onBeforeCompile = s => { s.uniforms.t = W.wt; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;uniform float t;').replace('#include <normal_fragment_maps>', `vec2 q=wp.xz;vec2 d=vec2(cos(q.x*1.7+t*1.1+sin(q.y*.9))*.5+cos(q.x*4.1-q.y*3.+t*1.9)*.3,cos(q.y*2.3+t*1.4+sin(q.x*.7))*.6+cos(q.y*5.3+q.x*2.+t*2.3)*.3)*.13;normal=normalize(normal+(viewMatrix*vec4(d.x,0.,d.y,0.)).xyz);`); }; S.add(water); return water;
  };
  // trees: 'fir' or 'oak'; solid ones block people
  const TREE = { fir: () =>   merge([[cyl(.16, .1, 2.4, 0, 1, 0, 6), '#241c16'], ...[0, 1, 2, 3, 4].map(i => [new THREE.ConeGeometry(1.75 - i * .3, 2, 8).rotateY(i).translate(0, 2.1 + i * 1.15, 0), YEAR.s === 1 ? (i % 2 ? '#8f9a98' : '#dfe5ea') : i % 2 ? '#1f2719' : '#262f1e'])]), oak: () => merge([[cyl(.26, .15, 2.8, 0, 1.1, 0, 7), '#33291f'], ...[[0, 3.5, 0, 1.5], [1.1, 3, .3, 1.05], [-.9, 3.1, .6, 1.1], [.2, 2.9, -1.1, 1.05], [-.3, 4.4, .2, 1]].map(([x, y, z, r], i) => [new THREE.IcosahedronGeometry(r, 1).scale(1, .82, 1).translate(x, y, z), [['#4d4a24', '#5f4f22', '#6a4d1f'], ['#4d4a24', '#5f4f22', '#6a4d1f'], ['#5a7430', '#6b8638', '#4e682a'], ['#3f5527', '#4a612b', '#38491f']][YEAR.s][i % 3]])]), bare: () => merge([[cyl(.2, .09, 3.4, 0, 1.5, 0, 6), '#2a231d'], ...Array.from({ length: 9 }, (_, i) => [cyl(.055, .015, 1.5, 0, .7, 0, 4).rotateX(.75).rotateY(i * 2.4).translate(0, 1.7 + i * .2, 0), '#2a231d'])]) };
  const mt = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0);
  const trees = (kind, list, solid = false) => { if (YEAR.s === 1 && kind === 'oak') kind = 'bare'; const m = new THREE.InstancedMesh(TREE[kind](), mats.flat, list.length); list.forEach(([x, z], i) => { const s = rr(.8, 1.7); m.setMatrixAt(i, mt.compose(V(x, groundY(x, z) - .1, z), q.setFromAxisAngle(up, R() * 6), V(s, s * rr(.9, 1.3), s))); if (solid) addBox(x, z, .5 * s, .5 * s, 0, 4).tree = m.id + ':' + i; }); m.castShadow = solid; m.frustumCulled = false; S.add(m); if (solid) (W.trees = W.trees || []).push(...list.map(([x, z], i) => ({ x, z, i, m }))); };
  const bl = []; for (let i = 0; i < 7; i++) { const g = new THREE.BufferGeometry(), a = i * .9, x = Math.cos(a) * .07, z = Math.sin(a) * .07, h = .16 + (i % 3) * .07, l = .06; g.setAttribute('position', new THREE.Float32BufferAttribute([x - .012, 0, z, x + .012, 0, z, x + Math.cos(a) * l, h, z + Math.sin(a) * l], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); bl.push([g, [['#59602f', '#6e6a3c'], ['#b9b49c', '#a39d84'], ['#5d7a30', '#728c3c'], ['#7d7f3a', '#96904a']][YEAR.s][i % 2 ? 0 : 1]]); }

  const grass = (n, x0, x1, z0, z1, ok) => { const l = []; for (let i = 0; i < n * 4 && l.length < n; i++) { const x = rr(x0, x1), z = rr(z0, z1); if (ok(x, z) && Math.sin(x * .5) + Math.sin(z * .43) > rr(-1.4, .6)) l.push([x, z]); } const m = new THREE.InstancedMesh(merge(bl), mats.blade, l.length); l.forEach(([x, z], i) => { const s = rr(.7, 1.7); m.setMatrixAt(i, mt.compose(V(x, groundY(x, z) - .02, z), q.setFromAxisAngle(up, R() * 6), V(s, s, s))); }); m.receiveShadow = true; m.frustumCulled = false; S.add(m); (W.plants = W.plants || []).push(m); };
  const scatter = (geo, list, s0 = .7, s1 = 1.4, shadow = false) => { const m = new THREE.InstancedMesh(geo, mats.blade, list.length); list.forEach(([x, z], i) => { const s = rr(s0, s1); m.setMatrixAt(i, mt.compose(V(x, groundY(x, z) - .03, z), q.setFromAxisAngle(up, R() * 6), V(s, s * rr(.85, 1.15), s))); }); m.receiveShadow = true; m.castShadow = shadow; m.frustumCulled = false; S.add(m); (W.plants = W.plants || []).push(m); };
  const ship = (x, y, z, rot = 0, sc = 1) => {
  const boat = new THREE.Group(), hull = [], N = 22, K = 8, sec = (t, k) => { const w = Math.pow(Math.sin(Math.PI * clamp(t, .0008, .9992)), .55) * 1.35, a = k / K, e = Math.pow(Math.abs(t * 2 - 1), 3); return [w * Math.pow(a, .5), -.45 + a * a * 1 + e * (1.25 * a + .35), (t - .5) * 8.4]; };
  for (const s of [-1, 1]) for (let k = 0; k < K; k++) { const pos = [], ind = []; for (let i = 0; i <= N; i++) { const a = sec(i / N, k), b = sec(i / N, k + 1), o = .035; pos.push(s * (a[0] + o), a[1], a[2], s * b[0], b[1] + .02, b[2]); if (i < N) { const j = i * 2; s > 0 ? ind.push(j, j + 1, j + 2, j + 1, j + 3, j + 2) : ind.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ind); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.length / 3 * 2, 2)); hull.push([g, k % 2 ? '#6a4f36' : '#573f2a']); }
  for (let i = -2; i <= 2; i++) hull.push([box(2.35 - Math.abs(i) * .28, .06, .3, 0, .3, i * 1.25), '#7a6047']); hull.push([box(1.5, .05, 5.6, 0, -.12, 0), '#5c4835'], [cyl(.075, .055, 4.6, 0, 2.1, .6), '#6a523b'], [cyl(.045, .045, 3.2).rotateZ(Math.PI / 2).translate(0, 3.9, .66), '#6a523b'], [cyl(.16, .14, 3, 0, 3.72, .66, 10).rotateZ(0).applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, 0)).translate(0, -3.72, -.66).rotateZ(Math.PI / 2).translate(0, 3.74, .66), '#b8a98a']);
  for (const s of [-1, 1]) hull.push([box(.13, 2.1, .2, 0, .92, s * 4.2, s * .1), '#4a3524'], [ball(.13, .9, 1, 1.3, 0, 2.02, s * 4.36, 8, 6), '#4a3524']); hull.push([box(.12, .14, 8.2, 0, -.46, 0), '#4a3524']);
  for (const s of [-1, 1]) for (const z of [-1.3, 1.2]) hull.push([cyl(.028, .028, 3.4).rotateZ(s * 1.05).translate(s * 1.9, .15, z), '#8a7355']);
  const bm = new THREE.Mesh(merge(hull), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide })); bm.castShadow = bm.receiveShadow = true; boat.add(bm); 
    boat.position.set(x, y, z); boat.rotation.y = rot; boat.scale.setScalar(sc); S.add(boat); return boat;
  };
  const tent = (x, z, rot, col = '#a89a7c') => { const l = []; for (const s of [-1, 1]) l.push([uv(new THREE.BoxGeometry(3, .04, 2.3).rotateX(s * .95).translate(0, .85, s * .68), .5), col], [cyl(.05, .04, 2.2).rotateX(s * .62).translate(1.5, .95, s * .62), '#4a3828'], [cyl(.05, .04, 2.2).rotateX(s * .62).translate(-1.5, .95, s * .62), '#4a3828']); put('straw', l, x, z, rot); addBox(x, z, 3, 2.2, rot, 1.6); };
  const rock = (x, z, s) => { put('stone', [[uv(new THREE.IcosahedronGeometry(s, 1).scale(1.2, .75, 1), .4), '#8d8a84']], x, z, R() * 6); if (s > .5) addBox(x, z, s * 1.7, s * 1.5, 0, s * .7); };
  const torch = (x, z, h = 1.9) => { put('wood', [[cyl(.05, .06, h, 0, h / 2, 0, 6), '#4a3626']], x, z, 0); fires.push({ x, y: groundY(x, z) + h, z, s: .45 }); };
  // Roman wall, with a gateway if asked
  const wall = (x0, z0, x1, z1, h = 5, gate = 0) => {
    const L = Math.hypot(x1 - x0, z1 - z0), rot = Math.atan2(-(z1 - z0), x1 - x0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, y = groundY(mx, mz), l = [], seg = (a, b) => { const w = b - a, c = (a + b) / 2; l.push([uv(new THREE.BoxGeometry(w, h + 1, 1.5).translate(c, h / 2 - .5, 0), .28), '#c9bfae']); for (const k of [.3, .62]) l.push([uv(new THREE.BoxGeometry(w + .02, .2, 1.56).translate(c, h * k, 0), .5), '#a86a4c']); for (let i = a + .5; i < b - .4; i += 1.5) if (R() < .82) l.push([uv(new THREE.BoxGeometry(.8, .75, .5).translate(i, h + .35, .45), .28), '#c0b6a5']); const cx = mx + c * Math.cos(rot), cz = mz - c * Math.sin(rot); addBox(cx, cz, w, 1.5, rot, h); };
    if (gate) { seg(-L / 2, -gate / 2); seg(gate / 2, L / 2); l.push([uv(new THREE.BoxGeometry(gate + .4, h - 3, 1.5).translate(0, 3 + (h - 3) / 2, 0), .28), '#c0b6a5']); for (const s of [-1, 1]) { l.push([uv(new THREE.BoxGeometry(2.6, h + 3, 3).translate(s * (gate / 2 + 1.3), (h + 2) / 2, 0), .28), '#bdb3a2']); addBox(mx + s * (gate / 2 + 1.3) * Math.cos(rot), mz - s * (gate / 2 + 1.3) * Math.sin(rot), 2.6, 3, rot, h + 2); } } else seg(-L / 2, L / 2);
    put('stone', l, mx, mz, rot, y);
  };
  // a distant army: cheap copies that never fight
  const army = (rows, x0, x1, z, dz, face, cols) => {
    const g = merge([[new THREE.CylinderGeometry(.17, .27, 1.05, 7).translate(0, .85, 0), '#ffffff'], [cyl(.1, .1, .6, .1, .2, 0, 5), '#4a4034'], [cyl(.1, .1, .6, -.1, .2, 0, 5), '#4a4034'], [ball(.12, 1, 1.15, 1, 0, 1.58, 0, 8, 6), '#b98a6a'], [new THREE.SphereGeometry(.14, 8, 5, 0, 6.3, 0, 1.5).scale(1, 1.3, 1).translate(0, 1.6, 0), '#777d84'], [new THREE.CylinderGeometry(.4, .4, .03, 12).rotateX(Math.PI / 2).translate(.12, 1.05, .3), '#c9b48a'], [cyl(.015, .015, 2.4, -.3, 1.3, .1, 4), '#5a3d25']]), n = Math.round(rows * (x1 - x0) / .75), m = new THREE.InstancedMesh(g, mats.flat, n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const r = i % rows, x = x0 + Math.floor(i / rows) * .75 + rr(-.18, .18), zz = z + r * dz + rr(-.25, .25); m.setMatrixAt(i, mt.compose(V(x, groundY(x, zz), zz), q.setFromAxisAngle(up, face + rr(-.2, .2)), V(1, rr(.94, 1.06), 1))); m.setColorAt(i, c.set(cols[Math.floor(R() * cols.length)])); } m.frustumCulled = false; S.add(m); (W.armies = W.armies || []).push(m);
  };
  W.finish = () => { for (const n in parts) if (parts[n].length) { const m = new THREE.Mesh(merge(parts[n]), mats[n]); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; S.add(m); } return W; };
  return { W, R, rr, put, uv, hut, cart, fence, barrel, ground, water, trees, grass, scatter, ship, tent, rock, torch, wall, army, mats, fires };
}

const C = h => new THREE.Color(h), mud = C('#4a382a'), sand = C('#6d6350'), ashC = C('#57524d');
const far = (R, n, f) => { const l = []; while (l.length < n) { const p = f(); if (p) l.push(p); } return l; };

/* ---------- chapter one: the village in Kent (also visited later) ---------- */
export function village(S, o = {}) {
  TR.ground = villageGround; TR.floor = villageFloor; const K = kit(S), { W, R, rr, put, uv, hut, cart, fence, fires, mats } = K, gr = C(o.calm ? '#59602f' : '#4c5230');
  K.ground(130, 210, 0, 65, (c, x, z, n) => { const d = Math.abs(x - laneX(z)), sq = Math.hypot(x - laneX(59), z - 59); c.copy(gr).lerp(mud, clamp(1 - smooth((Math.min(d, sq - 6) - 2.4 + n) / 3.5), 0, 1)).lerp(ashC, clamp(.25 + n * .3, 0, .5)).lerp(sand, smooth((z - 108) / 8) * .8).multiplyScalar(.85 + n * .1); });
  hut(0, 0, 0, 6.4, 5, { open: true });
  for (const h of [[-9.5, 9, .5, 5.5, 4.4, 2], [9.5, 13, -.4, 6, 4.4, 1], [-7, 23, 1.35, 6, 4.6, 1], [13, 27, -1.3, 6.4, 4.6, 2], [-5.5, 37, 1.6, 6, 4.4, 2], [14.5, 41, -1.7, 5.6, 4.4, 1], [-7.5, 50, 1.2, 6, 4.6, 0], [13, 55, -1.5, 6.4, 4.8, 2], [-13, 63, 1.5, 6.4, 4.6, 1], [8.5, 69, -2.4, 6, 4.4, 1], [-12, 75, 1.9, 5.6, 4.4, 2], [-14, 90, 1.4, 6, 4.4, 1], [9.5, 95, -1.4, 6, 4.6, 2], [-9, 103, 1.8, 5, 4, 0]]) hut(h[0], h[1], h[2], h[3], h[4], { burn: h[5] });

  /* inside your hut */
  put('straw', [[uv(box(1.9, .22, .95, -2, .1, -1.55), .7), '#e6d9ba'], [uv(box(.5, .12, .8, -2.65, .24, -1.55), .7), '#f2e8d0'], [uv(box(1.3, .05, 1, -1.7, .235, -1.55), .4), '#6e4034']], 0, 0, 0, 0);
  put('wood', [[uv(box(1.5, .07, .7, 2.05, .74, -1.5), 1), '#7a6048'], ...[[-.6, -.2], [.6, -.2], [-.6, .2], [.6, .2]].map(([a, b]) => [box(.07, .74, .07, 2.05 + a, .37, -1.5 + b), '#6a523c']), [cyl(.07, .1, .12, 1.8, .84, -1.5), '#8d6b48'], [cyl(.05, .06, .14, 2.3, .84, -1.4), '#9b7a55'], [cyl(.24, .28, .62, 2.6, .31, .9, 12), '#6b5138'], [cyl(.24, .22, .6, 2.55, .3, 1.55, 12), '#6b5138']], 0, 0, 0, 0);
  put('stone', Array.from({ length: 10 }, (_, i) => [ball(.13, 1.2, .8, 1, Math.cos(i * .628) * .5, .05, .1 + Math.sin(i * .628) * .5, 7, 5), '#8a857c']), 0, 0, 0, 0);
  addBox(-2, -1.55, 1.8, .9, 0, .3); addBox(2.05, -1.5, 1.4, .6, 0, .8); addBox(2.6, 1.2, .5, 1.2, 0, .7); fires.push({ x: 0, y: .02, z: .1, s: .28 });
  const dg = uv(box(1.28, 1.92, .07, .62, .97, 0), 1), door = W.door = new THREE.Mesh(merge([[dg, '#6d5641'], [box(1.1, .1, .03, .61, .5, -.05), '#4c3b2b'], [box(1.1, .1, .03, .61, 1.35, -.05), '#4c3b2b'], [box(.05, .16, .06, 1.08, .92, -.07), '#5c5a55']]), mats.wood); door.position.set(.61, 0, 2.5); door.rotation.y = Math.PI; door.castShadow = true; S.add(door); W.doorBox = addBox(0, 2.5, 1.35, .2, 0, 3);

  /* church */
  const cx = 14, cz = 81, cr = -1.45, ch = [[uv(new THREE.BoxGeometry(12, 6, 6).translate(0, 2.2, 0), .28), '#cfc8bb'], [uv(new THREE.BoxGeometry(4.4, 12, 4.4).translate(-7.6, 5, 0), .28), '#c4bdb0'], [uv(new THREE.BoxGeometry(4.8, .5, 4.8).translate(-7.6, 11.1, 0), .28), '#a39c90']];
  for (const s of [-1, 1]) for (let i = -1; i < 3; i++) ch.push([box(.7, 1.7, .1, i * 2.6 - .8, 3, s * 3.01), '#15110e']);
  ch.push([box(1, 1.8, .1, -7.6, 8.6, 2.22), '#15110e'], [box(1, 1.8, .1, -7.6, 8.6, -2.22), '#15110e'], [box(.1, 1.8, 1, -9.82, 8.6, 0), '#15110e']); put('stone', ch, cx, cz, cr); addBox(cx, cz, 12, 6, cr, 6);
  { const lx = -7.6; addBox(cx + lx * Math.cos(cr), cz - lx * Math.sin(cr), 4.4, 4.4, cr, 11); }
  put('straw', [1, -1].map(s => [uv(new THREE.BoxGeometry(12.6, .3, 5).rotateX(s * .85).translate(0, 6.7, s * 1.75), .42), '#8a7a66']), cx, cz, cr); put('wood', [[uv(new THREE.ConeGeometry(3.3, 3.4, 4).rotateY(Math.PI / 4).translate(-7.6, 13, 0), .5), '#4a3e33'], [box(.12, 1.5, .12, -7.6, 15.2, 0), '#8f7a42'], [box(.7, .12, .12, -7.6, 15.4, 0), '#8f7a42']], cx, cz, cr);
  fires.push({ x: cx, y: 6.4, z: cz - 2, s: 2.4 }, { x: cx - 1, y: 7, z: cz + 3, s: 2 });

  /* well, carts, fences, barrels and the church graves */
  const sx = laneX(59); put('stone', Array.from({ length: 28 }, (_, i) => [box(.36, .3, .28, Math.cos(i * .449) * .95, .15 + Math.floor(i / 14) * .3, Math.sin(i * .449) * .95, 0, -i * .449 + Math.PI / 2), i % 3 ? '#a29b8f' : '#8b857a']), sx, 59, 0); put('wood', [[box(.14, 2.3, .14, 1, 1.1, 0), '#5a4735'], [box(.14, 2.3, .14, -1, 1.1, 0), '#5a4735'], [cyl(.08, .08, 2.2).rotateZ(Math.PI / 2).translate(0, 2.05, 0), '#5a4735']], sx, 59, .4); addBox(sx, 59, 1.9, 1.9, .4, .8);
  cart(laneX(30) + 3.2, 30, .7, 0); cart(sx - 5.5, 62.5, -.4, .28); cart(4, 91, 1.1, 0); fires.push({ x: laneX(30) + 3.2, y: groundY(8, 30) + .7, z: 30, s: .9 });
  fence(-4.2, -3.4, -14, 4); fence(4.2, -3.4, 16, 6); fence(16, 6, 19, 24); fence(-14, 4, -15, 30); fence(19, 24, 20, 50); fence(-15, 30, -16, 58); fence(20, 50, 21, 72); fence(-16, 58, -18, 84); fence(-18, 84, -17, 108); fence(21, 90, 18, 110);
  for (const [x, z] of [[5, 6], [5.6, 6.4], [-3.5, 17], [10, 34], [10.4, 34.7], [-3, 45], [-7, 57], [2.4, 74], [-2, 113], [-2.7, 113.6], [2.6, 112.4]]) K.barrel(x, z);
  for (let i = 0; i < 9; i++) { const x = 3.5 + (i % 3) * 1.7, z = 82 + Math.floor(i / 3) * 1.9; if (Math.abs(x - laneX(z)) > 3.4) put('wood', [[box(.1, 1, .1, 0, .4, 0, rr(-.15, .15)), '#6d6154'], [box(.5, .09, .08, 0, .62, 0), '#6d6154']], x, z, rr(-.3, .3)); }

  /* dock */
  const dk = []; for (let i = 0; i < 56; i++) dk.push([uv(box(2.9 + rr(-.1, .1), .07, .27, DOCK_X + rr(-.05, .05), .085, 110.2 + i * .3, 0, rr(-.02, .02)), 1), i % 3 ? '#6e5d4b' : '#5d4e3f']); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) dk.push([uv(cyl(.13, .11, 4.4, DOCK_X + s * 1.45, -1.3, 111 + i * 3, 7), 1), '#43372c']); put('wood', dk, 0, 0, 0, 0);


  K.water(400, 260, 0, 242);
  K.trees('fir', far(R, 420, () => { const x = rr(-62, 62), z = rr(-34, 112); return z > -10 && Math.abs(x) < 25 + R() * 7 ? null : [x, z]; }));
  K.grass(6500, -25, 25, -7, 113, (x, z) => !(Math.abs(x - laneX(z)) < 2.6 + R() * 2.5 || Math.hypot(x - sx, z - 59) < 8 || (Math.abs(x) < 3.6 && Math.abs(z) < 3)));
  W.boat = K.ship(DOCK_X + 3, WATER_Y + .42, 121); if (o.calm) fires.splice(0, fires.length, { x: 0, y: .02, z: .1, s: .28 }); W.clampPos = null; return W.finish();
}
