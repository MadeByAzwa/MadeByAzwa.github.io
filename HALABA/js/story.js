// How the city comes back: the merchants you save, the Sultan's key, and Abu Azm, who trades in the Dungeon.
// The rescues happen in the normal game when you are not online. Each one is a short scene between two waves
import * as THREE from 'three';
import { G, Foe, spawn } from './game.js';
import { hyp, rand, clamp, Sound, TAU } from './util.js';
import { BITS, POWERS } from './data.js';
import { net } from './net.js';
import { fuse } from './street.js';
import * as under from './under.js';

export const CITY = ['hadi', 'zafir', 'salma', 'idris', 'rashid', 'key'], SHOPS = { armor: 'hadi', shield: 'hadi', weapon: 'zafir', forge: 'zafir', heal: 'salma', skill: 'idris', style: 'idris', look: 'hadi' };
export const NAMES = { hadi: 'Hadi', zafir: 'Zafir', salma: 'Salma', idris: 'Idris', rashid: 'Mubarak' };
// Together, what one of you has unlocked works for everyone in the room
export const own = k => !!G.save.city?.[k], lent = k => !!(net.on && G.lent?.[k]), has = k => own(k) || lent(k), cityBits = () => CITY.map(k => own(k) ? 1 : 0).join('');
export function lend(L) { const o = {}; for (const b of L) if (typeof b === 'string' && /^[01]{1,8}$/.test(b)) CITY.forEach((k, i) => { if (b[i] === '1') o[k] = 1; }); const now = CITY.map(k => o[k] ? 1 : 0).join(''); if (now === G.lentBits) return false; G.lent = o; G.lentBits = now; return true; }
export const locals = () => G.players.filter(p => !p.remote);
export const KNEEL = { torso: [.42], head: [.42], armL: [-.5, 0, .2], foreL: [-1.5], armR: [-.5, 0, -.2], foreR: [-1.5], legL: [-.1], shinL: [1.65], legR: [-1.45], shinR: [1.6] }, TIED = { torso: [.12], head: [.35], armL: [.55, 0, -.35], foreL: [-.5], armR: [.55, 0, .35], foreR: [-.5] }, STAND = { torso: [.04], armL: [-.25, 0, .2], foreL: [-.6], armR: [-.25, 0, -.2], foreR: [-.6] };
const BOW = { torso: [.55], head: [.2], armL: [-.4, 0, .1], foreL: [-1.3], armR: [-.5, 0, -.1], foreR: [-1.6] };
export const say = (a, b = '', t = 2.6) => G.ui.banner(a, b, t), near = (e, r = 3) => locals().find(p => !p.down && hyp(p.pos.x - e.pos.x, p.pos.z - e.pos.z) < r);
function open(k, a, b) { (G.save.city ||= {})[k] = 1; G.ui.persist(); Sound.play('cheer'); Sound.play('rank'); say(a, b, 3.4); }
export function person(type, x, z, pose) { const e = new Foe(type, G.id++, x, z, 0, 0); e.still = 'story'; e.posed = pose; G.foes.push(e); return e; }
export const leave = e => { G.fx.burst(e.pos.x, 1, e.pos.z, 24, '#e8c48c', 4, .3, .7); e.gone = true; e.rig.dispose(); G.foes = G.foes.filter(q => q !== e); };
export function clearSpot() { // open ground near the middle, away from pits and pillars
  const W = G.world; for (const [x, z] of [[0, 10], [0, 5], [6, 8], [-6, 8], [0, -6], [9, 0], [-9, 0], [0, 16]]) if (W.groundAt(x, z, .5) > -.5 && !W.cols.some(c => c.up && c.h > .3 && hyp(c.x - x, c.z - z) < (c.r || Math.max(c.hw, c.hd)) + 2) && !W.pits.some(q => hyp(q.x - x, q.z - z) < q.r + 2.5) && !W.vents.some(q => hyp(q.x - x, q.z - z) < 3.5)) return { x, z }; return { x: 0, z: 10 };
}

