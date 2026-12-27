// Creature and human models, built from code. Global: Models
const Models = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  function noise(x, y, z) {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t);
    const u = f(x - i), v = f(y - j), w = f(z - k), m = (a, b, t) => a + (b - a) * t;
    const h = (a, b, c) => hash(i + a, j + b, k + c);
    return m(m(m(h(0,0,0), h(1,0,0), u), m(h(0,1,0), h(1,1,0), u), v), m(m(h(0,0,1), h(1,0,1), u), m(h(0,1,1), h(1,1,1), u), v), w);
  }

  // Merge simple geometries that carry position, normal, color, index
  function merge(list) {
    const P = [], N = [], C = [], U = [], I = []; let o = 0;
    for (const g of list) {
      const n = g.attributes.position.count;
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
      C.push(...(g.attributes.color ? g.attributes.color.array : new Array(n * 3).fill(1)));
      U.push(...(g.attributes.uv ? g.attributes.uv.array : new Array(n * 2).fill(0)));
      for (const i of g.index.array) I.push(i + o);
      o += n;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); return g;
  }

  // A tapered tube through points. rad(t, angle) gives the radius, col(t, angle) the colour.
  function limb(pts, rad, col, seg = 20, sides = 12) {
    const c = new THREE.CatmullRomCurve3(pts), fr = c.computeFrenetFrames(seg, false);
    const P = [], C = [], U = [], I = [];
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, p = c.getPoint(t), n = fr.normals[i], b = fr.binormals[i];
      for (let j = 0; j <= sides; j++) {
        const a = j / sides * Math.PI * 2, r = rad(t, a), x = Math.cos(a) * r, y = Math.sin(a) * r;
        P.push(p.x + n.x * x + b.x * y, p.y + n.y * x + b.y * y, p.z + n.z * x + b.z * y);
        C.push(...col(t, a)); U.push(j / sides * 2, t * 6);
        if (i < seg && j < sides) { const q = i * (sides + 1) + j, w = q + sides + 1; I.push(q, q + 1, w, w, q + 1, w + 1); }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I); g.computeVertexNormals(); return g;
  }

  const FACES = {
    pale:   { mw: .3,  mh: .46, my: -.62, jaw: .55, eye: .24, skin: [.44, .41, .37], teeth: 15, tl: .15, glint: .011 },
    woman:  { mw: .2,  mh: .34, my: -.55, jaw: .3,  eye: .27, skin: [.42, .43, .43],  teeth: 10, tl: .07, glint: .01 },
    smiler: { mw: .66, mh: .2,  my: -.42, jaw: .05, eye: .22, skin: [.45, .42, .39], teeth: 26, tl: .15, glint: .013, grin: .5 },
  };
  function head(kind) {
    const f = FACES[kind], G = (x, y, z, cx, cy, cz, s) => Math.exp(-((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / (s * s));
    const mouth = (x, y) => (x / f.mw) ** 2 + ((y - f.my - (f.grin || 0) * x * x) / f.mh) ** 2;
    function sculpt(x, y, z) {
      const ax = Math.abs(x); let r = 1, dark = 0, red = 0;
      const e = G(ax, y, z, .34, .16, .92, f.eye);
      r -= .26 * e; dark = Math.max(dark, Math.min(1, e * 1.5 - .22)); red = Math.max(red, G(ax, y, z, .34, .14, .92, f.eye * 1.7) * .8);
      r += .07 * G(ax, y, z, .3, .46, .84, .2) - .05 * G(ax, y, z, 0, .3, .95, .12);
      r += .1 * G(ax, y, z, 0, -.03, 1, .1) - .06 * G(ax, y, z, .06, -.15, .98, .05);
      r += .08 * G(ax, y, z, .58, -.06, .8, .18) - .13 * G(ax, y, z, .56, -.4, .72, .22);
      if (z > 0) {
        const d = mouth(x, y);
        if (d < 1) { r -= .5 * Math.sqrt(1 - d); dark = Math.max(dark, Math.min(1, (1 - d) * 4)); }
        else if (d < 1.7) { r += .035 * (1.7 - d); red = Math.max(red, (1.7 - d) * 1.1); }
      }
      const cr = Math.abs(noise(x * 7 + 3, y * 9, z * 7) - .5); r -= .022 * Math.exp(-cr * 34); dark = Math.max(dark, .55 * Math.exp(-cr * 40)); r += .035 * (noise(x * 5 + 9, y * 5, z * 5) - .5) + .02 * (noise(x * 14, y * 14, z * 14 + 4) - .5);
      const chin = y < 0 ? 1 - .38 * Math.pow(-y, 1.4) : 1 + .04 * y;
      let Y = y * 1.12 * r; if (y < -.25) Y -= f.jaw * (-.25 - y);
      return { p: V(x * .74 * chin * r, Y, z * .86 * r * (y < 0 ? 1 - .12 * y * y : 1)), dark, red };
    }
    const g = new THREE.SphereGeometry(1, 210, 170), A = g.attributes.position, C = [];
    for (let i = 0; i < A.count; i++) {
      const x = A.getX(i), y = A.getY(i), z = A.getZ(i), s = sculpt(x, y, z);
      A.setXYZ(i, s.p.x, s.p.y, s.p.z);
      const st = Math.pow(noise(x * 2.3 + 4, y * 3, z * 2.3 + 8), 1.6), m = (.3 + .62 * st + .34 * noise(x * 11, y * 11, z * 11)) * (.8 + .3 * noise(x * 30, y * 30, z * 30)), vein = Math.pow(1 - Math.abs(noise(x * 6, y * 6, z * 6 + 3) - .5) * 2, 9) * .45, k = (1 - s.dark) * m;
      C.push((f.skin[0] - vein * .3 - s.red * .1) * k + s.dark * .012, (f.skin[1] - vein * .3 - s.red * .24) * k, (f.skin[2] - vein * .16 - s.red * .24) * k);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const parts = [g];
    for (const up of [1, -1]) for (let i = 0; i < f.teeth; i++) {
      const u = (i + .5) / f.teeth * 2 - 1, x = u * f.mw * .9, y0 = f.my + (f.grin || 0) * x * x + up * f.mh * Math.sqrt(1 - (u * .9) ** 2) * .9;
      const z = Math.sqrt(Math.max(.05, 1 - x * x - y0 * y0)), len = f.tl * (.6 + .7 * hash(i, up, 3)), s = sculpt(x, y0, z).p;
      const t = new THREE.ConeGeometry(f.mw / f.teeth * (f.grin ? .8 : .95), len, 6, 2); if (up > 0) t.rotateX(Math.PI);
      t.rotateZ((hash(i, up, 1) - .5) * .5); t.translate(s.x * .97, s.y - up * len * .3, s.z + .03);
      const c = []; for (let j = 0; j < t.attributes.position.count; j++) c.push(.34, .28, .17);
      t.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); parts.push(t);
    }
    const H = new THREE.Group();
    H.add(new THREE.Mesh(merge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .58, metalness: .02 })));
    const em = new THREE.MeshBasicMaterial({ color: 0xfff4dc, fog: false });
    for (const s of [-1, 1]) {
      const p = sculpt(.34 * s, .16, .92).p, e = new THREE.Mesh(new THREE.SphereGeometry(f.glint, 10, 8), em);
      e.position.set(p.x, p.y, p.z + .03); H.add(e);
    }
    if (kind === 'woman') {
      const L = [];
      for (let i = 0; i < 520; i++) {
        const a = hash(i, 1, 0) * Math.PI * 2, q = .25 + hash(i, 2, 0) * .75, front = Math.sin(a) > .55;
        if (front && Math.abs(Math.cos(a)) < .5 && hash(i, 9, 0) > .22) continue;
        const x = Math.cos(a) * q, z = Math.sin(a) * q, l = 2 + hash(i, 3, 0) * 2.2, w = (hash(i, 4, 0) - .5) * .5;
        L.push(limb([V(x * .3, 1.17, z * .35), V(x * .82, .75, z * .95), V(x * .95 + w * .2, -.4, z * 1.08 + .04), V(x * .9 + w, -l, z * .95)],
          t => .02 * (1 - t * .8), () => [.016, .014, .013], 9, 3));
      }
      H.add(new THREE.Mesh(merge(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 })));
    }
    return H;
  }

  // The gaping face, crowned with branching antlers
  function stagHead() {
    const H = head('pale'), L = [], bone = (t, a) => { const m = .35 + .7 * noise(t * 9, a * 2, 2); return [.42 * m, .35 * m, .25 * m]; };
    for (const s of [-1, 1]) {
      const A = [V(.3 * s, .8, .1), V(.75 * s, 1.35, -.2), V(1.35 * s, 2, -.1), V(1.5 * s, 2.9, .35)], cv = new THREE.CatmullRomCurve3(A); L.push(limb(A, t => .095 * (1 - t * .8), bone, 22, 8));
      [[.3, .5, .55, .6], [.48, .1, .95, .35], [.62, .75, .7, .25], [.8, .1, .7, .35]].forEach(([k, x, y, z]) => { const p = cv.getPoint(k); L.push(limb([p, p.clone().add(V(x * .4 * s, y * .5, z * .6)), p.clone().add(V(x * s * .6, y, z))], t => .058 * (1 - t * .85), bone, 10, 6)); });
      for (let i = 0; i < 6; i++) { const p = cv.getPoint(.2 + i * .14); L.push(limb([p, p.clone().add(V(.03, -.35, .03)), p.clone().add(V(-.02, -.7 - hash(i, s, 2) * .6, 0))], () => .016, () => [.05, .035, .025], 5, 3)); }
    }
    H.add(new THREE.Mesh(merge(L), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }))); return H;
  }

  // ---- skinned bodies from bodies.js
  const geos = {}, SPREAD = 28 * Math.PI / 180;
  const bytes = b => Uint8Array.from(atob(b), c => c.charCodeAt(0));
  function bodyMesh(kind, mat) {
    const D = BODIES[kind]; let g = geos[kind];
    if (!g) {
      const P = new Int16Array(bytes(D.p).buffer), n = P.length / 3, F = new Float32Array(P.length); for (let i = 0; i < P.length; i++) F[i] = P[i] / 12000;
      const J = bytes(D.j), W = bytes(D.w), J4 = new Uint8Array(n * 4), W4 = new Uint8Array(n * 4), col = bytes(D.c), C = new Float32Array(col.length); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { J4[i * 4 + k] = J[i * 3 + k]; W4[i * 4 + k] = W[i * 3 + k]; }
      for (let i = 0; i < col.length; i++) C[i] = Math.pow(col[i] / 255, 2.2);
      g = geos[kind] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(F, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(D.n).buffer), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(J4, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W4, 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(D.i).buffer), 1));
    }
    const B = {}, list = D.b.map(([n, p, x, y, z]) => { const b = new THREE.Bone(), q = p < 0 ? [0, 0, 0] : D.b[p].slice(2); b.position.set(x - q[0], y - q[1], z - q[2]); B[n] = b; return b; });
    D.b.forEach(([, p], i) => p >= 0 && list[p].add(list[i])); const m = new THREE.SkinnedMesh(g, mat); m.add(list[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(list)); m.frustumCulled = false; m.castShadow = true;
    // arm: swing forward (x), out from the body (z). elbow: bend forward
    B.arm = (n, x, z, y = 0) => { const s = n === 'L' ? 1 : -1; B['a' + n].rotation.set(x, y * s, (z - SPREAD) * s); }; const ax = { L: V(Math.cos(SPREAD), Math.sin(SPREAD), 0), R: V(Math.cos(SPREAD), -Math.sin(SPREAD), 0) };
    B.elbow = (n, k) => B['e' + n].quaternion.setFromAxisAngle(ax[n], -k); B.leg = (n, x, k, z = 0) => { B['l' + n].rotation.set(x, 0, z * (n === 'L' ? 1 : -1)); B['k' + n].rotation.x = k; };
    return { m, B };
  }

  const skins = {}, heads = {};
  function creature(kind) {
    const g = new THREE.Group(), gown = kind === 'woman', tint = kind === 'smiler' ? 0x1c1a19 : kind === 'stag' ? 0x2f2822 : gown ? 0x47433e : 0x393530;
    const mat = skins[kind] || (skins[kind] = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, color: tint })), { m, B } = bodyMesh(gown ? 'gown' : 'gaunt', mat); g.add(m);
    if (!heads[kind]) { heads[kind] = kind === 'stag' ? stagHead() : head(kind); heads[kind].children.forEach(c => { if (c.material.vertexColors) c.material.color.setScalar(.2); }); }
    const H = heads[kind].clone(); H.traverse(o => o.castShadow = !!o.geometry); H.scale.setScalar(.165); H.position.set(0, .245, .075); B.head.add(H); m.scale.set(1, 1.13, 1); B.chest.scale.set(.94, 1, .94);
    const M = { g, head: H, kind, t: Math.random() * 9 }, lean = Math.random() < .5 ? 1 : -1; let hold = 0, tw = 0;
    M.anim = (dt, mode) => {
      // moves in uneven jerks, like something that learned to walk by watching
      M.t += dt; hold -= dt; if (dt > 0 && hold > 0) return; hold = mode === 'crawl' ? .045 : mode === 'run' ? .055 : Math.random() < .06 ? .4 : .07 + Math.random() * .07;
      const t = M.t, s = Math.sin, br = s(t * 1.7) * .02; m.rotation.x = 0; m.position.set(0, 0, 0); B.hips.rotation.set(0, 0, 0); if (Math.random() < .1) tw = (Math.random() - .5) * .5; else tw *= .6;
      if (mode === 'crawl') {
        const p = s(t * 17); m.rotation.x = 1.38; m.position.set(0, .5, -1); B.chest.rotation.set(-.25, p * .18, p * .12); B.head.rotation.set(-1.15, tw, lean * .3);
        B.arm('L', -1.5 + p * .55, .75); B.arm('R', -1.5 - p * .55, .75); B.elbow('L', -.55); B.elbow('R', -.55); B.leg('L', -1.75 - p * .5, 1.35, .55); B.leg('R', -1.75 + p * .5, 1.35, .55); return;
      }
      if (mode === 'sit') { m.position.set(0, -.5, -.02); B.chest.rotation.set(.3 + br, 0, lean * .06); B.head.rotation.set(-.1, 0, lean * .4 + tw); B.leg('L', -1.52, 1.5, .08); B.leg('R', -1.5, 1.46, .08); B.arm('L', -.62, .04); B.arm('R', -.58, .04); B.elbow('L', .75); B.elbow('R', .7); return; }
      if (mode === 'cling') { B.chest.rotation.set(.1, 0, 0); B.head.rotation.set(-.1, 0, lean * .35 + tw); B.arm('L', -2.7, .35); B.arm('R', -2.2, .5); B.elbow('L', .35); B.elbow('R', .8); B.leg('L', -1.1, 1.5, .6); B.leg('R', -.6, 1.1, .45); return; }
      if (mode === 'run') {
        const p = s(t * 13), q = Math.cos(t * 13); B.hips.rotation.set(.12, p * .12, 0); B.chest.rotation.set(.5 + br, -p * .3, lean * .1); B.head.rotation.set(-.5 + tw * .5, 0, lean * .3 + tw); m.position.y = Math.abs(p) * .05 - .05;
        B.arm('L', lean > 0 ? -1.75 + p * .15 : -.1 + p * .6, .15); B.arm('R', lean > 0 ? -.1 - p * .6 : -1.75 - p * .15, .15); B.elbow('L', lean > 0 ? .35 : .9); B.elbow('R', lean > 0 ? .9 : .35); B.leg('L', -.25 - p * .8, .35 + Math.max(0, q) * 1.1); B.leg('R', -.25 + p * .8, .35 + Math.max(0, -q) * 1.1); return;
      }
      if (mode === 'walk') {
        const p = s(t * 4.6), q = Math.cos(t * 4.6); B.chest.rotation.set(.3 + br, -p * .14, p * .06); B.head.rotation.set(-.2, 0, lean * .3 + tw); m.position.y = -.03 + Math.abs(p) * .02;
        B.arm('L', p * .22 - .1, .07); B.arm('R', -p * .22 - .1, .07); B.elbow('L', .22); B.elbow('R', .22); B.leg('L', -.12 - p * .42, .2 + Math.max(0, q) * .6); B.leg('R', -.12 + p * .42, .2 + Math.max(0, -q) * .6); return;
      }
      B.leg('L', -.08, .14); B.leg('R', -.03, .06); m.position.y = -.01;
      if (mode === 'loom') { const w = s(t * .9) * .03; m.position.y = -.2; B.hips.rotation.set(.18, 0, 0); B.chest.rotation.set(.62 + br + w, 0, lean * .05); B.head.rotation.set(-.62 - w, 0, M.tilt ?? lean * .22 + tw * .4); B.leg('L', -.75, .9, .1); B.leg('R', -.62, .78, .1); B.arm('L', -.55, .2, -.2); B.arm('R', -.5, .22, -.2); B.elbow('L', .95); B.elbow('R', 1.05); return; }
      if (mode === 'reach') { B.chest.rotation.set(.38 + br, 0, lean * .06); B.head.rotation.set(-.28, 0, lean * .42 + tw); B.arm('L', -1.25 + br * 2, .02, -.25); B.arm('R', -1.05 - br * 2, .02, -.25); B.elbow('L', .55); B.elbow('R', .75); }
      else { B.chest.rotation.set(.26 + br, 0, lean * .05); B.head.rotation.set(-.12, 0, lean * .45 + tw); B.arm('L', -.16, .05); B.arm('R', -.12, .05); B.elbow('L', .16); B.elbow('R', .1); }
    };
    M.clone = () => creature(kind); M.anim(0, 'idle'); return M;
  }

  // People: a hooded walker, and the officers
  function human(cop) {
    const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, color: cop ? 0xffffff : 0x55524e }), { m, B } = bodyMesh(cop ? 'cop' : 'hood', mat); g.add(m);
    if (cop) { const gun = new THREE.Mesh(new THREE.BoxGeometry(.03, .17, .045), new THREE.MeshStandardMaterial({ color: 0x050506, roughness: .4 })); gun.position.set(-Math.sin(SPREAD) * .4, -Math.cos(SPREAD) * .4, .05); gun.rotation.z = -SPREAD; B.eR.add(gun); }
    const o = { g, head: B.head, aR: B.aR };
    o.walk = t => { const p = Math.sin(t), q = Math.cos(t); B.chest.rotation.set(.1, -p * .08, 0); B.leg('L', -p * .45, .1 + Math.max(0, q) * .7); B.leg('R', p * .45, .1 + Math.max(0, -q) * .7); B.arm('L', p * .35, .1); B.arm('R', -p * .35, .1); B.elbow('L', .3); B.elbow('R', .3); };
    o.aim = k => { B.arm('L', -1.4 * k, .1, -.5 * k); B.arm('R', -1.45 * k, .1, -.25 * k); B.elbow('L', .15 + .2 * k); B.elbow('R', .15); B.leg('L', -.14 * k, .12 * k, .06); B.leg('R', .1 * k, .08 * k, .06); };
    o.walk(0); return o;
  }

  function car() {
    const g = new THREE.Group(), B = (w, h, d, c, x, y, z, r = .35, e) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: .3, emissive: e || 0 })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    B(1.85, .55, 4.5, 0x12151c, 0, .68, 0); B(1.87, .3, 1.7, 0xc9ccd0, 0, .72, 0);
    const cab = new THREE.CylinderGeometry(.95, 1.28, .58, 4, 1); cab.rotateY(Math.PI / 4); cab.scale(.95, 1, 1.35);
    const cm = new THREE.Mesh(cab, new THREE.MeshStandardMaterial({ color: 0x0a0d12, roughness: .15, metalness: .5 })); cm.position.set(0, 1.24, -.2); g.add(cm);
    for (const x of [-.85, .85]) for (const z of [-1.45, 1.45]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .22, 20), new THREE.MeshStandardMaterial({ color: 0x070707 })); w.rotation.z = Math.PI / 2; w.position.set(x, .34, z); g.add(w); }
    B(1.5, .13, .14, 0x222428, 0, .52, 2.28);
    const lamp = (x, c, w) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .14, .26), new THREE.MeshBasicMaterial({ color: c })); m.position.set(x, 1.61, -.2); g.add(m); return m; };
    g.userData.red = lamp(-.36, 0xff1a1a, .55); g.userData.blue = lamp(.36, 0x2050ff, .55);
    for (const x of [-.65, .65]) { const m = new THREE.Mesh(new THREE.CircleGeometry(.13, 18), new THREE.MeshBasicMaterial({ color: 0xfff6dd, fog: false })); m.position.set(x, .74, 2.27); g.add(m); }
    return g;
  }
  // A long hand curling forward over a shoulder. side 1 = right shoulder.
  function hand(side) {
    const g = new THREE.Group(), sk = [.3, .25, .21], mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 });
    const col = (t, a) => { const m = .35 + .8 * noise(t * 9, a * 2, side + 5); return sk.map((c, i) => c * m * (i && t > .3 && t < .5 ? .8 : 1)); };
    const add = geo => { const m = new THREE.Mesh(geo, mat); g.add(m); return m; };
    add(limb([V(0, -.02, .3), V(0, .015, .16), V(0, .02, .05), V(0, .005, -.02)], t => .03 + .016 * Math.sin(t * 2.6), col, 20, 14)).scale.set(1.35, .8, 1);
    const fingers = [];
    for (let i = 0; i < 5; i++) {
      const th = i === 4, x = th ? -side * .05 : (i - 1.5) * .027, L = th ? .1 : .15 - Math.abs(i - 1.2) * .012, f = add(limb([V(0, 0, 0), V(0, .022, -L * .4), V(0, .006, -L * .8), V(0, -.05, -L * 1.05)],
        t => .0125 - .006 * t + .0028 * Math.exp(-(((t - .36) / .08) ** 2)) + .0024 * Math.exp(-(((t - .7) / .07) ** 2)), (t, a) => t > .86 ? [.015, .01, .008] : col(t, a), 26, 10));
      f.position.set(x, .004, th ? .05 : -.015); f.rotation.y = th ? side * .75 : (1.5 - i) * .1; f.userData.i = i; fingers.push(f);
    }
    return { g, curl: (k, t) => fingers.forEach((f, i) => f.rotation.x = -.42 * k + Math.sin(t * 2.3 + i * 1.1) * .07 + (1 - k) * .35) };
  }
  return { creature, hand, head, human, car, limb, merge, noise, V };
})();
