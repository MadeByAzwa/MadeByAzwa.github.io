// Player, director, props and the main loop
const $ = id => document.getElementById(id), LIMIT = 115, EYE = 1.62, GOAL = 820;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('behind-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('behind-' + k, JSON.stringify(v)); } catch (e) {} } };
const G = { mode: 'menu', pos: V3(), d: 0, lat: 0, yaw: 0, pitch: 0, t: 0, dt: 0, torch: 1, torchNow: 1, flick: 0, shake: 0, echo: 0, mute: false, goal: GOAL, seen: {}, adapt: {}, active: [], recent: [], next: 0, idle: 0, best: store.get('best', 0), runs: 0, rel: 0, bob: 0, faceT: 0, last: null };

// ---- models used by scares
const mons = { pale: Models.creature('pale'), woman: Models.creature('woman'), smiler: Models.creature('smiler'), stag: Models.creature('stag') };
// Second set for things out in the trees, so they never fight over a model with a scare on the path
const woods = {}; for (const k in mons) { woods[k] = mons[k].clone(); scene.add(woods[k].g); }
const crowd = ['smiler', 'pale', 'smiler', 'woman', 'smiler', 'pale', 'stag'].map(k => { const m = mons[k].clone(); m.g.traverse(o => o.castShadow = false); scene.add(m.g); return m; });
for (const m of Object.values(mons)) scene.add(m.g);
const faces = {}; for (const k in mons) { const h = mons[k].head.clone(); h.children[0].material = h.children[0].material.clone(); h.children[0].material.color.setScalar(.8); h.scale.setScalar(k === 'stag' ? .24 : .3); h.position.set(0, k === 'pale' ? .06 : .03, -.72); camera.add(h); faces[k] = h; }
G.hands = { '1': Models.hand(1), '-1': Models.hand(-1) }; for (const k in G.hands) { camera.add(G.hands[k].g); G.hands[k].g.visible = false; }
G.walker = Models.human(false); scene.add(G.walker.g); G.double = Models.human(false); G.double.g.visible = false; scene.add(G.double.g); G.amb = [];

World.shadows = (() => {
  const draw = up => World.tex(256, 1024, (g, w, h) => { g.filter = 'blur(5px)'; g.fillStyle = '#000'; const x = w / 2; g.beginPath(); g.ellipse(x, 120, 34, 62, 0, 0, 7); g.fill(); g.fillRect(x - 12, 170, 24, 40); g.beginPath(); g.moveTo(x - 62, 215); g.lineTo(x + 62, 215); g.lineTo(x + 40, 560); g.lineTo(x - 40, 560); g.fill(); g.lineWidth = 30; g.lineCap = 'round'; g.strokeStyle = '#000';
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(x + s * 22, 550); g.lineTo(x + s * 26, 1020); g.stroke(); g.lineWidth = up ? 17 : 24; g.beginPath(); g.moveTo(x + s * 56, 232); if (up) { g.lineTo(x + s * 104, 150); g.lineTo(x + s * 78, 40); for (let i = -2; i < 3; i++) { g.moveTo(x + s * 78, 44); g.lineTo(x + s * 78 + i * 11, 6); } } else g.lineTo(x + s * 72, 590); g.stroke(); g.lineWidth = 30; } });
  const g = new THREE.Group(); g.visible = false; scene.add(g);
  const mk = up => { const geo = new THREE.PlaneGeometry(1, 1, 2, 24), m = new THREE.MeshBasicMaterial({ map: draw(up), transparent: true, opacity: 0, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4 }), o = new THREE.Mesh(geo, m); o.frustumCulled = false; g.add(o); return o; }, a = mk(false), b = mk(true);
  const lay = (o, lat, len, w) => { const p = o.geometry.attributes.position; for (let j = 0; j <= 24; j++) for (let i = 0; i < 3; i++) { const v = World.at(G.d + .2 + (1 - j / 24) * len, lat * (1 + (1 - j / 24) * .5) + (i - 1) * w / 2 * (1 + (1 - j / 24) * .6)); p.setXYZ(j * 3 + i, v.x, v.y + .05, v.z); } p.needsUpdate = true; };
  return { g, a: a.material, b: b.material, place(off) { lay(a, G.lat, 7, 1.3); lay(b, G.lat + .75 + off * .2, 9.5, 1.8); } };
})();

