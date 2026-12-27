// Everything that makes a crowded place feel alive, and the reasons to do the job well
const Party = { restaurant: { music: 'jazz', cloth: 0xc9473a, art: 0, lights: 1 }, wedding: { music: 'waltz', cloth: 0xf0d9e4, art: 1, lights: 1, flags: [0xf6f1e6, 0xe7b9c9, 0xd9c9ee] }, ball: { music: 'oompah', cloth: 0xc9743a, art: 2, lights: 1, flags: [0xe0b030, 0x2f7f86, 0xc9473a] } };
const inRoom = (p, n) => { const r = S.at(p.pos.x, p.pos.z); return !!r && r.n === n; };

function dressUp(P) {
  const C = Party[P.kind], k = new Kit(), R = P.rooms.find(r => r.n === 'dining').r, [x0, z0, x1, z1] = R, sides = [[0, x0, x1, z0, 1], [0, x0, x1, z1, -1], [1, z0, z1, x0, 1], [1, z0, z1, x1, -1]]; let n = 0;
  // put a box on a wall: a = along it, u = up, w/h/t = size, o = how far out from the wall
  for (const [ax, a0, a1, at, inn] of sides) {
    const ops = P.walls.filter(w => ax ? w[0] === w[2] && w[0] === at : w[1] === w[3] && w[1] === at).flatMap(w => w[4] || []), B = (w, h, t, c, a, u, o, q) => ax ? k.b(t, h, w, c, at + inn * o, u, a, q) : k.b(w, h, t, c, a, u, at + inn * o, q), at3 = (a, o) => ax ? [at + inn * o, a] : [a, at + inn * o];
    // rail and lower panelling
    const cut = [...ops.filter(o => o[2] !== 'win').map(o => [o[0] - o[1] / 2 - .12, o[0] + o[1] / 2 + .12]), [a1, a1]].sort((p, q) => p[0] - q[0]); let s = a0; for (const [p, q] of cut) { const e = Math.min(p, a1); if (e - s > .3) { B(e - s, .06, .05, 0xe9dcc0, (s + e) / 2, .95, .1); B(e - s, .8, .015, [0x7c2f27, 0xb29fc4, 0x25636a][C.art], (s + e) / 2, .52, .085); for (let a = s + .45; a < e - .2; a += .9) B(.03, .7, .03, 0xe9dcc0, a, .54, .09, { r: .005 }); } s = Math.max(s, q); }
    for (const [a, w, ty] of ops) if (ty === 'win') { for (const d of [-1, 1]) for (let i = 0; i < 5; i++) { const [px, pz] = at3(a + d * (w / 2 + .02 + i * .06), .14 + (i % 2) * .03); k.c(.036, .042, 1.75, C.cloth, px, 1.5, pz, { n: 9 }); } B(w + .8, .16, .12, C.cloth, a, 2.4, .14, { r: .04 }); B(w + .95, .03, .05, 0xc9a227, a, 2.5, .14); }
    for (let a = a0 + 1.25; a < a1 - .8; a += 1.55) { if (ops.some(o => Math.abs(o[0] - a) < o[1] / 2 + .85)) continue; const [gx, gz] = at3(a, .16);
      if (n++ % 2) { B(.09, .2, .03, 0xc9a227, a, 1.72, .09); k.s(.075, [1.9, 1.5, .85], gx, 1.86, gz, { s: [1, 1.25, 1] }); B(.03, .03, .12, 0xc9a227, a, 1.75, .13); continue; }
      if (C.art === 0 && n % 6 === 1) { for (const u of [1.35, 1.75]) { B(1.05, .03, .16, 0x5b3a26, a, u, .16); for (let i = 0; i < 7; i++) { const [px, pz] = at3(a - .42 + i * .14, .17), c = [0x3f7d4a, 0x7a2f3a, 0x2f5f4a, 0xb98a3a][(i + n) % 4]; k.c(.036, .036, .19, c, px, u + .11, pz).c(.013, .02, .1, c, px, u + .25, pz); } } continue; }
      B(.86, .62, .035, 0xb98a2f, a, 1.7, .095, { r: .015 }); const sk = [[0xf0c98a, 0x8a9fc0, 0xe0a0a0][C.art], [0x4f6f4a, 0x6a5a8a, 0x3f7f86][C.art]]; B(.74, .5, .04, sk[0], a, 1.7, .1); B(.74, .2, .045, sk[1], a, 1.55, .1); if (C.art === 2) { B(.4, .07, .05, 0xb06a3a, a - .08, 1.72, .102); B(.07, .22, .05, 0xb06a3a, a + .1, 1.64, .102); B(.12, .03, .05, 0xc9473a, a - .08, 1.8, .102); } else { const [px, pz] = at3(a + .17, .122); k.s(.055, 0xfff0c0, px, 1.82, pz, { s: ax ? [.1, 1, 1] : [1, 1, .1] }); B(.2, .13, .05, 0xf3ead8, a - .15, 1.68, .102); B(.24, .04, .052, 0xa8483a, a - .15, 1.76, .102); } }
  }
  // bulbs and flags across the ceiling
  const run = (ax, az, bx, bz, f) => { const L = Math.hypot(bx - ax, bz - az), m = Math.round(L / .42), a = -Math.atan2(bz - az, bx - ax); for (let i = 0; i <= m; i++) { const t = i / m, y = 2.52 - Math.sin(Math.PI * ((t * 3) % 1)) * .17, x = ax + (bx - ax) * t, z = az + (bz - az) * t; k.b(L / m, .008, .008, 0x2a2a30, x, y + .03, z, { ry: a, r: .001 }); if (f) k.geo(new THREE.ConeGeometry(.1, .2, 3), f[i % f.length], x, y - .08, z, { rx: PI, ry: a + PI / 2, s: [1, 1, .14] }); else k.s(.03, i % 2 ? [1.9, 1.4, .7] : [1.8, 1.55, 1], x, y - .01, z); } };
  run(x0 + .2, z0 + 1.5, x1 - .2, z1 - 1.2); if (C.flags) { run(x0 + .2, z1 - 1.6, x1 - .2, z0 + 1.8, C.flags); run(x0 + .2, (z0 + z1) / 2, x1 - .2, (z0 + z1) / 2, C.flags); }
  if (P.kind === 'wedding') { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) k.b(.6, .012, .6, (i + j) % 2 ? 0xf3ece0 : 0x4a3f5a, 4.1 + i * .6, .008, 7 + j * .6, { r: .001 }); for (const [x, z] of [[.7, 9.3], [17.3, 11], [10.8, 5.4], [7.2, 5.4]]) for (let i = 0; i < 5; i++) { const a = i * 1.3, y = 1.7 + (i % 3) * .2, px = x + Math.cos(a) * .17, pz = z + Math.sin(a) * .17; k.s(.13, C.flags[i % 3], px, y, pz, { s: [1, 1.2, 1] }).c(.002, .002, y - .2, 0xcfc6d4, (px + x) / 2, y / 2, (pz + z) / 2); } }
  S.g.add(k.mesh());
  // two couples who never stop dancing
  if (P.kind === 'wedding') for (const [x, z, a, b, h] of [[5.5, 7.9, 'holt', 'vetch', .25], [11.7, 8.55, 'pike', 'crane', .8]]) [a, b].forEach((id, i) => { const st = { x, z, ry: 0, act: 'dance', t: 1e9, room: 'dining' }, p = new Person({ id, hue: h + i * .3, voice: i ? 'f' : 'm', house: { nodes: P.nodes, stops: [st], phone: P.phone } }); p.left = 1e9; p.spin = [x, z, i * PI]; S.people.push(p); });
  // the detective has the night off
  if (P.det) { const D2 = S.det = new Person({ id: 'vale', voice: 'f', house: { nodes: P.nodes, stops: P.det.map(([x, z, ry, t]) => ({ x, z, ry, act: 'stand', t, room: 'x' })), phone: P.phone } }); D2.left = 6; S.people.push(D2); }
  S.doors.push({ tick: partyTick });
}

