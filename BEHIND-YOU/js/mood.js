// Atmosphere: stages of the walk, weather, the soundscape, and how tension rises and falls.
const Mood = (() => {
  //        d    fog   colour    hemi moon torch rain crickets drone
  const S = [[0,   .046, 0x0a1115, .62, .55, 1,   0, 1,   .22],   // quiet woods
             [160, .05,  0x0a1115, .55, .42, 1,   0, .8,  .34],
             [240, .112, 0x10191c, .6,  .14, .95, 0, .35, .5],    // the fog
             [370, .104, 0x0e1619, .55, .12, .92, 0, .2,  .58],
             [430, .06,  0x070b0e, .34, .16, .95, 1, 0,   .55],   // the storm
             [585, .062, 0x070b0e, .3,  .12, .92, 1, 0,   .66],
             [635, .075, 0x030506, .17, 0,   .62, 0, 0,   1],     // nothing left alive
             [735, .068, 0x030506, .15, 0,   .6,  0, 0,   1],
             [800, .046, 0x0a1115, .6,  .4,  .95, 0, 0,   .4]];
  const A = new THREE.Color(), B = new THREE.Color(), lerp = (a, b, k) => a + (b - a) * k;
  const M = { t: 0, hush: 0, tense: 0, torch: 1, hemi: .6, rain: 0, bolt: 0 }; let hushNow = 0, L = null, nextBolt = 0, ghosts = [], boltN = 0, amb = 6, creakAt = 9;
  function stage(d) { if (d > 820) d = 170 + (d - 820) % 590; let i = 0; while (i < S.length - 2 && d > S[i + 1][0]) i++; const a = S[i], b = S[i + 1], k = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))); A.setHex(a[2]).lerp(B.setHex(b[2]), k); return [1, 3, 4, 5, 6, 7, 8].map(j => lerp(a[j], b[j], k)); }

  // rain: short streaks in a box that follows the camera
  const N = 1100, rp = new Float32Array(N * 6), rs = Array.from({ length: N }, () => [Math.random() * 16 - 8, Math.random() * 9 - 3, Math.random() * 16 - 8, 11 + Math.random() * 5]), rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0x9fb4bd, transparent: true, opacity: 0, depthWrite: false })); rain.frustumCulled = false; rain.visible = false; scene.add(rain);
  // torchlight caught by the fog
  const haze = World.glow(0xd8dcd0, 3.4); haze.material.fog = false;

  function start() { if (L || !Snd.on) return; L = {}; for (const n of ['drone', 'strings', 'crickets', 'rain', 'me']) L[n] = Snd.loop(n); }
  const far = (m, a) => { const h = World.heading(G.d) + a; return V3(G.pos.x - Math.sin(h) * m, G.pos.y + 3, G.pos.z - Math.cos(h) * m); };

  function bolt(soft) {
    // for a tenth of a second you can see who else is out here
    const n = boltN++, free = !G.amb.some(a => a.info.id === 'crowd'); ghosts = [];
    if (free && n && Math.random() < .7) { const k = Math.min(6, 1 + n), near = Math.max(6, 17 - n * 2); for (let i = 0; i < k; i++) { const m = crowd[i], s = i % 2 ? 1 : -1, p = World.at(G.d + near + i * 2.4 + rnd(0, 2), s * (i < 3 ? rnd(.2, 1.7) : rnd(2, 4.2))); m.g.position.copy(p); m.anim(0, 'idle'); m.g.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z); ghosts.push(m); } }
    M.bolt = soft ? .5 : 1; M.boltT = 0; const wait = rnd(.5, 2.2) * 1000; setTimeout(() => G.mode === 'play' && Snd.play('thunder' + (wait < 1300 ? 1 : 0), { ui: true, vol: wait < 1300 ? .9 : .6 }), wait);
  }
  M.reset = () => { M.hush = M.tense = M.bolt = hushNow = boltN = 0; nextBolt = G.t + 5; amb = G.t + 14; creakAt = G.t + 8; ghosts.forEach(m => m.g.visible = false); ghosts = []; };
  M.update = dt => {
    start(); const play = G.mode === 'play', soft = $('soft').checked, [fog, hemi, moon, torch, wet, cr, dr] = stage(G.mode === 'menu' ? 60 : G.d), t = G.t;
    const threat = G.fol && G.fol.gap ? Math.max(0, 1 - G.fol.gap / 13) : 0, busy = G.active.length ? .6 : 0, want = play ? Math.max(M.hush * .75, busy, threat, dr * .3) : .1;
    M.tense += (want - M.tense) * Math.min(1, dt * (want > M.tense ? .7 : .22)); hushNow += (M.hush - hushNow) * Math.min(1, dt * 2.4);
    // light
    let f = 0; if (M.bolt) { M.boltT += dt; const b = M.boltT; f = (b < .09 ? 1 : b < .17 ? .12 : b < .34 ? .8 * (1 - (b - .17) / .17) : 0) * M.bolt; const see = b < .3; ghosts.forEach(m => m.g.visible = see && play); if (b > .36) { M.bolt = 0; ghosts.forEach(m => m.g.visible = false); ghosts = []; } }
    scene.fog.density = fog * (1 - f * .35); FOG.copy(A).lerp(B.setHex(0x74858f), f * .8); World.moon.intensity = moon + f * 2.2; World.moonGlow(moon / .55 * (1 - wet * .8)); M.hemi = hemi * (1 - hushNow * .22) + f * 1.6; M.torch = torch * (1 - hushNow * .12); scene.fog.color.copy(FOG);
    haze.position.copy(camera.localToWorld(V3(.1, -.25, -2.6))); haze.material.opacity = Math.max(0, fog - .055) * 1.7 * G.torchNow * (G.faceT > 0 ? 0 : 1);
    // storm
    M.rain += (wet - M.rain) * Math.min(1, dt); rain.visible = M.rain > .03; if (rain.visible) { rain.material.opacity = .26 * M.rain; const c = camera.position; for (let i = 0; i < N; i++) { const q = rs[i]; q[1] -= q[3] * dt; if (q[1] < -3) { q[1] += 9; q[0] = Math.random() * 16 - 8; q[2] = Math.random() * 16 - 8; } const o = i * 6; rp[o] = c.x + q[0]; rp[o + 1] = c.y + q[1]; rp[o + 2] = c.z + q[2]; rp[o + 3] = rp[o] + .03; rp[o + 4] = rp[o + 1] + .34; rp[o + 5] = rp[o + 2]; } rg.attributes.position.needsUpdate = true; }
    if (play && M.rain > .5 && t > nextBolt) { nextBolt = t + rnd(9, 17); bolt(soft); }
    // sound bed: insects stop when something is near. The drone and strings follow the tension.
    if (L) { const q = G.mode === 'pause' || G.mode === 'dead' ? 0 : 1, sil = G.mode === 'dying' ? 0 : q; L.crickets.vol(.2 * cr * (1 - hushNow) * sil * (busy ? .25 : 1), hushNow > .3 ? .12 : 1.6); L.rain.vol(.34 * M.rain * sil, .5); L.drone.vol((.12 + .5 * dr * .7 + M.tense * .32) * sil, .6); L.strings.vol(Math.max(0, M.tense - .42) * .34 * sil, .8); L.me.vol(play && !(G.hunt && G.hunt.near) ? .05 + M.tense * .34 : 0, G.hunt ? .15 : .6); L.me.rate(1 + M.tense * .4); Snd.wind(.5 * (1 - hushNow * .85) * (1 + M.rain * .5)); }
    if (!play) return;
    // small far-off things, only while it is calm
    if (t > amb && !G.active.length && !M.hush && !G.policeOn) { amb = t + rnd(16, 30); const n = pick(G.d > 600 ? ['call', 'metal', 'creak2'] : ['call', 'creak2', 'snap', 'metal', 'creak2']); Snd.play(n, { pos: far(rnd(18, 34), pick([-1, 1]) * rnd(.5, 1.9)), vol: n === 'call' ? 3 : 2.4, rate: rnd(.8, 1.05), wet: 1.1, ref: 5 }); }
    if (t > creakAt) { creakAt = t + rnd(9, 20); Snd.play('creak2', { pos: far(rnd(5, 11), rnd(-1.6, 1.6)), vol: .7, rate: rnd(.7, 1.2), wet: .6 }); }
  };
  return M;
})();

