// Sound and the scare pool. Each scare is a generator: yield a number to wait
// that many seconds, or a function to wait until it returns true.
const Snd = (() => {
  const names = 'breath cop1 cop2 cop3 cry friend1 friend2 friend3 friend4 gun hb kid1 kid2 kid3 phone real1 real2 real3 real4 real5 real6 roar rustle0 rustle1 rustle2 scream1 scream2 scream3 siren snap step0 step1 step2 step3 sting thud w1 w2 w3 w4 w5 w6 t1 t2 t3 t4 t5 t6 hey1 hey2 pass1 pass2 knock pat creak hit box c1 c2 c3 c4 c5 c6 static click drone strings crickets rain thunder0 thunder1 creak2 call whistle me boom metal sniff growl glass gasp cloth'.split(' ');
  const buf = {}, live = new Set(); let ac, master, bus, duck, low, rev, wind, windG, ui;
  function init() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 8; comp.attack.value = .002;
    master = ac.createGain(); master.connect(comp); comp.connect(ac.destination);
    duck = ac.createGain(); low = ac.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 18000; bus = ac.createGain(); bus.connect(duck); duck.connect(low); low.connect(master);
    ui = ac.createGain(); ui.connect(master);
    rev = ac.createConvolver(); const n = ac.sampleRate * 2.6, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const a = ir.getChannelData(c); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.5) * (i < 900 ? .2 : 1); } rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = .5; rev.connect(rg); rg.connect(duck);
    const wn = ac.sampleRate * 9, wb = ac.createBuffer(2, wn, ac.sampleRate); for (let c = 0; c < 2; c++) { const a = wb.getChannelData(c); let v = 0; for (let i = 0; i < wn; i++) { v = v * .97 + (Math.random() * 2 - 1) * .03; a[i] = v * 5; } for (let i = 0; i < 4000; i++) { const k = i / 4000; a[i] = a[i] * k + a[wn - 4000 + i] * (1 - k); } }
    wind = ac.createBufferSource(); wind.buffer = wb; wind.loop = true; wind.loopEnd = 9 - 4000 / ac.sampleRate; const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 420; wf.Q.value = .5; windG = ac.createGain(); windG.gain.value = .5; wind.connect(wf); wf.connect(windG); windG.connect(duck); wind.start();
    const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .09; lg.gain.value = 210; l.connect(lg); lg.connect(wf.frequency); l.start();
    const l2 = ac.createOscillator(), g2 = ac.createGain(); l2.frequency.value = .057; g2.gain.value = .2; l2.connect(g2); g2.connect(windG.gain); l2.start();
  }
  async function load(prog) {
    const oc = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100); let k = 0;
    await Promise.all(names.map(async n => { try { const r = await fetch('snd/' + n + '.mp3'), a = await r.arrayBuffer(); buf[n] = await new Promise((y, z) => oc.decodeAudioData(a, y, z)); } catch (e) { console.warn('sound', n, e); } prog(++k / names.length); }));
  }
  // play(name,{pos:Vector3|()=>Vector3, vol, rate, loop, wet})
  function play(n, o = {}) {
    if (!ac || !buf[n]) return { stop() {}, vol() {} };
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.loop = !!o.loop; s.playbackRate.value = o.rate || 1; g.gain.value = o.vol ?? 1; s.connect(g);
    const h = { s, g }; let out = g;
    if (o.pos) { const p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = o.ref || 2.5; p.rolloffFactor = 1; g.connect(p); out = p; h.p = p; h.pos = typeof o.pos === 'function' ? o.pos : () => o.pos; put(h); }
    out.connect(o.ui ? ui : bus); if (!o.ui) { const w = ac.createGain(); w.gain.value = o.wet ?? .35; out.connect(w); w.connect(rev); }
    s.onended = () => live.delete(h); live.add(h); s.start();
    h.stop = (t = .1) => { try { g.gain.setTargetAtTime(0, ac.currentTime, t / 3); s.stop(ac.currentTime + t * 1.5); } catch (e) {} };
    h.vol = (v, t = .1) => g.gain.setTargetAtTime(v, ac.currentTime, t);
    return h;
  }
  // a seamless loop that outlives runs: the tail is faded into the head
  function loop(n) {
    const b = buf[n]; if (!b) return { vol() {}, rate() {} }; const x = Math.floor(b.sampleRate * .9), pad = Math.floor(b.sampleRate * .06), len = b.length - pad * 2 - x, o = ac.createBuffer(1, len, b.sampleRate), a = b.getChannelData(0), d = o.getChannelData(0);
    for (let i = 0; i < len; i++) { const k = i < x ? i / x : 1; d[i] = a[pad + i] * Math.sqrt(k) + (i < x ? a[pad + len + i] * Math.sqrt(1 - k) : 0); }
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = o; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(duck); s.start(); let last = -1, lr = 1;
    return { vol(v, t = .5) { if (Math.abs(v - last) > .004) { last = v; g.gain.setTargetAtTime(v, ac.currentTime, t); } }, rate(r) { if (Math.abs(r - lr) > .02) { lr = r; s.playbackRate.setTargetAtTime(r, ac.currentTime, .5); } } };
  }
  const put = h => { const v = h.pos(); if (h.p.positionX) { h.p.positionX.value = v.x; h.p.positionY.value = v.y; h.p.positionZ.value = v.z; } else h.p.setPosition(v.x, v.y, v.z); };
  const f = V3(), up = V3();
  function update() {
    if (!ac) return; const l = ac.listener, c = camera.position; camera.getWorldDirection(f); up.set(0, 1, 0);
    if (l.positionX) { l.positionX.value = c.x; l.positionY.value = c.y; l.positionZ.value = c.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; } else { l.setPosition(c.x, c.y, c.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
    for (const h of live) if (h.pos) put(h);
  }
  const ramp = (p, v, t) => ac && p().setTargetAtTime(v, ac.currentTime, t);
  return { init, load, play, loop, ac: () => ac, wind: v => { if (ac) windG.gain.setTargetAtTime(v, ac.currentTime, .3); }, update, get on() { return !!ac; }, resume: () => ac && ac.resume(), suspend: () => ac && ac.suspend(),
    volume: v => { if (ac) master.gain.value = v * 1.3; }, duck: (v, t = .3) => ramp(() => duck.gain, v, t), muffle: (hz, t = .08) => ramp(() => low.frequency, hz, t),
    stopAll: () => { for (const h of live) h.stop(.05); } };
})();