function partyTick(dt) {
  for (const p of S.people) if (p.spin && p.state === 'at') { const [x, z, o] = p.spin, a = G.t * .75 + o; p.pos.x = x + Math.cos(a) * .27; p.pos.z = z + Math.sin(a) * .27; p.ry = Math.atan2(-Math.cos(a), -Math.sin(a)); }
  // the room sounds like a room until something goes wrong
  const r = S.at(G.pos.x, G.pos.z), k = G.over || G.dark > G.t ? 0 : !r ? .16 : r.n === 'dining' ? 1 : .38, here = S.people.filter(p => p.alive && !p.gone && p.state !== 'flee').length / S.people.length; Snd.loop(Party[S.P.kind].music, G.panic ? 0 : .3 * k, G.panic || G.dark > G.t ? .06 : .5); Snd.loop('crowd', (G.panic ? 0 : .42) * here * (r ? r.n === 'dining' ? 1 : .32 : .12), G.panic ? .1 : .6);
  // she wants to know what you are fixing
  const D2 = S.det, Q = S.ask; if (G.ring && !G.ring.bad) G.busy = G.t;
  if (!D2 || !D2.alive || D2.state === 'flee' || G.panic) { S.ask = null; return; }
  const dx = G.pos.x - D2.pos.x, dz = G.pos.z - D2.pos.z, d = Math.hypot(dx, dz), back = r && /utility|office|dressing|kitchen/.test(r.n);
  if (Q) {
    const w = Math.atan2(dx, dz) - D2.ry; D2.ry += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 5); D2.look = 0; D2.q.visible = true; if ((G.busy || -99) > Q.t0 + .4) { S.ask = null; S.askAt = G.t + 40; D2.left = 3; D2.voiceline('d2_ok'); return; }
    if ((Q.left -= dt) < 0) { S.ask = null; S.askAt = G.t + 30; D2.left = 5; G.doubt = (G.doubt || 0) + 1; D2.voiceline('d2_no'); toast('She will remember that.'); }
    return;
  }
  if (back && d < 5 && G.t > (S.askAt || 0) && G.t - (G.busy || -99) > 5 && clear(D2.eye(), V(G.pos.x, 1.4, G.pos.z))) { S.ask = { left: 9, t0: G.t }; D2.path = []; D2.state = 'at'; D2.left = 14; D2.pose = 'stand'; D2.voiceline('d2_what'); toast('Look busy.', 4); }
}

