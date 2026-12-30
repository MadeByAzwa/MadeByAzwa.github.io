// The rooftops: the thief, the guards who chase you, and the bags of silver
import * as THREE from 'three';
import { net } from './net.js';
import { G, Foe } from './game.js';
import { hyp, clamp, lerp, rand, Sound } from './util.js';
import { inLane } from './lane.js'; import { inWay } from './waste.js';
import { NODES, ROOFS, NEAR, way, local } from './course.js';

const REST = 180, BAG = 600; // seconds the thief lies low and a bag takes to come back, dirhams in a bag
const on = (n, p, m = .5) => { const [a, b] = local(n, p.x, p.z); return Math.abs(a) < n.w / 2 + m && Math.abs(b) < n.l / 2 + m && p.y > n.h - .4 && p.y < n.h + 6; };
const which = p => { for (let i = 0; i < ROOFS.length; i++) if (on(ROOFS[i], p)) return i; return -1; };
export const outside = p => hyp(p.x, p.z) > G.world.R + 1.1 && !(p.z > 0 && Math.abs(p.x) < 6.2) && !(p.y < 6 && inLane(p.x, p.z, .3)) && !(p.y < 7 && inWay(p.x, p.z, .3));
const LAST = NODES.length - 1; export const thiefIn = () => Math.max(0, Math.ceil(((G.save.thiefAt || 0) - Date.now()) / 1000)); const clock = s => (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); export const thiefText = () => { if (G.save.thief === false) return 'Rooftops  ·  take a bag of silver and the guards come after you'; const s = thiefIn(); return s ? 'Rooftops  ·  the thief is lying low for ' + clock(s) : 'Rooftops  ·  the thief is up there now'; };
const back = p => { const q = safe.get(p); if (q) p.pos.set(q.x, q.y + .1, q.z); else p.pos.set(-7, 0, -1 + p.i); p.vel.set(0, 0, 0); p.set('idle', 1); p.rope = null; G.world.fadeOut = .7; }, safe = new WeakMap();

