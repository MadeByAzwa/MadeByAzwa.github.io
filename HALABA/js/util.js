import * as THREE from 'three';
export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAng = (a, b, rate, dt) => a + angDiff(a, b) * (1 - Math.exp(-rate * dt));
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const hyp = Math.hypot;
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function sandTex(base, dark, rx) {
  const r = rng(7);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.globalAlpha = r() * .16; g.fillStyle = r() > .5 ? dark : '#fff3d0'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
    g.strokeStyle = dark; g.lineWidth = 2;
    for (let y = 0; y < h; y += 16) { g.globalAlpha = .05 + r() * .07; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * TAU * 2 + y * .05) * 5); g.stroke(); }
  }, rx, rx);
}
export function brickTex(base, dark, light, rx, ry, seed = 3) {
  const r = rng(seed);
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const rows = 4, bh = h / rows;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 5; x++) {
      const bw = w / 4, ox = (y % 2) * bw / 2;
      g.globalAlpha = r() * .28; g.fillStyle = r() > .5 ? dark : light; g.fillRect(x * bw + ox + 3, y * bh + 3, bw - 6, bh - 6);
      g.globalAlpha = .5; g.fillStyle = dark; g.fillRect(x * bw + ox, y * bh, 3, bh); g.fillRect(x * bw + ox, y * bh, bw, 3);
      g.globalAlpha = .3; g.fillStyle = light; g.fillRect(x * bw + ox + 3, y * bh + 3, bw - 6, 2);
    }
    for (let i = 0; i < 1500; i++) { g.globalAlpha = r() * .15; g.fillStyle = r() > .5 ? dark : light; g.fillRect(r() * w, r() * h, 2, 2); }
  }, rx, ry);
}
// Eight-point star tiles
export function starTex(a, b, c, rx, ry) {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = a; g.fillRect(0, 0, w, w);
    const star = (x, y, r, f) => { g.fillStyle = f; for (const o of [0, Math.PI / 4]) { g.save(); g.translate(x, y); g.rotate(o); g.fillRect(-r, -r, r * 2, r * 2); g.restore(); } };
    for (const [x, y] of [[128, 128], [0, 0], [256, 0], [0, 256], [256, 256]]) { star(x, y, 58, c); star(x, y, 50, b); star(x, y, 26, c); star(x, y, 19, a); }
    g.strokeStyle = c; g.lineWidth = 5; g.strokeRect(0, 0, w, w);
  }, rx, ry);
}