// ---- the fourth valve
function pressureValve(P, x, z) {
  const rr = S.rooms.find(r => r.n === 'restroom'), T = { ready: false, done: false }; S.blast = T; const who = () => S.people.filter(p => p.alive && !p.gone && inRoom(p, 'restroom'));
  const k = new Kit(); k.c(.02, .02, .22, 0xc9a227, x, .98, z + .08).c(.075, .02, .09, 0xc9a227, x, .86, z + .15, { rx: 1.1 }); S.g.add(k.mesh());
  S.box(x, .9, z + .1, .3, .32, .24, { label: () => 'Listen to the pipe', use: () => { G.busy = G.t; const L = who(), me = L.includes(S.man) && S.man.state === 'at'; if (me) { Snd.play('hum', { vol: .9 }); toast(`Somebody is humming. ${S.T.name}. ${L.length > 1 ? 'And somebody else is in there too.' : 'All alone.'}`, 4.5); } else if (L.length) { Snd.play('water', { vol: .35 }).stop(1.6); toast('Somebody is in there. Not the right somebody.', 3.5); } else { Snd.play('gurgle', { vol: .3 }); toast('Dripping. Nobody in there.', 3); } } });
  S.box(x, 1.38, z + .14, .3, .4, .2, { label: () => T.done ? null : T.ready ? 'Release the pressure' : 'Build up the pressure', use: () => { G.busy = G.t; if (!T.ready) return ring('ratchet', 5, () => { T.ready = true; Snd.play('pressure', { vol: .7 }); toast('Every toilet in the building is holding its breath.', 4); });
    T.done = true; const m = S.man, hit = m.alive && inRoom(m, 'restroom'), gx = hit ? m.pos.x : (rr.x0 + rr.x1) / 2, gz = hit ? m.pos.z : 1.4; Snd.play('geyser', { pos: V(gx, 1, gz), vol: 3.4, ref: 3 }); G.shake = .09; G.look = { x: gx, z: gz, t: G.t + 7 }; geyser(gx, gz, hit && m);
    if (hit) { accident(m, 'geyser', V(gx, 0, gz)); S.closed.add('restroom'); toast('Everybody looks up. Then they go back to eating.', 5); } else { G.blast = true; toast('Nobody was in there. The ceiling is very clean now.', 5); } const p = S.people.find(q => q.alive && q !== S.man && q.v === 'm'); if (p) setTimeout(() => S && p.voiceline('gm_blast'), 1500); } });
}
function geyser(x, z, m) {
  const k = new Kit(); for (let i = 0; i < 9; i++) { const a = i * 2.4; k.c(.1, .16, 2.5, i % 2 ? 0xa9d8ee : 0xd8f0fa, Math.cos(a) * .15, 1.25, Math.sin(a) * .15, { rz: Math.cos(a) * -.05, rx: Math.sin(a) * .05 }); } for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .15 + (i % 7) * .11; k.leaf(.1 + (i % 3) * .04, i % 2 ? 0xe6f6fc : 0xb5def0, Math.cos(a) * r, 2.4 - r * .25, Math.sin(a) * r, { s: [1.3, .5, 1.3] }); } const c = k.mesh(); c.position.set(x, 0, z); S.g.add(c);
  const dk = new Kit(); dk.s(.035, 0xc8e9f6, 0, 0, 0, { s: [.8, 1.3, .8] }); const drops = arr(34, () => { const q = dk.mesh(), a = rnd(0, 6.3), v = rnd(.6, 2.6); q.position.set(x, 1.6, z); q.userData = [Math.cos(a) * v, rnd(1, 4), Math.sin(a) * v]; S.g.add(q); return q; }); const lid = new Kit(); lid.c(.2, .2, .03, WHITE, 0, 0, 0); const L = lid.mesh(); L.position.set(x, .5, z); S.g.add(L); let t = 0;
  S.doors.push({ tick: dt => { if (t > 6) return; t += dt; const s = t < .12 ? t / .12 : t < 2 ? 1 + Math.sin(t * 40) * .03 : Math.max(0, 1 - (t - 2) * 1.6); c.visible = s > .01; c.scale.set(.6 + s * .5, Math.max(.01, s), .6 + s * .5); c.rotation.y += dt * 5; L.position.y = Math.max(.03, .5 + 7 * t - 4.6 * t * t); L.rotation.x += dt * (L.position.y > .04 ? 11 : 0); for (const q of drops) { q.userData[1] -= dt * 7; q.position.x += q.userData[0] * dt; q.position.y += q.userData[1] * dt; q.position.z += q.userData[2] * dt; if (q.position.y < .03) q.visible = false; } if (m && !m.bagged && !m.inVan && G.carry !== m) m.pos.y = t < 2.2 ? Math.sin(Math.min(1, t / .25) * PI / 2) * 1.55 + Math.sin(t * 9) * .05 : Math.max(0, 1.55 - (t - 2.2) ** 2 * 6); } });
}