// ---- things that come back, a little closer each time
function* whistlerScene(c) { for (const [d, m, side, v] of [[78, 34, 5, 4.5], [205, 20, -3, 4], [400, 11, 2, 4], [648, 2.2, -.5, 2.2]]) { yield () => G.d > d && !G.active.length; c.play('whistle', { pos: behind(m, side), vol: v, ref: 4, wet: m > 5 ? 1.1 : .1 }); yield 12; } }

const chairs = (() => {
  const mk = () => { const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x2b1f15, roughness: .95 }), B = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); }; B(.46, .045, .44, 0, .47, 0); for (const x of [-.2, .2]) { B(.042, .47, .042, x, .235, .19); B(.042, 1.05, .042, x, .525, -.2); } for (const y of [.68, .83, .98]) B(.4, .07, .022, 0, y, -.2); B(.4, .03, .03, 0, .2, .19); g.visible = false; scene.add(g); return g; };
  return { chair: mk(), woman: null, smiler: null };
})();
// The same chair, again and again, beside the path
function* chairScene(c) {
  const C = chairs.chair; c.bye(() => { C.visible = false; for (const k of ['woman', 'smiler']) if (chairs[k]) chairs[k].g.visible = false; });
  const set = (D, L, face) => { C.visible = true; C.position.copy(World.at(D, L)); C.rotation.set(0, World.heading(D) + face, 0); };
  yield () => G.d > 84; let D = G.d + 26; set(D, 1.75, -.5); yield () => G.d > D + 3; C.visible = false;                       // empty, facing you
  yield () => G.d > 228; D = G.d + 15; const w = chairs.woman; set(D, -1.7, Math.PI); w.g.visible = true; w.g.position.copy(C.position); w.g.rotation.y = C.rotation.y; let n = 0; c.on(dt => { if (!w.g.visible) return; w.anim(dt, 'sit'); c.moon(w.g.position, 1, .55); if (D - G.d < 6) { n = Math.min(1, n + dt * .22); w.head.rotation.y = -n * 2.7; } });
  c.play('w5', { pos: C.position.clone().add(V3(0, 1.2, 0)), vol: 1.4 }); yield () => G.d > D + 1; w.g.visible = false; World.beam.intensity = 0; C.visible = false; w.head.rotation.y = 0;   // someone in it, back turned
  yield () => G.d > 372; D = G.d + 14; set(D, 1.6, .4); C.rotation.z = 1.5; C.position.y += .2; yield () => G.d > D + 1.5; C.visible = false; yield .5; c.play('creak2', { pos: behind(2.4, 1.2, .5), vol: 4, rate: 1.2 });            // knocked over
  yield () => G.d > 545; D = G.d + 17; const s = chairs.smiler; set(D, -1.7, .35); s.g.visible = true; s.g.position.copy(C.position); s.g.rotation.y = C.rotation.y; c.on(dt => { if (s.g.visible) { s.anim(dt, 'sit'); c.moon(s.g.position, 1, .8); const e = Math.atan2(camera.position.x - s.g.position.x, camera.position.z - s.g.position.z) - s.g.rotation.y; s.head.rotation.y = Math.max(-2.6, Math.min(2.6, Math.atan2(Math.sin(e), Math.cos(e)))); } }); yield () => G.d > D + 1; s.g.visible = false; World.beam.intensity = 0; C.visible = false;   // waiting for you
  yield () => G.d > 668; D = G.d + 11; set(D, 0, 0); yield () => D - G.d < 1.4; C.visible = false; G.torch = 0; c.play('boom', { ui: true, vol: 1 }); yield 1.3; G.torch = 1; c.play('w3', { pos: behind(.4, .3), vol: 3, wet: .02 });  // in your way
}

// When each thing may first appear. Early on you mostly hear it; you see it properly later.
{ const at = { rustle: 20, snap: 20, steps: 45, sprint: 150, breath: 95, whisper: 85, kid: 170, friend: 110, phone: 190, stomp: 300, silence: 210, cops: 330, glitch: 130, torch: 120, stand: 105, charge: 215, peek: 70, drop: 260, face: 160, eyes: 60, shadow: 250, pull: 180, hand: 75, hit: 140, way: 170, battery: 280, subs: 150, fakeover: 440, passer: 120, runner: 235, box: 200, knock: 130, tv: 185 };
  for (const s of Scares) if (at[s.id]) s.min = at[s.id]; const w = { watch: 65, cross: 145, climb: 115, along: 180, giant: 290, crowd: 640 }; for (const s of Woods) s.min = w[s.id]; for (const s of Scares) if (s.cat === 'lie') s.w *= .65; }