// ---------------------------------------------------------------- Sound (all synthesised)
export const Sound = {
  ctx: null, vol: .6, crowd: null,
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      const A = window.AudioContext || window.webkitAudioContext; const c = this.ctx = new A();
      this.out = c.createGain(); this.out.gain.value = this.vol; this.out.connect(c.destination);
      const n = c.sampleRate * 2, b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = c.createBufferSource(); s.buffer = b; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = .6;
      this.crowd = c.createGain(); this.crowd.gain.value = 0; s.connect(f); f.connect(this.crowd); this.crowd.connect(this.out); s.start();
      this.next = c.currentTime + .1; this.beat = 0;
    } catch (e) { this.ctx = null; }
  },
  setVol(v) { this.vol = v; if (this.out) this.out.gain.value = v; },
  tone(f0, f1, t, type = 'sine', g = .2, at = 0) {
    if (!this.ctx) return; const c = this.ctx, n = c.currentTime + at, o = c.createOscillator(), a = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), n + t);
    a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(a); a.connect(this.out); o.start(n); o.stop(n + t);
  },
  hiss(t, f, g = .2, type = 'bandpass', at = 0) {
    if (!this.ctx) return; const c = this.ctx, n = c.currentTime + at, s = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain();
    s.buffer = this.noise; q.type = type; q.frequency.value = f; a.gain.setValueAtTime(g, n); a.gain.exponentialRampToValueAtTime(.001, n + t);
    s.connect(q); q.connect(a); a.connect(this.out); s.start(n, Math.random()); s.stop(n + t);
  },
  play(k) {
    if (!this.ctx || (k === 'cheer' && this.noCrowd)) return;
    ({
      swing: () => this.hiss(.14, 2200, .16), hit: () => { this.tone(170, 60, .12, 'square', .12); this.hiss(.09, 1500, .3); },
      heavy: () => { this.tone(110, 35, .3, 'sine', .5); this.hiss(.2, 500, .4, 'lowpass'); }, clang: () => { this.tone(1300, 900, .18, 'triangle', .12); this.tone(2100, 1500, .12, 'square', .04); },
      jump: () => this.tone(220, 420, .12, 'sine', .1), flip: () => { this.tone(320, 760, .2, 'sine', .1); this.hiss(.2, 1300, .08); }, hurt: () => { this.tone(200, 80, .25, 'sawtooth', .16); },
      gift: () => [660, 880, 1320].forEach((f, i) => this.tone(f, f, .16, 'triangle', .1, i * .07)), rank: () => [392, 523, 784].forEach((f, i) => this.tone(f, f, .3, 'sawtooth', .05, i * .08)),
      gate: () => { this.hiss(.7, 300, .4, 'lowpass'); this.tone(70, 50, .6, 'square', .08); }, horn: () => { this.tone(147, 147, 1, 'sawtooth', .13); this.tone(220, 220, .8, 'sawtooth', .1, .25); },
      fire: () => this.hiss(.8, 700, .2, 'lowpass'), draw: () => { this.hiss(.3, 900, .06); this.tone(90, 170, .28, 'triangle', .05); }, loose: () => { this.tone(420, 110, .14, 'triangle', .22); this.hiss(.2, 2600, .2); }, arrow: () => this.hiss(.18, 3400, .12), roar: () => { this.tone(130, 55, .8, 'sawtooth', .22); this.hiss(.8, 380, .35, 'lowpass'); }, buy: () => [523, 784].forEach((f, i) => this.tone(f, f, .15, 'triangle', .14, i * .09)), ui: () => this.tone(600, 500, .05, 'triangle', .08), chain: () => { for (let i = 0; i < 4; i++) this.tone(1700 + Math.random() * 1200, 1300, .07, 'triangle', .05, i * .06); }, step: () => { this.hiss(.09, 240, .3, 'lowpass'); this.tone(80, 50, .08, 'sine', .12); }, wind: () => this.hiss(3, 420, .07), cheer: () => this.hiss(1.6, 900, .35)
    })[k]?.();
  },
  wind(k) { // the sandstorm
    if (!this.ctx || (!this.gale && k < .01)) return; const c = this.ctx; if (!this.gale) { const s = c.createBufferSource(), f = this.galeF = c.createBiquadFilter(), g = this.gale = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(this.out); s.start(); } const t = c.currentTime; this.gale.gain.setTargetAtTime(k * (.2 + .09 * Math.sin(t * .8)), t, .3); this.galeF.frequency.setTargetAtTime(420 + 190 * Math.sin(t * .8) + 90 * Math.sin(t * 2.3), t, .3);
  },
  update(level, fight) {
    if (!this.ctx) return; const c = this.ctx;
    this.crowd.gain.value += (level - this.crowd.gain.value) * .04;
  }
};