// An old TV that shows you from behind
G.tv = (() => {
  const g = new THREE.Group(); g.visible = false; scene.add(g); const B = (w, h, d, c, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(.42, .52, .75, 14), new THREE.MeshStandardMaterial({ color: 0x2c241a, roughness: 1 })); stump.position.y = .33; stump.castShadow = true; g.add(stump);
  B(1.06, .84, .6, 0x241a12, 0, 1.13, -.06); B(.96, .74, .04, 0x0a0a0a, 0, 1.13, .245); for (const s of [-1, 1]) { const a = B(.012, .75, .012, 0x777777, .17 * s, 1.86, -.1); a.rotation.z = -.42 * s; }
  const rt = new THREE.WebGLRenderTarget(384, 288), cam = new THREE.PerspectiveCamera(50, 4 / 3, .1, 60), mat = new THREE.ShaderMaterial({ uniforms: { m: { value: rt.texture }, t: { value: 0 }, n: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 v;uniform sampler2D m;uniform float t,n;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2))+t*7.)*43758.5);}void main(){vec2 u=v;u.x+=(h(vec2(floor(v.y*90.),1.))-.5)*(.006+n*.12);float g=pow(dot(texture2D(m,u).rgb,vec3(.34,.5,.16)),.5)*2.9;g=mix(g,h(floor(v*vec2(190.,140.))),.07+n*.8);g*=.82+.18*sin(v.y*560.);vec2 q=v-.5;g*=1.-dot(q,q)*1.3;gl_FragColor=vec4(vec3(.62,.86,.95)*g*1.1,1.);}' });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.88, .66), mat); scr.position.set(0, 1.13, .27); g.add(scr); let last = 0;
  const T = { g, noise: 0, mon: null, gap: 9, draw() {
    if (!g.visible || G.t - last < .07) return; last = G.t; mat.uniforms.t.value = G.t % 10; mat.uniforms.n.value = T.noise; if (T.noise > .95) return;
    const D = G.double, h = World.heading(G.d), m = T.mon; D.g.visible = true; D.g.position.copy(G.pos); D.g.rotation.y = h + Math.PI; D.walk(G.bob * 5); if (m) { m.g.visible = true; m.g.position.copy(behind(T.gap, .5, 0)()); m.g.rotation.y = h + Math.PI; }
    cam.position.copy(behind(4.4, -1, 2.2)()); cam.lookAt(G.pos.x, G.pos.y + 1.35, G.pos.z);
    const f = World.hemi.intensity; World.hemi.intensity = 5; g.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = true; World.hemi.intensity = f; g.visible = true; D.g.visible = false; if (m) m.g.visible = false;
  } }; return T;
})();

G.police = (() => {
  const g = new THREE.Group(); g.visible = false; scene.add(g); const car = Models.car(), cops = [Models.human(true), Models.human(true), Models.human(true)]; g.add(car); cops.forEach(c => g.add(c.g));
  const gl = [World.glow(0xffeccb, 5), World.glow(0xffeccb, 5)], rl = World.glow(0xff2015, 9), bl = World.glow(0x2850ff, 9), muz = World.glow(0xffd890, 1.8);
  const tg = new THREE.BufferGeometry().setFromPoints([V3(), V3()]), tr = new THREE.Line(tg, new THREE.LineBasicMaterial({ color: 0xffe6a8, fog: false, transparent: true, opacity: 0 })); tr.frustumCulled = false; scene.add(tr);
  let E = 0, a = 0, at = 0, mz = 0; const H = () => World.heading(E), P = {
    place(e) { E = e; g.visible = true; a = at = 0; car.position.copy(World.at(e + 4, 1.6)); car.rotation.y = H() + .22; [[-1.5, 1.2], [.2, 2.1], [2.9, .8]].forEach(([l, z], i) => { cops[i].g.position.copy(World.at(e + z, l)); cops[i].g.rotation.y = H(); }); car.updateMatrixWorld(); },
    hide() { g.visible = false; for (const s of [...gl, rl, bl, muz]) s.material.opacity = 0; tr.material.opacity = 0; World.heads.intensity = World.red.intensity = World.blue.intensity = 0; },
    aim(k) { at = k; }, mouth: () => World.at(E, 0).add(V3(0, 1.6, 0)),
    shoot() { const c = pick(cops), p = c.g.localToWorld(V3(-.15, 1.45, .85)); muz.position.copy(p); mz = 1; const q = behind(5, rnd(-1.2, 1.2), rnd(1.4, 2.6))(); tg.setFromPoints([p, q]); Snd.play('gun', { pos: p, vol: 9, ref: 6, rate: rnd(.92, 1.08), wet: .8 }); },
    tick(dt) {
      a += (at - a) * Math.min(1, dt * 9); cops.forEach((c, i) => { c.aim(a * (i === 1 && at < 1 ? .4 : 1)); c.g.lookAt(camera.position.x, c.g.position.y, camera.position.z); });
      const f = Math.sin(G.t * 9) > 0, near = Math.min(1, Math.max(.15, (60 - (E - G.d)) / 25)); car.userData.red.visible = f; car.userData.blue.visible = !f;
      const top = car.localToWorld(V3(0, 1.7, -.2)); rl.position.copy(top); bl.position.copy(top); rl.material.opacity = f ? .8 * near : 0; bl.material.opacity = f ? 0 : .95 * near; World.red.position.copy(top).y += 1; World.blue.position.copy(World.red.position); World.red.intensity = f ? 130 : 0; World.blue.intensity = f ? 0 : 230;
      gl.forEach((s, i) => { s.position.copy(car.localToWorld(V3(i ? .65 : -.65, .74, 2.4))); s.material.opacity = .75 * near; const z = 1.3 + Math.min(4, (E - G.d) * .11); s.scale.set(z, z, 1); });
      World.heads.position.copy(car.localToWorld(V3(0, 1, 2.6))); World.heads.target.position.copy(car.localToWorld(V3(0, .3, 14))); World.heads.intensity = 300;
      mz = Math.max(0, mz - dt * 14); muz.material.opacity = mz; tr.material.opacity = mz * .8;
    } }; return P;
})();