// ---- what the client pays extra for
const Goals = { acc: ['Make it look like an accident', 120, () => G.killed !== 'hit'], calm: ['Nobody panics', 80, () => !G.panic], fix: ['Fix every leak', 60, () => S.leaks.every(l => !l.broken || l.ready) && G.fixed >= S.leaks.length], trash: ['Take the trash out with you', 120, () => S.man.bagged && S.man.inVan], pipe: ['Let the plumbing do it', 150, () => /geyser|slip/.test(G.killed)], doubt: ['Give the detective nothing to remember', 90, () => !G.doubt] };
function settle(E) {
  const m = S.man, how = G.killed, sum = E.reduce((a, e) => a + e.sev, 0), won = S.P.goals.map(g => ({ t: Goals[g][0], n: Goals[g][1], ok: !!Goals[g][2]() })), stars = 1 + (G.panic ? 0 : 1) + (sum < 17 ? 1 : 0), cash = won.reduce((a, g) => a + (g.ok ? g.n : 0), 0) + 100; D.cash += cash; D.stars = (D.stars || 0) + stars;
  const pl = S.P.place, h = G.witness && !S.flip ? 'Police hunt for a plumber' : m.dump ? 'A very heavy trash bag' : m.inVan ? `Guest vanishes at ${pl}` : how === 'geyser' ? 'Restroom explodes' : how === 'slip' ? 'Wet floor claims a guest' : how === 'lamp' ? (S.P.trophy ? 'Golden wrench flattens guest' : 'Chandelier falls on guest') : `Death at ${pl}`;
  D.news = { h, who: S.T.name, face: S.T.face || '', stars, won, cash, fix: G.earned || 0, l: E.slice(0, 2).map(e => LINES[e.id]) };
}
function showNews(done) {
  const N = D.news; D.news = null; if (!N) return done(); G.paper = 2; if (document.exitPointerLock) document.exitPointerLock(); $('nh').textContent = N.h; $('nf').style.display = N.face ? 'block' : 'none'; if (N.face) $('nf').src = N.face; $('nw').textContent = N.who; $('nl').textContent = N.l.length ? N.l.join(' ') : 'Police found nothing at all.'; $('ns').innerHTML = ''; for (let i = 0; i < 3; i++) { const e = document.createElement('i'); e.className = i < N.stars ? 'y' : ''; $('ns').append(e); } $('ns').setAttribute('aria-label', `${N.stars} of 3 stars`);
  $('ng').innerHTML = ''; const row = (t, v, ok) => { const e = document.createElement('li'), a = document.createElement('span'), b = document.createElement('b'); a.textContent = t; b.textContent = v; e.className = ok ? '' : 'no'; e.append(a, b); $('ng').append(e); }; row('The job', '$100', 1); for (const g of N.won) row(g.t, g.ok ? `$${g.n}` : 'Missed', g.ok); if (N.fix) row('Pipes you fixed', `$${N.fix}`, 1); $('news').style.display = 'flex'; Snd.play('rummage', { vol: .4 }); $('nx').onclick = () => { $('news').style.display = 'none'; G.paper = null; lock(); done(); };
}
// A photo for the file, taken with the same camera you play with
function portrait(T) {
  if (T.face) return T.face; const p = new Person({ id: T.id, voice: T.voice, house: { nodes: {}, stops: [{ x: 3.4, z: 1.9, ry: 0, act: 'stand', t: 9 }] } }), hv = G.hand && G.hand.visible, sv = [camera.position.clone(), camera.rotation.clone(), camera.fov, camera.aspect]; p.posing(false, .01); p.g.position.set(3.4, 0, 1.75); p.g.rotation.y = .32; if (G.hand) G.hand.visible = false;
  camera.fov = 34; camera.aspect = 1; camera.updateProjectionMatrix(); camera.position.set(3.62, 1.56, 3.05); camera.lookAt(3.4, 1.47, 1.75); camera.updateMatrixWorld(); U.eye.value.copy(camera.position); const w = canvas.width, h = canvas.height; renderer.setClearColor(new THREE.Color(.2, .24, .32)); renderer.render(scene, camera); const c = document.createElement('canvas'); c.width = c.height = 280; const x = c.getContext('2d'); x.filter = 'contrast(1.12) saturate(.72) sepia(.18)'; x.drawImage(canvas, 0, 0, w, h, 0, 0, 280, 280); T.face = c.toDataURL('image/jpeg', .82);
  p.g.removeFromParent(); if (G.hand) G.hand.visible = hv; camera.position.copy(sv[0]); camera.rotation.copy(sv[1]); camera.fov = sv[2]; camera.aspect = sv[3]; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); U.eye.value.copy(camera.position); renderer.render(scene, camera); return T.face;
}

