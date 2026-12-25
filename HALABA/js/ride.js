// Camel riders in the Colosseum. Knock one off his saddle and the camel is yours for a while
import * as THREE from 'three';
import { TAU, clamp, damp, dampAng, rand, hyp, Sound } from './util.js';
import { G, host, cast } from './game.js';
import { humanoid, weapon } from './chars.js';
import { camel, pace, RIDE, COATS } from './camel.js';
import { net } from './net.js';
import * as feats from './feats.js';
export const TIME = 16, KNOCK = ['kick', 'chain', 'bash', 'slam', 'air', 'slide', 'sting', 'quake'];
const SEAT = 2.62, CLOTH = ['#2d4a6d', '#e0a93e'];
export function riderRig() {
  const r = humanoid({ hood: 1, cloth: '#2d4a6d', cloth2: '#efe0bd', metal: '#e0a93e', beard: 1 }); weapon(r, 'spear'); r.kind = 'rider'; r.coat = Math.random() * COATS.length | 0; r.c = camel(COATS[r.coat], CLOTH); r.root.add(r.c.root); r.spin.position.set(0, SEAT, -.27); r.pose(RIDE, 1, 1e4); return r;
}
// The enemy on his camel
export function foeShow(e, dt, speed) {
  const r = e.rig, s = e.state, p = e.pos, dead = s === 'dead'; r.root.position.copy(p); r.root.rotation.y = e.yaw; e.flash -= dt; if (s === 'windup') { r.glow('#ff2a10', .25 + .9 * clamp(e.t / e.wind, 0, 1)); if (!e.tele) { e.tele = true; G.fx.ring(p.x, p.y, p.z, 2.2, '#ff4a2a', .5); } } else { e.tele = false; if (e.flash > 0) r.glow('#ffd2a0', .3); else if (s === 'stun') r.glow('#ffd23d', .35); else r.glow('', 0); }
  if (dead) { r.c.root.visible = false; r.spin.rotation.x = -Math.min(1, e.t / .7) * (Math.PI * 2 + 1.4); r.spin.position.y = Math.max(.3, SEAT - e.t * 1.9); r.pose({ armL: [-2.4, 0, .6], armR: [-2.4, 0, -.6], legL: [-.6, 0, .4], legR: [.5, 0, -.4] }, dt, 12); if (e.t > .7) r.fade(clamp(1 - (e.t - .7) / .6, 0, 1)); return; }
  const run = s === 'charge', v = run ? 17 : s === 'windup' ? 0 : speed; pace(r.c, v, 0, dt); r.c.body.rotation.x += s === 'windup' ? -.16 * Math.min(1, e.t / .5) : s === 'stun' ? Math.sin(e.t * 7) * .06 : 0; if (run && Math.random() < dt * 40) G.fx.burst(p.x, .1, p.z, 2, '#e8c48c', 3, .3, .6);
  r.spin.rotation.x = 0; r.pose({ ...RIDE, torso: [run ? .42 : s === 'stun' ? .7 : .1], head: [run ? -.3 : .05], armR: s === 'windup' ? [-2.3, 0, -.4] : run ? [-1.35, 0, -.1] : RIDE.armR, foreR: s === 'windup' ? [-.5] : run ? [-.15] : RIDE.foreR }, dt, 14);
}
export function fell(e, how) { if (host() && how !== 'pit' && G.phase === 'fight') cast('loose', e.pos.x, e.pos.z, e.yaw, e.id, e.rig.coat || 0); }
// A camel with nobody on it
export function loose(x, z, yaw, id, coat, left = 0) {
  const c = camel(COATS[coat] || COATS[0], CLOTH), a = yaw || 0; c.root.position.set(x, 0, z); c.root.rotation.y = a; G.world.scene.add(c.root); G.hazards.push({ k: 'loose', m: c.root, cam: c, x, z, a, id, coat, t: 0, ring: 0, left: left || 26, going: !!left }); if (left) return;
  if (!G.save.city.rider) { G.save.city.rider = 1; G.ui.persist(); } G.ui.banner('His camel is free', 'Stand beside it and jump to ride it', 2.6);
}
const go = h => { G.world.scene.remove(h.m); return false; };
export function wander(h, dt, loc) {
  if (h.taken) return go(h); h.left -= dt; const W = G.world, o = h.m.position; if (h.left < 3 && !h.going) h.going = true; let v = 0;
  if (h.going) { v = 13; const q = W.pickGate ? W.gate.reduce((a, b) => hyp(a.x - o.x, a.z - o.z) < hyp(b.x - o.x, b.z - o.z) ? a : b) : { x: 0, z: 30 }; h.a = dampAng(h.a, Math.atan2(q.x - o.x, q.z - o.z), 5, dt); } else if (h.t % 7 > 5) { v = 1.4; h.a += dt * .5; }
  o.x += Math.sin(h.a) * v * dt; o.z += Math.cos(h.a) * v * dt; if (!h.going) W.resolve(o, .9); o.y = Math.max(0, W.groundAt(o.x, o.z, 1)); h.x = o.x; h.z = o.z; h.m.rotation.y = h.a; pace(h.cam, v, 0, dt);
  if (!h.going) { if ((h.ring -= dt) <= 0) { h.ring = 1.1; G.fx.ring(o.x, .05, o.z, 2.3, '#ffd257', .9); } if (Math.random() < dt * 8) G.fx.burst(o.x + rand(-1, 1), 2.8, o.z + rand(-1, 1), 1, '#ffd257', .6, .16, .9, -1, .4); }
  for (const p of loc) if (!h.going && !p.down && p.state !== 'ride' && hyp(p.pos.x - o.x, p.pos.z - o.z) < 3 && !(p.camT > G.t)) { p.camT = G.t + 3; G.ui.trick(p, 'Jump: ride the camel', 0, 1); }
  return h.left > 0 || go(h);
}
export function took(id) { for (const h of G.hazards) if (h.k === 'loose' && h.id === id && !h.going) h.taken = 1; }
export function mount(p) {
  if (p.remote || p.down || p.rope || ['hurt', 'fall', 'splat', 'finish', 'slam', 'burrow', 'ride'].includes(p.state)) return false; const h = G.hazards.find(h => h.k === 'loose' && !h.going && !h.taken && hyp(h.x - p.pos.x, h.z - p.pos.z) < 2.9 && p.pos.y < 4); if (!h) return false;
  h.taken = 1; if (net.on) net.send('took', h.id); p.coat = h.coat; p.pos.set(h.x, h.m.position.y, h.z); p.vel.set(0, 0, 0); p.yaw = h.a; p.set('ride', TIME); p.slid = new Map(); p.cam.eye = 3.2; p.ran = 0; p.swingT = 0; p.rideV = 4; p.inv = Math.max(p.inv, .8); p.stunt('Stolen camel', 220); Sound.play('jump'); Sound.play('cheer'); G.ui.banner('Ride!', 'Run them over. Attack to swing. Jump to leap off', 2.4); return true;
}
// Everything the player does while riding. The usual walking and fighting waits
export function drive(p, dt, I, press) {
  const W = G.world, o = p.pos, v = p.vel, want = p.cam.yaw + Math.PI; p.yaw = dampAng(p.yaw, want, 4.2, dt); const top = I.my < -.2 ? -3 : I.my > .2 ? (I.sprint ? 18.5 : 14.5) : 5; p.rideV = damp(p.rideV, top * (p.fury > 0 ? 1.12 : 1), 2.4, dt); const a = p.yaw, s = Math.sin(a), c = Math.cos(a), side = I.mx * 3.5; v.x = s * p.rideV - c * side; v.z = c * p.rideV + s * side; v.y -= 23 * dt; p.sprint = false;
  const n = Math.max(1, Math.ceil(hyp(v.x, v.z) * dt / .4)); for (let i = 0; i < n; i++) { o.x += v.x * dt / n; o.z += v.z * dt / n; const q = W.resolve(o, .85); if (q && -(s * q.nx + c * q.nz) > .6) p.rideV *= .8; } o.y += v.y * dt; const g = W.groundAt(o.x, o.z, o.y + .6); if (g < -.5) { o.y = Math.max(o.y, 0); v.y = 0; } else if (o.y <= g) { o.y = g; v.y = 0; } p.ground = true; p.flipsUsed = 0; p.climbs = 0;
  if (p.wp.bow) p.archery(dt, I); if (p.swingT > 0) p.swingT -= dt; if (!p.wp.bow && press('attack') && p.swingT <= 0) { p.swingT = .42; Sound.play('swing'); let k = 0; for (const e of G.foes) if (e.hitable()) { const x = e.pos.x - o.x, z = e.pos.z - o.z, d = hyp(x, z) || 1; if (d < 3.9 + e.f.r) { k++; p.deal(e, p.wp.dmg * 1.25, 'blade', x / d * 8, 4, z / d * 8); } } G.fx.slash(o.x, o.y + 1.5, o.z, a + 1.3, 3.8, '#fff0cf', .1, .8); if (k) { Sound.play('hit'); p.stunt(k > 1 ? 'Saddle cut x' + k : 'Saddle cut', 50 + k * 25); } }
  if (p.rideV > 8) for (const e of G.foes) if (e.hitable() && !(p.slid.get(e) > G.t) && Math.abs(e.pos.y - o.y) < 2) { const x = e.pos.x - o.x, z = e.pos.z - o.z, f = x * s + z * c, l = Math.abs(x * c - z * s); if (f > -1 && f < 2.1 + e.f.r && l < .85 + e.f.r) { p.slid.set(e, G.t + 1); p.ran++; p.deal(e, 34, 'chariot', s * 15, 9, c * 15); Sound.play('heavy'); p.shake = .35; G.slow = Math.max(G.slow, .05); p.stunt(p.ran > 1 ? 'Trample x' + Math.min(p.ran, 9) : 'Trample', 70 + Math.min(8, p.ran) * 20); feats.add('trample'); feats.set('ride1', p.ran); } }
  if (press('jump')) { p.set('idle', 1); v.set(s * 9, 12.8, c * 9); p.ground = false; p.wjBuff = 2; p.stunt('Saddle leap', 90); Sound.play('jump'); G.fx.ring(o.x, o.y, o.z, 2.6, '#ffd27a', .35); } else if (p.st >= p.dur - .05) { p.set('idle', 1); v.set(s * 4, 7, c * 4); p.ground = false; G.ui.trick(p, 'The camel runs home', 0, 1); }
}
// Draws a rider, here or in a friend's game. True while in the saddle
export function show(p, dt, speed) {
  const r = p.rig; if (p.state !== 'ride') { if (p.saddle) { const c = p.saddle.root, here = c.parent === G.world.scene; c.removeFromParent(); p.saddle = null; r.spin.position.z = 0; if (here && G.kind === 'arena') loose(c.position.x, c.position.z, c.rotation.y, -1, p.coat || 0, 3.4); } return false; }
  if (!p.saddle || p.saddle.root.parent !== G.world.scene) { p.saddle = camel(COATS[p.coat || 0] || COATS[0], CLOTH); G.world.scene.add(p.saddle.root); } const c = p.saddle, v = p.remote ? speed : Math.abs(p.rideV || 0); c.root.position.copy(p.pos); c.root.rotation.y = p.yaw; pace(c, v, 0, dt); if (c.stepped && v > 3) { G.fx.burst(p.pos.x, p.pos.y + .1, p.pos.z, 4, '#e8c48c', 2.5, .3, .6); if (!p.remote) Sound.play('step'); }
  r.root.position.copy(p.pos); r.root.rotation.y = p.yaw; r.spin.position.set(0, SEAT + c.body.position.y, -.27); r.spin.rotation.set(0, 0, 0); const k = p.swingT > 0 ? p.swingT / .42 : 0; r.pose({ ...RIDE, torso: [.12, k ? (k - .5) * 1.4 : 0], armR: k ? [-1.5, 0, -.4 - k] : RIDE.armR }, dt, 14); r.root.visible = true; return true;
}