// ---- helpers the scares call
G.say = (s, sec = 4) => { $('msg').textContent = s; $('msg').style.opacity = 1; clearTimeout(G.sayT); G.sayT = setTimeout(() => $('msg').style.opacity = 0, sec * 1000); };
G.tap = (s, a) => { G.shake = Math.max(G.shake, a); G.roll = -s * a * 1.6; };
// Turn the player's view by some degrees. It never kills on its own: they have to steer back.
G.knock = (deg, speed = 9) => { const r = G.rel * 57.3; G.kick = (Math.max(-92, Math.min(92, r + deg)) - r) / 57.3; G.kickS = speed; };
G.kick = 0; G.tough = 0;
G.pop = s => { G.popT = $('soft').checked ? 0 : s; };
G.face = (k, dur, snd) => {
  // a face in yours is rare, so it keeps working. In between, the light dies and you only hear it.
  if (G.mode === 'play' && G.d - G.faceD < 95) { G.torch = 0; setTimeout(() => G.torch = 1, 420); G.shake = .07; Snd.play(snd, { pos: behind(.8, 0), vol: 2.6, rate: .8 }); Snd.play('boom', { ui: true, vol: .9 }); return; } G.faceD = G.d; G.faceK = k; G.faceT = dur * .62; G.shake = .06; G.pop(.06); Snd.play('sting', { ui: true, vol: 1.2 }); Snd.play(snd, { ui: true, vol: 1.1, rate: rnd(.92, 1.08) }); };