// The diamond that hangs over every Azwa world. Mostly dark. Sometimes it lights up.
function diamond(x, z) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec3 n,v,p;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);v=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,v,p;uniform float k,t;void main(){float f=pow(1.-abs(dot(normalize(n),v)),1.6),i=.5+.5*sin(p.y*5.+t*.7+p.x*3.);vec3 c=mix(vec3(.2,.27,.42),vec3(.62,.85,1.),f*.5+k*(.45+.4*i));gl_FragColor=vec4(c*(.75+k*.7),.35+.4*f+k*.3);}' });
  const o = new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), m); o.scale.set(2.6, 5, 2.6); o.position.set(x, 30, z); o.rotation.set(rnd(-.3, .3), rnd(0, 6), rnd(-.3, .3)); S.g.add(o); const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(160,210,255,1)'); q.addColorStop(1, 'rgba(160,210,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); gl.scale.set(24, 24, 1); gl.position.copy(o.position); S.g.add(gl); let next = G.t + rnd(3, 9), on = 0, lit = 0;
  S.doors.push({ tick: dt => { if (G.t > next) { on = rnd(3, 6); next = G.t + on + rnd(20, 45); } on -= dt; lit += ((on > 0 ? 1 : 0) - lit) * Math.min(1, dt * 1.4); o.rotation.y += dt * .05; m.uniforms.k.value = lit; m.uniforms.t.value = G.t; gl.material.opacity = lit * .4; } });
}
