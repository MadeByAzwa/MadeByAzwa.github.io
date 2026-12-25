// After the Champion falls: the Sultan makes an offer. The other choice is never offered, you have to take it
import * as THREE from 'three';
import { G, Foe, finish, angleTo } from './game.js';
import { net } from './net.js';
import { animate } from './chars.js';
import { clamp, lerp, hyp, Sound } from './util.js';
import { reema, cured, RUNS, HUG } from './reema.js';

export const GIFT = 100000, CROWN = 200000; const GATE = 3; let t = 0, lord = null, side = 0;
const LINES = [[.8, '“Nobody has ever beaten them all.”'], [5.2, '“I am impressed.”'], [8.6, '“Take 100,000 dirhams, and your freedom.”'], [13.4, '“The gate is open. Walk out.”']];
export const offered = () => !net.on && G.kind === 'arena' && G.mode === 'classic' && !G.daily && !G.map && !G.md;
G.canOffer = offered;
G.startOffer = () => {
  G.phase = 'offer'; G.safe = true; G.boss = null; G.ending = ''; t = 0; side = 0; const W = G.world; if (W.lord) W.lord.visible = false; lord = new Foe('sultan', G.id++, 0, W.R + 1.2, Math.PI); lord.pos.y = W.H + .9; lord.still = 'throne'; G.foes.push(lord); Sound.play('horn');
  const g = W.gate[GATE], S = new THREE.Group(); S.position.set(g.x, 0, g.z); S.rotation.y = Math.atan2(g.nx, g.nz); W.root.add(S); const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 5), new THREE.MeshBasicMaterial({ color: '#fff0c8', fog: false })); m.position.set(0, 2.45, .1); const beam = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 15), new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: .28, depthWrite: false, blending: THREE.AdditiveBlending })); beam.rotation.x = -Math.PI / 2; beam.position.set(0, .07, 7.4); const l = new THREE.PointLight('#ffdc9a', 60, 22, 1.4); l.position.set(0, 3, 2.5); S.add(m, beam, l);
};
export const offerLine = () => { let s = ''; for (const [a, b] of LINES) if (t >= a) s = b; return t > 26 ? 'Your weapon is still in your hand.' : s; };
export const offerGate = () => G.world.gate[GATE];
G.offerTick = dt => {
  t += dt; const g = offerGate(); g.open = Math.max(g.open, 1); if (t < 9) return; const W = G.world;
  for (const p of G.players) {
    if (hyp(p.pos.x - g.x, p.pos.z - g.z) < 2.4 && p.pos.y < 3 && t > 13.4) { G.ending = 'free'; G.save.points += GIFT; (G.save.endings ||= {}).free = 1; lord.gone = true; lord.rig.dispose(); finish(true); return; }
    const to = Math.atan2(-p.pos.x, W.R + 1.2 - p.pos.z), aimed = Math.abs(angleTo(p.cam.yaw + Math.PI, to)) < .38; if (aimed && (['attack', 'throw', 'rush'].includes(p.state) || p.draw > .55)) { defy(p); return; }
  }
};
function defy(p) {
  const W = G.world; G.phase = 'fight'; G.safe = false; G.boss = 'sultan'; (G.save.met ||= {}).sultan = 1; G.queue = []; G.waveT = 0; W.gate[GATE].open = 0; for (const q of G.players) { q.revive(); q.hp = q.maxHp; q.inv = Math.max(q.inv, 1.5); q.hype = 100; }
  lord.still = null; lord.lf = { x: lord.pos.x, y: lord.pos.y, z: lord.pos.z }; const k = p.pos.z > 24 ? 6 : 22; lord.perch = { x: 0, z: Math.abs(k - 7.5) < 3 ? 12 : k, h: 0 }; lord.set('leap'); lord.cd = 1.2; lord.bcd = 2; Sound.play('roar'); Sound.play('cheer'); G.ui.banner('“So be it.”', 'The Sultan comes down to fight you himself', 2.8); G.crewIn?.();
}