function start(gen, info, list) {
  const fns = [], late = [], byes = [], snds = [];
  const c = { on: f => fns.push(f), bye: f => byes.push(f), play: (n, o) => { const h = Snd.play(n, o); snds.push(h); return h; }, mon: k => { const m = mons[k]; m.g.visible = true; m.g.rotation.set(0, 0, 0); m.g.position.set(0, -50, 0); byes.push(() => m.g.visible = false); return m; }, wood: k => { const m = woods[k]; m.g.visible = true; m.g.scale.setScalar(1); m.g.rotation.set(0, 0, 0); m.head.rotation.y = 0; m.g.position.set(0, -50, 0); late.push(() => m.g.visible && c.moon(m.g.position, m.g.scale.x)); byes.push(() => { m.g.visible = false; m.head.rotation.y = 0; World.beam.intensity = 0; }); return m; }, moon: (p, s = 1, k = 1) => { if (!s) return; const q = camera.position, x = q.x - p.x, z = q.z - p.z, l = Math.hypot(x, z) || 1; World.beam.position.set(p.x + x / l * 2.2 * s, p.y + 3.4 * s, p.z + z / l * 2.2 * s); World.beam.intensity = 6 * k * Math.pow(s, 1.7); }, look: m => { m.g.rotation.y = Math.atan2(camera.position.x - m.g.position.x, camera.position.z - m.g.position.z) * (Math.abs(m.g.rotation.z) > 2 ? -1 : 1); } };
  const it = gen(c); let wait = 0, until = null, still = 0, told = false; const forced = /pull|drift/.test(info.cat), walking = G.moving;
  // How you react: turning (acc, your own mouse only), freezing, or jerking the view
  const s = { info, acc: 0, peak: 0, jerk: 0, turned(y) { s.acc = Math.sign(y) === Math.sign(G.rel) && Math.abs(G.rel) > .15 ? s.acc + Math.abs(y) : Math.max(0, s.acc - Math.abs(y)); s.jerk = Math.max(s.jerk, Math.abs(y) / Math.max(.008, G.dt)); },
    react() { if (info.cat === 'follow') return { v: 0, how: 'look' }; const turn = (forced ? Math.max(0, Math.abs(G.rel) * 57.3 - 55) : s.peak * 57.3) / 50, stop = walking ? Math.min(1, Math.max(0, still - .25) / 1.4) : 0, fl = s.jerk > 6 ? .45 : 0; return { v: Math.min(1.6, turn + stop * .85 + fl), how: turn >= Math.max(stop * .85, fl) ? 'look' : stop * .85 >= fl ? 'stop' : 'flinch' }; },
    step(dt) { s.peak = Math.max(s.peak, s.acc); s.acc *= Math.exp(-dt * .5); if (!G.moving) still += dt; if (info.cat && !told) { const r = s.react(); if (r.v > .6) { told = true; G.hook = { info, how: r.how }; } }
      for (const f of fns) f(dt); for (const f of late) f(); if (until) { if (!until()) return true; until = null; } else if ((wait -= dt) > 0) return true; const r = it.next(); if (r.done) { s.stop(); return false; } if (typeof r.value === 'function') until = r.value; else wait = r.value; return true; }, 
    stop(hard) { byes.forEach(f => f()); if (info.end) info.end(); if (hard) snds.forEach(h => h.stop(.05)); if (info.cat) learn(info, s.react().v, G.mode === 'dying'); } };
  (list || G.active).push(s); if (!list) { G.last = info; G.lastT = G.t; } return s;
}
// What it knows about you. Kept between runs in this browser.
const mem = store.get('mem', {});
function learn(info, v, killed) { const m = mem[info.id] || (mem[info.id] = { v: 0, n: 0 }); if (killed) v = 1.6; m.v = m.n ? m.v * .55 + v * .45 : v; if (killed) m.v = Math.max(m.v, 1.2); m.n++; G.adapt[info.cat] = (G.adapt[info.cat] || 0) * .75 + v * .35; G.tough = judge(); store.set('mem', mem); }
// 0 to 1: how little its scares have moved you so far. The higher it is, the rougher it gets.
function judge() { const a = Object.keys(mem).filter(k => mem[k].n && !/follow/.test(k)).map(k => mem[k].v); return a.length < 6 ? 0 : Math.max(0, Math.min(1, 1.25 - 2.2 * a.reduce((x, y) => x + Math.min(1, y), 0) / a.length)); }
const weak = () => Scares.filter(s => s.cat !== 'follow' && mem[s.id] && mem[s.id].v > .4).sort((a, b) => mem[b.id].v - mem[a.id].v).slice(0, 3).map(s => s.what);
const listed = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
const weight = s => { const m = mem[s.id]; let k = 1 + Math.min(1.2, G.adapt[s.cat] || 0); if (!m) k *= 2.4; else k *= m.v < .15 && m.n > 1 ? .4 : 1 + 2.2 * Math.min(1.3, m.v); return s.w * k; };
function choose(only) {
  const busy = G.active.some(a => /front|dark|pull|drift|touch|lie|follow|screen/.test(a.info.cat)), quiet = G.active.some(a => /silence|cops|fakeover|noticed|follow/.test(a.info.id));
  if (quiet) return null;
  const P = Scares.filter(s => s.min <= G.d && s.id !== 'follow' && !G.recent.slice(mem[s.id] && mem[s.id].v > .6 ? -3 : -9).includes(s.id) && (!only || only.includes(s.cat)) && !(busy && !/sound|voice|room/.test(s.cat)) && !G.active.some(a => a.info === s) && !(G.active.length && /silence|cops|torch|shadow|fakeover|battery|follow|tv/.test(s.id)));
  let sum = 0; const W = P.map(s => sum += weight(s)), r = Math.random() * sum; return P[W.findIndex(w => w >= r)];
}
function director(dt, moved) {
  G.active = G.active.filter(s => s.step(dt)); if (G.mode !== 'play') return;
  G.amb = G.amb.filter(s => s.step(dt)); const ending = G.goal && G.d > G.goal - 95;
  if (ending) { G.amb.forEach(s => s.stop(true)); G.amb = []; } else if (!G.active.some(a => a.info.solo)) {
    if (G.d >= G.woodAt && !G.amb.some(a => a.info.wood)) { const P = Woods.filter(w => w.min <= G.d && w.id !== G.lastWood && !(G.woodN[w.id] >= (/giant|crowd/.test(w.id) ? 1 : 2)) && !(w.id === 'crowd' && G.active.length)), w = pick(P); if (w) { G.lastWood = w.id; G.woodN[w.id] = (G.woodN[w.id] || 0) + 1; start(w.run, w, G.amb); } G.woodAt = G.d + (66 - 20 * Math.min(1, G.d / 600)) * rnd(.75, 1.35); }
    if (G.d >= G.kidAt) { G.kidAt = 1e9; start(kidScene, { id: 'kid2', what: 'the child who walked with you' }, G.amb); }
  }
  if (G.goal && !G.policeOn && G.d > G.goal - 80) { if (!G.active.length || G.d > G.goal - 62) { G.active.forEach(s => s.stop(true)); G.active = []; G.policeOn = true; start(policeScene, { id: 'police', what: 'thinking it was over' }); } return; }
  if (G.policeOn || G.active.some(a => a.info.solo)) return;
  G.idle = moved ? 0 : G.idle + dt; let forced = G.idle > 6; const max = G.d > 520 ? 2 : 1;
  if (G.hook && !G.active.length && G.d > G.hookAt) {
    const h = G.hook; G.hook = null; G.hookAt = G.d + 85; start(c => noticed(c, h.how, h.info), { id: 'noticed', what: 'it noticing you' });
    // then something from the same family, fast
    G.encore = h.info.cat; G.next = G.d + 1;
  } else if (G.active.length < max && (G.d >= G.next || forced)) {
    // The build-up. Everything alive goes quiet first, and sometimes nothing comes of it.
    if (!G.active.length && !G.encore) {
      if (!Mood.hush) { Mood.hush = 1; G.dread = G.t + rnd(3, 7); return; } if (G.t < G.dread) return;
      if (G.d > 60 && !forced && G.d < G.followAt && Math.random() < .2) { Mood.hush = 0; G.next = G.d + rnd(9, 20); return; }
    }
    const s = (G.d >= G.followAt && !G.active.length && !(G.goal && G.d > G.goal - 125) && Scares.find(x => x.id === 'follow')) || (G.encore && choose([G.encore])) || choose(forced && G.d < G.next ? ['sound', 'voice', 'pull', 'touch'] : null); if (!G.active.length) G.encore = null; G.idle = 0;
    if (s) { G.recent.push(s.id); while (G.recent.length > (G.d < 110 ? 4 : 9)) G.recent.shift(); start(s.run, s); }
    G.next = G.d + (31 - 13 * Math.min(1, G.d / 650)) * rnd(.65, 1.4); Mood.hush = 0;
    // Hard to scare: let the forest go quiet, long enough to relax, then hit from the front with no build-up
    if (s && G.tough > .4 && !G.encore && Math.random() < .35) { G.next = G.d + rnd(24, 36); G.woodAt = Math.max(G.woodAt, G.next + 8); G.encore = 'front'; }
  }
  if (G.active.length && max === 1) G.next = Math.max(G.next, G.d + 13);
}