// ------------------------------------------------------------ The scenes. tick gives back true when it is over
class Hadi { // a man who makes armor, in armor that does not fit
  constructor() { this.e = spawn('m_hadi', 0); this.n = 0; this.t = 0; say('One more fighter', 'The crowd wants blood', 2.6); Sound.play('horn'); }
  tick(dt) {
    const e = this.e; this.t += dt; if (this.free) { if ((this.free -= dt) <= 0) { leave(e); return true; } return false; }
    if (!e.knelt) { if (e.state === 'strike') this.sw = 1; else if (this.sw && e.state === 'idle') { this.sw = 0; e.set('stun'); e.stunT = 1.5; const p = near(e, 9); if (p) G.ui.trick(p, ['He trips over his own feet', 'He hits himself with the shield', 'He drops his helmet and picks it up'][this.n++ % 3], 0, 1); } return false; }
    if (!this.down) { this.down = 1; e.still = 'story'; e.posed = KNEEL; for (const m of e.rig.hat || []) if (m) m.visible = false; G.fx.burst(e.pos.x, 1.6, e.pos.z, 14, '#c9a24a', 5, .16, .7); e.pos.y = 0; e.vel.set(0, 0, 0); say('“Please! I only make the armor!”', 'The crowd is shouting: finish him!', 3.6); Sound.play('horn'); }
    // Nobody came? He gets up, walks over and kneels again. If he is still ignored, he slips away free, so the round can never hang
    this.w = (this.w || 0) + dt; if (this.w > 40) { this.use(); return false; } const L = locals().filter(p => !p.down).sort((a, b) => hyp(a.pos.x - e.pos.x, a.pos.z - e.pos.z) - hyp(b.pos.x - e.pos.x, b.pos.z - e.pos.z))[0];
    if (L && this.w > 7) { const x = L.pos.x - e.pos.x, z = L.pos.z - e.pos.z, d = hyp(x, z) || 1; this.go = d > (this.go ? 2.6 : 6); e.yaw = Math.atan2(x, z); if (this.go) { const sw = Math.sin(this.w * 9) * .55; e.posed = { ...STAND, legL: [sw], legR: [-sw], shinL: [Math.max(0, -sw)], shinR: [Math.max(0, sw)] }; const k = 4.2 * dt; let a = 0, hop = 0; for (const t of [0, .5, -.5, 1, -1, 1.6, -1.6]) { const q = { x: e.pos.x + Math.sin(e.yaw + t) * k, y: 0, z: e.pos.z + Math.cos(e.yaw + t) * k }, f = { x: e.pos.x + Math.sin(e.yaw + t) * 1.2, y: 0, z: e.pos.z + Math.cos(e.yaw + t) * 1.2 }; if (!G.world.resolve(f, e.f.r) && G.world.groundAt(f.x, f.z, .5) > -.5) { e.pos.x = q.x; e.pos.z = q.z; hop = 1; break; } } if (!hop) { e.pos.x += Math.sin(e.yaw) * k; e.pos.z += Math.cos(e.yaw) * k; } } else e.posed = KNEEL; }
    return false;
  }
  prompt() { return this.down && !this.free && near(this.e, 3.4) ? 'E: spare him' : ''; }
  use() { const e = this.e; e.posed = STAND; this.free = 3.4; for (const p of locals()) { p.hype = Math.max(10, p.hype - 25); G.ui.trick(p, 'The crowd boos you', 0, 1); } open('hadi', 'You spared Hadi', 'He joins your شلّة, and his armor stall is open'); }
  text() { return this.down ? 'Spare him' : 'A strange fighter'; }
  marks() { return [this.e.pos]; }
}
class Zafir { // tied to a post, with a headsman on the way
  constructor() { const q = clearSpot(); this.q = q; this.m = person('m_zafir', q.x, q.z + .1, TIED); this.post = fuse([[new THREE.CylinderGeometry(.13, .16, 3, 8), '#5b3418', 0, 1.5, 0], [new THREE.TorusGeometry(.34, .05, 6, 14), '#d8c08a', 0, 1.15, .24, Math.PI / 2]]); this.post.position.set(q.x, 0, q.z - .24); G.world.root.add(this.post); const gates = G.world.gate.map((g, i) => [hyp(g.x - q.x, g.z - q.z), i]).sort((a, b) => b[0] - a[0]); this.e = spawn('headsman', gates[0][1]); for (let i = 0; i < 2 + G.players.length; i++) G.queue.push(['soldier', 1.5 + i * 1.6]); G.waveT = 0; this.k = 0; say('They brought Zafir to be executed', 'Stop the headsman before he reaches him', 3.4); Sound.play('horn'); }
  tick(dt) {
    const e = this.e, q = this.q; if (this.end) { if ((this.end -= dt) <= 0) { G.world.root.remove(this.post); leave(this.m); return true; } return false; }
    if (e.state !== 'dead' && !e.gone) { e.goal = { x: q.x, z: q.z, r: 1.7 }; e.run = true; const d = hyp(e.pos.x - q.x, e.pos.z - q.z); if (d < 2.6 && e.state === 'idle') { this.k += dt; e.posed = { torso: [-.2], armL: [-2.7, 0, .2], armR: [-2.7, 0, -.2], foreL: [-.4], foreR: [-.4], legL: [-.2], legR: [.2] }; } else { e.posed = null; } if (this.k > 3.2) { this.lost(); return false; } }
    else { e.posed = null; if (!this.safe) { this.safe = 1; say('The headsman is down', 'Untie Zafir', 2.4); } } return false;
  }
  lost() { this.end = 2.6; for (const f of G.foes) if (f.team && f.state !== 'dead') f.die('skill'); G.queue = []; G.fx.burst(this.q.x, 1, this.q.z, 60, '#8b7d72', 6, .5, 1.2); this.m.rig.root.visible = false; Sound.play('hurt'); say('The guards dragged Zafir back to his cell', 'You can try again on your next run', 3.4); }
  prompt() { return this.safe && !this.end && near(this.m, 3.2) ? 'E: untie Zafir' : ''; }
  use() { this.end = 3.2; this.m.posed = STAND; for (const f of G.foes) if (f.team && f.state !== 'dead') f.die('skill'); G.queue = []; open('zafir', 'Zafir is free', 'His weapon stall and his forge are open'); }
  text() { return this.safe ? 'Untie Zafir' : 'Save Zafir  ·  ' + (this.k > 0 ? 'the axe is up!' : Math.max(0, Math.round(hyp(this.e.pos.x - this.q.x, this.e.pos.z - this.q.z))) + ' m'); }
  marks() { return this.safe ? [this.m.pos] : [this.e.pos]; }
}
class Rashid { // hold on until somebody gets the gate open
  constructor() { const q = clearSpot(); this.q = q; this.m = person('m_rashid', q.x, q.z, STAND); this.c = person('m_camel', q.x + 2.2, q.z - .4, null); this.hp = 100; this.T = 40; this.cd = 0; this.n = 0; say('Mubarak and his camel are trapped', 'Protect them until the gate opens', 3.4); Sound.play('horn'); }
  tick(dt) {
    if (this.end) { if ((this.end -= dt) <= 0) { leave(this.m); leave(this.c); return true; } return false; } this.T -= dt; if ((this.cd -= dt) <= 0 && this.T > 6) { this.cd = 3.6 / (.7 + .3 * G.players.length); if (G.foes.filter(f => f.team && f.state !== 'dead').length < 7) spawn(this.n++ % 5 === 4 ? 'lancer' : 'soldier', G.world.pickGate()); }
    for (const f of G.foes) if (f.team && f.state !== 'dead') { const d = hyp(f.pos.x - this.q.x, f.pos.z - this.q.z); f.run = !near(f, 5) || d < 4; f.goal = { x: this.q.x, z: this.q.z, r: 1.6 }; if (d < 2.9 && f.state === 'idle' && f.run && (f.bite = (f.bite || .5) - dt) <= 0) { f.bite = 1.5; this.hp -= 5; f.set('strike'); f.act = 'melee'; Sound.play('clang'); G.fx.burst(this.q.x, 1.2, this.q.z, 8, '#ffd48a', 5, .16, .4); } }
    if (this.hp <= 0) { this.stop(); this.m.rig.root.visible = this.c.rig.root.visible = false; Sound.play('hurt'); say('They took Mubarak back to his cell', 'You can try again on your next run', 3.4); } else if (this.T <= 0) { this.stop(); open('rashid', 'The gate is open! Mubarak rides free', 'Camel races and the oil fields are open'); } return false;
  }
  stop() { this.end = 3.2; G.queue = []; for (const f of G.foes) if (f.team && f.state !== 'dead') { f.goal = null; f.run = false; f.die('skill'); } }
  text() { return 'Protect Mubarak  ·  ' + Math.max(0, Math.ceil(this.hp)) + '%  ·  ' + Math.max(0, Math.ceil(this.T)) + ' s'; }
  marks() { return [this.m.pos]; }
}
class Key { // Nimr leaves it lying in the sand
  constructor() { const q = clearSpot(); this.q = q; const g = this.g = fuse([[new THREE.TorusGeometry(.26, .07, 8, 20), '#ffc848', 0, .62, 0], [new THREE.CylinderGeometry(.055, .055, .8, 8), '#ffc848', 0, 0, 0], [new THREE.BoxGeometry(.26, .09, .08), '#ffc848', .15, -.32, 0], [new THREE.BoxGeometry(.18, .09, .08), '#ffc848', .12, -.14, 0]]); g.material = g.material.clone(); g.material.emissive.set('#ff9a1f'); g.material.emissiveIntensity = .55; g.scale.setScalar(1.3); this.b = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 24, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#ffc848', transparent: true, opacity: .22, depthWrite: false, side: 2, blending: THREE.AdditiveBlending })); this.b.position.set(q.x, 12, q.z); G.world.root.add(g, this.b); this.t = 0; say('Nimr dropped something', 'It has the Sultan’s seal on it', 3); }
  tick(dt) { this.t += dt; this.g.position.set(this.q.x, 1.35 + Math.sin(this.t * 2.4) * .12, this.q.z); this.g.rotation.y = this.t * 1.6; if (this.end) return (this.end -= dt) <= 0; if (locals().some(p => !p.down && hyp(p.pos.x - this.q.x, p.pos.z - this.q.z) < 1.8)) { this.end = 3; G.world.root.remove(this.g, this.b); G.fx.burst(this.q.x, 1.3, this.q.z, 50, '#ffc848', 7, .2, 1); Sound.play('gift'); open('key', 'The Sultan’s key', 'It opens the lift down to the Dungeon'); } return false; }
  text() { return 'Pick up the key'; } marks() { return [this.q]; }
}
class Idris { // he only teaches people who can surprise him
  constructor() { const R = G.world.rooms[G.wave]; const c = G.world.freeAt(R, 0, .35); this.m = new Foe('m_idris', G.id++, c.x, c.z, 0, 1); this.m.test = 1; G.foes.push(this.m); this.got = []; say('“So you can fight. Can you think?”', 'Hit Idris with three different moves', 3.4); Sound.play('horn'); }
  tick(dt) {
    const e = this.m; if (this.end) { if ((this.end -= dt) <= 0) { leave(e); return true; } return false; } const k = e.lastKind; e.lastKind = null; e.hp = e.maxHp; if (k && !this.done) { const p = locals()[0]; if (this.got.includes(k)) { if (!(this.told > G.t)) { this.told = G.t + 1.4; G.ui.trick(p, 'Idris: seen it. Something else', 0, 1); } } else { this.got.push(k); Sound.play('rank'); G.ui.trick(p, this.got.length + ' of 3 moves', 0, 1); if (this.got.length >= 3) { this.done = 1; e.still = 'story'; e.posed = BOW; e.team = 0; say('“Good. You have ideas.”', '', 2.4); } } } return false;
  }
  prompt() { return this.done && !this.end && near(this.m, 3.4) ? 'E: ask Idris to join you' : ''; }
  use() { this.end = 3.2; this.m.posed = STAND; open('idris', 'Idris joins your شلّة', 'He teaches skills and fighting styles in the courtyard'); }
  text() { return this.done ? 'Talk to Idris' : 'Surprise Idris  ·  ' + this.got.length + ' of 3 moves'; } marks() { return [this.m.pos]; }
}
export const plain = () => !net.on && !G.daily && !G.map && !G.md && G.mode === 'classic';
// Called when a wave is won. True when something still has to happen first
function scene() {
  if (G.ev || !plain() || G.evWave === G.wave) return false; const w = G.wave, d = G.kind === 'dungeon', C = d ? (w === 6 && !has('idris') ? Idris : under.scene(w)) : G.kind !== 'arena' ? null : w === 1 && !has('hadi') ? Hadi : w === 4 && !has('zafir') ? Zafir : w === 6 && !has('key') ? Key : w === 8 && !has('rashid') ? Rashid : null; if (!C) return false;
  G.evWave = w; G.world.lava = G.world.dark = 0; G.world.lavaT = 0; G.decree = null; G.boss = null; for (const p of locals()) { if (p.down) p.revive(); p.hp = Math.max(p.hp, p.maxHp * .6); } G.ev = new C(); return true;
}
function evTick(dt) { if (!G.ev) return; for (const p of locals()) if (p.eHit) { p.eHit = false; if (G.ev.prompt?.()) G.ev.use(); } if (G.ev.tick(dt)) G.ev = null; }

// ------------------------------------------------------------ In the Dungeon
export function setup() { // Salma's cell in room 3 and Abu Azm's corner in rooms 5 and 8
  const W = G.world; G.azm = []; if (!W.rooms || G.map) return; const c = W.cell; if (c) { if (has('salma') || !plain()) c.door.rotation.y = -1.9; else { c.who = 'salma'; const e = person('m_salma', c.x, c.z, STAND); e.yaw = c.g.rotation.y; c.e = e; } }
  for (const k of [5, 8]) { const R = W.rooms[k], q = W.corner(R), e = person('m_azm', q.x, q.z, null); e.yaw = Math.atan2(R.x - q.x, R.z - q.z); G.azm.push({ k, e }); const g = fuse([[new THREE.BoxGeometry(2.6, .05, 1.8), '#5b2d5e', 0, .03, .9], [new THREE.BoxGeometry(2.3, .06, 1.5), '#c9a24a', 0, .032, .9], [new THREE.BoxGeometry(2.1, .07, 1.3), '#5b2d5e', 0, .034, .9], [new THREE.CylinderGeometry(.24, .2, .3, 10), '#8a5a30', -.8, .2, .8], [new THREE.CylinderGeometry(.24, .2, .3, 10), '#8a5a30', .8, .2, .8], ...[0, 1, 2, 3].map(i => [new THREE.CylinderGeometry(.03, .03, .5, 5), '#e6dfc8', .72 + i * .05, .45, .8, .2, 0, i * .25 - .3]), ...[0, 1, 2].map(i => [new THREE.OctahedronGeometry(.13, 0), '#4fbfe6', -.9 + i * .1, .42 + (i % 2) * .08, .8, i, i])]); g.position.set(q.x, 0, q.z); g.rotation.y = e.yaw; R.g.add(g); const old = W.root; W.root = R.g; W.flame(q.x + Math.cos(e.yaw) * 1.3, 1.5, q.z - Math.sin(e.yaw) * 1.3, 1.2, '#ffb84a'); W.root = old; }
}
export const cellNear = () => { const c = G.world.cell, p = locals()[0]; return c?.who && !c.open && p && hyp(c.x - p.pos.x, c.z - p.pos.z) < 3.3 ? c : null; };
export function freeSalma(c) { c.open = true; c.door.rotation.y = -1.9; c.col.up = false; c.col.h = 0; for (const p of locals()) { p.heal(p.maxHp); G.fx.ring(p.pos.x, p.pos.y + .1, p.pos.z, 2.2, '#6dffc0', .6); } Sound.play('gate'); open('salma', 'Salma is free', 'She heals you, and her potion stall is open'); const e = c.e; setTimeout(() => { if (G.foes.includes(e)) leave(e); }, 5000); }
export const azmNear = () => { const p = locals()[0], a = G.kind === 'dungeon' && G.phase === 'walk' && p && G.azm?.find(q => q.k === G.wave && hyp(q.e.pos.x - p.pos.x, q.e.pos.z - p.pos.z) < 4); return a || null; };
// Every monster down here leaves something he can use
export const FULL = 12; // the pouch holds this many of each
export function pocket(p, type, at) { const b = Object.keys(BITS).find(k => BITS[k].from === type); if (!b || G.kind !== 'dungeon' || G.map || p.remote) return; const n = BITS[b].n, S = G.save.bits ||= {}; if ((S[b] || 0) >= FULL) { if (!p.toldFull) { p.toldFull = 1; G.ui.trick(p, 'Your pouch is full of ' + BITS[b].name, 0, 1); } return; } S[b] = Math.min(FULL, (S[b] || 0) + n); G.ui.trick(p, '+' + n + ' ' + (n === 1 ? BITS[b].one : BITS[b].name), 0, 1); if (at) G.fx.burst(at.x, at.y + 1, at.z, 8, BITS[b].col, 4, .16, .8, 9, 3); }
export const pays = k => Object.entries(POWERS[k].cost).every(([b, n]) => (G.save.bits?.[b] || 0) >= n);
export function trade(k) { if (!pays(k)) return false; for (const [b, n] of Object.entries(POWERS[k].cost)) G.save.bits[b] -= n; if (G.phase === 'hub') G.save.pw = k; else for (const p of locals()) { p.pw = k; p.bone = k === 'bone' ? 1 : 0; } G.ui.persist(); Sound.play('rank'); return true; }

// ------------------------------------------------------------ What the powers do. The host runs them for everyone
export function struck(e, by, kind) { // each hit on an enemy
  const k = by?.pw; if (!k || e.state === 'dead') return 0; const boss = e.f.boss; if (k === 'venom') e.poison = Math.max(e.poison || 0, boss ? 3 : 4.5); else if (k === 'fire') e.burn = Math.max(e.burn || 0, boss ? 1 : 1.8); else if (k === 'frost') { if (e.ice > 0 && kind === 'kick') { e.ice = 0; G.fx.burst(e.pos.x, e.pos.y + 1, e.pos.z, 40, '#bfeaff', 9, .26, .7); Sound.play('clang'); return 45; } e.chill = (e.chill || 0) + 1; if (e.chill >= (boss ? 9 : 4)) { e.chill = 0; e.ice = boss ? 1 : 2.4; G.fx.ring(e.pos.x, e.pos.y + .1, e.pos.z, 2, '#bfeaff', .5); return -1; } } return 0;
}
class Copy { // a figure of sand that looks enough like you
  constructor(x, z, yaw, team) { this.pos = new THREE.Vector3(x, 0, z); this.vel = new THREE.Vector3(); this.team = team; this.state = ''; this.down = false; this.t = 3.2; this.lure = 1; const m = this.m = fuse([[new THREE.CapsuleGeometry(.24, .5, 4, 10), '#e8c48c', 0, 1.15, 0], [new THREE.SphereGeometry(.17, 12, 9), '#f0d3a0', 0, 1.72, 0], [new THREE.CylinderGeometry(.11, .13, .8, 8), '#d9ae6c', -.13, .42, 0], [new THREE.CylinderGeometry(.11, .13, .8, 8), '#d9ae6c', .13, .42, 0], [new THREE.CylinderGeometry(.07, .08, .7, 7), '#e8c48c', -.36, 1.15, .1, -.4], [new THREE.CylinderGeometry(.07, .08, .7, 7), '#e8c48c', .36, 1.15, .1, -.4]]); m.position.copy(this.pos); m.rotation.y = yaw; G.world.root.add(m); }
  hurt() { this.t = Math.min(this.t, .12); return true; }
  end() { this.down = true; G.world.root.remove(this.m); G.fx.burst(this.pos.x, 1, this.pos.z, 34, '#e8c48c', 5, .3, .8); }
}
export function decoy(x, z, yaw, team = 0) { (G.copies ||= []).push(new Copy(x, z, yaw, team)); if (G.copies.length > 4) G.copies.shift().end(); }
function powers(dt) {
  for (const c of G.copies || []) { c.t -= dt; if (Math.random() < dt * 12) G.fx.burst(c.pos.x, rand(.2, 1.7), c.pos.z, 1, '#e8c48c', .8, .16, .6, 5, .2); if (c.t <= 0) c.end(); } G.copies = (G.copies || []).filter(c => !c.down);
  for (const p of G.players) { const k = p.remote ? p.q?.pw : p.pw; if (p.remote) p.pw = POWERS[k] ? k : null; if (!p.pw || p.down) continue; if (p.pw === 'fire' && p.state === 'slide' && !(p.trT > G.t)) { p.trT = G.t + .07; (G.trail ||= []).push({ x: p.pos.x, z: p.pos.z, y: p.pos.y, t: 2.6 }); } if (p.pw === 'sand' && !p.remote) { const f = p.state === 'flip' || p.state === 'dash'; if (f && !p.wasF && !(p.cpT > G.t) && G.phase === 'fight') { p.cpT = G.t + 2.5; decoy(p.pos.x, p.pos.z, p.yaw, p.team); net.send('copy', +p.pos.x.toFixed(1), +p.pos.z.toFixed(1), +p.yaw.toFixed(1)); } p.wasF = f; } }
  G.trail = (G.trail || []).filter(f => { f.t -= dt; if (Math.random() < dt * 14) G.fx.burst(f.x + rand(-.3, .3), f.y + .1, f.z + rand(-.3, .3), 1, Math.random() < .5 ? '#ff7a1a' : '#ffc23a', 1.2, .4, .5, -9, 2); for (const e of G.foes) if (e.team && e.hitable() && e.pos.y < f.y + 1 && hyp(e.pos.x - f.x, e.pos.z - f.z) < 1 + e.f.r) e.burn = Math.max(e.burn || 0, 1.6); return f.t > 0; });
}
// Everything starts over with a new run
export function fresh() { G.scene = scene; G.evTick = evTick; G.powers = powers; G.ev = null; G.evWave = -1; G.copies = []; G.trail = []; G.azm = []; }
