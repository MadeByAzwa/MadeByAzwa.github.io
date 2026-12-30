// What a shield can do besides hiding behind it. These have their own page in the Move book, next to the hundred moves
import * as THREE from 'three';
import { G, hitFoe } from './game.js';
import { TAU, hyp, clamp, angDiff, Sound } from './util.js';

export const SHIELD_MOVES = {
  'Shield catch': 'Throw your shield, then block just as it comes back', 'Catch cut': 'Attack right after a catch', 'Second throw': 'X right after a catch', 'Way back': 'Let your shield hit somebody on its way home',
  'Shield step': 'Jump off your shield while it flies', 'Shield ride': 'Shift while blocking: ride it over the sand', 'Shield leap': 'Space while riding your shield', 'Low throw': 'X while sliding: it skims over the sand', 'Shield drop': 'In the air, hold block and press Shift',
  'Iron tide': 'Combo: Flying shield, Shield catch, Shield charge', 'Rolling door': 'Combo: Shield ride, Shield leap, Shield drop', 'Two sides': 'Combo: Shield bash, Low throw, Catch cut'
};
const LINES = [['Iron tide', ['Flying shield', 'Shield catch', 'Shield charge']], ['Rolling door', ['Shield ride', 'Shield leap', 'Shield drop']], ['Two sides', ['Shield bash', 'Low throw', 'Catch cut']]];
export const COMBO = new Set(LINES.map(l => l[0])), found = () => Object.keys(G.save.sfound || {}).filter(k => SHIELD_MOVES[k]).length;
const grip = () => G.save.jobs?.idris1 ? 1.5 : 1, has = p => !p.sh.none && !p.wp.bow;
export const disc = p => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.55, .55, .09, 22), new THREE.MeshStandardMaterial({ color: p.sh.col?.[0] || '#c9803a', metalness: .6, roughness: .3, emissive: p.sh.col?.[0] || '#c9803a', emissiveIntensity: .2 })), r = new THREE.Mesh(new THREE.TorusGeometry(.4, .05, 6, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: p.sh.col?.[1] || '#0f6d75', roughness: .5 })); m.add(r); return m; };
const near = (p, r) => G.foes.filter(e => e.hitable() && hyp(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < r + e.f.r && Math.abs(e.pos.y - p.pos.y) < 3);
function burst(p, r, d, k, ky, kind = 'bash') { let n = 0; for (const e of near(p, r)) { const x = e.pos.x - p.pos.x, z = e.pos.z - p.pos.z, l = hyp(x, z) || 1; n++; p.deal(e, d, kind, x / l * k, ky, z / l * k); } return n; }
// Remembers the last few, so three in a row can become something bigger
export function note(p, name) {
  const n = name.replace(/ x\d+$/, ''), L = p.shLine ||= []; L.push([n, G.t]); if (L.length > 7) L.shift(); for (const [k, c] of LINES) if (c[2] === n) { let i = L.length - 2, j = 1; while (i >= 0 && j >= 0 && G.t - L[i][1] < 8) { if (L[i][0] === c[j]) j--; i--; } if (j < 0) { L.length = 0; p.shCombo = [k, .12]; return; } }
}
function flourish(p, k) { const o = p.pos; Sound.play('rank'); Sound.play('heavy'); p.shake = .6; G.slow = Math.max(G.slow, .22); for (const r of [3, 6, 9]) G.fx.ring(o.x, o.y + .15, o.z, r, r > 4 ? '#ffd27a' : '#fff2c0', .35 + r * .05); G.fx.burst(o.x, o.y + 1, o.z, 70, '#ffd27a', 13, .3, .8); burst(p, 8, 34 * grip(), k === 'Two sides' ? 4 : 18, k === 'Rolling door' ? 13 : 7, 'quake'); p.guard = p.sh.guard; p.stunt(k, 260); }

export function toss(p, o = {}) { p.shOut = true; p.yaw = p.cam.yaw + Math.PI; p.aim(18); const a = p.yaw, m = disc(p); Sound.play('clang'); Sound.play('swing'); p.set('throw', .3); p.fling(m, a, { dmg: (16 + p.sh.bash * .5) * grip() * (o.k || 1), bounce: o.n || 4, sp: o.sp || 25, life: 1, y: o.y || 1.25, name: o.name || 'Flying shield', low: o.low, home: 1, done: h => { if (h) home(p, h); else p.shOut = false; } }); }
function home(p, h) { const m = disc(p); m.position.set(h.x, h.y, h.z); G.world.scene.add(m); (p.shHome ||= []).push({ k: 'shback', m, own: p, x: h.x, y: h.y, z: h.z, t: 0, hit: new Set(), n: 0 }); }
export function back(h, dt) { // flying home, through whoever is in the way
  const p = h.own, o = p.pos, x = o.x - h.x, y = o.y + 1.15 - h.y, z = o.z - h.z, d = hyp(x, y, z) || 1; h.t += dt; const sp = 17 + h.t * 9; h.x += x / d * sp * dt; h.y += y / d * sp * dt; h.z += z / d * sp * dt; h.m.position.set(h.x, h.y, h.z); h.m.rotation.y += dt * 24; for (const e of G.foes) if (!h.hit.has(e) && e.hitable() && hyp(e.pos.x - h.x, e.pos.z - h.z) < e.f.r + .6 && Math.abs(e.pos.y + e.f.h / 2 - h.y) < e.f.h / 2 + .6) { h.hit.add(e); h.n++; p.deal(e, 13 * grip(), 'bash', x / d * 7, 5, z / d * 7); Sound.play('clang'); }
  if (d > 1.25 && h.t < 4 && !p.down) return true; G.world.scene.remove(h.m); p.shOut = false; if (h.n) p.stunt(h.n > 1 ? 'Way back x' + h.n : 'Way back', 50 + h.n * 25);
  if (G.t - (p.shPress ?? -9) < .38) { p.catchT = 1.35; p.guard = p.sh.guard; p.inv = Math.max(p.inv, .3); p.shake = .15; p.jolt = 1; Sound.play('clang'); Sound.play('gift'); G.fx.ring(o.x, o.y + 1.2, o.z, 2.2, '#fff2c0', .3); G.fx.burst(o.x + Math.sin(p.yaw) * .7, o.y + 1.3, o.z + Math.cos(p.yaw) * .7, 16, '#ffe6a0', 7, .12, .35); p.stunt('Shield catch', 90); } else Sound.play('step'); return false;
}
// Before the other moves look at the buttons
export function input(p, I, press, cy) {
  if (p.down || !has(p)) return; const o = p.pos, v = p.vel, st = p.state; if (I.block && !p.shHeld) p.shPress = G.t; p.shHeld = I.block; const free = !['hurt', 'fall', 'splat', 'ride', 'finish', 'slam', 'zip', 'swing'].includes(st);
  if (!free) return;
  if (p.shOut && !p.ground && p.buf.jump > 0) { const h = G.hazards.find(h => (h.k === 'shback' || (h.k === 'knife' && h.o.home)) && h.own === p && hyp(h.x - o.x, h.y - o.y - .4, h.z - o.z) < 2.1); if (h) { press('jump'); v.y = 14; p.flipsUsed = 0; p.set('idle', 1); p.ground = false; G.fx.ring(h.x, h.y, h.z, 1.8, '#fff2c0', .3); Sound.play('clang'); Sound.play('jump'); p.stunt('Shield step', 120); return; } }
  if (p.catchT > 0 && p.buf.attack > 0) { press('attack'); p.catchT = 0; p.yaw = cy + Math.PI; p.aim(5); const a = p.yaw; v.x += Math.sin(a) * 9; v.z += Math.cos(a) * 9; p.set('attack', .36); p.hitFlag = true; p.chain = 0; G.fx.slash(o.x, o.y + 1.2, o.z, a, 4.6, '#fff2c0', .1, .9); G.fx.slash(o.x, o.y + 1.2, o.z, a + Math.PI, 4.2, '#ffd27a', -.1, .9); let n = 0; for (const e of near(p, 4.2)) { const x = e.pos.x - o.x, z = e.pos.z - o.z, l = hyp(x, z) || 1; n++; p.deal(e, p.wp.dmg * 2.1, 'blade', x / l * 9, 6, z / l * 9); } Sound.play(n ? 'heavy' : 'swing'); p.shake = .3; G.slow = Math.max(G.slow, .08); p.stunt(n > 1 ? 'Catch cut x' + n : 'Catch cut', 90 + n * 25); return; }
  if (p.catchT > 0 && p.buf.throw > 0 && !p.shOut) { press('throw'); p.catchT = 0; toss(p, { n: 7, sp: 32, k: 1.5, name: 'Second throw' }); return; }
  if (st === 'block' && p.buf.slide > 0 && p.ground) { press('slide'); const a = p.yaw = cy + Math.PI; v.x = Math.sin(a) * 19; v.z = Math.cos(a) * 19; p.set('slide', 1.5); p.riding = 1; p.rideSaid = 0; p.slid = new Set(); p.inv = Math.max(p.inv, .3); Sound.play('swing'); Sound.play('clang'); return; }
  if (p.riding && st === 'slide' && p.buf.jump > 0) { press('jump'); p.riding = 0; const a = p.yaw; v.set(Math.sin(a) * 11, 15, Math.cos(a) * 11); p.set('idle', 1); p.ground = false; p.flipsUsed = 0; burst(p, 3.2, 14 * grip(), 8, 8); G.fx.ring(o.x, o.y, o.z, 3.2, '#ffd27a', .35); G.fx.burst(o.x, o.y + .1, o.z, 26, '#e8c48c', 7, .3, .6); Sound.play('jump'); p.stunt('Shield leap', 110); return; }
  if (st === 'slide' && !p.riding && p.buf.throw > 0 && !p.shOut) { press('throw'); toss(p, { y: .45, low: 1, sp: 28, n: 5, k: .9, name: 'Low throw' }); return; }
  if (!p.ground && I.block && p.buf.slide > 0 && o.y - G.world.groundAt(o.x, o.z, o.y) > .8) { press('slide'); p.shDrop = 1; p.set('plunge', 3); p.plungeY = o.y; v.set(v.x * .2, -30, v.z * .2); p.inv = Math.max(p.inv, .5); Sound.play('swing'); }
}
export function tick(p, dt) {
  p.catchT = (p.catchT || 0) - dt; if (p.shHome?.length) { G.hazards.push(...p.shHome); p.shHome = []; } const o = p.pos; if (p.shCombo && (p.shCombo[1] -= dt) <= 0) { const k = p.shCombo[0]; p.shCombo = null; flourish(p, k); }
  if (p.riding) { if (p.state !== 'slide') p.riding = 0; else { const a = p.yaw, k = hyp(p.vel.x, p.vel.z), want = p.cam.yaw + Math.PI; p.yaw += clamp(angDiff(a, want), -2.6 * dt, 2.6 * dt); const s = Math.max(k, 19 - p.st * 5); p.vel.x = Math.sin(p.yaw) * s; p.vel.z = Math.cos(p.yaw) * s; if (Math.random() < dt * 40) G.fx.burst(o.x, o.y + .05, o.z, 2, '#ffcf8a', 4, .14, .4); if (p.st > .4 && !p.rideSaid) { p.rideSaid = 1; p.stunt('Shield ride', 70); } if (!p.rideM || p.rideM.parent !== G.world.scene) { p.rideM = disc(p); G.world.scene.add(p.rideM); } p.rideM.position.set(o.x, o.y + .06, o.z); p.rideM.rotation.y += dt * 5; } } if (!p.riding && p.rideM) { p.rideM.removeFromParent(); p.rideM = null; }
  if (p.shDrop) { if (p.state !== 'plunge' && !p.ground) p.shDrop = 0; else if (p.ground) { p.shDrop = 0; if (p.state === 'plunge') p.set('idle', 1); const n = burst(p, 4.8, (22 + p.sh.bash) * grip(), 13, 9); G.fx.ring(o.x, o.y + .1, o.z, 5, '#ffd27a', .45); G.fx.burst(o.x, o.y + .1, o.z, 40, '#e8c48c', 9, .34, .7); Sound.play('heavy'); Sound.play('clang'); p.shake = .5; p.stunt(n > 1 ? 'Shield drop x' + n : 'Shield drop', 90 + n * 25); } }
}