// ---- run control
const show = id => document.querySelectorAll('.scr').forEach(s => s.classList.toggle('on', s.id === id));
function clean() { G.active.forEach(s => s.stop(true)); G.active = []; G.amb.forEach(s => s.stop(true)); G.amb = []; Snd.stopAll(); Snd.duck(1, .05); Snd.muffle(18000); G.torch = 1; G.roll = G.flick = G.echo = G.faceT = G.shake = 0; G.mute = false; $('msg').style.opacity = 0; for (const i of ['hitm', 'hurt', 'way', 'bat']) $(i).style.opacity = 0; $('fake').style.display = 'none'; G.hook = G.encore = null; G.kick = 0; G.torchDip = G.handLight = G.roll = 0; }
function begin() {
  clean(); World.reset(); G.mirror.reset(); G.diamond.reset(); G.hunt = null; Object.assign(G, { d: 0, lat: 0, yaw: 0, pitch: 0, rel: 0, next: 26, idle: 0, recent: [], policeOn: false, goal: GOAL, hookAt: 0, moving: false, woodAt: 66, followAt: 112, kidAt: rnd(150, 210), follows: 0, faceD: -99, woodN: {}, mode: 'play', t0: G.t, runs: G.runs + 1, last: null }); G.pos.set(0, World.hgt(0, 0), 0);
  $('black').style.opacity = 0; $('hud').hidden = false; Mood.reset(); start(whistlerScene, { id: 'whistler', what: 'the whistling' }, G.amb); start(chairScene, { id: 'chair', what: 'the chair' }, G.amb); $('pad').style.display = $('mbtn').style.display = G.touch ? 'flex' : 'none'; show(null);
  if (!G.seen.walker || Math.random() < .2) { G.seen.walker = 1; start(walkerScene, { id: 'walker', what: 'the stranger ahead of you', solo: true }); G.next = 40; }
  G.tough = judge(); G.say("Don't turn around.", 4); G.mirT = 34; if (G.diedOnce) { setTimeout(() => G.mode === 'play' && G.d < 60 && Snd.play('t5', { pos: behind(.4, .35), vol: 3, wet: .02 }), 5500); }
}
function die(caught) {
  const i = G.active.length ? G.active[G.active.length - 1].info : G.t - (G.lastT || 0) < 16 ? G.last : null; G.mode = 'dying'; G.diedOnce = true; clean(); G.dieT = 0; G.whip = Math.sign(G.rel); const far = Math.floor(G.d), rec = far > G.best; if (rec) store.set('best', G.best = far);
  document.querySelector('#over h2').textContent = caught === true ? 'It reached you' : 'You turned around'; $('why').textContent = caught === true ? 'It was right behind you, and it heard you walk.' : i ? 'What got you: ' + i.what + '.' : 'Nothing was even there. Until you looked.'; const wk = weak(); $('knows').textContent = G.tough > .5 ? 'You are hard to scare. It has decided to wait.' : wk.length ? `It is learning what works on you: ${listed(wk)}.` : ''; $('stat').textContent = `You made it ${far} metres.` + (rec ? ' That is your best yet.' : ` Your best is ${G.best}.`);
  G.face(pick(['pale', 'pale', 'woman', 'smiler']), .62, 'scream1'); G.shake = .1;
}
G.win = () => { G.mode = 'win'; G.goal = null; G.mirror.want = false; G.woodN = {}; G.policeOn = false; setTimeout(clean, 0); const far = Math.floor(G.d); if (far > G.best) store.set('best', G.best = far); $('black').style.opacity = 1; Snd.play('thud', { ui: true, vol: .6 }); $('wstat').textContent = 'The car door shuts behind you. Nobody in the front seat will tell you what they shot. But the forest goes on, if you want to know how far you can get.'; if (document.exitPointerLock) document.exitPointerLock(); setTimeout(() => { show('win'); $('endless').focus(); }, 1500); };

