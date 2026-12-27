// Renderer, the toy-like room shader, geometry helpers, input and sound
const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const canvas = $('c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, 1, .04, 160); camera.rotation.order = 'YXZ'; scene.add(camera);

const NR = 9, NS = 10, arr = (n, f) => Array.from({ length: n }, f);
const U = {
  rR: { value: arr(NR, () => new THREE.Vector4(999, 999, 999, 999)) }, rL: { value: arr(NR, () => new THREE.Vector4()) }, rC: { value: arr(NR, () => V(1, 1, 1)) },
  sP: { value: arr(NS, () => new THREE.Vector4()) }, sC: { value: arr(NS, () => V(1, .8, .55)) }, eye: { value: V() }, dir: { value: V(0, 0, -1) }, torch: { value: new THREE.Vector2() }, pol: { value: new THREE.Vector2() },
  sky: { value: V(.035, .055, .13) }, van: { value: 0 }, pulse: { value: 0 }, time: { value: 0 }, day: { value: 0 },
};
// Colours in geometry: above 1 glows, a negative red channel means "use the wall colour of the room"
const toon = new THREE.ShaderMaterial({
  uniforms: U, vertexColors: true, side: THREE.DoubleSide,
  vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying vec3 vC,vP,vN,vO,vM; void main(){ vC=color; vO=position; vM=abs(normal); vec3 objectNormal=normal; vec3 transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vC,vP,vN,vO,vM; uniform float day; uniform vec4 rR[${NR}],rL[${NR}],sP[${NS}]; uniform vec3 rC[${NR}],sC[${NS}],eye,dir,sky; uniform vec2 torch,pol; uniform float van,pulse,time;
  float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
  void main(){
    vec3 n=normalize(vN); if(dot(n,eye-vP)<0.)n=-n; vec3 c=vC; float glow=max(max(c.r,c.g),c.b); float gloss=.12;
    if(glow<=1.001){ float far=clamp(1.-length(vP-eye)/11.,0.,1.);
      if(c.r<0.){ c.r*=1.+(ns(vP*38.)-.5)*.055*far+(ns(vP*2.1)-.5)*.06; gloss=.05; }
      else { float br=smoothstep(1.35,1.9,c.r/max(c.g,.001))*smoothstep(1.2,1.7,c.g/max(c.b,.001))*(1.-smoothstep(.42,.62,c.r));
        vec3 g=vO; float ax=vM.x>vM.y&&vM.x>vM.z?1.:0.; vec3 s=length(vO.xz)>2.5?vec3(2.2,30.,34.):vec3(3.,26.,26.); float w=ns(g*s+ns(g*4.)*3.); float ring=ns(g*s*2.7+7.);
        float cloth=(ns(vO*210.)-.5)*.13*far+(ns(vO*9.)-.5)*.07; c*=mix(1.+cloth,.74+.42*w+.16*ring,br); gloss=mix(.06,.3,br); if(min(min(c.r,c.g),c.b)>.55)gloss=.42; } }
    vec3 q=vP+n*.06; int R=-1; for(int i=0;i<${NR};i++){ if(q.x>rR[i].x&&q.z>rR[i].y&&q.x<rR[i].z&&q.z<rR[i].w&&q.y<2.7){R=i;} }
    vec3 L; float ao=1.; vec3 wall=vec3(.3,.32,.4);
    if(van>.5){ L=vec3(.10,.12,.22)+vec3(1.,.62,.3)*pulse*(.35+.65*max(0.,dot(n,normalize(vec3(-.5,.8,-.3)))))+vec3(.12,.55,.5)*.55*max(0.,dot(n,normalize(vec3(.1,-.15,-1.)-(vP-eye)*.3))); }
    else if(R>=0){
      vec4 l=vec4(0.),r=vec4(0.); for(int i=0;i<${NR};i++){ if(i==R){l=rL[i];r=rR[i];wall=rC[i];} }
      vec3 d=l.xyz-vP; float D=length(d); float nl=dot(n,d/max(D,.01))*.5+.5;
      L=vec3(.062,.078,.17)+vec3(.035,.05,.11)*(.5+.5*n.y);
      L+=l.w*(vec3(1.,.86,.66)*(1.45*nl*nl*nl/(1.+D*D*.085))+vec3(.29,.25,.24)); vec3 hv=normalize(d/max(D,.01)+normalize(eye-vP)); L+=l.w*gloss*vec3(1.,.9,.72)*pow(max(dot(n,hv),0.),42.)*2.2; L+=day*vec3(.36,.40,.44);
      vec2 e=min(vP.xz-r.xy,r.zw-vP.xz); float ed=min(e.x,e.y); ao=mix(.62,1.,smoothstep(0.,.55,abs(n.y)>.5?ed:max(e.x,e.y)*.0+min(vP.y,2.6-vP.y)*1.3)); ao*=mix(.86,1.,smoothstep(0.,.35,vP.y));
    } else { float up=.5+.5*n.y; L=sky*(1.+2.*up)+mix(vec3(.05,.07,.12),vec3(1.15,1.,.78),day)*max(0.,dot(n,normalize(vec3(.4,.7,.5)))); }
    if(van<.5) for(int i=0;i<${NS};i++){ if(sP[i].w<=0.)continue; vec3 d=sP[i].xyz-vP; float D=length(d); float w=1.; if(R>=0){ w=.55; } L+=sC[i]*sP[i].w*w*max(0.,dot(n,d/max(D,.01))*.6+.4)/(1.+D*D*.55); }
    if(torch.x>0.){ vec3 d=vP-eye; float D=length(d); float a=dot(d/max(D,.01),dir); float s=smoothstep(.86,.965,a); vec3 tc=torch.y>.5?vec3(.35,.12,1.):vec3(1.,.95,.8); L+=tc*torch.x*s*(.35+.65*max(0.,dot(n,-d/max(D,.01))))*2.1/(1.+D*D*.07); }
    float in_=R>=0?.3:1.; L+=(vec3(1.,.08,.08)*pol.x+vec3(.1,.25,1.)*pol.y)*in_*(.5+.5*max(0.,n.z));
    vec3 col; if(c.r<0.)col=wall*(-c.r); else col=c;
    vec3 o=glow>1.001?col*.92:col*L*ao;
    if(R<0&&van<.5){ float f=1.-exp(-max(0.,length(vP-eye)-9.)*.022); o=mix(o,sky*1.5,f); }
    o=o*(1.+o*.18)/(1.+o*.62); gl_FragColor=vec4(pow(max(o,0.),vec3(.4545)),1.); }`,
});
const rgb = h => { const c = new THREE.Color().setHex(h, THREE.LinearSRGBColorSpace); return [Math.pow(c.r, 2.2), Math.pow(c.g, 2.2), Math.pow(c.b, 2.2)]; };

// Geometry builder: rounded boxes, cylinders and balls merged into one mesh
class Kit {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; this.m = new THREE.Matrix4(); this.nm = new THREE.Matrix3(); this.v = V(); this.glow = 0; }
  col(c) { return Array.isArray(c) ? c : c === 'wall' ? [-1, 0, 0] : rgb(c); }
  at(x, y, z, o = {}) { this.m.compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0)), V(1, 1, 1)); this.nm.getNormalMatrix(this.m); return this; }
  push(p, n, idx, c) { const b = this.P.length / 3; for (let i = 0; i < p.length; i += 3) { this.v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(this.m); this.P.push(this.v.x, this.v.y, this.v.z); this.v.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(this.nm).normalize(); this.N.push(this.v.x, this.v.y, this.v.z); this.C.push(...c); } for (const i of idx) this.I.push(b + i); }
  b(w, h, d, c, x = 0, y = 0, z = 0, o = {}) {
    const H = [w / 2, h / 2, d / 2], r = Math.min((o.r ?? .018) * .52, H[0] * .95, H[1] * .95, H[2] * .95), p = [], n = [], I = [], col = o.glow ? this.col(c).map(v => v * o.glow + 1) : this.col(c);
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const a = (ax + 1) % 3, b = (ax + 2) % 3, base = p.length / 3; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const g = (k, q) => [-H[q], -(H[q] - r), H[q] - r, H[q]][k], v = [0, 0, 0]; v[ax] = s * H[ax]; v[a] = g(i, a); v[b] = g(j, b); const t = v.map((e, k) => clamp(e, -(H[k] - r), H[k] - r)), nn = v.map((e, k) => e - t[k]), l = Math.hypot(...nn) || 1; for (let k = 0; k < 3; k++) { p.push(t[k] + nn[k] / l * r); n.push(nn[k] / l); } }
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const q = base + i * 4 + j, t = [q, q + 4, q + 1, q + 1, q + 4, q + 5]; I.push(...(s > 0 ? t : t.reverse())); } }
    this.at(x, y, z, o).push(p, n, I, col); return this;
  }
  geo(g, c, x, y, z, o = {}) { const col = o.glow ? this.col(c).map(v => v * o.glow + 1) : this.col(c); if (o.s) g.scale(...o.s); this.at(x, y, z, o).push(g.attributes.position.array, g.attributes.normal.array, g.index ? g.index.array : [...Array(g.attributes.position.count).keys()], col); g.dispose(); return this; }
  c(r0, r1, h, c, x = 0, y = 0, z = 0, o = {}) { return this.geo(new THREE.CylinderGeometry(r0, r1, h, o.n || 16), c, x, y, z, o); }
  s(r, c, x = 0, y = 0, z = 0, o = {}) { return this.geo(new THREE.SphereGeometry(r, 16, 12), c, x, y, z, o); }
  // a clump of leaves: facetted and uneven, not a ball
  leaf(r, c, x, y, z, o = {}) { const g = new THREE.IcosahedronGeometry(r, 2), p = g.attributes.position, s = o.s || [1, 1, 1], q = x * 3.1 + z * 1.7; for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), d = p.getZ(i), k = .74 + .42 * Math.abs(Math.sin(a * 9 / r + q) * Math.cos(b * 7 / r + q * 2) * Math.sin(d * 8 / r + 1 + q)) + .1 * Math.sin(b * 23 / r + a * 19 / r); p.setXYZ(i, a * k * s[0], b * k * s[1], d * k * s[2]); } g.computeVertexNormals(); return this.geo(g, c, x, y, z); }
  t(R, r, c, x = 0, y = 0, z = 0, o = {}) { return this.geo(new THREE.TorusGeometry(R, r, 8, 20, o.arc || 6.2832), c, x, y, z, o); }
  mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3)); g.setIndex(this.I); return new THREE.Mesh(g, toon); }
}

// ---- sound
const Snd = (() => {
  let ac, master, vox, music, rev; const buf = {}, live = new Set(), loops = {};
  const names = [...Object.keys(LINES), 'blip', ...'step0 step1 step2 step3 door creak smash thunk clack bonk crash wipe water click ratchet squeak ding bell meow purr dial engine gurgle shutter rummage home sneak siren rain thunder0 creak2 drone jazz waltz oompah crowd geyser pressure hum'.split(' ')];
  const S = {
    init() { if (ac) return ac; ac = new (window.AudioContext || window.webkitAudioContext)(); const k = ac.createDynamicsCompressor(); k.threshold.value = -12; k.ratio.value = 5; master = ac.createGain(); master.connect(k); k.connect(ac.destination); vox = ac.createGain(); vox.connect(master); music = ac.createGain(); music.connect(master); rev = ac.createConvolver(); const n = ac.sampleRate * .9, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4); } rev.buffer = ir; const g = ac.createGain(); g.gain.value = .16; rev.connect(g); g.connect(master); return ac; },
    async load(f) { const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); let k = 0; const all = await (await fetch('sounds.json')).json(); await Promise.all(names.map(async n => { try { const a = Uint8Array.from(atob(all[n]), c => c.charCodeAt(0)).buffer; buf[n] = await new Promise((y, z) => oc.decodeAudioData(a, y, z)); } catch (e) { console.warn('sound', n); } f(++k / names.length); })); },
    // with voices switched off, lines are typed on screen with small ticks
    say(n, o) { let k = 0, dead = false; const N = Math.min(46, LINES[n].length >> 1), c = n[0] === 's' ? 1.5 : /^[mf]_/.test(n) ? .75 : 1; const t = setInterval(() => { if (dead || k++ > N) return clearInterval(t); if (Math.random() < .8) S.play('blip', { pos: o.pos, vol: .16 * (o.vol ?? 1), rate: c * (.92 + Math.random() * .16) }); }, 62); return { stop() { dead = true; }, vol() {} }; },
    play(n, o = {}) { if (LINES[n] && !S.voices) return S.say(n, o); if (!ac || !buf[n]) return { stop() {}, vol() {} }; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.loop = !!o.loop; s.playbackRate.value = o.rate || 1; g.gain.value = o.vol ?? 1; s.connect(g); let out = g; const h = { pos: o.pos && (typeof o.pos === 'function' ? o.pos : () => o.pos) }; if (h.pos) { const p = h.p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = o.ref || 1.6; p.rolloffFactor = 1.1; g.connect(p); out = p; put(h); } if (o.muffle) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.muffle; out.connect(f); out = f; } out.connect(o.voice ? vox : master); if (h.pos) out.connect(rev); live.add(h); s.onended = () => live.delete(h); s.start(); h.stop = (t = .08) => { g.gain.setTargetAtTime(0, ac.currentTime, t / 3); try { s.stop(ac.currentTime + t * 2); } catch (e) {} }; h.vol = (v, t = .15) => g.gain.setTargetAtTime(v, ac.currentTime, t); return h; },
    // a loop that lives between scenes; trims the silent edges mp3 adds
    loop(n, v, t = .5) { if (!ac || !buf[n]) return; let l = loops[n]; if (!l) { if (!v) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.loop = true; s.loopStart = .05; s.loopEnd = buf[n].duration - .04; g.gain.value = 0; s.connect(g); g.connect(music); s.start(0, .05); l = loops[n] = { g, v: 0 }; } if (Math.abs(l.v - v) > .003) { l.v = v; l.g.gain.setTargetAtTime(v, ac.currentTime, t); } },
    hush() { for (const n in loops) S.loop(n, 0, .3); for (const h of live) if (h.stop) h.stop(); },
    voices: true, dur: n => LINES[n] && !S.voices ? 1.3 + LINES[n].length * .052 : buf[n] ? buf[n].duration : 2, volume: v => { if (ac) master.gain.value = v * 1.2; }, suspend: () => ac && ac.suspend(), resume: () => ac && ac.resume(),
    update() { if (!ac) return; const l = ac.listener, c = camera.position, f = camera.getWorldDirection(V()); if (l.positionX) { l.positionX.value = c.x; l.positionY.value = c.y; l.positionZ.value = c.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; } else { l.setPosition(c.x, c.y, c.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); } for (const h of live) if (h.pos) put(h); },
  };
  const put = h => { const v = h.pos(); if (h.p.positionX) { h.p.positionX.value = v.x; h.p.positionY.value = v.y; h.p.positionZ.value = v.z; } else h.p.setPosition(v.x, v.y, v.z); };
  return S;
})();

// ---- input
const keys = {}, In = { use: false, down: false, up: false, alt: false, locked: false, wheel: 0 };
let onLook = () => {}, onPause = () => {};
const lock = () => { try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
document.addEventListener('pointerlockchange', () => { const w = In.locked; In.locked = document.pointerLockElement === canvas; if (w && !In.locked) onPause(); });
let drag = null;
addEventListener('mousemove', e => { if (In.locked) onLook(clamp(e.movementX, -140, 140), clamp(e.movementY, -140, 140)); else if (drag) { onLook((e.clientX - drag[0]) * 1.4, (e.clientY - drag[1]) * 1.4); drag = [e.clientX, e.clientY]; } });
canvas.addEventListener('mousedown', e => { if (!In.locked) { lock(); drag = [e.clientX, e.clientY]; if (e.button === 0) return; } if (e.button === 0) { In.use = In.down = true; } if (e.button === 2) In.alt = true; });
addEventListener('mouseup', e => { drag = null; if (e.button === 0) { In.down = false; In.up = true; } });
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.repeat) return; keys[e.code] = 1; if (e.code === 'KeyE') In.use = In.down = true; if (e.code === 'KeyQ') In.alt = true; if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP') onPause(); });
addEventListener('keyup', e => { keys[e.code] = 0; if (e.code === 'KeyE') { In.down = false; In.up = true; } });
addEventListener('wheel', e => In.wheel += Math.sign(e.deltaY), { passive: true });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; In.down = false; onPause(); });