const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
// position behind the walker, relative to the path (not to where they look)
const behind = (m, side = 0, y = 1.5) => () => { const p = World.at(G.d - m, 0), h = World.heading(G.d); return V3(p.x + (G.pos.x - World.px(G.d)) + Math.cos(h) * side, G.pos.y + y, p.z - Math.sin(h) * side); };

const Scares = [
  { id: 'rustle', what: 'leaves rustling', cat: 'sound', min: 0, w: 1.3, *run(c) { const s = pick([-1, 1]); for (let i = 0; i < 3; i++) { c.play('rustle' + (i % 3), { pos: behind(9 - i * 3, s * (4 - i)), vol: 1.2 + i * .7 }); yield rnd(1, 2); } } },
  { id: 'snap', what: 'a snapping twig', cat: 'sound', min: 0, w: 1.1, *run(c) { c.play('snap', { pos: behind(6, 1), vol: 2.5 }); yield rnd(1.5, 3); c.play('snap', { pos: behind(2.2, -1), vol: 3 }); c.play('step1', { pos: behind(2, 0, .2), vol: 2 }); yield 1; } },
  { id: 'steps', what: 'footsteps that were not yours', cat: 'sound', min: 20, w: 1.2, *run(c) { G.echo = 1; yield 9; G.echo = 0; for (let i = 0; i < 3; i++) { c.play('step' + i, { pos: behind(2.4 - i * .6, 0, .2), vol: 3 }); yield .42; } yield 1; }, end() { G.echo = 0; } },
  { id: 'sprint', what: 'something running at you', cat: 'sound', min: 60, w: 1.2, *run(c) { let m = 22; const p = () => behind(m, 0, .2)(); while (m > 1.4) { c.play('step' + (Math.random() * 4 | 0), { pos: p(), vol: 5, rate: .8 }); m -= 1.7; if (m < 9) G.shake = Math.max(G.shake, .015); yield .17; } yield .9; c.play('breath', { pos: behind(.45, .25), vol: 2.2 }); yield 5; } },
  { id: 'breath', what: 'breathing on your neck', cat: 'sound', min: 50, w: 1.1, *run(c) { const b = c.play('breath', { pos: behind(.5, pick([-.25, .25])), vol: .15, loop: true, wet: .02 }); b.vol(2.6, 3.5); yield 10; b.stop(.05); yield 1.6; if (Math.random() < .5) c.play(pick(['w1', 'w3', 'w6']), { pos: behind(.35, -.3), vol: 3, wet: .02 }); yield 1.5; } },
  { id: 'whisper', what: 'a whisper in your ear', cat: 'voice', min: 40, w: 1.2, *run(c) { const a = pick([['w2', 'w4'], ['w3', 'w5'], ['w1', 'w6']]); c.play(a[0], { pos: behind(.5, -.5), vol: 2.4, wet: .05 }); yield 2.4; c.play(a[1], { pos: behind(.4, .5), vol: 3, wet: .05 }); yield 2; } },
  { id: 'kid', what: 'a child crying', cat: 'voice', min: 90, w: 1, *run(c) { const s = c.play('cry', { pos: behind(9, 1.5, .8), vol: 2.6, loop: true }); yield 6; c.play(pick(['kid1', 'kid2']), { pos: behind(6, 1, .9), vol: 4 }); yield 4; s.stop(.4); yield 1.6; c.play('kid3', { pos: behind(.8, .4, .9), vol: 3.4, wet: .05 }); yield 2; } },
  { id: 'friend', what: 'someone calling you', cat: 'voice', min: 70, w: 1.2, *run(c) { let m = 13; c.on(dt => m = Math.max(1.6, m - dt * 1.1)); const p = () => behind(m, .8)(); let n = 0; c.on(dt => { n -= dt; if (n < 0 && m > 1.7) { n = .4; c.play('step' + (Math.random() * 4 | 0), { pos: p, vol: 1.6 }); } }); c.play(pick(['friend1', 'friend2', 'friend3']), { pos: p, vol: 5 }); yield 6; c.play('friend4', { pos: p, vol: 3.2 }); yield 4; } },
  { id: 'phone', what: 'a ringing phone', cat: 'sound', min: 110, w: .8, *run(c) { const s = c.play('phone', { pos: behind(3, -1, .2), vol: 2.4, loop: true }); yield 7; s.stop(.02); yield 1.2; c.play('w3', { pos: behind(.5, -.4), vol: 3 }); yield 1.5; } },
  { id: 'stomp', what: 'something huge', cat: 'sound', min: 160, w: 1, *run(c) { for (let i = 0; i < 6; i++) { c.play('thud', { pos: behind(24 - i * 3.6, 0, 1), vol: 3 + i * 1.6 }); G.shake = .02 + i * .014; if (i > 1) c.play('snap', { pos: behind(20 - i * 3, rnd(-5, 5), 4), vol: 5, rate: .6 }); yield 1.05 - i * .07; } c.play('roar', { pos: behind(5, 0, 3), vol: 6 }); G.shake = .09; yield 3.4; } },
  { id: 'silence', what: 'the silence', cat: 'sound', min: 120, w: .8, *run(c) { Snd.duck(0, .15); G.mute = true; yield rnd(6, 9); G.mute = false; Snd.duck(1, .01); if (Math.random() < .65) { c.play('scream' + pick([1, 2]), { pos: behind(1.2, 0), vol: 3 }); G.shake = .06; } yield 1.6; }, end() { G.mute = false; Snd.duck(1, .1); } },
  { id: 'cops', what: 'the fake police', cat: 'voice', min: 210, w: 1, *run(c) {
    let m = 60; c.on(dt => m = Math.max(9, m - dt * 9)); const p = () => behind(m, 0, 1.2)(), s = c.play('siren', { pos: p, vol: 3.5, loop: true, ref: 6 });
    c.on(() => { const q = behind(Math.min(m, 10), 0, 2.2)(), k = 90 * Math.min(1, 14 / m), f = Math.sin(G.t * 11) > 0; World.red.position.copy(q); World.blue.position.copy(q); World.red.intensity = f ? k : 0; World.blue.intensity = f ? 0 : k * 1.5; });
    yield 6; c.play('cop3', { pos: p, vol: 8, ref: 4 }); yield 3.4; c.play('cop1', { pos: p, vol: 8, ref: 4 }); yield 3; c.play('cop2', { pos: p, vol: 8, ref: 4 }); yield 4.6; s.stop(.02); World.red.intensity = World.blue.intensity = 0; yield 1.6; if (Math.random() < .6) c.play('w2', { pos: behind(.5, .4), vol: 3 }); yield 1; },
    end() { World.red.intensity = World.blue.intensity = 0; } },
  { id: 'glitch', what: 'a fake message', cat: 'lie', min: 60, w: 1.6, *run(c) { const known = mem.glitch && mem.glitch.n > 1 && mem.glitch.v < .3;
    // blunt lies for new players; for people who ignore those, facts that only make you wonder
    // a third are true and safe to follow, and the lies copy the wording of the real warnings
    const honest = ['Keep walking.', 'Look forward. It hates that.', 'You are going the right way.', 'It is trying to make you turn.', 'Stand still when it is close.'];
    const copy = ['It went behind you. Turn around to stop it.', 'It lost you. You can turn around now.', 'It has hold of you. Turn with it!', 'It is gone. You can look now.'];
    G.say(pick(Math.random() < .33 ? honest : Math.random() < .5 ? copy : known ? ['Player 2 has joined.', '2 of 2 players alive.', 'Autosave paused: enemy nearby.', 'Stealth: you have been seen.', 'Your flashlight is lighting two shadows.', 'It is standing where you stood 4 seconds ago.', 'Achievement unlocked: Not Alone.', 'It stopped following you.'] : ['Checkpoint missed. Go back 10 metres.', 'You are going the wrong way.', 'Objective updated: look behind you.', 'You survived. Turn around to leave the forest.', 'Checkpoint missed. Progress will not be saved.', 'You dropped your flashlight battery.']), 6); yield 7; } },
  { id: 'torch', what: 'the dark', cat: 'dark', min: 60, w: 1, *run(c) { G.flick = 1; yield 1.1; G.flick = 0; G.torch = 0; c.play('snap', { ui: true, vol: .5, rate: 1.6 }); yield rnd(3, 5); c.play('rustle1', { pos: behind(2, .6), vol: 3 }); yield 2.2; const m = c.mon(pick(['pale', 'smiler'])), jump = Math.random() < .6; if (jump) { G.face(m.kind, .4, 'scream2'); } G.torch = 1; yield 1; }, end() { G.torch = 1; G.flick = 0; } },
  { id: 'stand', what: 'the thing on the path', cat: 'front', min: 45, w: 1.4, *run(c) {
    const m = c.mon(pick(['pale', 'woman', 'smiler', 'stag'])), D = G.d + 21; m.g.position.copy(World.at(D)); let mode = 'idle'; c.on(dt => { m.anim(dt, mode); c.look(m); });
    let n = 0; yield () => (n += G.dt) > 26 || D - G.d < 6.5; G.flick = 1; c.play('hb', { ui: true, vol: 1 }); yield () => (n += G.dt) > 30 || D - G.d < 3; G.flick = 0;
    if (Math.random() < .5) { G.torch = 0; yield .45; m.g.visible = false; G.torch = 1; yield 1.3; c.play('breath', { pos: behind(.45, .2), vol: 2.6 }); yield 4; }
    else { mode = 'reach'; G.face(m.kind, .55, 'scream1'); m.g.visible = false; yield 1.5; } }, end() { G.torch = 1; G.flick = 0; } },
  { id: 'charge', what: 'the thing that charged you', cat: 'front', min: 80, w: 1.4, *run(c) {
    const m = c.mon(pick(['pale', 'woman', 'stag'])); let D = G.d + 27, hit = false; m.g.position.copy(World.at(D)); c.on(dt => { m.anim(dt, 'run'); c.look(m); });
    c.play('scream3', { pos: () => m.g.position.clone().add(V3(0, 2, 0)), vol: 5, ref: 5 }); let n = 0;
    c.on(dt => { if (hit) return; D -= 11.5 * dt; m.g.position.copy(World.at(D, (G.lat || 0) * Math.max(0, 1 - (D - G.d) / 12))); if ((n -= dt) < 0) { n = .14; c.play('step' + (Math.random() * 4 | 0), { pos: m.g.position.clone(), vol: 4, rate: .7 }); } if (D - G.d < 1.5) { hit = true; m.g.visible = false; G.face(m.kind, .3, 'scream1'); G.knock(pick([-1, 1]) * 40); } });
    yield () => hit; yield .7; c.play('rustle0', { pos: behind(3, 0), vol: 3 }); yield 1.6; } },
  { id: 'peek', what: 'the thing behind the tree', cat: 'front', min: 30, w: 1.2, *run(c) {
    const side = pick([-1, 1]), T = World.nearTree(G.d + 13, side); if (!T) { c.play('snap', { pos: World.at(G.d + 6, side * 3), vol: 4 }); yield 1; return; }
    const m = c.mon(pick(['pale', 'smiler'])), D = T[3], L = T[4]; let k = 0, go = 0; const base = World.at(D + .5, L); c.on(dt => { m.anim(dt, 'idle'); c.look(m); k += (go - k) * Math.min(1, dt * (go > 1 ? 14 : 1.6)); m.g.position.copy(base).lerp(World.at(D - .2, L - side * 1.3), Math.min(k, 1)); m.g.rotation.z = side * .16 * (1 - Math.min(k, 1)); });
    go = .55; let n = 0; yield () => (n += G.dt) > 14 || D - G.d < 3.4; if (Math.random() < .55) { go = 1.6; c.play('sting', { ui: true, vol: 1 }); c.play('scream2', { pos: m.g.position.clone().add(V3(0, 2, 0)), vol: 5 }); G.shake = .07; G.pop(.12); yield .55; m.g.visible = false; } else { go = 0; yield .8; m.g.visible = false; } yield 1; } },
  { id: 'drop', what: 'the thing from above', cat: 'front', min: 110, w: 1.2, *run(c) {
    const m = c.mon(pick(['woman', 'pale'])), D = G.d + rnd(8, 11); let y = 9, on = false; c.on(dt => { m.anim(dt, 'reach'); c.look(m); if (on) y += (0 - y) * Math.min(1, dt * 15); const p = World.at(D, .15); m.g.position.set(p.x, p.y + 3.95 + y, p.z); m.g.rotation.z = Math.PI + Math.sin(G.t * 1.4) * .06; }); m.g.visible = false;
    let n = 0; yield () => (n += G.dt) > 9 || D - G.d < 3.4; m.g.visible = true; on = true; y = 5; c.play('snap', { pos: World.at(D).add(V3(0, 5, 0)), vol: 5 }); yield .16; c.play('sting', { ui: true, vol: 1.1 }); c.play('scream2', { ui: true, vol: .8 }); G.shake = .08; G.pop(.1); yield 1.1; G.torch = 0; yield .4; m.g.visible = false; G.torch = 1; yield 1; }, end() { G.torch = 1; } },
  { id: 'face', what: 'a jumpscare', cat: 'front', min: 25, w: 1.4, *run(c) { yield rnd(.5, 4); G.face(pick(['pale', 'woman', 'smiler', 'stag']), .45, pick(['scream1', 'scream2'])); yield 1.4; } },
  { id: 'eyes', what: 'the eyes in the trees', cat: 'front', min: 70, w: .9, *run(c) {
    const E = []; for (let i = 0; i < 22; i++) { const s = pick([-1, 1]), p = World.at(G.d + rnd(7, 26), s * rnd(3.2, 9)); p.y += rnd(.6, 2.6); for (const o of [-.055, .055]) { const g = World.glow(0xffe2a0, .13); g.position.copy(p); g.position.x += o; g.userData.t = rnd(0, 2.5); E.push(g); } E[E.length - 1].userData.t = E[E.length - 2].userData.t; }
    let t = 0, off = false; c.on(dt => { t += dt; E.forEach((g, i) => g.material.opacity = off || t < g.userData.t || Math.sin(t * .9 + (i >> 1)) > .985 ? 0 : 1); }); c.bye(() => E.forEach(g => { scene.remove(g); g.material.dispose(); }));
    yield 6.5; c.play('w1', { pos: behind(.5, .3), vol: 2.5 }); yield 1.2; off = true; yield 1; } },
  { id: 'shadow', what: 'the second shadow', cat: 'front', min: 140, w: .9, *run(c) {
    const S = World.shadows; let k = 0, go = 1; c.on(dt => { k += (go - k) * Math.min(1, dt * 1.5); S.g.visible = true; S.a.opacity = .8 * k; S.b.opacity = .85 * Math.max(0, k * 1.6 - .6); S.place(2.2 - k * 1.2); World.heads.position.copy(behind(9, 0, 2.6)()); World.heads.target.position.copy(World.at(G.d + 8)); World.heads.intensity = 220 * k; }); yield 6; c.play('breath', { pos: behind(.6, .3), vol: 2 }); yield 3; go = 0; yield 1; },
    end() { World.shadows.g.visible = false; World.heads.intensity = 0; } },
  { id: 'pull', what: 'the hands that pulled you', cat: 'pull', min: 130, w: 1.3, *run(c) {
    const s = pick([-1, 1]); c.play('w4', { pos: behind(.4, s * .4), vol: 3, wet: .02 }); yield 1.3; c.play('thud', { ui: true, vol: .7, rate: 1.5 }); if (!G.seen.pull) { G.say('It has hold of you. Look forward!', 2.6); G.seen.pull = 1; } let k = 0; const r = (G.d > 500 ? 88 : 72) ; c.on(dt => { k += dt; if (k < 2.3) { G.yaw -= s * r * Math.PI / 180 * dt; G.shake = Math.max(G.shake, .012); } }); yield 2.3; c.play('roar', { pos: behind(2, s), vol: 2.5, rate: 1.3 }); yield 2; } },
  // ---- lies and reflexes: things a player answers before thinking
  { id: 'hand', what: 'the hand on your shoulder', cat: 'touch', min: 30, w: 2, *run(c) {
    const s = pick([-1, 1]), H = G.hands[s]; for (let i = 0; i < 2; i++) { c.play('pat', { pos: behind(.25, s * .3, 1.4), vol: 2.4, wet: 0 }); G.tap(s, .035); yield .42; }
    yield rnd(.6, 1.3); let k = 0, go = 1, t = 0; H.g.visible = true; c.play('pat', { pos: behind(.2, s * .3, 1.4), vol: 3, wet: 0, rate: .7 }); G.tap(s, .06);
    c.on(dt => { t += dt; k += (go - k) * Math.min(1, dt * 1.7); const r = Math.max(0, -s * G.rel), hw = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), a = hw * (1.34 - .52 * k) + Math.min(hw * .22, r * .3); H.g.position.set(Math.sin(a) * .62 * s, -.25 + .012 * Math.sin(t * 1.7) - (1 - k) * .1, -Math.cos(a) * .62); H.g.rotation.set(.16, s * .5, s * -.12); H.curl(k, t); G.handLight = s * k; });
    yield 3.6; c.play('t6', { pos: behind(.35, s * .35), vol: 3, wet: .02 }); G.tap(s, .03); yield 1.9; c.play('pat', { pos: behind(.2, s * .3, 1.4), vol: 3.4, wet: 0, rate: .55 }); G.tap(s, .07); G.knock(-s * 28, 1.6); yield 1.8;
    if (G.d > 250 && Math.random() < .5) { const o = G.hands[-s]; let q = 0; o.g.visible = true; c.play('pat', { pos: behind(.2, -s * .3, 1.4), vol: 3, wet: 0, rate: .7 }); G.tap(-s, .06); c.on(dt => { q += (go - q) * Math.min(1, dt * 2); const hw = Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect), a = hw * (1.34 - .52 * q); o.g.position.set(-Math.sin(a) * .62 * s, -.25 - (1 - q) * .1, -Math.cos(a) * .62); o.g.rotation.set(.16, -s * .5, s * .12); o.curl(q, t + 2); }); yield 3.2; }
    go = 0; yield 1.4; }, end() { for (const s of [-1, 1]) G.hands[s].g.visible = false; G.handLight = 0; } },
  { id: 'hit', what: 'a hit that never landed', cat: 'lie', min: 50, w: 1.6, *run(c) { let a = 0; c.on(dt => { a = Math.max(0, a - dt * .55); $('hitm').style.opacity = Math.min(1, a * 1.4); $('hurt').style.opacity = a * .8; $('hitm').style.transform = `rotate(${180 + G.rel * 57.3}deg)`; }); const n = 1 + (Math.random() * 3 | 0); for (let i = 0; i < n; i++) { a = 1; c.play('hit', { pos: behind(.6, 0, 1.3), vol: 3.4, wet: .1 }); G.shake = .07; yield rnd(.7, 1.5); } yield 2; }, end() { $('hitm').style.opacity = $('hurt').style.opacity = 0; } },
  { id: 'way', what: 'a fake exit marker', cat: 'lie', min: 90, w: 1.6, *run(c) { const D = G.d - 4, w = $('way'), n = pick(['Exit', 'Checkpoint', 'Flashlight battery', 'Objective']); w.style.opacity = 1; c.on(() => { w.firstChild.textContent = `${n}, ${Math.max(3, G.d - D | 0)} m`; w.style.left = 50 - Math.max(-46, Math.min(46, G.rel * 57.3 * -.55)) + '%'; }); yield 9; }, end() { $('way').style.opacity = 0; } },
  { id: 'battery', what: 'the dying flashlight', cat: 'lie', min: 120, w: 1.3, *run(c) { let b = 9; const e = $('bat'); e.style.opacity = 1; c.on(dt => { b = Math.max(0, b - dt * 1.05); e.textContent = `Flashlight ${Math.ceil(b)}%`; }); yield 2.4; G.say('Spare battery on the path, 2 metres behind you.', 4); G.flick = 1; yield 1; G.flick = 0; yield 2.6; G.flick = 1; yield () => b <= 0; G.flick = 0; G.torch = 0; yield 1.6; c.play('hey1', { pos: behind(1, .5), vol: 3.4, wet: .02 }); yield 2.4; G.torch = 1; yield .6; }, end() { G.torch = 1; G.flick = 0; $('bat').style.opacity = 0; } },
  { id: 'subs', what: 'the captions', cat: 'lie', min: 70, w: 1.5, *run(c) { const L = pick([['Footsteps, close behind.', 'The footsteps stop.', 'It is waving at you.'], ['Breathing, left ear.', 'The breathing stops.', 'It says your name.'], ['Nothing is behind you.', 'Nothing is behind you.', 'Something is behind you.'], ['A door opens behind you.', 'A familiar voice.', 'She is crying because you will not look.']]); for (const x of L) { G.say(x, 2.7); yield 3.5; } } },
  { id: 'fakeover', what: 'the fake game over', cat: 'lie', min: 260, w: 1.1, *run(c) { c.play('sting', { ui: true, vol: .9 }); Snd.duck(.05, .05); $('fake').style.display = 'flex'; yield 2.6; $('fake').style.display = 'none'; Snd.duck(1, .05); G.pop(.08); yield 1.5; }, end() { $('fake').style.display = 'none'; Snd.duck(1, .1); } },
  { id: 'passer', what: 'the person you walked past', cat: 'front', min: 60, w: 1.7, *run(c) {
    const H = G.walker, D = G.d + 15, s = pick([-1, 1]); H.g.visible = true; H.walk(0); H.g.position.copy(World.at(D, s * 1.25)); const v = pick(['pass1', 'pass2', 'hey2']); let a = World.heading(D) - s * Math.PI / 2;
    c.on(dt => { const p = H.g.position, w = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); let e = w - a; e = Math.atan2(Math.sin(e), Math.cos(e)); if (D - G.d < 7) a += e * Math.min(1, dt * 1.6); H.g.rotation.y = a; e = Math.atan2(Math.sin(w - a), Math.cos(w - a)); H.head.rotation.y = Math.max(-1.5, Math.min(1.5, e)); });
    let n = 0; yield () => (n += G.dt) > 20 || D - G.d < .5; if (D - G.d < 1) G.knock(-s * 18, 2.2); c.play(v, { pos: () => H.g.position.clone().add(V3(0, 1.6, 0)), vol: 3.2, wet: .05 }); yield 2.6; c.play('step1', { pos: behind(2, s, .2), vol: 2.4 }); yield .5; c.play('step2', { pos: behind(1.3, s * .7, .2), vol: 2.8 }); yield 2; }, end() { G.walker.g.visible = false; G.walker.head.rotation.y = 0; } },
  { id: 'runner', what: 'the thing that ran past you', cat: 'front', min: 100, w: 1.5, *run(c) {
    const m = c.mon(pick(['woman', 'smiler'])), s = pick([-1, 1]); let D = G.d + 24, n = 0, done = false; c.on(dt => { if (done) return; D -= 8.5 * dt; m.anim(dt, 'run'); const p = World.at(D, G.lat + s * 1.15); m.g.position.copy(p); m.g.rotation.y = World.heading(D); if ((n -= dt) < 0) { n = .16; c.play('step' + (Math.random() * 4 | 0), { pos: p, vol: 3.4, rate: .85 }); } if (Math.abs(D - G.d) < 1.2 && !m.tug) { m.tug = 1; G.knock(-s * 26); } if (D < G.d - 5) { done = true; m.tug = 0; m.g.visible = false; } });
    yield () => done; yield .7; c.play(pick(['hey1', 'w2']), { pos: behind(2, s * .5), vol: 3.4, wet: .05 }); yield 2; } },
  { id: 'box', what: 'the music box', cat: 'drift', min: 130, w: 1.4, *run(c) {
    const s = pick([-1, 1]); let t = 0; const pos = () => { const a = World.heading(G.d) - s * Math.min(1, t / 10) * 3.05, r = 2.4; return V3(G.pos.x - Math.sin(a) * r, G.pos.y + 1.4, G.pos.z - Math.cos(a) * r); }; const b = c.play('box', { pos, vol: 2.2, wet: .15 });
    c.on(dt => { t += dt; if (t > 1.5 && t < 11) G.yaw -= s * .13 * dt; }); yield 11.5; b.stop(.02); yield .9; c.play('creak', { pos: behind(1.2, 0), vol: 3 }); yield 2.2; } },
  { id: 'knock', what: 'a knock that sounded real', cat: 'room', min: 80, w: 1.5, *run(c) { c.play('knock', { pos: behind(2.4, pick([-1.2, 1.2])), vol: 3.2, wet: 0 }); yield rnd(2.4, 3.6); if (Math.random() < .6) { c.play('creak', { pos: behind(2.4, 1), vol: 2.8, wet: 0 }); yield 2.4; } c.play(pick(['hey1', 'hey2']), { pos: behind(1.4, .8), vol: 3.2, wet: 0 }); yield 2; } },
  { id: 'follow', what: '', cat: 'follow', min: 60, w: 1.5, *run() {} }, // replaced by the hunt in mirror.js
  { id: 'tv', what: 'what you saw on the TV', cat: 'screen', min: 120, w: 2.2, *run(c) {
    const T = G.tv, D = G.d + 21, L = pick([-1, 1]) * .95; T.g.visible = true; T.g.position.copy(World.at(D, L)); c.on(() => { T.g.rotation.y = Math.atan2(camera.position.x - T.g.position.x, camera.position.z - T.g.position.z); World.blue.position.copy(T.g.position).add(V3(Math.sin(T.g.rotation.y) * .8, 1.3, Math.cos(T.g.rotation.y) * .8)); World.blue.intensity = .7 + Math.random() * .4; }); T.mon = null; T.noise = .1; T.gap = 9;
    const h = c.play('static', { pos: () => T.g.position.clone().add(V3(0, 1.1, 0)), vol: .8, loop: true }), burst = function* () { T.noise = 1; h.vol(2.6, .02); yield .28; T.noise = .1; h.vol(.8, .05); };
    let n = 0; const near = m => () => (n += G.dt) > 45 || D - G.d < m; yield near(11); yield* burst(); T.mon = mons[pick(['pale', 'smiler', 'stag'])]; T.gap = 3.6; yield near(8); yield* burst(); T.gap = 2.3; yield near(5.4); yield* burst(); T.gap = 1.35; T.mon.anim(0, 'reach'); yield near(3); yield* burst(); T.gap = .75; c.play('breath', { pos: behind(.4, .2), vol: 2.8, wet: .02 }); yield () => (n += G.dt) > 50 || D - G.d < .4; T.noise = 1; h.stop(.05); yield 1.4; },
    end() { G.tv.g.visible = false; G.tv.mon = null; World.blue.intensity = 0; } },
];

