// Blood, fire, smoke, ash and sound
import { THREE, V, rand, clamp, lerp, floorY, groundY, canvasTex } from './core.js';
import { Music } from './music.js';
import { bloodOn } from './people.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = V(), _p = V(), _up = V(0, 1, 0), _n = V(), _q2 = new THREE.Quaternion();

export class Blood {
  constructor(scene) {
    const N = this.N = 700, D = this.D = 420;
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshStandardMaterial({ color: '#3d0304', roughness: .18, metalness: .05 }), N);
    this.drops.frustumCulled = false; this.drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(this.drops);
    this.d = Array.from({ length: N }, () => ({ on: false, p: V(), v: V(), r: 0 })); this.i = 0;
    const tex = canvasTex(256, 256, (g, w) => {
      g.clearRect(0, 0, w, w); g.fillStyle = '#fff'; g.beginPath();
      for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, r = 58 + Math.sin(a * 3 + 1) * 11 + Math.sin(a * 7) * 7 + Math.sin(a * 13 + 2) * 5; g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } g.fill();
      for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283, r = 62 + Math.random() ** 1.6 * 58, s = 7 * (1.15 - r / 128) + 1.2; g.beginPath(); g.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, s * 1.7, s, a, 0, 7); g.fill(); }
    }); tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    this.dec = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex, color: '#2c0203', transparent: true, roughness: .16, metalness: .08, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), D);
    this.dec.frustumCulled = false; this.dec.receiveShadow = true; this.dec.renderOrder = 2; scene.add(this.dec);
    this.k = 0; this.grow = []; this.clear();
  }
  clear() { _m.makeScale(0, 0, 0); for (let i = 0; i < this.N; i++) { this.d[i].on = false; this.drops.setMatrixAt(i, _m); } for (let i = 0; i < this.D; i++) this.dec.setMatrixAt(i, _m); this.drops.instanceMatrix.needsUpdate = this.dec.instanceMatrix.needsUpdate = true; this.grow = []; }
  setDecal(i, x, z, s, a) {
    const e = .15, g = groundY(x, z), f = floorY(x, z), y = f + .022 + (this.k % 9) * .0009;
    if (f > g + .01) _n.set(0, 1, 0); else _n.set(groundY(x - e, z) - groundY(x + e, z), 2 * e, groundY(x, z - e) - groundY(x, z + e)).normalize();
    _q.setFromUnitVectors(_up, _n).multiply(_q2.setFromAxisAngle(_up, a)); this.dec.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q, _s.set(s, 1, s))); this.dec.instanceMatrix.needsUpdate = true;
  }
  decal(x, z, s, to = 0) { if (!bloodOn.value) return; const i = this.k = (this.k + 1) % this.D, a = rand(0, 6.28); this.setDecal(i, x, z, s, a); this.grow = this.grow.filter(g => g.i !== i); if (to) this.grow.push({ i, x, z, s, a, to }); }
  spray(p, dir, n, speed, spread = .5) {
    if (!bloodOn.value) return;
    for (let j = 0; j < n; j++) {
      const d = this.d[this.i = (this.i + 1) % this.N]; d.on = true; d.p.copy(p);
      const f = Math.random() ** 1.5; d.v.copy(dir).multiplyScalar(speed * (.25 + f)).add(_p.set(rand(-1, 1), rand(-.5, 1.1), rand(-1, 1)).multiplyScalar(spread * speed * .6)); d.r = rand(.004, .017) * (1.25 - f * .6);
    }
  }
  update(dt) {
    let any = false;
    for (let i = 0; i < this.N; i++) {
      const d = this.d[i]; if (!d.on) continue; any = true;
      d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); const f = floorY(d.p.x, d.p.z);
      if (d.p.y < f) { d.on = false; this.drops.setMatrixAt(i, _m.makeScale(0, 0, 0)); if (Math.random() < .55) this.decal(d.p.x, d.p.z, d.r * rand(9, 22)); continue; }
      const sp = d.v.length(); _q.setFromUnitVectors(_up, _n.copy(d.v).divideScalar(sp || 1)); this.drops.setMatrixAt(i, _m.compose(d.p, _q, _s.set(d.r, d.r * (1 + sp * .45), d.r)));
    }
    if (any) this.drops.instanceMatrix.needsUpdate = true;
    for (const g of this.grow) { g.s = lerp(g.s, g.to, dt * .35); this.setDecal(g.i, g.x, g.z, g.s, g.a); }
    if (this.grow.length) this.grow = this.grow.filter(g => g.to - g.s > .05);
  }
}

