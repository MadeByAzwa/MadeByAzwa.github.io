// The mirror: the only safe way to see behind you. And the thing you see in it.
const Shade = mons.pale.clone(); scene.add(Shade.g); Shade.g.visible = false;
G.mirror = (() => {
  const g = new THREE.Group(); camera.add(g); g.visible = false;
  const rt = new THREE.WebGLRenderTarget(420, 560), cam = new THREE.PerspectiveCamera(40, .75, .08, 70); cam.rotation.order = 'YXZ';
  const crackC = document.createElement('canvas'); crackC.width = 420; crackC.height = 560; const cx = crackC.getContext('2d'), crackT = new THREE.CanvasTexture(crackC);
  const grime = () => { cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#000'; cx.fillRect(0, 0, 420, 560); for (let i = 0; i < 260; i++) { const a = Math.random() * 6.28, r = 190 + Math.random() * 90, x = 210 + Math.cos(a) * r * .95, y = 280 + Math.sin(a) * r * 1.2; cx.fillStyle = `rgba(0,0,255,${.08 + Math.random() * .2})`; cx.beginPath(); cx.arc(x, y, 4 + Math.random() * 26, 0, 7); cx.fill(); } };
  const crack = () => { const x = 90 + Math.random() * 240, y = 120 + Math.random() * 300; cx.lineCap = 'round'; for (let i = 0; i < 9; i++) { let a = i / 9 * 6.28 + Math.random() * .5, px = x, py = y; cx.beginPath(); cx.moveTo(px, py); for (let j = 0; j < 7; j++) { a += (Math.random() - .5) * .5; px += Math.cos(a) * (18 + Math.random() * 40); py += Math.sin(a) * (18 + Math.random() * 40); cx.lineTo(px, py); } cx.strokeStyle = '#ff0000'; cx.lineWidth = 1 + Math.random() * 2; cx.stroke(); } crackT.needsUpdate = true; };
  const mat = new THREE.ShaderMaterial({ uniforms: { m: { value: rt.texture }, k: { value: crackT }, t: { value: 0 }, b: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;uniform sampler2D m,k;uniform float t,b;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2))+t)*43758.5);}
    void main(){vec3 c=texture2D(k,v).rgb;vec2 u=vec2(1.-v.x,v.y);u+=c.r*.018;u+=(vec2(h(floor(v*90.)),h(floor(v*90.)+3.))-.5)*.0025;vec3 q=texture2D(m,u).rgb;q=pow(max(q,0.),vec3(.4545))*1.25;q=mix(vec3(dot(q,vec3(.33))),q,.4)*vec3(.95,1.,.98);q*=1.-c.b*.85;q+=c.r*vec3(.16,.18,.18);vec2 e=(v-.5)*2.;float r=dot(e,e);q*=1.-.55*r*r;q+=(h(v*400.)-.5)*.035;gl_FragColor=vec4(q*b,1.);}` });
  const sc = (o, x, y, z = 1) => { o.scale.set(x, y, z); return o; }, fm = new THREE.MeshStandardMaterial({ color: 0x3b2f22, roughness: .5, metalness: .55 });
  g.add(sc(new THREE.Mesh(new THREE.CircleGeometry(1, 48), mat), .105, .14)); const ring = sc(new THREE.Mesh(new THREE.TorusGeometry(1, .075, 12, 56), fm), .112, .147, .11); g.add(ring);
  const back = sc(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .1, 40), fm), .114, .1, .149); back.rotation.x = Math.PI / 2; back.position.z = -.012; g.add(back); const hd = new THREE.Mesh(new THREE.CylinderGeometry(.011, .015, .17, 12), fm); hd.position.set(0, -.235, 0); g.add(hd);
  const glint = new THREE.MeshStandardMaterial({ color: 0x3d2f26, roughness: .7 }); for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(.0105, .036, 4, 10), glint); f.rotation.z = 1.45; f.position.set(.002, -.205 - i * .021, .016); g.add(f); } const th = new THREE.Mesh(new THREE.CapsuleGeometry(.012, .05, 4, 10), glint); th.rotation.z = .5; th.position.set(-.022, -.2, .012); g.add(th);
  const M = { up: 0, want: false, gap: 34, looks: 0, was: false, held: 0, broken: 0, ready: false, seen: 0, lat: .4, trick: null, crack: () => { crack(); M.broken = 3.2; M.want = false; },
    reset() { M.up = M.held = M.broken = M.looks = M.seen = 0; M.want = false; M.gap = 34; M.trick = null; M.shock = false; grime(); crackT.needsUpdate = true; Shade.g.visible = false; },
    tick(dt) {
      M.broken = Math.max(0, M.broken - dt); const on = M.want && !M.broken && G.mode === 'play' && G.faceT <= 0; M.up += ((on ? 1 : 0) - M.up) * Math.min(1, dt * (on ? 9 : 12)); g.visible = M.up > .03; if (!g.visible) { M.was = false; M.held = 0; return; }
      const w = Math.tan(camera.fov * Math.PI / 360) * camera.aspect; g.position.set(Math.min(.11, w * .2), -.42 + M.up * .4 + Math.sin(G.t * 1.7) * .0015 + Math.abs(Math.sin(G.bob * 5)) * .004, -.4); g.rotation.set((1 - M.up) * -.8, -.12, (1 - M.up) * .5 + Math.sin(G.t * 1.1) * .008); mat.uniforms.t.value = G.t * 60 % 100;
      if (on) { M.held += dt; if (M.up > .8 && !M.was) { M.was = true; M.looks++; Snd.play('cloth', { ui: true, vol: .35 }); if (!G.hunt) { M.gap = Math.max(6.5, M.gap * .8); M.lat = rnd(-.9, .9); if (!M.shock && G.d > 250 && M.looks > 3 && Math.random() < .4 && !G.active.length) { M.shock = true; M.trick = .75; } } } } else if (M.up < .4) M.was = false;
      if (M.trick != null) { M.trick -= dt; if (M.trick < 0) { M.trick = null; M.want = false; Snd.play('sting', { ui: true, vol: 1.1 }); Snd.play('scream2', { pos: behind(.6, 0), vol: 2.4 }); G.shake = .09; crack(); M.broken = 2.5; M.gap = 34; } }
      draw();
    } };
  // Everything in here is only there while the mirror looks at it
  function draw() {
    const H = World.heads, sv = [H.intensity, H.position.clone(), H.target.position.clone(), World.hemi.intensity, World.torch.intensity, World.flash.intensity], yaw = G.yaw + Math.PI, b = V3(-Math.sin(yaw), 0, -Math.cos(yaw)), extra = [], main = Shade.g.visible;
    cam.position.copy(camera.position).addScaledVector(b, .05); cam.rotation.set(-G.pitch * .6 - .02, yaw - .04, 0); { const nr = G.hunt && G.hunt.near && G.hunt.gap < 2.2; cam.fov = nr ? 52 : 40; cam.updateProjectionMatrix(); } H.position.copy(camera.position).add(V3(0, .25, 0)); H.target.position.copy(camera.position).addScaledVector(b, 9).add(V3(0, -1.2, 0)); H.target.updateMatrixWorld(); H.intensity = (G.hunt && G.hunt.gap < 3) ? 1.6 + G.hunt.gap * 5 : 34 * G.torchNow + 5; World.hemi.intensity = Math.max(.5, sv[3]) * 1.7; World.torch.intensity = 0; World.flash.intensity = 0;
    if (!G.hunt) { const near = M.trick != null, p = near ? behind(.95, .1, 0)() : World.at(Math.max(-30, G.d - M.gap), M.lat); if (near) p.y = World.hgt(p.x, p.z) - .12; Shade.g.position.copy(p); Shade.g.rotation.set(0, Math.atan2(camera.position.x - p.x, camera.position.z - p.z), 0); Shade.anim(G.dt, near ? 'loom' : 'idle'); if (M.held > 1.6) Shade.head.rotation.z = Math.min(.7, (M.held - 1.6) * .3); else Shade.head.rotation.z = 0; Shade.g.visible = true; }
    if (G.d > 610 && !G.hunt) crowd.forEach((m, i) => { if (m.g.visible) return; m.g.position.copy(World.at(G.d - 5 - i * 2.3, (i % 2 ? 1 : -1) * (1.2 + i % 3 * .7))); m.g.rotation.y = Math.atan2(camera.position.x - m.g.position.x, camera.position.z - m.g.position.z); m.g.visible = true; extra.push(m); });
    if (G.hunt) Shade.g.visible = true; g.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = true; g.visible = true;
    Shade.g.visible = main; extra.forEach(m => m.g.visible = false); H.intensity = sv[0]; H.position.copy(sv[1]); H.target.position.copy(sv[2]); H.target.updateMatrixWorld(); World.hemi.intensity = sv[3]; World.torch.intensity = sv[4]; World.flash.intensity = sv[5];
  }
  return M;
})();

// The hunt. It cannot see you. It follows your footsteps, so when it is close, stop.
const headAt = m => { m.g.updateMatrixWorld(true); return m.head.getWorldPosition(V3()); };
const faceLight = k => { World.beam.position.copy(camera.position).add(V3(0, .35, 0)); World.beam.intensity = k; };
const Hunt = { id: 'follow', what: 'the one that hunts by sound', cat: 'follow', min: 60, w: 1.5, solo: true, *run(c) {
  const n = G.follows++, m = Shade, MI = G.mirror, s = pick([-1, 1]), H = G.hunt = { gap: 15, near: false, noise: 0 }; G.fol = H; G.followAt = 1e9; Mood.hush = 1;
  let st = .4, ang = 180, rad = 0, hbT = 0, stare = 0, warned = false, breath = null, extra = 0, was = false, mode = 'walk', fakeGap = null; m.head.rotation.set(0, 0, 0);
  c.bye(() => { G.hunt = G.fol = null; m.g.visible = false; m.head.rotation.set(0, 0, 0); m.tilt = undefined; G.torchDip = 0; Mood.hush = 0; World.beam.intensity = 0; if (breath) breath.stop(.2); if (!G.policeOn) G.followAt = G.d + rnd(88, 130); MI.gap = 30; });
  const foot = (p, v) => c.play('step' + (Math.random() * 4 | 0), { pos: p, vol: v, rate: .72 });
  c.on(dt => {
    if (G.mode !== 'play') return;
    // its place: straight behind while it follows, or an angle and a distance once it has reached you
    if (H.near) { const h = World.heading(G.d), a = ang * Math.PI / 180, x = G.pos.x + rad * (Math.cos(h) * Math.sin(a) * s - Math.sin(h) * Math.cos(a)), z = G.pos.z - rad * (Math.cos(h) * Math.cos(a) + Math.sin(h) * Math.sin(a) * s); m.g.position.set(x, World.hgt(x, z), z); H.gap = rad; }
    else m.g.position.copy(behind(H.gap, s * Math.min(.7, H.gap * .1), 0)());
    m.g.position.y = World.hgt(m.g.position.x, m.g.position.z); m.g.rotation.y = Math.atan2(camera.position.x - m.g.position.x, camera.position.z - m.g.position.z); m.anim(dt, mode);
    // bent down to your height: put the face, not the feet, where it should be
    if (mode === 'loom') { const e = headAt(m), tx = m.g.position.x, tz = m.g.position.z; m.g.position.x += tx - e.x; m.g.position.z += tz - e.z; m.g.position.y += Math.max(-.5, Math.min(.25, camera.position.y - .02 - e.y)); m.g.updateMatrixWorld(true); }
    if (!H.near) {
      // it walks when you walk, and always takes one step too many
      if (G.moving) { was = true; extra = 2; } H.gap -= dt * (G.moving ? 1.55 : 1.15); if ((st -= dt) < 0) { st = G.moving ? .56 : .85; if (G.moving || extra-- > 0 || H.gap < 6) foot(m.g.position.clone(), 2.4 + (15 - H.gap) * .28); }
      if (H.gap < 7) G.shake = Math.max(G.shake, (7 - H.gap) * .003); return;
    }
    if (H.grace > 0) { H.grace -= dt; return; }
    if (G.moving) { H.noise += dt * 1.25; if (H.noise > .28 && !warned) { warned = true; c.play('growl', { pos: () => m.g.position.clone().add(V3(0, 1.7, 0)), vol: 3.6, wet: .05 }); G.shake = .035; } } else H.noise = Math.max(0, H.noise - dt * .12); if (H.noise < .1) warned = false;
    if (H.noise >= 1) { G.faceK = null; die(true); return; }
    if ((hbT -= dt) < 0) { hbT = .92 - .45 * H.noise - Math.max(0, .9 - rad) * .3; c.play('hb', { ui: true, vol: .45 + H.noise * .6 }); }
    // it feels being watched
    if (MI.up > .8 && ang > 110) { stare += dt; m.tilt = -Math.min(.8, stare * .25); if (stare > 3.6) { stare = 0; H.noise = Math.min(.85, H.noise + .35); c.play('glass', { ui: true, vol: .8 }); c.play('scream3', { pos: m.g.position.clone().add(V3(0, 1.8, 0)), vol: 3, rate: 1.15 }); G.shake = .08; MI.crack(); } } else { stare = Math.max(0, stare - dt); m.tilt = undefined; }
  });
  const hold = t => { let k = t; return () => (k -= G.dt) <= 0; }, slide = (f, t) => { let k = 0; return () => { k = Math.min(1, k + G.dt / t); f(k * k * (3 - 2 * k)); return k >= 1; }; }, at = (y = 1.7) => () => m.g.position.clone().add(V3(0, y, 0));
  if (n === 0) { G.say('Something is following you. It cannot see you. It hears your footsteps.', 5.5); yield () => H.gap < 7.5; G.say('When it is close, stand still.', 4.5); }
  yield () => H.gap <= 2.7;
  // it is here
  H.near = true; H.grace = n ? .75 : 1.5; rad = 2.7; ang = 176; mode = 'loom'; G.torchDip = 1; c.play('snap', { pos: behind(2.2, s * .3, .2), vol: 2.6 }); if (n === 0) G.say('Stand still.', 3); yield slide(k => rad = 2.7 - 1.75 * k, 1.9);
  breath = c.play('breath', { pos: at(1.62), vol: .3, loop: true, wet: .02 }); breath.vol(2.5, 1.2); yield hold(rnd(1.4, 2.4)); if (n === 0 && !MI.looks) G.say(`${G.touch ? 'Hold Mirror' : 'Hold right click'} to raise your mirror. Do not stare.`, 4); c.play('sniff', { pos: at(1.6), vol: 2.8, wet: .02 }); yield hold(rnd(2.2, 3.2));
  const kind = n === 0 ? 'plain' : n === 1 ? 'front' : n === 2 ? 'fake' : n === 3 ? 'lie' : pick(['front', 'fake', 'lie', 'front']);
  if (kind === 'front') {
    // it walks around you and puts its face in yours. It still does not know.
    mode = 'walk'; m.g.visible = true; m.g.traverse(o => o.castShadow = false); let q = 0; const F = slide(k => { ang = 176 - 163 * k; rad = .95 + .55 * Math.sin(Math.PI * Math.min(1, k * 1.15)); if ((q -= G.dt) < 0) { q = .7; foot(m.g.position.clone(), 1.9); } faceLight(.5 * k); }, 5.2); yield F; mode = 'loom'; breath.vol(1.5, .4);
    yield slide(k => { rad = .95 - .42 * k; faceLight(.5 + .25 * k); }, 1.8); c.play('sniff', { pos: at(1.6), vol: 2.4, wet: .02 }); yield hold(rnd(2.4, 3.6)); if (n > 3 || Math.random() < .5) { c.play(pick(['w1', 'w5', 't4']), { pos: at(1.6), vol: 2.6, wet: .02 }); yield hold(2.2); }
    mode = 'walk'; yield slide(k => { ang = 13 - 150 * k; rad = .53 + 1.7 * k; if ((q -= G.dt) < 0) { q = .7; foot(m.g.position.clone(), 1.9); } faceLight(.75 * (1 - k)); }, 4.2); m.g.visible = false; World.beam.intensity = 0; ang = 180;
  } else if (kind !== 'plain') {
    // you hear it walk away. Only the mirror and the silent insects tell you that it did not.
    breath.vol(0, .15); if (kind === 'fake') for (let i = 0; i < 7; i++) { foot(behind(2 + i * 1.8, -s * 1.2, .2)(), 2.6 - i * .2); yield hold(.52); } else { yield hold(2.4); G.say(pick(['It lost you. Keep walking.', 'It is gone. Keep walking.']), 4); }
    ang = 172; rad = .95; mode = 'loom'; yield hold(rnd(3.6, 5.2)); c.play('breath', { pos: at(1.62), vol: 3, wet: .02 }); G.shake = .02; yield hold(2.6); c.play('w4', { pos: at(1.6), vol: 2.8, wet: .02 }); yield hold(1.8);
  } else yield hold(1.6);
  // really gone: the steps fade and the insects come back
  breath.vol(0, .3); mode = 'walk'; H.grace = 99; let q = 0; yield slide(k => { rad = 1 + 13 * k; ang = 180; if ((q -= G.dt) < 0) { q = .5; foot(m.g.position.clone(), 2.6 - k * 1.6); } }, 4.2); G.torchDip = 0; Mood.hush = 0; c.play('gasp', { ui: true, vol: .55 }); if (n === 0) G.say('It lost you. Keep walking.', 3.5); yield 1.2;
} };
{ const i = Scares.findIndex(s => s.id === 'follow'); Scares[i] = Hunt; }