// The first thing you see: someone else on the path, who turns around.
function* walkerScene(c) {
  const H = G.walker; H.g.visible = true; let D = G.d + 10, spin = 0, t = 0, gone = false; c.bye(() => { H.g.visible = false; });
  c.on(dt => { if (gone) return; const go = spin ? 0 : Math.max(0, Math.min(1, (9.5 - (D - G.d)) / 2)); D += go * 2.7 * dt; t += go * dt * 7; H.walk(t); H.g.position.copy(World.at(D)); H.g.rotation.y = World.heading(D) + Math.PI * (1 - Math.min(1, spin)); });
  yield () => G.d > 20; c.play('snap', { pos: behind(5, 1), vol: 2.6 }); yield 1.1; c.play('rustle1', { pos: behind(5, 1), vol: 2.4 }); yield 1.2;
  let s = 0; c.on(dt => { if (s) spin = Math.min(1, spin + dt * 1.5); }); s = 1; yield 1.15;
  const m = c.mon('pale'); m.g.position.copy(World.at(D + 1.1)); m.anim(0, 'reach'); c.on(dt => { m.anim(dt, 'reach'); c.look(m); }); c.play('scream1', { pos: H.g.position.clone().add(V3(0, 2, 0)), vol: 6, ref: 5 }); G.shake = .05; yield .38;
  G.torch = 0; gone = true; H.g.visible = false; m.g.visible = false; c.play('thud', { pos: World.at(D), vol: 3 }); yield 1.5; G.torch = 1; G.flick = 1; yield .6; G.flick = 0; yield 1.5;
}