/* ---------- billboards for fire and smoke ---------- */
const BB = body => `attribute vec3 off;attribute vec4 dat;varying vec2 vUv;varying float vLife;varying float vSeed;varying float vFog;uniform float t;
void main(){vUv=uv;vSeed=dat.x;${body}
vec4 mv=viewMatrix*modelMatrix*vec4(c,1.);mv.xy+=position.xy*sz;vFog=exp(-pow(-mv.z*.017,2.));gl_Position=projectionMatrix*mv;}`;
const FN = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.55+n(p*2.1)*.3+n(p*4.3)*.15;}`;
function boards(list, vs, fs, blending, order) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const o = new Float32Array(list.length * 3), d = new Float32Array(list.length * 4); list.forEach((l, i) => { o.set(l.slice(0, 3), i * 3); d.set(l.slice(3, 7), i * 4); });
  g.setAttribute('off', new THREE.InstancedBufferAttribute(o, 3)); g.setAttribute('dat', new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = list.length;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, blending })); m.frustumCulled = false; m.renderOrder = order; return m;
}
export class Fires {
  constructor(scene, spots, bare) { // spots: {x,y,z,s} s = size in metres
    this.spots = spots; const f = [], s = [];
    for (const p of spots) {
      const n = Math.round(5 + p.s * 4);
      for (let i = 0; i < n; i++) f.push([p.x + rand(-.5, .5) * p.s, p.y, p.z + rand(-.5, .5) * p.s, Math.random(), p.s * rand(.55, 1.1), rand(.7, 1.2), 0]);
      if (p.s > .9) for (let i = 0; i < 6; i++) s.push([p.x + rand(-.5, .5) * p.s, p.y + p.s * .8, p.z + rand(-.5, .5) * p.s, (i + Math.random()) / 6, p.s * rand(1.2, 2), rand(.05, .08), 0]);
    }
    this.fire = boards(f, BB(`float l=fract(dat.x*7.+t*dat.z);vLife=l;vec3 c=off;c.y+=l*dat.y*1.35;c.x+=sin(t*3.+dat.x*40.)*.12*l*dat.y;vec2 sz=vec2(dat.y*(.95-.55*l),dat.y*1.5*(1.-.35*l));`),
      FN + `varying vec2 vUv;varying float vLife,vSeed,vFog;uniform float t;void main(){vec2 u=vUv-.5;float w=fb(vec2(u.x*3.5+vSeed*30.,u.y*2.6-t*1.9+vSeed*9.));float e=1.-length(vec2(u.x*2.1,u.y*1.75+.12));float a=smoothstep(.12,.75,e+w*.75-.42)*smoothstep(0.,.12,vLife)*(1.-vLife);vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.62,.2),smoothstep(.25,.95,a+e*.3));gl_FragColor=vec4(c*a*1.5*vFog,1.);}`, THREE.AdditiveBlending, 5);
    this.smoke = boards(s, BB(`float l=fract(dat.x+t*dat.z);vLife=l;vec3 c=off;c.y+=l*13.;c.x+=l*l*7.+sin(l*9.+dat.x*20.)*.6;vec2 sz=vec2(dat.y*(1.+l*4.5));`),
      FN + `varying vec2 vUv;varying float vLife,vSeed,vFog;uniform float t;void main(){vec2 u=vUv-.5;float w=fb(u*3.+vSeed*20.+vec2(0.,-t*.12));float a=smoothstep(.5,.1,length(u))*smoothstep(.25,.8,w)*smoothstep(0.,.08,vLife)*(1.-vLife)*.62;vec3 c=mix(vec3(.42,.17,.06),vec3(.085,.075,.075),smoothstep(0.,.22,vLife));gl_FragColor=vec4(c,a*(.35+.65*vFog));}`, THREE.NormalBlending, 4);
    scene.add(this.fire, this.smoke);
    this.lights = []; if (bare) return;
    // ash and embers drifting around the camera
    const N = 700, a = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) a[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
    this.ash = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, c: { value: V() } }, vertexShader: `uniform float t;uniform vec3 c;varying float e;void main(){e=step(.86,fract(position.x*91.7));vec3 b=vec3(22.,9.,22.);vec3 p=position*b;p.y+=t*(e>.5?1.1:-.45)*(.6+position.z);p.x+=t*.8+sin(t+position.y*30.)*.4;p.z+=cos(t*.7+position.x*30.)*.4;p=mod(p-c,b)-b*.5+c;vec4 m=viewMatrix*vec4(p,1.);gl_PointSize=(e>.5?26.:34.)*(.4+position.y*.6)/-m.z;gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float e;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=e>.5?vec4(1.,.45,.12,.9*(1.-d*2.)):vec4(.5,.47,.44,.4*(1.-d*2.));}` }));
    this.ash.frustumCulled = false; this.ash.renderOrder = 6; scene.add(this.ash);
    this.lights = Array.from({ length: 5 }, () => { const l = new THREE.PointLight('#ff9348', 0, 17, 1.7); scene.add(l); return l; });
  }
  update(t, cam, focus) {
    this.fire.material.uniforms.t.value = this.smoke.material.uniforms.t.value = this.ash.material.uniforms.t.value = t; this.ash.material.uniforms.c.value.copy(cam);
    const near = this.spots.map(s => ({ s, d: (s.x - focus.x) ** 2 + (s.z - focus.z) ** 2 })).sort((a, b) => a.d - b.d);
    this.lights.forEach((l, i) => { const n = near[i]; if (!n) return; l.position.set(n.s.x, n.s.y + .7 + n.s.s * .4, n.s.z); l.intensity = n.s.s * 20 * (.8 + .2 * Math.sin(t * 11 + i * 2) * Math.sin(t * 7.3 + i)) * clamp(2.4 - Math.sqrt(n.d) / 14, 0, 1); });
  }
}

/* ---------- sound, all made in code ---------- */
export const O = { look: 1, music: .7, sound: .8, blood: 1, diff: 1, gfx: 'auto' }; // the player's settings
export class Sound {
  start(ctx) {
    if (this.c || !ctx) return; this.c = ctx; const o = this.out = ctx.createGain(); o.gain.value = O.sound;
    const cp = ctx.createDynamicsCompressor(); o.connect(cp); cp.connect(ctx.destination); this.score = new Music(ctx, cp);
    const n = ctx.sampleRate * 3, b = this.noise = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.wind = this.loop('lowpass', 260, .0); this.fireG = this.loop('bandpass', 900, 0); this.sea = this.loop('lowpass', 420, 0);
    this.crowd = this.loop('bandpass', 520, 0); this.crk = 0; this.drumT = 0; this.beat = 0;
  }
  loop(type, f, g) { const c = this.c, s = c.createBufferSource(), l = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; s.loop = true; l.type = type; l.frequency.value = f; a.gain.value = g; s.connect(l); l.connect(a); a.connect(this.out); s.start(0, Math.random() * 2); return a; }
  hit(type, f, q, g, dur, f2) { const c = this.c; if (!c) return; const t = c.currentTime, s = c.createBufferSource(), l = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.noise; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (f2) l.frequency.exponentialRampToValueAtTime(f2, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(l); l.connect(a); a.connect(this.out); s.start(t, Math.random() * 2, dur + .05); }
  tone(f, g, dur, f2, type = 'sine') { const c = this.c; if (!c) return; const t = c.currentTime, s = c.createOscillator(), a = c.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (f2) s.frequency.exponentialRampToValueAtTime(f2, t + dur); a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(a); a.connect(this.out); s.start(t); s.stop(t + dur + .05); }
  swish(v) { this.hit('bandpass', 380 + v * 60, 1.2, clamp(v * .022, .04, .3), .22, 220); }
  flesh(p = 1) { this.hit('lowpass', 900, .7, .75 * p, .17, 160); this.tone(120, .4 * p, .13, 48); this.hit('bandpass', 2100, 1.5, .18 * p, .09, 700); }
  pull() { this.hit('bandpass', 700, 3, .4, .26, 2200); }
  clang() { for (const f of [1370, 2110, 3340, 4720]) this.tone(f * rand(.97, 1.03), .075, rand(.25, .6), f * .985, 'triangle'); this.hit('highpass', 3000, .7, .32, .06); }
  wood() { this.tone(210, .5, .11, 90, 'triangle'); this.hit('bandpass', 1100, 1.4, .5, .09, 400); }
  step(v) { this.hit('lowpass', 480, .8, .07 + v * .02, .1, 170); }
  thud() { this.tone(75, .55, .28, 34); this.hit('lowpass', 300, .7, .4, .22, 90); }
  coin() { for (let i = 0; i < 3; i++) setTimeout(() => this.tone(rand(2300, 3600), .05, .12, rand(2200, 3300), 'triangle'), i * 60); }
  sheath(out) { this.hit('bandpass', out ? 1500 : 3200, 3, .22, .28, out ? 5200 : 1100); }
  breath(v = 1) { this.hit('bandpass', 1150, .9, .05 * v, .34, 620); setTimeout(() => this.hit('bandpass', 560, .8, .065 * v, .42, 300), 390); }
  heart() { this.tone(56, .5, .12, 40); setTimeout(() => this.tone(50, .4, .14, 36), 190); }
  horn() { const c = this.c; if (!c) return; for (const [f, d] of [[146, 0], [147.5, 0], [219, .5]]) { const t = c.currentTime + d, s = c.createOscillator(), a = c.createGain(), l = c.createBiquadFilter(); s.type = 'sawtooth'; s.frequency.setValueAtTime(f * .94, t); s.frequency.linearRampToValueAtTime(f, t + .3); l.frequency.value = 620; a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(.13, t + .35); a.gain.linearRampToValueAtTime(.0001, t + 2.4); s.connect(l); l.connect(a); a.connect(this.out); s.start(t); s.stop(t + 2.5); } }
  update(dt, { fire, sea, fight, inside, rain, quiet, roar, mood }) {
    if (!this.c) return; this.out.gain.value = O.sound; this.score.set(mood); this.score.tick(O.music * .95, quiet); const t = this.c.currentTime, set = (p, v) => p.gain.setTargetAtTime(v, t, .4);
    const hush = quiet > 0 ? .12 : 1; // after a kill, the world goes silent for a moment
    set(this.wind, (inside ? .12 : rain ? .42 : .26) * hush); set(this.fireG, (fire * .09 + (rain ? .05 : 0)) * hush); set(this.sea, sea * .28 * hush); set(this.crowd, roar ? (.2 + .07 * Math.sin(t * 1.3) + .05 * Math.sin(t * 3.1)) * hush : 0);
    if (fire > .05 && !(quiet > 0) && Math.random() < dt * 14 * fire) this.hit('highpass', rand(1200, 4200), 1, rand(.03, .13) * fire, rand(.01, .04));
    if (roar && Math.random() < dt * 2.6) { this.tone(rand(1200, 2600), .018, .3, rand(1000, 2200), 'triangle'); this.hit('bandpass', rand(500, 1400), 1.2, .06, .1); } // steel in the distance
  }
}
