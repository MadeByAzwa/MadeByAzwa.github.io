// The blade on the chain: four moves that need both hands, and what their combos do
import * as THREE from 'three';
import { TAU, clamp, rand, hyp, angDiff, Sound } from './util.js';
import { G } from './game.js';
import { bladeGeo, thrown } from './chars.js';
let link = null, gold = null; const geo = new THREE.TorusGeometry(.044, .014, 5, 9).scale(1, 1, 1.5), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2), D = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1), MAX = 110;
// Real links, laid from the hand to the blade
function line() { link ||= new THREE.MeshStandardMaterial({ color: '#c9ced2', metalness: .8, roughness: .3, emissive: '#8a6a3a', emissiveIntensity: .35 }); const m = new THREE.InstancedMesh(geo, link, MAX); m.frustumCulled = false; m.castShadow = true; G.world.scene.add(m); return m; }
function lay(m, ax, ay, az, bx, by, bz, bend = 0) { D.set(bx - ax, by - ay, bz - az); const l = D.length() || .01, n = Math.min(MAX, Math.max(2, Math.ceil(l / .115))); D.divideScalar(l); const sx = -D.z, sz = D.x; Q.setFromUnitVectors(Z, D); for (let i = 0; i < n; i++) { const k = i / (n - 1), w = Math.sin(k * Math.PI) * bend; P.set(ax + (bx - ax) * k + sx * w, ay + (by - ay) * k - Math.sin(k * Math.PI) * Math.min(.5, l * .03), az + (bz - az) * k + sz * w); M.compose(P, i % 2 ? Q.clone().multiply(T) : Q, ONE); m.setMatrixAt(i, M); } m.count = n; m.instanceMatrix.needsUpdate = true; }
const hand = p => { const a = p.yaw; return [p.pos.x + Math.sin(a) * .7 - Math.cos(a) * .3, p.pos.y + 1.15, p.pos.z + Math.cos(a) * .7 + Math.sin(a) * .3]; };
const goldMat = () => gold ||= new THREE.MeshStandardMaterial({ color: '#f2e6c8', metalness: .7, roughness: .25, emissive: '#ffb84a', emissiveIntensity: .5 });
const sword = (p, big) => { const g = new THREE.Group(), m = p.loadout && !big ? thrown(p.loadout.w) : new THREE.Mesh(bladeGeo(), goldMat()); if (big) { m.scale.setScalar(big); m.castShadow = true; } g.add(m); g.sw = m; G.world.scene.add(g); return g; };
const done = h => { G.world.scene.remove(h.m, h.w); h.w?.dispose?.(); if (h.main) { h.own.bladeOut = false; h.own.recall = false; Sound.play('clang'); } return false; };
const put = o => { G.hazards.push({ t: 0, hit: new Set(), n: 0, w: line(), ...o }); };

