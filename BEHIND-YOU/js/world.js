// Scene, path, ground, forest and lights. Distance d along the walk is -z.
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), FOG = new THREE.Color(0x0b1216);
scene.background = FOG; scene.fog = new THREE.FogExp2(FOG, .043);
const camera = new THREE.PerspectiveCamera(72, 1, .06, 300); camera.rotation.order = 'YXZ'; scene.add(camera);

const World = (() => {
  const { limb, merge, V } = Models, ph = [0, 1.3, 2.1];
  const u = { ph: { value: V3() } };
  const ease = d => { const t = Math.min(1, Math.max(0, d / 45)); return t * t * (3 - 2 * t); };
  const px = d => ease(d) * (9 * Math.sin(d * .034 + ph[0]) + 4.5 * Math.sin(d * .073 + ph[1]) + 1.2 * Math.sin(d * .17 + ph[2]));
  const slope = d => (px(d + .5) - px(d - .5));
  const heading = d => -Math.atan(slope(d));
  const base = d => .9 * Math.sin(d * .031) + .35 * Math.sin(d * .083 + 1);
  const hgt = (x, z) => { const k = Math.min(1, Math.max(0, (Math.abs(x - px(-z)) - 1.3) / 5)); return base(-z) + k * (.35 + .55 * Math.sin(x * .23 + z * .11) + .4 * Math.sin(z * .27 - x * .13) + .12 * Math.sin(x * 1.1) * Math.sin(z * .9)); };
  // point on the ground, d along the path and lat metres to the right of it
  const at = (d, lat = 0) => { const h = heading(d), x = px(d) + Math.cos(h) * lat, z = -d - Math.sin(h) * lat; return V3(x, hgt(x, z), z); };

  // seeded random
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const R = rng(5);

  const litter = tex(1024, 1024, (g, w) => {
    g.fillStyle = '#2b251c'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${R() < .5 ? '12,10,7' : '70,60,42'},${R() * .35})`; g.beginPath(); g.arc(R() * w, R() * w, R() * 5, 0, 7); g.fill(); }
    const leaf = ['#5e4527', '#473420', '#6e5330', '#332a1c', '#54482f', '#3c3d26'];
    for (let i = 0; i < 3800; i++) {
      const x = R() * w, y = R() * w, s = 5 + R() * 11, a = R() * 7, c = leaf[R() * 6 | 0];
      for (const ox of [0, x < 20 ? w : x > w - 20 ? -w : 0]) for (const oy of [0, y < 20 ? w : y > w - 20 ? -w : 0]) {
        g.save(); g.translate(x + ox, y + oy); g.rotate(a); g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(1.5, 2, s, s * .45, 0, 0, 7); g.fill();
        g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, s, s * .42, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s, 0); g.stroke(); g.restore();
        if (!ox && !oy) continue;
      }
    }
  }, true);
  const gm = new THREE.MeshStandardMaterial({ map: litter, bumpMap: litter, bumpScale: 2.2, roughness: .95 });
  gm.onBeforeCompile = s => {
    s.uniforms.uPh = u.ph;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform vec3 uPh;
      float pathX(float d){float t=clamp(d/45.,0.,1.);t=t*t*(3.-2.*t);return t*(9.*sin(d*.034+uPh.x)+4.5*sin(d*.073+uPh.y)+1.2*sin(d*.17+uPh.z));}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float pd=abs(vW.x-pathX(-vW.z))+.22*sin(vW.z*1.7)+.16*sin(vW.z*4.1+vW.x*3.);
      float pk=1.-smoothstep(.75,1.75,pd);
      float big=.75+.25*sin(vW.x*.5)*sin(vW.z*.37);
      vec3 mud=vec3(.165,.125,.085)*(.55+1.6*diffuseColor.g/.1*.4);
      mud*=1.-.3*smoothstep(.16,.0,abs(pd-.42));
      diffuseColor.rgb=mix(diffuseColor.rgb*big,mud,pk*.8);`);
  };
  const GX = 64, GZ = 96, gg = new THREE.PlaneGeometry(80, 120, GX, GZ); gg.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(gg, gm); ground.receiveShadow = true; ground.frustumCulled = false; scene.add(ground);
  function placeGround(d) {
    const cz = -Math.round(d / 2.5) * 2.5 - 22, cx = Math.round(px(d + 10) / 1.25) * 1.25, p = gg.attributes.position, uv = gg.attributes.uv, n = gg.attributes.normal;
    ground.position.set(cx, 0, cz);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + cx, z = p.getZ(i) + cz, h = hgt(x, z);
      p.setY(i, h); uv.setXY(i, x * .22, z * .22);
      const a = hgt(x + .4, z) - h, b = hgt(x, z + .4) - h, l = Math.hypot(a, .4, b); n.setXYZ(i, -a / l, .4 / l, -b / l);
    }
    p.needsUpdate = uv.needsUpdate = n.needsUpdate = true;
  }

  // bark
  const bark = tex(256, 512, (g, w, h) => {
    g.fillStyle = '#4a4238'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) { const x = R() * w, y = R() * h, l = 20 + R() * 90; g.strokeStyle = R() < .6 ? `rgba(12,10,8,${.2 + R() * .55})` : `rgba(130,120,100,${R() * .35})`; g.lineWidth = .6 + R() * 3; for (const o of [0, -h]) { g.beginPath(); g.moveTo(x, y + o); g.bezierCurveTo(x + R() * 10 - 5, y + o + l * .3, x + R() * 10 - 5, y + o + l * .6, x + R() * 6 - 3, y + o + l); g.stroke(); } }
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(74,88,60,${R() * .25})`; g.beginPath(); g.arc(R() * w, R() * h, 4 + R() * 16, 0, 7); g.fill(); }
  }, true);
  const barkM = new THREE.MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: 5, roughness: .95 });
  const white = () => [1, 1, 1];
  function tree(seed) {
    const r = rng(seed), H = 11 + r() * 4, w = .5 + r() * .7, L = [], pts = [];
    for (let i = 0; i < 6; i++) pts.push(V((r() - .5) * w * i * .4, i / 5 * H - .4, (r() - .5) * w * i * .4));
    const rad = .2 + r() * .1, curve = new THREE.CatmullRomCurve3(pts);
    L.push(limb(pts, (t, a) => (rad * (1 - t * .85) + .22 * Math.exp(-t * 26) * (1 + .5 * Math.sin(a * 5 + seed))) * (1 + .08 * Math.sin(a * 3 + t * 20)), white, 22, 9));
    const nb = 13 + r() * 6;
    for (let i = 0; i < nb; i++) {
      const t = .2 + .78 * (i / nb), o = curve.getPoint(t), a = r() * 7, l = (2.6 - t * 1.6) * (.5 + r() * .8), up = r() * 1.3 - .35, dir = V(Math.cos(a), 0, Math.sin(a));
      const p = [o, o.clone().addScaledVector(dir, l * .35).add(V(0, l * .1 * up, 0)), o.clone().addScaledVector(dir, l * .7).add(V((r() - .5) * .5, l * .35 * up, (r() - .5) * .5)), o.clone().addScaledVector(dir, l).add(V((r() - .5) * .7, l * .5 * up - .15, (r() - .5) * .7))];
      const br = .055 * (1 - t * .5); L.push(limb(p, k => br * (1 - k * .88), white, 6, 4));
      for (let j = 0; j < 3; j++) { const s = p[1 + (j % 2)], a2 = a + (r() - .5) * 2.4, l2 = l * (.3 + r() * .3), e = V(Math.cos(a2) * l2, (r() - .4) * l2, Math.sin(a2) * l2); L.push(limb([s, s.clone().addScaledVector(e, .5).add(V(0, .06, 0)), s.clone().add(e)], k => .02 * (1 - k * .85), white, 3, 3)); }
    }
    const g = merge(L); g.deleteAttribute('color'); return g;
  }
  const inst = (geo, mat, n, sh) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = sh; m.receiveShadow = sh; m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
  const trees = [3, 11, 29, 47].map(s => inst(tree(s), barkM, 90, true));

  // drooping pine boughs
  const needle = tex(256, 256, (g, w) => {
    g.lineCap = 'round';
    for (let k = 0; k < 7; k++) { const y0 = w * .5, sp = (k - 3) * 26, x1 = w * (.98 - Math.abs(k - 3) * .1); g.strokeStyle = '#1c1812'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(4, y0); g.quadraticCurveTo(w * .4, y0 + sp * .5, x1, y0 + sp * 1.3); g.stroke();
      for (let i = 0; i < 95; i++) { const t = i / 95, x = 4 + (x1 - 4) * t, y = y0 + sp * 1.3 * t * t * .6 + sp * .5 * t; g.strokeStyle = ['#24301f', '#1b261a', '#303c26', '#161d13'][R() * 4 | 0]; g.lineWidth = 1.5; const s = R() < .5 ? 1 : -1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + R() * 9, y + s * (5 + R() * 15)); g.stroke(); } }
  });
  const boughs = (() => {
    const L = [], r = rng(8);
    for (let i = 0; i < 40; i++) { const t = i / 40, y = 1.7 + t * 11, s = 3.1 * (1 - t * .8), p = new THREE.PlaneGeometry(s, s * .8, 3, 1); const a = p.attributes.position; for (let j = 0; j < a.count; j++) { const x = a.getX(j) + s / 2; a.setX(j, x); a.setZ(j, -x * x * .13); } p.rotateX(-Math.PI / 2 + (r() - .5) * .7); p.rotateY(i * 2.4 + r()); p.translate(0, y, 0); p.computeVertexNormals(); L.push(p); }
    const g = merge(L); g.deleteAttribute('color'); return g;
  })();
  const pines = inst(boughs, new THREE.MeshStandardMaterial({ map: needle, alphaTest: .4, side: THREE.DoubleSide, roughness: 1 }), 90, false);

  // ferns and grass
  const fernT = tex(256, 256, (g, w) => {
    for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * .27, l = w * (.62 + R() * .33), bx = w / 2, by = w - 2; g.strokeStyle = '#2c3520'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, by); for (let i = 1; i <= 26; i++) { const t = i / 26, aa = a + (k - 4) * .12 * t, x = bx + Math.cos(aa) * l * t, y = by + Math.sin(aa) * l * t + t * t * Math.abs(k - 4) * 9; g.lineTo(x, y); } g.stroke();
      for (let i = 3; i <= 26; i++) { const t = i / 26, aa = a + (k - 4) * .12 * t, x = bx + Math.cos(aa) * l * t, y = by + Math.sin(aa) * l * t + t * t * Math.abs(k - 4) * 9, q = 19 * (1 - t) + 3; g.fillStyle = ['#38442a', '#2b3622', '#454a2b', '#4a4126'][R() * 4 | 0]; for (const s of [1, -1]) { g.save(); g.translate(x, y); g.rotate(aa + s * 1.05); g.beginPath(); g.ellipse(q / 2, 0, q / 2, 2.6, 0, 0, 7); g.fill(); g.restore(); } } }
  });
  const fg = (() => { const L = []; for (const a of [0, 1.05, 2.1]) { const p = new THREE.PlaneGeometry(1.1, .85); p.translate(0, .38, 0); p.rotateY(a); const n = p.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); L.push(p); } const g = merge(L); g.deleteAttribute('color'); return g; })();
  const ferns = inst(fg, new THREE.MeshStandardMaterial({ map: fernT, alphaTest: .35, side: THREE.DoubleSide, roughness: 1 }), 700, false);
  const rg = new THREE.IcosahedronGeometry(.5, 3); { const p = rg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .75 + .55 * Models.noise(x * 3 + 5, y * 3, z * 3); p.setXYZ(i, x * k * 1.3, y * k * .75, z * k); } rg.computeVertexNormals(); }
  const rocks = inst(rg, new THREE.MeshStandardMaterial({ color: 0x4b4c48, bumpMap: litter, bumpScale: 3, roughness: .9 }), 60, true);

  // stick figures left hanging in the branches, more of them the deeper you go
  const doll = (() => { const L = [], w = () => [1, 1, 1], S = (a, b, r) => L.push(limb([V(...a), V((a[0] + b[0]) / 2 + .012, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + .01), V(...b)], () => r, w, 4, 4)); S([0, 2.6, 0], [0, .72, 0], .004); S([0, .72, 0], [0, .2, 0], .017); S([-.24, .5, 0], [.24, .52, .02], .014); S([0, .2, 0], [-.15, -.2, .02], .014); S([0, .2, 0], [.16, -.18, -.02], .014); S([-.08, .72, 0], [.08, .72, 0], .012); S([-.08, .72, 0], [0, .86, 0], .012); S([.08, .72, 0], [0, .86, 0], .012); for (const x of [-.24, .24]) for (const q of [-.05, 0, .05]) S([x, .51, 0], [x * 1.3, .51 + q, .02], .006); const g = merge(L); g.deleteAttribute('color'); return g; })();
  const dolls = inst(doll, new THREE.MeshStandardMaterial({ color: 0x3a2f22, roughness: 1 }), 80, true);
  let solid = [], last = null, seed = 1;
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E3 = new THREE.Euler();
  function fill(d, clear) {
    const c0 = Math.floor((d - 24) / 8), n = trees.map(() => 0); let np = 0, nf = 0, nr = 0, nd = 0; solid = [];
    const put = (m, i, p, ry, s, sy = s, tilt = 0) => { Q.setFromEuler(E3.set(tilt, ry, tilt * .6)); M4.compose(p, Q, V3(s, sy, s)); m.setMatrixAt(i, M4); };
    for (let c = c0; c < c0 + 11; c++) {
      const r = rng(seed + c * 977);
      for (let i = 0; i < 24; i++) {
        const dd = (c + r()) * 8, side = r() < .5 ? -1 : 1, lat = side * (i < 7 ? 2.7 + r() * 2.2 : 4.6 + Math.pow(r(), .8) * 24), k = r() * 4 | 0, ry = r() * 7, s = .75 + r() * .55, tl = (r() - .5) * .14, pine = r() < .3 && Math.abs(lat) > 4.4;
        if (clear && dd > clear - 9 && dd < clear + 13 && Math.abs(lat) < 11) continue;
        const p = at(dd, lat); if (n[k] >= 90) continue;
        if (Math.abs(p.x - px(-p.z)) < 2.2) continue;
        put(trees[k], n[k]++, p, ry, s, s, tl); if (pine && np < 90) put(pines, np++, p, ry, s * 1.05);
        solid.push([p.x, p.z, .34 * s + .12, dd, lat]);
      }
      for (let i = 0; i < 60; i++) { const dd = (c + r()) * 8, lat = (r() < .5 ? -1 : 1) * (1.7 + r() * r() * 17), ry = r() * 7, s = .5 + r() * .9; if (nf < 700) put(ferns, nf++, at(dd, lat), ry, s); }
      for (let i = 0; i < 4; i++) { const dd = (c + r()) * 8, lat = (r() < .5 ? -1 : 1) * (2 + r() * 12), ry = r() * 7, s = .3 + r() * r() * 1.5; if (nr < 60) put(rocks, nr++, at(dd, lat), ry, s); }
    }
    for (let c = c0; c < c0 + 11; c++) { const r = rng(seed + c * 313 + 7), D = c * 8, k = D < 55 ? 0 : D < 240 ? .35 : D < 600 ? 1 : 3; for (let i = 0; i < 4; i++) if (r() * 3 < k && nd < 80) { const dd = D + r() * 8, p = at(dd, (r() < .5 ? -1 : 1) * (1.5 + r() * 2.6)); p.y += 1.35 + r() * 1.1; if (!(clear && dd > clear - 9)) put(dolls, nd++, p, r() * 7, .8 + r() * .5); } }
    dolls.count = nd; dolls.instanceMatrix.needsUpdate = true;
    trees.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; });
    pines.count = np; ferns.count = nf; rocks.count = nr; pines.instanceMatrix.needsUpdate = ferns.instanceMatrix.needsUpdate = rocks.instanceMatrix.needsUpdate = true;
  }

  // lights. The number of lights never changes, so nothing recompiles mid-scare.
  const hemi = new THREE.HemisphereLight(0x4a6472, 0x1a1611, .95); scene.add(hemi);
  const moon = new THREE.DirectionalLight(0x86a5bd, .62); scene.add(moon, moon.target);
  const torch = new THREE.SpotLight(0xf4ead6, 0, 55, .6, .8, 1); torch.castShadow = true; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = .4; torch.shadow.camera.far = 34; torch.shadow.bias = -.002; torch.shadow.normalBias = .03;
  const heads = new THREE.SpotLight(0xfff0d0, 0, 90, .62, .6, 1.5);
  const red = new THREE.PointLight(0xff1510, 0, 60, 1.5), blue = new THREE.PointLight(0x1740ff, 0, 60, 1.5), flash = new THREE.PointLight(0xffffff, 0, 30, 1.8), beam = new THREE.PointLight(0xa9c8dc, 0, 40, 1.6);
  scene.add(torch, torch.target, heads, heads.target, red, blue, flash, beam);

  // mist, dust, moon
  const puff = tex(128, 128, g => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  const mist = []; for (let i = 0; i < 16; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: 0x7f98a3, opacity: .05, transparent: true, depthWrite: false })); s.scale.set(11, 3.2, 1); s.userData = { d: i * 3.6, l: (R() - .5) * 16, v: (R() - .5) * .5 }; scene.add(s); mist.push(s); }
  const dg = new THREE.BufferGeometry(), dn = 170, dp = new Float32Array(dn * 3); for (let i = 0; i < dn * 3; i++) dp[i] = (R() - .5) * 9; dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dust = new THREE.Points(dg, new THREE.PointsMaterial({ map: puff, color: 0xcfc4aa, size: .028, transparent: true, opacity: .4, depthWrite: false })); dust.frustumCulled = false; scene.add(dust);
  const glow = (c, s) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: 0 })); m.scale.set(s, s, 1); scene.add(m); return m; };
  const halo = glow(0x54707f, 60), disc = glow(0xcfdde2, 9); halo.material.opacity = .32; disc.material.opacity = .75;

  const moonGlow = k => { halo.material.opacity = .32 * k; disc.material.opacity = .75 * k; };
  function reset(rand = Math.random) {
    ph[0] = rand() * 6.28; ph[1] = rand() * 6.28; ph[2] = rand() * 6.28; u.ph.value.set(...ph); seed = rand() * 1e6 | 0; last = null;
  }
  function update(d, dt, t, clear) {
    const k = Math.floor(d / 2.5); if (k !== last) { if (last === null || Math.floor(k / 3) !== Math.floor(last / 3)) fill(Math.floor(k / 3) * 7.5, clear); last = k; placeGround(d); }
    for (const s of mist) { const q = s.userData; q.l += q.v * dt; if (q.d < d - 6) { q.d += 58; q.l = (Math.random() - .5) * 16; } if (q.d > d + 60) q.d -= 58; s.position.copy(at(q.d, q.l)); s.position.y += .7; s.material.opacity = .055 * Math.min(1, Math.max(0, (q.d - d - 2) / 6)); }
    const c = camera.position; for (let i = 0; i < dn; i++) { dp[i * 3] += dt * .12 * Math.sin(i + t * .3); dp[i * 3 + 1] -= dt * .05; for (let j = 0; j < 3; j++) { const v = dp[i * 3 + j], o = j ? j === 1 ? c.y : c.z : c.x; if (v < o - 4.5) dp[i * 3 + j] += 9 * Math.ceil((o - 4.5 - v) / 9); else if (v > o + 4.5) dp[i * 3 + j] -= 9 * Math.ceil((v - o - 4.5) / 9); } } dg.attributes.position.needsUpdate = true;
    halo.position.set(c.x + 34, c.y + 62, c.z - 120); disc.position.copy(halo.position);
    moon.position.set(c.x + 10, c.y + 20, c.z - 18); moon.target.position.copy(c);
  }
  // push a point out of tree trunks
  const collide = p => { for (const s of solid) { const x = p.x - s[0], z = p.z - s[1], r = s[2] + .22, q = x * x + z * z; if (q < r * r && q > 1e-6) { const l = Math.sqrt(q); p.x = s[0] + x / l * r; p.z = s[1] + z / l * r; } } };
  const nearTree = (d, side) => solid.filter(s => Math.abs(s[3] - d) < 3.5 && s[4] * side > 0 && Math.abs(s[4]) < 6).sort((a, b) => Math.abs(a[4]) - Math.abs(b[4]))[0];
  return { px, heading, hgt, at, update, reset, collide, nearTree, torch, heads, red, blue, flash, beam, hemi, moon, moonGlow, glow, puff, tex, trees };
})();