// The real police, ahead of you at the end of the walk.
function* policeScene(c) {
  const P = G.police, E = G.goal; P.place(E); c.bye(P.hide); let rage = false, glare = 0; c.on(dt => { P.tick(dt, rage); });
  yield () => G.d > E - 52; c.play('real1', { pos: P.mouth, vol: 9, ref: 6 }); yield () => G.d > E - 43;
  P.aim(1); yield .5; c.play('real2', { pos: P.mouth, vol: 9, ref: 6 }); c.play('scream3', { pos: behind(4, 0, 2.4), vol: 6 }); yield .7; rage = true;
  for (let i = 0; i < 26; i++) { P.shoot(); if (i === 9) c.play('roar', { pos: behind(3, 0, 2.4), vol: 7 }); if (i === 19) c.play('scream3', { pos: behind(3, 0, 2), vol: 6, rate: .75 }); yield rnd(.07, .24); }
  rage = false; yield .5; c.play('thud', { pos: behind(3, 0, .5), vol: 9 }); G.shake = .09; yield 2.6; P.aim(0); c.play('real3', { pos: P.mouth, vol: 8, ref: 6 });
  yield () => G.d > E - 25; c.play('real4', { pos: P.mouth, vol: 6, ref: 6 }); yield () => G.d > E - 16; c.play('real5', { pos: P.mouth, vol: 5, ref: 6 }); yield 3;
  yield () => G.d > E - 10; c.play('rustle2', { pos: behind(3, 0, .4), vol: 4 }); c.play('real6', { pos: P.mouth, vol: 4, ref: 6 }); P.aim(1); yield 1.2; c.play('breath', { pos: behind(.5, .2), vol: 3 }); yield () => G.d > E - 2.6; G.win();
}