// ---------------------------------------------------------------- Particles and short effects
export class FX {
  constructor(scene) {
    this.scene = scene; const N = this.N = 1400; this.i = 0;
    this.p = new Float32Array(N * 3).fill(-999); this.v = new Float32Array(N * 3); this.l = new Float32Array(N); this.g = new Float32Array(N); this.c = new Float32Array(N * 3); this.s = new Float32Array(N);
    const geo = this.geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); geo.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute float size;attribute vec3 color;varying vec3 c;varying float a;void main(){c=color;a=min(1.,size*4.);vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(size*420./max(.5,-q.z),0.,90.);gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying vec3 c;varying float a;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(c,a*smoothstep(.5,.15,d));}'
    });
    this.pts = new THREE.Points(geo, m); this.pts.frustumCulled = false; scene.add(this.pts); this.tmp = new THREE.Color(); this.things = [];
    this.ringGeo = new THREE.RingGeometry(.86, 1, 48).rotateX(-Math.PI / 2); this.arcGeo = new THREE.RingGeometry(.55, 1, 24, 1, -1.1, 2.2).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2);
  }
  burst(x, y, z, n, col, spd = 5, size = .16, life = .6, grav = 9, up = 2) {
    this.tmp.set(col);
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.N, a = rand(TAU), b = rand(-1, 1), s = spd * rand(.3, 1), h = Math.sqrt(1 - b * b);
      this.p.set([x, y, z], i * 3); this.v.set([Math.cos(a) * h * s, b * s + up, Math.sin(a) * h * s], i * 3);
      this.l[i] = life * rand(.6, 1.2); this.g[i] = grav; this.s[i] = size * rand(.6, 1.4); const q = rand(.8, 1.15); this.c.set([this.tmp.r * q, this.tmp.g * q, this.tmp.b * q], i * 3);
    }
  }
  // Stains that stay on the floor for a while
  stain(x, y, z, col, r) {
    if (!this.st) { const t = canvasTex(128, 128, g => { g.fillStyle = '#fff'; const q = rng(12); g.beginPath(); g.arc(64, 64, 27, 0, 7); g.fill(); for (let i = 0; i < 34; i++) { const a = q() * 7, d = 18 + q() * 38, k = (1 - d / 62) * 13 + 1.5; g.beginPath(); g.ellipse(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, k * 1.7, k, a, 0, 7); g.fill(); } }); this.st = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, alphaTest: .4, transparent: true, opacity: .82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 140); this.st.frustumCulled = false; this.st.count = 0; this.sn = 0; this.scene.add(this.st); this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); }
    const i = this.sn++ % 140; this.M.compose(new THREE.Vector3(x, y + .025 + (i % 9) * .002, z), this.Q.setFromEuler(this.E.set(0, rand(TAU), 0)), new THREE.Vector3(r, 1, r * rand(.7, 1.1))); this.st.setMatrixAt(i, this.M); this.st.setColorAt(i, this.tmp.set(col)); this.st.count = Math.min(140, this.sn); this.st.instanceMatrix.needsUpdate = this.st.instanceColor.needsUpdate = true;
  }
  thing(geo, col, life, fn, op = .85, add = true) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
    this.scene.add(m); this.things.push({ m, t: 0, life, fn, op }); return m;
  }
  ring(x, y, z, r, col = '#ffd27a', life = .45) { const m = this.thing(this.ringGeo, col, life, (m, k) => { const s = r * (1 - (1 - k) ** 2) + .1; m.scale.set(s, 1, s); }); m.position.set(x, y + .08, z); }
  slash(x, y, z, yaw, r, col, tilt = 0, op = .8) { const m = this.thing(this.arcGeo, col, .16, (m, k) => { m.scale.setScalar(r * (.75 + k * .35)); }, op); m.position.set(x, y, z); m.rotation.set(0, yaw, tilt, 'YXZ'); }
  update(dt) {
    const { p, v, l, s, g } = this;
    for (let i = 0; i < this.N; i++) if (l[i] > 0) {
      l[i] -= dt; const j = i * 3; v[j + 1] -= g[i] * dt; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt;
      if (p[j + 1] < .04 && g[i] > 0) { p[j + 1] = .04; v[j] *= .8; v[j + 2] *= .8; v[j + 1] *= -.3; }
      if (l[i] < .25) s[i] *= .88; if (l[i] <= 0) { p[j + 1] = -999; s[i] = 0; }
    }
    for (const k of ['position', 'color', 'size']) this.geo.attributes[k].needsUpdate = true;
    this.things = this.things.filter(o => { o.t += dt; const k = o.t / o.life; if (k >= 1) { this.scene.remove(o.m); o.m.material.dispose(); return false; } o.fn(o.m, k); o.m.material.opacity = o.op * (1 - k); return true; });
  }
}