// ------------------------------------------------------------ The two endings, told in captions
const SOON = {
  free: ['The gate opens.', 'Nobody stops you. Nobody cheers.', 'In your hand is enough to pay for her eyes.', 'Reema knows your steps before you say a word.', 'Soon she will see you too.'],
  sultan: ['The Sultan falls to his knees in the sand.', 'The whole city shouts your name.', 'That same night, every cell is opened.', 'Reema finds you by the sound of your voice.', 'HALABA has no Sultan now. And no one will ever turn her away.']
}, SEES = {
  free: ['The gate opens.', 'Nobody stops you. Nobody cheers.', 'Then you hear small feet on the stone.', 'Reema stops, and looks at you.', 'It is the first time she has ever seen your face.'],
  sultan: ['The Sultan falls to his knees in the sand.', 'The whole city shouts your name.', 'That same night, every cell is opened.', 'Reema finds you in the crowd. Nobody has to lead her.', 'HALABA has no Sultan now. It has you, and you have her.']
}, EACH = 5.2; let e = null, TALE = SEES;
const path = { free: [[0, 4.5, 34, 0, 2, 50], [1.5, 3.4, 21, 0, 1.6, 40], [5.4, 2.3, 28.5, 0, 1, 23], [2.9, 1.35, 26.9, 0, .85, 25.1], [2.5, 1.15, 26.2, 0, .9, 25.1]], sultan: [[0, 2.4, 40, 0, 7, 60], [4.8, 3.2, 34, -8, 2.6, 46], [-40, 26, 6, 0, 6, 30], [3.6, 2, 45.6, .5, 1, 49.6], [2.9, 1.5, 46.6, .5, 1, 49.6]] };
export function begin(kind, done) { TALE = cured() ? SEES : SOON; e = { kind, t: 0, done, p: G.players[0], kid: reema(!cured()) }; G.world.scene.add(e.kid.root); const r = e.p.rig; r.root.visible = true; G.players.slice(1).forEach(q => { q.rig.root.visible = false; }); }
export const running = () => !!e;
export function skip() { if (e) { const d = e.done; e.kid.root.removeFromParent(); e = null; d(); } }
export function update(dt) {
  e.t += dt; const L = TALE[e.kind], k = Math.floor(e.t / EACH), f = e.t / EACH - k, r = e.p.rig, free = e.kind === 'free', z = free ? Math.max(26, 57 - e.t * 2.1) : 50; r.root.position.set(0, 0, z); r.root.rotation.y = Math.PI; r.spin.rotation.set(0, 0, 0); r.spin.position.y = .95; r.hand.visible = !free; if (!e.met) animate(r, { state: free ? 'run' : 'cast', k: 1, speed: free && z > 26 ? 2.4 : 0, combo: 0 }, dt); G.world.eye = { x: 0, y: 0, z: 60 };
  { const K = e.kid.root, go = clamp((e.t - 10.6) / 5.2, 0, 1), sees = TALE === SEES, u = sees ? go : clamp((e.t - 10.6) / 7.2, 0, 1), to = free ? [0, 25.28] : [.62, 49.4], fr = free ? [-7.5, 13] : [7, 42]; K.visible = e.t > 10.4; K.position.set(lerp(fr[0], to[0], u), 0, lerp(fr[1], to[1], u)); K.rotation.y = u < 1 ? Math.atan2(to[0] - fr[0], to[1] - fr[1]) : free ? 0 : -.75; const hug = u >= 1; e.kid.pose(hug ? HUG : RUNS(e.t * (sees ? 1 : .62)), dt, hug ? 7 : 24); if (hug) { r.hand.visible = false; r.root.rotation.y = free ? Math.PI : Math.PI - .25 + .9; if (free) { r.root.position.z = 26; } else { r.root.position.set(0, 0, 50); r.root.rotation.y = Math.atan2(.62, -.6); } r.spin.position.y = .5; r.spin.rotation.set(0, 0, 0); r.pose({ legL: [-1.45], shinL: [1.6], legR: [.1], shinR: [1.62], torso: [.16], head: [.1], armL: [-1.25, -.35, .1], foreL: [-.6], armR: [-1.25, .35, -.1], foreR: [-.6] }, dt, 9); } if (hug && !e.met) { e.met = 1; Sound.play('gift'); } }
  if (e.t > L.length * EACH + 1.6) { skip(); return { cap: '', a: 0, fade: 1 }; } return { cap: L[Math.min(k, L.length - 1)], a: k >= L.length ? 0 : clamp(Math.min(f * 5, (1 - f) * 5), 0, 1), fade: clamp(Math.max(1 - e.t / 1.2, (e.t - L.length * EACH) / 1.4), 0, 1) };
}
export function view(cam) { const P = path[e.kind], u = clamp(e.t / (TALE[e.kind].length * EACH), 0, .9999) * (P.length - 1), i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f), a = P[i], b = P[i + 1], q = a.map((v, n) => lerp(v, b[n], s)); if (cam.parent) cam.parent.remove(cam); cam.position.set(q[0], q[1], q[2]); cam.lookAt(q[3], q[4], q[5]); cam.fov = 55; cam.near = .2; cam.layers.enableAll(); for (let n = 10; n < 14; n++) cam.layers.disable(n); }