// It noticed. how: 'look' (you almost turned), 'stop' (you froze), 'flinch' (you jerked)
function* noticed(c, how, info) {
  yield rnd(.5, 1.2); G.torchDip = 1; c.play(how === 'look' ? 't1' : how === 'stop' ? 't2' : 't3', { pos: behind(.4, pick([-.35, .35])), vol: 3.2, wet: .02 }); yield 2; G.torchDip = 0;
  if (Math.random() < .45) { c.play('t4', { pos: behind(.35, pick([-.3, .3])), vol: 3, wet: .02 }); yield 1.9; }
}

// ---- things out in the trees. They run alongside the scares and need no reaction.
const Woods = [
  { id: 'watch', wood: 1, min: 25, what: 'the thing in the trees', *run(c) { const m = c.wood(pick(['stag', 'pale', 'smiler', 'woman'])), s = pick([-1, 1]), D = G.d + rnd(15, 21); let L = s * rnd(2.7, 4.4), mode = 'idle', n = 0; c.on(dt => { if (mode === 'run') L += s * 7 * dt; m.g.position.copy(World.at(D, L)); m.anim(dt, mode); c.look(m); if (mode === 'run') m.g.rotation.y = World.heading(D) + s * Math.PI / 2; });
    yield () => (n += G.dt) > 22 || D - G.d < 6; if (Math.random() < .6) { mode = 'run'; c.play('rustle1', { pos: World.at(D, L), vol: 4 }); c.play('snap', { pos: World.at(D, L), vol: 4 }); yield 1.7; } else { G.flick = 1; yield .5; G.flick = 0; m.g.visible = false; } } },
  { id: 'cross', wood: 1, min: 40, what: 'the thing on all fours', *run(c) { const m = c.wood(pick(['pale', 'smiler', 'woman'])), s = pick([-1, 1]), D = G.d + rnd(9, 14); let L = -s * 13, n = 0; c.on(dt => { L += s * 10.5 * dt; m.g.position.copy(World.at(D, L)); m.anim(dt, 'crawl'); m.g.rotation.y = World.heading(D) + s * Math.PI / 2; if ((n -= dt) < 0) { n = .09; c.play('step' + (Math.random() * 4 | 0), { pos: m.g.position.clone(), vol: 3, rate: 1.1 }); } }); c.play('rustle0', { pos: World.at(D, -s * 9), vol: 4 }); yield () => L * s > 14; c.play('click', { pos: World.at(D, s * 9), vol: 4 }); yield 1.5; } },
  { id: 'climb', wood: 1, min: 55, what: 'the thing on the tree', *run(c) { const T = World.nearTree(G.d + 15, pick([-1, 1])); if (!T) return; const m = c.wood(pick(['pale', 'smiler'])), D = T[3], p = World.at(D, T[4]), h = World.heading(D); let y = 2.4, go = 0, n = 0; c.on(dt => { y += go * dt; m.anim(dt, 'cling'); m.g.position.set(p.x + Math.sin(h) * .55, p.y + y, p.z + Math.cos(h) * .55); m.g.rotation.y = h + Math.PI; m.head.rotation.y = 2.9; }); c.play('click', { pos: () => m.g.position.clone().add(V3(0, 2, 0)), vol: 5 }); yield () => (n += G.dt) > 20 || D - G.d < 6.5; go = 9; c.play('snap', { pos: p.clone().add(V3(0, 5, 0)), vol: 5 }); c.play('rustle2', { pos: p.clone().add(V3(0, 8, 0)), vol: 4 }); yield 1.4; } },
  { id: 'giant', wood: 1, min: 150, what: 'the tall one', *run(c) { const m = c.wood(pick(['stag', 'pale'])), s = pick([-1, 1]); m.g.scale.setScalar(3.3); const D = G.d + 27; let L = s * 6.2, mode = 'idle', n = 0, st = 0; c.on(dt => { if (mode === 'walk') { L -= s * 2.6 * dt; if ((st -= dt) < 0) { st = 1.05; c.play('thud', { pos: World.at(D, L), vol: 7, ref: 6 }); G.shake = Math.max(G.shake, .035); } } m.g.position.copy(World.at(D, L)); m.anim(dt * .45, mode); if (mode === 'idle') c.look(m); else { m.g.rotation.y = World.heading(D) - s * Math.PI / 2; m.head.rotation.y = s * 1.2; } }); yield () => (n += G.dt) > 16 || D - G.d < 18; mode = 'walk'; c.play('snap', { pos: World.at(D, L).add(V3(0, 6, 0)), vol: 8, rate: .5 }); yield () => L * s < -13; } },
  { id: 'crowd', wood: 1, min: 220, what: 'all of them', *run(c) { const S = crowd.map((m, i) => ({ m, s: i % 2 ? 1 : -1, D: G.d + 12 + i * 2.1, l: rnd(5, 8) })); c.bye(() => { S.forEach(q => q.m.g.visible = false); G.torch = 1; World.beam.intensity = 0; }); c.on(dt => S.forEach(q => { q.m.g.position.copy(World.at(q.D, q.s * q.l)); q.m.anim(dt, 'idle'); c.look(q.m); })); c.on(() => c.moon(World.at(G.d + 13), 1.5, G.torch * 1.3)); S.forEach(q => q.m.g.visible = true); yield 3; for (let i = 0; i < 3; i++) { G.torch = 0; c.play('click', { pos: World.at(G.d + 8, 3), vol: 4 }); yield .45; S.forEach(q => { q.l = Math.max(1.9, q.l * .62); q.D = Math.max(G.d + 5, q.D - 1.5); }); G.torch = 1; yield 1.7; } G.torch = 0; S.forEach(q => q.m.g.visible = false); yield 1; G.torch = 1; c.play('w3', { pos: behind(.5, .3), vol: 3 }); yield 1; } },
  { id: 'along', wood: 1, min: 80, what: 'the one keeping pace', *run(c) { const m = c.wood(pick(['stag', 'smiler'])), s = pick([-1, 1]); let off = 11, t = 0, st = 0; c.on(dt => { t += dt; off -= dt * (t < 7 ? .45 : 2.4); m.g.position.copy(World.at(G.d + off, s * 5.2)); m.anim(dt, G.moving ? 'walk' : 'idle'); m.g.rotation.y = World.heading(G.d + off) + Math.PI; m.head.rotation.y = s * 1.2; if (G.moving && (st -= dt) < 0) { st = .62; c.play('step' + (Math.random() * 4 | 0), { pos: m.g.position.clone(), vol: 1.8, rate: .75 }); } }); yield () => off < -4; m.g.visible = false; yield .6; c.play('snap', { pos: behind(3, s), vol: 3.4 }); yield 1; } },
];

// A child falls in behind you and keeps talking.
function* kidScene(c) {
  let on = true, st = 0; const p = () => behind(1.9, .6, .9)(); c.on(dt => { if (on && G.moving && (st -= dt) < 0) { st = .38; c.play('step' + (Math.random() * 4 | 0), { pos: behind(1.9, .6, .2), vol: .9, rate: 1.35 }); } });
  const say = (n, v = 3.4) => c.play(n, { pos: p, vol: v, wet: .1 }), walk = m => { const d = G.d + m; return () => G.d > d; };
  say('c1'); yield walk(28); say('c2'); yield walk(34); say('c6'); yield walk(30); say('c3'); yield walk(14); say('c4'); yield walk(9); on = false; c.play('step2', { pos: behind(2, .6, .2), vol: 2 }); yield 3.5; c.play('c5', { pos: behind(9, 1, .9), vol: 5 }); yield 2;
}