class Chase {
  constructor(p, thief) {
    this.p = p; this.at = Math.max(0, which(p.pos)); this.route = new Set([this.at]); this.t = 0; this.next = thief ? 3 : 1; this.caught = !thief; this.gone = thief ? 0 : 1; this.hunt = !!thief; this.end = 0; G.wave = 1; G.safe = false; p.hp = p.maxHp; p.inv = 1; Sound.play('horn');
    if (thief) { this.thief = this.add('thief', 3); this.past = [3]; G.ui.banner('Stop, thief!', 'He has a bag of the merchants’ silver, and the guards think you took it', 3); } else G.ui.banner('The guards saw you!', 'Get back to the courtyard to keep the silver', 2.4);
  }
  get label() { return this.gone || this.caught ? 'Lose the guards' : 'Catch the thief'; }
  add(type, k) { const n = ROOFS[k], e = new Foe(type, G.id++, n.x, n.z, 0); e.pos.y = n.h; e.node = k; e.cd = .8; G.foes.push(e); G.fx.ring(n.x, n.h, n.z, 1.4, type === 'thief' ? '#ffc848' : '#ff4a2a', .5); return e; }
  // Where the thief wants to go next: away from you, and not in circles
  flee(k) { const q = this.p.pos, L = NEAR[k].map(j => { const n = ROOFS[j], d = hyp(n.x - q.x, n.z - q.z); return [d - (this.past.includes(j) ? 9 : 0) + NEAR[j].length * .8 + rand(3) - (j === this.at ? 30 : 0), j]; }).sort((a, b) => b[0] - a[0]); return L.length ? L[0][1] : k; }
  // Moves anyone who lives on the roofs. True when it handled the movement
  runner(e, dt, s) {
    if (['dead', 'leap'].includes(s)) return false; const p = e.pos, k = e.node, n = ROOFS[k], thief = e.type === 'thief', dp = hyp(p.x - this.p.pos.x, p.z - this.p.pos.z);
    if (s === 'hurt' || s === 'stun') { if (!on(n, p, .6) && p.y < n.h - 1.5) { if (thief) { p.set(n.x, n.h, n.z); e.vel.set(0, 0, 0); e.set('idle'); } else { e.gone = true; e.rig.dispose(); } return true; } return false; }
    if (thief && e.to0 === undefined && !this.caught && (dp < 14 || this.at === k)) e.to0 = this.flee(k); let go = thief ? e.to0 ?? k : this.at === k ? k : way(this.at).nx[k]; if (go < 0) go = k;
    if (go === k) { const [a, b] = local(n, p.x, p.z), la = clamp(a, -n.w / 2 + .5, n.w / 2 - .5), lb = clamp(b, -n.l / 2 + .5, n.l / 2 - .5), c = Math.cos(n.ry), q = Math.sin(n.ry); if (s === 'idle' && (la !== a || lb !== b)) { p.x = n.x + la * c + lb * q; p.z = n.z - la * q + lb * c; } if (thief) { e.yaw = Math.atan2(this.p.pos.x - p.x, this.p.pos.z - p.z); p.y = n.h; e.vel.set(0, 0, 0); e.show(dt, 0); return true; } return false; }
    if (s !== 'idle') return false;
    const m = ROOFS[go], dx = m.x - p.x, dz = m.z - p.z, d = hyp(dx, dz) || 1, v = e.f.spd * (thief ? dp < 9 ? 1.45 : 1.2 : 1), [a, b] = local(n, p.x + dx / d * .9, p.z + dz / d * .9); e.yaw = Math.atan2(dx, dz);
    if (Math.abs(a) > n.w / 2 - .2 || Math.abs(b) > n.l / 2 - .2) { e.lf = { x: p.x, y: p.y, z: p.z }; e.perch = { x: lerp(m.x, p.x, .16), z: lerp(m.z, p.z, .16), h: m.h }; e.node = go; e.to0 = undefined; if (thief) { this.past.push(go); if (this.past.length > 7) this.past.shift(); } e.vel.set(0, 0, 0); e.set('leap'); Sound.play('jump'); return true; }
    p.x += dx / d * v * dt; p.z += dz / d * v * dt; p.y = n.h; e.vel.set(0, 0, 0); e.show(dt, v); return true;
  }
  update(dt) {
    const p = this.p, q = p.pos; this.t += dt; if (p.ground) { const k = which(q); if (k >= 0) { this.at = k; this.route.add(k); } }
    if (p.down) { if (!this.end) { this.end = 1.8; G.ui.banner('They caught you', loot ? 'The guards take back the silver you grabbed' : 'The guards throw you back in the courtyard', 2.2); loot = 0; } if ((this.end -= dt) <= 0) { G.world.fadeOut = 1; this.home(); } return; }
    if ((this.next -= dt) < 0) { this.next = 8; const D = way(this.at).d, L = ROOFS.map((_, i) => i).filter(i => D[i] === 2 || D[i] === 3); if (L.length && G.foes.filter(e => e.type === 'watch' && e.state !== 'dead').length < 5) this.add('watch', L[Math.random() * L.length | 0]); }
    const T = this.thief; if (T && !this.caught && !this.gone) { if (T.state === 'dead' || (hyp(T.pos.x - q.x, T.pos.z - q.z) < 1.7 && Math.abs(T.pos.y - q.y) < 1.8)) { this.caught = true; if (T.state !== 'dead') { T.set('dead'); T.vel.set(0, 5, 0); } G.fx.burst(T.pos.x, T.pos.y + 1.2, T.pos.z, 60, '#e6edf1', 8, .22, 1.2, 12, 3); pay(2500, 'You caught the thief', 'The merchants pay you 2,500 dirhams'); } else if (this.t > 110) { this.gone = 1; T.gone = true; T.rig.dispose(); G.ui.banner('The thief got away', 'Get back to the courtyard', 1.8); } }
    if (!outside(q) && q.y < 4.5 && this.t > 1.5) { const all = this.hunt && NODES.every((_, i) => this.route.has(i)); if (all) { const b = G.save.roof || 0, t = Math.round(this.t * 10) / 10, rec = !b || t < b; if (rec) G.save.roof = t; pay(650 + loot, 'You lost the guards', 'The marked route in ' + t + ' seconds' + (rec ? ', your best time' : '') + '. +' + (650 + loot).toLocaleString('en') + ' dirhams'); loot = 0; } this.home(true); }
  }
  home(here) { if (this.hunt) { G.save.thiefAt = Date.now() + REST * 1000; G.ui.persist(); } for (const e of G.foes) if (e.f.roof && !e.gone) { e.gone = true; e.rig.dispose(); } G.foes = G.foes.filter(e => !e.gone); G.chase = null; G.safe = true; const p = this.p; p.down = false; p.hp = p.maxHp; p.inv = 1; p.set('idle', 1); if (!here) { p.pos.set(-7, 0, -1); p.vel.set(0, 0, 0); } }
}
function pay(n, a, b) { G.save.points += n; G.ui.persist(); Sound.play('rank'); Sound.play('gift'); G.ui.banner(a, b, 2.8); }