// Hold the chain and throw: the blade flies in circles around you
export function whirl(p, o = {}) { if (!o.quiet) { p.bladeOut = true; p.recall = false; p.set('throw', .3); } put({ k: 'whirl', m: sword(p, o.big), own: p, main: !o.quiet, R: o.R || 6, a: p.yaw + 1.2, life: o.life || 1.3, dmg: o.dmg || .62, big: o.big || 1, tick: 0 }); Sound.play('chain'); Sound.play('swing'); }
// Hold the chain and attack: the blade shoots out, and brings back everyone it caught
export function lash(p, a = p.yaw, o = {}) { if (!o.quiet) { p.bladeOut = true; p.recall = false; p.set('throw', .34); } put({ k: 'fang', m: sword(p, o.quiet ? 1 : 0), own: p, main: !o.quiet, a, R: o.R || 11, dmg: o.dmg || 1.5, dy: o.dy || 0, side: Math.random() < .5 ? 1 : -1 }); if (!o.quiet || o.loud) { Sound.play('chain'); Sound.play('swing'); } }
// On the swing: cut everyone you pass
export function pendulum(p) {
  p.pendT = .4; const o = p.pos, a = Math.atan2(p.vel.x, p.vel.z); let n = 0; Sound.play('swing'); G.fx.slash(o.x + Math.sin(a) * 1.4, o.y + .6, o.z + Math.cos(a) * 1.4, a, 4.6, '#fff0cf', p.pendN ? .5 : -.5, .9); G.fx.slash(o.x, o.y + .3, o.z, a + Math.PI, 4, '#ffd27a', p.pendN ? -.4 : .4, .7); p.pendN = p.pendN ? 0 : 1;
  for (const e of G.foes) if (e.hitable()) { const x = e.pos.x - o.x, z = e.pos.z - o.z, d = hyp(x, z) || 1; if (d < 4.8 + e.f.r && Math.abs(e.pos.y + e.f.h * .5 - o.y) < 5.5) { n++; p.deal(e, p.wp.dmg * 1.5, 'blade', Math.sin(a) * 12, 8, Math.cos(a) * 12); G.fx.burst(e.pos.x, e.pos.y + 1, e.pos.z, 14, '#ffe6b0', 6, .18, .4); } }
  if (n) { Sound.play('hit'); p.shake = .35; G.slow = Math.max(G.slow, .08); p.stunt(n > 1 ? 'Pendulum cut x' + n : 'Pendulum cut', 80 + n * 30); }
}
// On the swing: drop the blade like an anchor
export function anchor(p) {
  const W = G.world, o = p.pos, d = p.look3(); let x = o.x + d.x * 7, z = o.z + d.z * 7, b = null, bs = 13; for (const e of G.foes) if (e.hitable()) { const q = hyp(e.pos.x - x, e.pos.z - z); if (q < bs && hyp(e.pos.x - o.x, e.pos.z - o.z) < 13) { bs = q; b = e; } } if (b) { x = b.pos.x + b.vel.x * .2; z = b.pos.z + b.vel.z * .2; }
  p.bladeOut = true; p.recall = false; put({ k: 'anchor', m: sword(p, 0), own: p, main: true, x, z, y: Math.max(0, W.groundAt(x, z, o.y)), fx: o.x, fy: o.y + 1, fz: o.z }); Sound.play('chain'); Sound.play('jump');
}
// ---- the combos
const near = (p, r) => G.foes.filter(e => e.hitable() && hyp(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < r + e.f.r);
export function finale(p, fx) {
  if (fx === 'vipers') { for (let i = 0; i < 8; i++) lash(p, p.yaw + i / 8 * TAU, { quiet: 1, loud: !i, dmg: 1, R: 10 }); }
  else if (fx === 'leash') { for (let i = -2; i <= 2; i++) lash(p, p.yaw + i * .17, { quiet: 1, loud: !i, dmg: 1.7, R: 14 }); }
  else if (fx === 'moon') whirl(p, { quiet: 1, R: 8.5, life: 1.9, dmg: 1, big: 2.3 });
  else if (fx === 'well' || fx === 'tent') { const L = near(p, fx === 'well' ? 15 : 12).sort((a, b) => hyp(a.pos.x - p.pos.x, a.pos.z - p.pos.z) - hyp(b.pos.x - p.pos.x, b.pos.z - p.pos.z)).slice(0, 8); G.hazards.push({ k: 'bind', t: 0, own: p, mode: fx, m: new THREE.Group(), L: L.map(e => ({ e, w: line() })) }); const h = G.hazards[G.hazards.length - 1]; for (const q of h.L) h.m.add(q.w); G.world.scene.add(h.m); Sound.play('chain'); Sound.play('clang'); for (const { e } of h.L) { const x = p.pos.x - e.pos.x, z = p.pos.z - e.pos.z, l = hyp(x, z) || 1; if (fx === 'well') p.deal(e, 8, 'chain', x / l * Math.min(24, l * 2.3), 6, z / l * Math.min(24, l * 2.3)); else { e.zap = Math.max(e.zap || 0, e.f.boss ? .8 : 2); p.deal(e, 6, 'skill', 0, 0, 0); } } }
}
// ---- every frame. False when it is over
export function move(h, dt) {
  const W = G.world, p = h.own, o = p.pos; if (p.down && h.main) return done(h); const [hx, hy, hz] = hand(p);
  if (h.k === 'whirl') {
    h.a += dt * 13; const r = h.R * Math.min(1, h.t * 5) * clamp((h.life - h.t) * 6, 0, 1), x = o.x + Math.sin(h.a) * r, z = o.z + Math.cos(h.a) * r, y = Math.max(.6, o.y + 1.15 + Math.sin(h.a * .5) * .25); h.m.position.set(x, y, z); h.m.rotation.set(0, h.a + .5, 0); if (h.m.sw) h.m.sw.rotation.x = h.big > 1 ? 0 : Math.PI / 2; lay(h.w, hx, hy, hz, x, y, z, -r * .12); G.fx.burst(x, y, z, 1, '#ffe6b0', .5, .18 * h.big, .35, 0, 0);
    if ((h.tick -= dt) <= 0) { h.tick = .2; G.fx.slash(o.x, y, o.z, h.a, r, '#ffe2a0', 0, .3); let q = 0; for (const e of G.foes) if (e.hitable() && Math.abs(e.pos.y - o.y) < 2.8) { const ex = e.pos.x - o.x, ez = e.pos.z - o.z, d = hyp(ex, ez) || 1; if (d < r + .9 + e.f.r) { q++; h.hit.add(e); p.deal(e, p.wp.dmg * h.dmg, 'blade', ez / d * 7 - ex / d * 2, 2.5, -ex / d * 7 - ez / d * 2); } } Sound.play(q ? 'hit' : 'swing'); if (q) p.shake = Math.max(p.shake, .15); }
    if (h.t < h.life) return true; if (h.main && h.hit.size) p.stunt(h.hit.size > 1 ? 'Iron whirl x' + h.hit.size : 'Iron whirl', 90 + h.hit.size * 30); return done(h);
  }
  if (h.k === 'fang') {
    const out = .17, back = .24, k = h.t < out ? h.t / out : Math.max(0, 1 - (h.t - out) / back), s = Math.sin(h.a), c = Math.cos(h.a); if (h.t < out) { h.r = h.R * Math.sin(k * Math.PI / 2); if (W.inside(o.x + s * h.r, o.y + 1.2, o.z + c * h.r) && !h.stop) { h.stop = h.r; Sound.play('clang'); G.fx.burst(o.x + s * h.r, o.y + 1.2, o.z + c * h.r, 12, '#ffe6b0', 6, .12, .3); } if (h.stop) h.r = h.stop; } else h.r = (h.stop || h.R) * k; const x = o.x + s * h.r, z = o.z + c * h.r, y = o.y + 1.2; h.m.position.set(x, y, z); h.m.rotation.set(0, h.a, 0); lay(h.w, hx, hy, hz, x, y, z, h.side * Math.sin(h.t * 26) * .5 * k);
    if (h.t < out + .03) for (const e of G.foes) if (!h.hit.has(e) && e.hitable() && Math.abs(e.pos.y - o.y) < 2.6) { const ex = e.pos.x - o.x, ez = e.pos.z - o.z, f = ex * s + ez * c; if (f > 0 && f < h.r + .8 + e.f.r && Math.abs(ex * c - ez * s) < .95 + e.f.r) { h.hit.add(e); h.n++; p.deal(e, p.wp.dmg * h.dmg, 'blade', 0, 0, 0); G.fx.burst(e.pos.x, e.pos.y + 1.1, e.pos.z, 12, '#ffe6b0', 6, .16, .35); Sound.play('hit'); if (h.main) { p.shake = .2; G.slow = Math.max(G.slow, .06); } } }
    if (h.t >= out && !h.back) { h.back = 1; let pulled = 0; for (const e of h.hit) if (e.hitable()) { const ex = o.x - e.pos.x, ez = o.z - e.pos.z, l = hyp(ex, ez) || 1, q = Math.max(0, Math.min(24, (l - 1.8) * 2.7)); pulled++; p.deal(e, 4, 'chain', ex / l * q, 4.5, ez / l * q); } if (pulled) Sound.play('chain'); if (h.main && h.n) p.stunt(h.n > 1 ? 'Viper lash x' + h.n : 'Viper lash', 70 + h.n * 30); }
    return h.t < out + back || done(h);
  }
  if (h.k === 'anchor') {
    const k = Math.min(1, h.t / .24), up = h.t > .55 ? Math.min(1, (h.t - .55) / .22) : 0; let x = h.fx + (h.x - h.fx) * k, y = h.fy + (h.y + .7 - h.fy) * k * k, z = h.fz + (h.z - h.fz) * k; if (up) { x += (hx - x) * up; y += (hy - y) * up; z += (hz - z) * up; } h.m.position.set(x, y, z); h.m.rotation.set(1.35, h.t * 3, 0, 'YXZ'); lay(h.w, hx, hy, hz, x, y, z, 0);
    if (k >= 1 && !h.boom) { h.boom = 1; let n = 0; G.fx.ring(h.x, h.y + .1, h.z, 5.4, '#ffb02e', .5); G.fx.ring(h.x, h.y + .1, h.z, 3, '#fff0cf', .35); G.fx.burst(h.x, h.y + .3, h.z, 70, '#e8c48c', 12, .4, .8); Sound.play('heavy'); Sound.play('clang'); p.shake = .55; G.slow = Math.max(G.slow, .12); for (const e of G.foes) if (e.hitable()) { const ex = e.pos.x - h.x, ez = e.pos.z - h.z, d = hyp(ex, ez) || 1; if (d < 5.2 + e.f.r && Math.abs(e.pos.y - h.y) < 3) { n++; p.deal(e, p.wp.dmg * 2, 'slam', ex / d * 9, 10, ez / d * 9); } } if (n) p.stunt(n > 1 ? 'Falling anchor x' + n : 'Falling anchor', 120 + n * 35); }
    return h.t < .77 || done(h);
  }
  // chains from you to everyone at once, then one cut
  for (const q of h.L) { const e = q.e; q.w.visible = !e.gone && e.state !== 'dead' && !h.cut; if (q.w.visible) { lay(q.w, hx, hy, hz, e.pos.x, e.pos.y + e.f.h * .55, e.pos.z, Math.sin(h.t * 30) * .12); if (h.mode === 'tent' && !e.f.boss) { e.vel.x *= .8; e.vel.z *= .8; } } }
  if (h.t > (h.mode === 'well' ? .5 : .85) && !h.cut) { h.cut = 1; Sound.play('hit'); Sound.play('heavy'); p.shake = .5; G.slow = Math.max(G.slow, .14); for (let i = 0; i < 4; i++) G.fx.slash(o.x, o.y + .7 + i * .3, o.z, p.yaw + i * TAU / 4, h.mode === 'well' ? 5.5 : 9, '#fff0cf', rand(-.4, .4), .9); G.fx.ring(o.x, o.y + .1, o.z, h.mode === 'well' ? 6 : 12, '#ffd257', .5); for (const { e } of h.L) if (e.hitable()) { const x = e.pos.x - o.x, z = e.pos.z - o.z, l = hyp(x, z) || 1; p.deal(e, p.wp.dmg * 1.6, 'blade', x / l * 14, 8, z / l * 14); } }
  if (h.t < 1.1) return true; G.world.scene.remove(h.m); for (const q of h.L) q.w.dispose(); return false;
}