// ---- input
const keys = {}; let locked = false, drag = null, walkId = null, walkV = 0;
G.touch = matchMedia('(pointer:coarse)').matches && !matchMedia('(any-pointer:fine)').matches;
if (G.touch) { $('how').textContent = 'Hold the left side to walk, drag the right side to look, hold Mirror to see behind you. Wear headphones.'; $('quick').textContent = 'Tap to try again'; }
function lock() { if (G.touch || !canvas.requestPointerLock) return; try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }
document.addEventListener('pointerlockchange', () => { const w = locked; locked = document.pointerLockElement === canvas; if (w && !locked && G.mode === 'play') pause(); });
function look(dx, dy) {
  if (G.mode !== 'play') return; const s = .0021 * +$('sens').value, cl = v => Math.max(-130, Math.min(130, v)); let y = -cl(dx) * s; const r = Math.abs(G.rel) * 57.3;
  if (Math.sign(y) === Math.sign(G.rel) && r > 88) y *= 1 - .5 * Math.min(1, (r - 88) / 20);
  G.yaw += y; for (const a of G.active) if (a.turned) a.turned(y); G.pitch = Math.max(-1.2, Math.min(1.2, G.pitch - cl(dy) * s));
}
addEventListener('mousemove', e => { if (locked) look(e.movementX, e.movementY); });
canvas.addEventListener('pointerdown', e => {
  if (G.mode !== 'play') return; if (e.pointerType === 'mouse') { if (e.button === 2) return; if (!locked) { lock(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; } return; }
  if (e.clientX < innerWidth * .42 && walkId === null) { walkId = e.pointerId; walkV = 1; } else drag = { id: e.pointerId, x: e.clientX, y: e.clientY, k: 2.4 };
});
addEventListener('pointermove', e => { if (drag && e.pointerId === drag.id && !locked) { look((e.clientX - drag.x) * (drag.k || 1.6), (e.clientY - drag.y) * (drag.k || 1.6)); drag.x = e.clientX; drag.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (drag && e.pointerId === drag.id) drag = null; if (e.pointerId === walkId) { walkId = null; walkV = 0; } });
addEventListener('contextmenu', e => { if (G.mode === 'play') e.preventDefault(); });
addEventListener('keydown', e => { keys[e.code] = 1; if (/^(Space|KeyE)$/.test(e.code) && G.mode === 'play') G.mirror.want = true; if (G.mode === 'play' && /^(Arrow|Space)/.test(e.code)) e.preventDefault(); if ((e.code === 'Escape' || e.code === 'KeyP') && G.mode === 'play' && !e.repeat) pause(); else if (e.code === 'Space' && G.mode === 'dead' && !e.repeat) { e.preventDefault(); again(); } });
addEventListener('keyup', e => { keys[e.code] = 0; if (/^(Space|KeyE)$/.test(e.code)) G.mirror.want = false; }); addEventListener('mousedown', e => { if (e.button === 2 && G.mode === 'play') G.mirror.want = true; }); addEventListener('mouseup', e => { if (e.button === 2) G.mirror.want = false; }); { const b = $('mbtn'); b.addEventListener('pointerdown', e => { e.preventDefault(); G.mirror.want = true; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => G.mirror.want = false); }
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; G.mirror.want = false; if (G.mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') pause(); });
function pause() { G.mode = 'pause'; Snd.suspend(); show('pause'); if (document.pointerLockElement) document.exitPointerLock(); }
function again() { lock(); begin(); }
$('play').onclick = () => { if (!Snd.on) Snd.init(); Snd.resume(); Snd.volume(+$('vol').value); lock(); begin(); };
$('resume').onclick = () => { Snd.resume(); show(null); lock(); G.mode = 'play'; };
$('over').onclick = again; $('wagain').onclick = again;
$('endless').onclick = () => { lock(); show(null); $('black').style.opacity = 0; G.mode = 'play'; G.yaw = World.heading(G.d); G.next = G.d + 12; G.say('It knows you now.', 4); };
$('vol').oninput = e => { Snd.volume(+e.target.value); store.set('vol', e.target.value); }; $('sens').oninput = e => store.set('sens', e.target.value); $('soft').onchange = e => store.set('soft', e.target.checked);
$('vol').value = store.get('vol', .8); $('sens').value = store.get('sens', 1); $('soft').checked = store.get('soft', matchMedia('(prefers-reduced-motion:reduce)').matches);
{ const w = weak(); $('mem').hidden = !w.length; if (w.length) $('memt').textContent = `It remembers what works on you: ${listed(w)}.`; $('forget').onclick = () => { for (const k in mem) delete mem[k]; store.set('mem', mem); $('mem').hidden = true; }; }
$('best').textContent = G.best ? `Your best is ${G.best} metres.` : '';

// ---- frame
const tq = V3(), tv = V3(); let hbT = 0, stepD = 0, echoQ = [];
function frame(dt) {
  G.dt = dt; G.t += dt; const soft = $('soft').checked; let moved = false;
  if (G.mode === 'play') {
    let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) + walkV, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0); if (keys.ArrowLeft) look(-420 * dt, 0); if (keys.ArrowRight) look(420 * dt, 0);
    const l = Math.hypot(f, s); if (l) {
      const off = Math.abs(G.lat), sp = (keys.ShiftLeft || keys.ShiftRight ? 3.7 : 2.8) * (1 - .3 * G.mirror.up) * (off > 1.7 ? Math.max(.4, 1 - (off - 1.7) * .22) : 1) / l, hd = World.heading(G.d), rl = G.yaw - hd, my = Math.abs(rl) > .6 ? hd + Math.max(-.5, Math.min(.5, G.lat * .35)) : G.yaw, sn = Math.sin(my), cs = Math.cos(my), od = G.d; let nx = G.pos.x + (-sn * f + cs * s) * sp * dt, nz = G.pos.z + (-cs * f - sn * s) * sp * dt;
      if (-nz < G.d) nz = -G.d; const cx = World.px(-nz); nx = Math.max(cx - 6, Math.min(cx + 6, nx)); const ox = G.pos.x, oz = G.pos.z; G.pos.x = nx; G.pos.z = nz; World.collide(G.pos); if (-G.pos.z < od) G.pos.z = -od;
      const mv = Math.hypot(G.pos.x - ox, G.pos.z - oz); moved = -G.pos.z - od > .002; G.bob += mv; stepD += mv; G.d = -G.pos.z; G.lat = (G.pos.x - World.px(G.d)) * Math.cos(World.heading(G.d));
      if (stepD > 1.25) { stepD = 0; if (!G.mute) { Snd.play('step' + (Math.random() * 4 | 0), { ui: true, vol: .3, rate: rnd(.9, 1.1) }); if (G.echo) echoQ.push(G.t + .3); } }
    }
    G.pos.y += (World.hgt(G.pos.x, G.pos.z) - G.pos.y) * Math.min(1, dt * 12);
    while (echoQ.length && echoQ[0] < G.t) { echoQ.shift(); Snd.play('step' + (Math.random() * 4 | 0), { pos: behind(2.6, .4, .2), vol: 2.2, rate: .85 }); }
    G.moving = moved; director(dt, moved); G.rel = G.yaw - World.heading(G.d); if (G.mode === 'play' && Math.abs(G.rel) * 57.3 > LIMIT) die();
    const k = Math.max(0, Math.min(1, (Math.abs(G.rel) * 57.3 - 84) / 28)); $('danger').style.opacity = k * .8; Snd.muffle(k ? 18000 * Math.pow(.02, k) : 18000);
    if ((hbT -= dt) < 0 && k > .02) { hbT = .95 - .5 * k; Snd.play('hb', { ui: true, vol: .5 + k }); } $('hud').textContent = Math.floor(G.d) + ' m'; $('hud').style.opacity = G.d % 50 < 9 ? .7 : 0;
  } else if (G.mode === 'dying') {
    G.dieT += dt; G.yaw += G.whip * dt * 5 * Math.max(0, 1 - G.dieT * 3); $('danger').style.opacity = 0;
    if (G.dieT > .62) { $('black').style.opacity = 1; $('hud').hidden = true; } if (G.dieT > 1.3) { G.mode = 'dead'; show('over'); }
  } else if (G.mode === 'menu') { G.d += dt * .55; G.pos.copy(World.at(G.d)); G.yaw = World.heading(G.d + 5) + Math.sin(G.t * .2) * .1; G.pitch = Math.sin(G.t * .3) * .02; }

  if (G.mode === 'play' && Math.abs(G.kick) > .002) { const k = G.kick * Math.min(1, dt * G.kickS); G.kick -= k; G.yaw += k; }
  G.shake *= Math.exp(-dt * 4.5); const sh = G.shake * (soft ? .3 : 1), b = Math.sin(G.bob * 5.0);
  camera.position.set(G.pos.x + (Math.random() - .5) * sh, G.pos.y + EYE + Math.abs(b) * .045 + (Math.random() - .5) * sh, G.pos.z);
  camera.rotation.set(G.pitch + (Math.random() - .5) * sh * .6, G.yaw + (Math.random() - .5) * sh * .6, b * .004 + (G.roll = (G.roll || 0) * Math.exp(-dt * 6)) + (Math.random() - .5) * sh * .8); camera.updateMatrixWorld();
  // torch lags behind the view a little and hangs off the right hand
  tv.set(0, -.04, -1).applyQuaternion(camera.quaternion); tq.lerp(tv, Math.min(1, dt * 11)); World.torch.position.copy(camera.localToWorld(V3(.3, -.34, .05))); World.torch.target.position.copy(World.torch.position).addScaledVector(tq, 10);
  let I = G.torch * (G.torchDip ? .35 : 1); if (G.flick) I *= soft ? .5 + .3 * Math.sin(G.t * 5) : Math.random() < .45 ? .08 : 1; else if (Math.sin(G.t * 1.3) * Math.sin(G.t * 3.7) > .93) I *= .6; G.torchNow += (I - G.torchNow) * Math.min(1, dt * 2); World.hemi.intensity = Mood.hemi + (1 - G.torchNow) * .45;
  G.faceT = Math.max(0, G.faceT - dt); G.popT = Math.max(0, (G.popT || 0) - dt); let fi = 0;
  for (const k in faces) { const h = faces[k], on = G.faceT > 0 && G.faceK === k; h.visible = on; if (on) { h.position.z = -.5 - G.faceT * .5; h.visible = soft || Math.random() > .22; const j = soft ? .006 : .028; h.rotation.set((Math.random() - .5) * j * 5, (Math.random() - .5) * j * 6, (Math.random() - .5) * j * 9); h.position.x = (Math.random() - .5) * j; fi = .8; } }
  World.torch.intensity = 46 * Mood.torch * I * (fi ? .06 : 1); World.flash.position.copy(camera.localToWorld(V3(.22, -.4, fi ? -.12 : -.3))); World.flash.intensity = fi || (G.popT > 0 ? 45 : Math.abs(G.handLight || 0) * .034); if (!fi && !(G.popT > 0) && G.handLight) World.flash.position.copy(camera.localToWorld(V3(Math.sign(G.handLight) * .2, .02, -.12)));
  if (G.mode === 'play' && G.mirT && G.d > G.mirT) { G.mirT = 0; if (G.runs < 3) G.say(G.touch ? 'You have a mirror. Hold Mirror to see behind you.' : 'You have a mirror. Hold right click to see behind you.', 5); }
  World.update(G.d, dt, G.t, G.goal || (G.d < GOAL + 40 ? GOAL : 0));
  Mood.update(dt); const fv = (innerWidth < innerHeight ? 84 : 70) - Mood.tense * 7 + Math.sin(G.t * (1.3 + Mood.tense)) * .25; if (Math.abs(fv - camera.fov) > .02) { camera.fov = fv; camera.updateProjectionMatrix(); }
  G.diamond.tick(dt); G.mirror.tick(dt); Snd.update();
}
let slow = 0, qual = 0, prev = 0, paused = false;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, [1.5, 1, .75, .75][qual])); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 84 : 70; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
function loop(now) {
  if (window.__stop) return; requestAnimationFrame(loop); const raw = (now - prev) / 1000, dt = Math.min(.05, raw); prev = now;
  if (G.mode === 'pause' || G.mode === 'dead' || G.mode === 'win' && $('win').classList.contains('on')) return;
  frame(dt); G.tv.draw(); renderer.render(scene, camera);
  if (raw < .3) slow = slow * .97 + raw * .03; if (slow > .027 && qual < 3 && G.t > 3) { qual++; slow = .012; resize(); if (qual === 3) World.torch.castShadow = false; }
}
// film grain
{ const g = $('grain'); g.width = g.height = 256; const x = g.getContext('2d'), im = x.createImageData(256, 256); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = Math.random() * 255; im.data[i + 3] = 255; } x.putImageData(im, 0, 0); const u = g.toDataURL(), d = document.createElement('div'); d.className = 'fx'; d.id = 'grain'; d.style.background = `url(${u})`; g.replaceWith(d); if (!matchMedia('(prefers-reduced-motion:reduce)').matches) setInterval(() => { if (G.mode === 'play' || G.mode === 'menu') d.style.transform = `translate(${Math.random() * 90 | 0}px,${Math.random() * 90 | 0}px)`; }, 60); }