// ------------------------------------------------------------ Bags of silver
const mine = () => G.players.filter(p => !p.remote); let loot = 0, bags = null, built = null; export const carrying = () => loot; const spot = () => { let k; do k = 4 + Math.random() * (ROOFS.length - 4) | 0; while (bags.some(b => b.k === k)); return k; };
function bagMesh() { const g = new THREE.Group(), S = new THREE.MeshStandardMaterial({ color: '#c9924a', roughness: .9 }), M = new THREE.MeshStandardMaterial({ color: '#eef3f5', metalness: .75, roughness: .25, emissive: '#9fb4c0', emissiveIntensity: .35 }), put = (geo, m, x, y, z) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; g.add(q); return q; }; put(new THREE.SphereGeometry(.38, 14, 10), S, 0, .34, 0).scale.y = .9; put(new THREE.CylinderGeometry(.17, .11, .2, 10), S, 0, .74, 0); put(new THREE.TorusGeometry(.12, .035, 6, 14).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#a3212e' }), 0, .66, 0); for (let i = 0; i < 5; i++) { const c = put(new THREE.CylinderGeometry(.13, .13, .03, 14), M, Math.cos(i * 1.4) * .5, .03 + (i % 2) * .03, Math.sin(i * 1.4) * .5); c.rotation.x = (i % 3) * .2; } const beam = new THREE.Mesh(new THREE.CylinderGeometry(.16, .3, 5, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#dff1ff', transparent: true, opacity: .2, depthWrite: false, side: 2, blending: THREE.AdditiveBlending })); beam.position.y = 2.5; g.add(beam); return g; }
function silver(dt) {
  if (!bags) { bags = []; for (let i = 0; i < 12; i++) bags.push({ k: spot(), back: 0 }); } if (built !== G.world) { built = G.world; for (const b of bags) { b.m = bagMesh(); G.world.root.add(b.m); } }
  const now = Date.now(); for (const b of bags) { if (b.back) { if (now > b.back) { b.back = 0; b.k = spot(); } else { b.m.visible = false; continue; } } const n = ROOFS[b.k]; b.m.visible = true; b.m.position.set(n.x, n.h, n.z); b.m.rotation.y += dt * .8; for (const p of mine()) if (!p.down && hyp(p.pos.x - n.x, p.pos.z - n.z) < 1.4 && Math.abs(p.pos.y - n.h) < 1.8) { b.back = now + REST * 1000; loot += BAG; Sound.play('gift'); G.fx.burst(n.x, n.h + .6, n.z, 34, '#eef3f5', 6, .16, .9, 12, 3); if (!G.chase && p === mine()[0]) G.chase = new Chase(p, false); break; } }
  if (loot && !G.chase && mine().some(p => !outside(p.pos) && p.pos.y < 4.5)) { pay(loot, 'You got away with it', '+' + loot.toLocaleString('en') + ' dirhams'); loot = 0; }
}
export function roofs(dt) {
  for (const p of mine()) { const q = p.pos, out = outside(q); if (p.ground && q.y > 5.5) safe.set(p, { x: q.x, y: q.y, z: q.z }); if (!out && q.y < 1) safe.delete(p); if (out && !p.down && (q.y < 2.6 || (p.ground && q.y < 5))) { back(p); if (G.chase?.p === p) { p.hp -= 15; p.shake = .4; Sound.play('hurt'); if (p.hp <= 0) { p.hp = 1; p.inv = 0; p.hurt(9); } } } }
  silver(dt); if (G.chase) { G.chase.update(dt); return; } const p = mine()[0]; if (p?.ground && G.save.thief !== false && !thiefIn() && on(ROOFS[0], p.pos, 0) && outside(p.pos)) G.chase = new Chase(p, true);
}
export const leaveRoofs = () => { loot = 0; };
// What a friend's guards look like from here. You see them run after him; they only want him
const seen = new Map(), KIND = ['watch', 'thief'], POSE = ['idle', 'windup', 'strike', 'hurt', 'dead', 'stun', 'leap'], n1 = v => Number.isFinite(+v) ? clamp(+v, -400, 400) : 0;
export const chasePack = () => G.chase ? G.foes.filter(e => e.f.roof && !e.gone).slice(0, 7).map(e => [e.id % 1e6, KIND.indexOf(e.type), +e.pos.x.toFixed(1), +e.pos.y.toFixed(1), +e.pos.z.toFixed(1), +e.yaw.toFixed(1), Math.max(0, POSE.indexOf(e.state))]) : 0;
export function ghosts(peers, dt) {
  const now = G.t, W = G.world; if (net.on && G.phase === 'hub' && !G.place) for (const q of peers) if (!q.sameTab && Array.isArray(q.presence?.rf)) for (const r of q.presence.rf.slice(0, 7)) { if (!Array.isArray(r) || !KIND[r[1]]) continue; const key = q.peer + '/' + (r[0] | 0); let g = seen.get(key); if (!g || g.W !== W) { g?.e.rig.dispose(); const e = new Foe(KIND[r[1]], G.id++, n1(r[2]), n1(r[4]), n1(r[5])); e.pos.y = n1(r[3]); seen.set(key, g = { e, W }); } g.at = now; g.to = [n1(r[2]), n1(r[3]), n1(r[4]), n1(r[5])]; const s = POSE[r[6]] || 'idle'; if (s !== g.e.state) g.e.set(s); }
  for (const [k, g] of seen) { if (now - g.at > 1.2 || g.W !== W || !net.on) { g.e.rig.dispose(); seen.delete(k); continue; } const p = g.e.pos, k2 = 1 - Math.exp(-11 * dt), x = p.x, z = p.z; p.x += (g.to[0] - x) * k2; p.y += (g.to[1] - p.y) * k2; p.z += (g.to[2] - z) * k2; g.e.yaw = g.to[3]; g.e.t += dt; g.e.show(dt, Math.min(9, hyp(p.x - x, p.z - z) / Math.max(dt, .001))); }
}
export function thiefOff() { if (G.chase?.hunt) G.chase.home(true); } // switched off in the middle of a chase: he and the guards go
