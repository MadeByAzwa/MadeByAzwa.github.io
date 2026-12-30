// Game modes, the random rules, and the freed prisoners who fight beside you
import { Wander } from './wander.js';
import * as THREE from 'three';
import { G, Foe, beginWave, finish, host } from './game.js';
import { MODS, MODES, PRISONERS, CREW } from './data.js';
import { hyp, rand, pick, clamp, Sound, TAU } from './util.js';
import { net } from './net.js';
import { OilDig } from './oil.js';
import { DUELISTS, STRANGERS } from './duel.js';

const COL = ['#1fb5b0', '#e0383a'], NAME = ['Teal', 'Red']; export const VERSUS = ['teams', 'flag', 'tag', 'duel'];
const locals = () => G.players.filter(p => !p.remote), alone = () => G.players.length === 1;
const far = (a, b) => hyp(a.x - b.x, a.z - b.z);

// ------------------------------------------------------------ Versus modes
class Versus {
  constructor() { this.s = [0, 0]; this.T = 240; this.e = null; this.bots = []; this.ko = new Map(); this.assign(); for (const p of G.players) this.dress(p); }
  size() { return 2; }
  split() { const n = G.players.length, s = this.size(); return p => s === 1 ? p.i % 2 : n <= 2 ? 0 : n === 3 ? (p.i === 2 ? 1 : 0) : p.i < 2 ? 0 : 1; }
  assign() { const f = this.split(); for (const p of G.players) p.team = f(p); }
  dress(p) { p.rig.C?.color.set(p.team ? '#a3212e' : '#0f6d75'); p.rig.D?.color.set(p.team ? '#2a1713' : '#efe0bd'); }
  spot(t, k = 0) { const s = t ? -1 : 1; return { x: (k ? -4 : 4) * (t ? -1 : 1), z: 19 * s, yaw: t ? 0 : Math.PI }; }
  place(p, k = p.i) { const q = this.spot(p.team, k % 2); p.pos.set(q.x, .1, q.z); p.vel.set(0, 0, 0); p.yaw = q.yaw; p.cam.yaw = q.yaw + Math.PI; }
  begin() { G.wave = 1; beginWave((1 << G.world.layoutCount()) - 1, -1); this.fill(); }
  start() { for (const p of locals()) this.place(p); Sound.play('horn'); G.ui.banner('Fight!', this.sub, 1.6); this.on = true; }
  fill() { for (const t of [0, 1]) { const n = this.size() - G.players.filter(p => p.team === t).length; for (let k = 0; k < n; k++) this.bots.push({ t, k: this.size() - 1 - k, w: 0, e: this.bot('fighter', t, this.spot(t, this.size() - 1 - k)) }); } }
  bot(type, t, q) { const e = new Foe(type, G.id++, q.x, q.z, q.yaw || 0, t); e.cd = .6; G.foes.push(e); return e; }
  down(t, who) { }
  // every screen
  tick(dt) { if (G.phase !== 'fight') return; if (!this.on) this.start(); this.assign(); for (const p of locals()) if (p.down) { p.koT = (p.koT || 0) + dt; if (p.koT > 2.4) { p.koT = 0; p.revive(); p.hp = p.maxHp; this.place(p); p.inv = 2; } } this.draw?.(dt); }
  // the host keeps the score
  host(dt) {
    this.T -= dt; for (const p of G.players) { const was = this.ko.get(p); if (p.down && !was) this.down(p.team, p); this.ko.set(p, p.down); }
    for (const b of this.bots) if (b.e.gone || b.e.state === 'dead') { if (!b.w) this.down(b.t, b.e); b.w += dt; if (b.w > 2.6) { b.w = 0; b.e = this.bot('fighter', b.t, this.spot(b.t, b.k)); } }
    this.rules(dt); if (this.T <= 0 && this.e === null) this.win(this.s[0] === this.s[1] ? -1 : this.s[0] > this.s[1] ? 0 : 1);
  }
  rules() { }
  win(t) { this.e = t; this.close(); }
  close() { if (G.over) return; const L = locals(), mine = L.some(p => p.team === this.e), both = new Set(L.map(p => p.team)).size > 1; G.result = this.e < 0 ? 'A draw' : both ? NAME[this.e] + ' wins!' : mine ? 'You win!' : 'They win'; Sound.play('cheer'); finish(mine); }
  names() { const t = locals()[0]?.team || 0, both = new Set(locals().map(p => p.team)).size > 1; return both ? [NAME[0] + ' ' + this.s[0], this.s[1] + ' ' + NAME[1]] : ['You ' + this.s[t], this.s[1 - t] + ' Them']; }
  clock() { const t = Math.max(0, Math.ceil(this.T)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); }
  text() { return this.names().join('  –  ') + '  ·  ' + this.clock(); }
  marks() { return []; }
  pack() { return { s: this.s, T: Math.round(this.T), e: this.e }; }
  unpack(q) { if (Array.isArray(q.s)) this.s = [q.s[0] | 0, q.s[1] | 0]; this.T = +q.T || 0; if (q.e !== null && q.e !== undefined && this.e === null) { this.e = q.e | 0; this.close(); } }
}
class Teams extends Versus {
  constructor() { super(); this.goal = 5; this.title = this.size() === 1 ? 'One against one' : 'Two against two'; this.sub = 'First to 5 knockouts'; }
  size() { return G.players.length > 2 ? 2 : G.size === 1 ? 1 : 2; }
  down(t) { this.s[1 - t]++; Sound.play('cheer'); if (this.s[1 - t] >= this.goal) this.win(1 - t); }
}
class Flag extends Versus {
  constructor() { super(); this.title = 'Capture the flag'; this.sub = 'Bring their flag to your base'; this.T = 300; this.base = [{ x: 0, z: 20.5 }, { x: 0, z: -24 }]; this.f = [0, 1].map(t => ({ x: this.base[t].x, z: this.base[t].z, y: 0, by: 0, w: 0 })); this.m = [0, 1].map(t => this.mesh(t)); }
  spot(t, k = 0) { return { x: k ? -5 : 5, z: t ? -21 : 21, yaw: t ? 0 : Math.PI }; }
  mesh(t) {
    const S = G.world.scene, std = (c, o) => new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o }), g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 2.9, 8), std('#6b4223')), cl = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .85, 8, 1), std(COL[t], { side: 2, emissive: COL[t], emissiveIntensity: .45 })), top = new THREE.Mesh(new THREE.SphereGeometry(.11, 10, 8), std('#ffc848', { metalness: .6 })); pole.position.y = 1.45; cl.position.set(.68, 2.4, 0); top.position.y = 2.95; g.add(pole, cl, top); S.add(g);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.35, .35, 26, 12, 1, true), new THREE.MeshBasicMaterial({ color: COL[t], transparent: true, opacity: .22, depthWrite: false, side: 2, blending: THREE.AdditiveBlending })), b = this.base[t], ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, .13, 8, 36).rotateX(Math.PI / 2), std(COL[t], { emissive: COL[t], emissiveIntensity: .8 })); S.add(beam, ring); ring.position.set(b.x, .06, b.z); return { g, cl, beam };
  }
  who(by) { return by > 0 ? G.players.find(p => p.i === by - 1) : by < 0 ? G.foes.find(e => e.id === -by) : null; }
  code(q) { return q.f ? -q.id : q.i + 1; }
  all() { return [...G.players.filter(p => !p.down), ...G.foes.filter(e => e.hitable())]; }
  rules(dt) {
    this.f.forEach((f, t) => {
      const b = this.base[t]; if (f.by) { const c = this.who(f.by); if (!c || c.down || c.state === 'dead') { f.by = 0; f.w = 0; f.y = 0; G.ui.banner(NAME[t] + ' flag dropped', '', 1); return; } f.x = c.pos.x; f.z = c.pos.z; f.y = c.pos.y; const o = this.base[1 - t]; if (far(f, o) < 2.6 && !this.f[1 - t].by && far(this.f[1 - t], o) < .5) { this.s[1 - t]++; Object.assign(f, { x: b.x, z: b.z, y: 0, by: 0 }); if (!c.f) c.trick?.('Flag captured', 1500); G.ui.banner(NAME[1 - t] + ' scores!', this.names().join(' – '), 1.8); Sound.play('cheer'); if (this.s[1 - t] >= 3) this.win(1 - t); } return; }
      const home = far(f, b) < .5; if (!home && (f.w += dt) > 12) Object.assign(f, { x: b.x, z: b.z, w: 0 }); for (const q of this.all()) if (Math.hypot(q.pos.x - f.x, q.pos.z - f.z) < 1.6 && q.pos.y < 2.4) { if (q.team === t) { if (!home) { Object.assign(f, { x: b.x, z: b.z, w: 0 }); G.ui.banner(NAME[t] + ' flag returned', '', 1); } } else { f.by = this.code(q); f.w = 0; G.ui.banner(NAME[t] + ' flag taken!', '', 1.2); Sound.play('horn'); break; } }
    });
    for (const b of this.bots) { const e = b.e, m = this.f[b.t], o = this.f[1 - b.t], c = this.code(e); if (e.state === 'dead') continue; e.run = false; e.quick = 1; const mate = [...G.players, ...this.bots.map(q => q.e)].some(q => q !== e && q.team === b.t && this.code(q) === o.by); if (o.by === c) { e.goal = { ...this.base[b.t], r: .5 }; e.run = true; e.quick = .95; } else if (m.by) { e.goal = { x: m.x, z: m.z, r: .5 }; } else if (b.k === 0 || !mate && b.k === 1 && G.players.filter(p => p.team === b.t).length) { e.goal = mate ? { x: this.base[b.t].x, z: this.base[b.t].z, r: 4 } : { x: o.x, z: o.z, r: .3 }; e.run = !mate && far(e.pos, o) < 14; } else e.goal = { x: this.base[b.t].x + 3, z: this.base[b.t].z * .8, r: 3 }; }
  }
  draw(dt) { this.f.forEach((f, t) => { const m = this.m[t], c = f.by && this.who(f.by), x = c ? c.pos.x : f.x, z = c ? c.pos.z : f.z, y = c ? c.pos.y + .5 : 0; m.g.position.set(x, y, z); m.g.rotation.y = Math.sin(G.t * 2) * .2; m.beam.position.set(x, 13, z); const P = m.cl.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, Math.sin(G.t * 6 + P.getX(i) * 4) * .09 * (P.getX(i) + .65)); P.needsUpdate = true; m.g.visible = !(c && !c.remote && c.i === 0 && alone()); }); for (const p of locals()) { const f = this.f[1 - p.team], had = p.hasFlag; p.hasFlag = f.by === p.i + 1; if (p.hasFlag && !had) G.ui.trick(p, 'You have the flag. Get home!', 0, 1); } }
  marks(p) { const o = this.f[1 - p.team], m = this.f[p.team]; return p.hasFlag ? [this.base[p.team]] : m.by ? [m, o] : [o]; }
  pack() { return { ...super.pack(), f: this.f.map(f => [Math.round(f.x * 10), Math.round(f.z * 10), f.by]) }; }
  unpack(q) { if (Array.isArray(q.f)) q.f.slice(0, 2).forEach((v, t) => { if (Array.isArray(v)) Object.assign(this.f[t], { x: v[0] / 10 || 0, z: v[1] / 10 || 0, by: v[2] | 0 }); }); super.unpack(q); }
}
class Tag extends Versus {
  constructor() { super(); this.soft = true; this.title = 'Cat and mouse'; this.sub = 'Run, or catch the runner'; this.round = 0; this.len = 40; this.T = this.len; this.turns = this.order(); this.pts = this.turns.length ? {} : {}; this.assign(); }
  order() { const n = G.players.length; return n === 1 ? [1, 0, 1, 0] : Array.from({ length: n * (n === 2 ? 2 : 1) }, (_, i) => i % n + 1); } // 1-4 a player, 0 the computer
  get turn() { return this.turns?.[Math.min(this.round, this.turns.length - 1)] ?? 1; }
  assign() { for (const p of G.players) { const t = p.i + 1 === this.turn ? 0 : 1; if (p.team !== t) { p.team = t; this.dress(p); } } }
  spot(t, k = 0) { return t ? { x: k ? -6 : 6, z: -21, yaw: 0 } : { x: 0, z: 17, yaw: Math.PI }; }
  place(p) { super.place(p, p.i); }
  fill() { this.deal(); }
  start() { this.on = true; this.call(); }
  call() { G.safe = true; this.shown = this.round; for (const p of locals()) { p.team = p.i + 1 === this.turn ? 0 : 1; this.place(p); p.set('idle', 1); } const L = locals(), m = L.find(p => !p.team); Sound.play('horn'); G.ui.banner(m ? (L.length > 1 ? 'P' + (m.i + 1) + ' runs!' : 'Run!') : L.length > 1 ? 'Everyone, catch the runner!' : 'Catch the runner!', 'Round ' + (this.round + 1) + ' of ' + this.turns.length, 1.8); }
  deal() { // who the computer plays this round
    for (const e of G.foes) { e.rig.dispose(); e.gone = true; } G.foes = []; this.bots = []; this.assign(); const cats = G.players.length === 1 ? (this.turn ? 2 : 0) : G.players.length === 2 ? 1 : 0; for (let k = 0; k < cats; k++) this.bots.push({ t: 1, k, w: 0, e: this.bot('cat', 1, this.spot(1, k)) }); if (!this.turn) this.bots.push({ t: 0, k: 0, w: 0, e: this.bot('mouse', 0, this.spot(0)) }); this.T = this.len;
  }
  host(dt) {
    G.safe = true; this.T -= dt; const up = this.len - this.T, mouse = this.turn ? G.players.find(p => p.i + 1 === this.turn) : this.bots.find(b => !b.t)?.e; const cats = [...G.players.filter(p => p.i + 1 !== this.turn), ...this.bots.filter(b => b.t).map(b => b.e)];
    if (mouse?.f) { mouse.run = true; if (!(mouse.gT > G.t)) { mouse.gT = G.t + .45; let b = null, bs = -1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r = i % 2 ? 34 : 20, x = Math.sin(a) * r, z = Math.cos(a) * r, s = Math.min(...cats.map(c => Math.hypot(c.pos.x - x, c.pos.z - z))) - Math.hypot(mouse.pos.x - x, mouse.pos.z - z) * .55 - (G.world.pits.some(q => Math.hypot(q.x - x, q.z - z) < 5) ? 20 : 0); if (s > bs) { bs = s; b = { x, z, r: 1 }; } } mouse.goal = b; } }
    for (const c of cats) if (c.f) { c.quick = up < 2 ? .2 : 1; }
    const got = mouse && up > 2 && cats.some(c => far(c.pos, mouse.pos) < 1.6 && Math.abs(c.pos.y - mouse.pos.y) < 1.7); if (got || this.T <= 0 || !mouse) { this.pts[this.turn] = (this.pts[this.turn] || 0) + Math.max(0, Math.round(Math.min(up, this.len))); G.ui.banner(got ? 'Caught!' : 'Got away!', Math.round(up) + ' seconds', 1.4); Sound.play(got ? 'heavy' : 'cheer'); if (++this.round >= this.turns.length) { this.round = this.turns.length - 1; const b = Object.entries(this.pts).sort((a, c) => c[1] - a[1]); this.best = +b[0][0]; this.win(this.best); } else this.deal(); }
  }
  close() { if (G.over) return; const L = locals(), mine = L.some(p => p.i + 1 === this.e); G.result = L.length > 1 ? 'P' + this.e + ' wins!' : mine ? 'You win!' : this.e ? (G.players[this.e - 1]?.name || 'P' + this.e) + ' wins' : 'The runner wins'; for (const p of L) p.trick('Seconds survived', (this.pts[p.i + 1] || 0) * 60); finish(mine); }
  tick(dt) { if (G.phase !== 'fight') return; if (!this.on) this.start(); else if (this.shown !== this.round && !G.over) this.call(); this.assign(); G.safe = true; }
  text() { const P = this.pts, own = locals().length === 1 ? 'You ' + (P[locals()[0].i + 1] || 0) + (G.players.length === 1 ? '  –  ' + (P[0] || 0) + ' Runner' : '') : G.players.map(p => 'P' + (p.i + 1) + ' ' + (P[p.i + 1] || 0)).join('  '); return 'Round ' + (this.round + 1) + ' of ' + this.turns.length + '  ·  ' + own + '  ·  ' + Math.max(0, Math.ceil(this.T)) + ' s'; }
  marks(p) { if (!p.team) return []; const m = this.turn ? G.players.find(q => q.i + 1 === this.turn) : G.foes.find(e => !e.team && e.state !== 'dead'); return m ? [m.pos] : []; }
  pack() { return { s: this.s, T: Math.round(this.T), e: this.e, r: this.round, p: Object.entries(this.pts) }; }
  unpack(q) { this.round = clamp(q.r | 0, 0, this.turns.length - 1); if (Array.isArray(q.p)) this.pts = Object.fromEntries(q.p.slice(0, 5).map(v => [v[0] | 0, v[1] | 0])); super.unpack(q); }
}
// One on one: rounds, full health every time, and somebody worth beating
class Duel extends Versus {
  constructor() { super(); this.goal = 3; this.round = 0; this.rest = 0; this.T = 420; const k = G.players.length === 1 ? DUELISTS[G.save.foe] ? G.save.foe : 'stranger' : null; this.who = k; const D = DUELISTS[k], won = G.save.duels?.[k] || 0; this.foe = D && { ...D, name: k === 'stranger' ? STRANGERS[(won + G.runId) % STRANGERS.length] : D.name, lv: Math.min(10, won) }; this.title = D ? 'You against ' + this.foe.name : 'One on one'; this.sub = 'First to 3 rounds'; }
  size() { return G.players.length > 2 ? 2 : 1; }
  spot(t, k = 0) { const s = t ? -1 : 1; return { x: this.size() > 1 ? (k ? -3 : 3) : 0, z: 9 * s + 3, yaw: t ? 0 : Math.PI }; }
  begin() { G.wave = 1; beginWave(0, -1); this.fill(); }
  fill() { for (const t of [0, 1]) { const n = this.size() - G.players.filter(p => p.team === t).length; for (let k = 0; k < n; k++) { const q = this.spot(t, this.size() - 1 - k), D = this.foe, e = this.bot(D ? D.type : 'fighter', t, q); if (D) { const g = 1 + D.lv * .06; e.f = { ...e.f, ally: 0, boss: 0, agile: 1, name: D.name, ...(D.f || {}) }; e.f.dmg *= 1 + D.lv * .03; e.moves = D.moves || e.moves; if (D.moves) e.f.moves = D.moves; e.maxHp = e.hp = (D.f?.hp || e.f.hp) * g; e.cd = 1.3; e.bcd = 2.4; } this.bots.push({ t, e }); } } }
  start() { this.on = true; this.call(); }
  call() { this.shown = this.round; for (const p of locals()) { if (p.down) p.revive(); p.hp = p.maxHp; this.place(p); p.set('idle', 1); p.inv = 1.2; p.koT = 0; } Sound.play('horn'); G.ui.banner('Round ' + (this.round + 1), this.names().join(' – '), 1.5); }
  tick() { if (G.phase !== 'fight') return; if (!this.on) this.start(); else if (this.shown !== this.round && !G.over) this.call(); this.assign(); for (const p of locals()) p.hype = Math.max(p.hype, 30); }
  host(dt) {
    this.T -= dt; if (this.e !== null) return; if (this.rest > 0) { if ((this.rest -= dt) <= 0) { for (const b of this.bots) { b.e.rig.dispose(); b.e.gone = true; } G.foes = []; for (const s of G.shots) G.world.scene.remove(s.m); G.shots = []; this.bots = []; this.round++; this.calm = 1.2; this.fill(); } return; } if ((this.calm = (this.calm || 0) - dt) > 0) return; // friends far away need a moment to stand up
    if (this.foe?.heals) for (const b of this.bots) if (b.e.state !== 'dead' && (b.h = (b.h || 0) + dt) > 6) { b.h = 0; if (b.e.hp < b.e.maxHp * .85) { b.e.hp = Math.min(b.e.maxHp, b.e.hp + this.foe.heals); G.fx.ring(b.e.pos.x, b.e.pos.y + .1, b.e.pos.z, 1.8, '#6dffc0', .5); } }
    const out = t => ![...G.players.filter(p => p.team === t && !p.down), ...this.bots.filter(b => b.t === t && b.e.state !== 'dead' && !b.e.gone)].length, a = out(0), b = out(1); if (a || b) { const t = a ? 1 : 0; this.s[t]++; Sound.play('cheer'); if (this.s[t] >= this.goal) this.win(t); else this.rest = 2.2; } else if (this.T <= 0) this.win(this.s[0] === this.s[1] ? -1 : this.s[0] > this.s[1] ? 0 : 1);
  }
  close() { if (this.who && this.e === 0 && !G.over) { const D = G.save.duels ||= {}; D[this.who] = (D[this.who] || 0) + 1; locals()[0].score += 2500; } super.close(); }
  names() { return this.foe ? ['You ' + this.s[0], this.s[1] + ' ' + this.foe.name] : super.names(); }
  text() { return this.names().join('  –  ') + '  ·  round ' + (this.round + 1); }
  face() { return this.foe && this.bots.find(b => b.t && b.e.state !== 'dead')?.e; }
  pack() { return { ...super.pack(), r: this.round }; }
  unpack(q) { this.round = clamp(q.r | 0, 0, 8); super.unpack(q); }
}
const VS = { teams: Teams, flag: Flag, tag: Tag, duel: Duel };

// ------------------------------------------------------------ Every run starts here
G.setup = () => { G.md = null; G.mods = null; G.rules = []; G.result = ''; G.crewIds = []; for (const p of G.players) { p.team = 0; p.hasFlag = false; p.koT = 0; } if (G.kind === 'desert') { G.md = new OilDig(); return; } if (G.kind === 'waste') { G.md = new Wander(); return; } if (G.daily || G.map || G.kind !== 'arena' || !MODES[G.mode]) return; if (VS[G.mode]) G.md = new VS[G.mode](); };
const clash = [['giants', 'tiny'], ['noheal', 'vampire'], ['lava', 'ice']];
G.newRules = w => {
  const ok = d => !G.rules.includes(d) && !clash.some(c => c.includes(d.id) && G.rules.some(r => r !== d && c.includes(r.id))); if (G.mode === 'mod') { G.rules = []; while (G.rules.length < 2) { const d = pick(MODS); if (ok(d)) G.rules.push(d); } } else if (w > 1 && w % 3 === 1) { const L = MODS.filter(ok).filter(d => d.id !== 'dark' && d.id !== 'noheal'); if (L.length) G.rules.push(pick(L)); }
  G.mods = new Set(G.rules.map(r => r.id));
};
export function setRules(ids) { const k = ids.join(); if (k === (G.rules || []).map(r => r.id).join()) return; G.rules = ids.map(i => MODS.find(d => d.id === i)).filter(Boolean); G.mods = new Set(G.rules.map(r => r.id)); }

// ------------------------------------------------------------ Freed prisoners
const near = p => { for (let i = 0; i < 12; i++) { const a = rand(TAU), x = p.pos.x + Math.cos(a) * 2.2, z = p.pos.z + Math.sin(a) * 2.2, q = new THREE.Vector3(x, p.pos.y, z); G.world.resolve(q, .5); if (G.world.groundAt(q.x, q.z, .5) > -1 && Math.hypot(q.x - p.pos.x, q.z - p.pos.z) < 4) return q; } return p.pos; };
export function joinIn(id) { const p = G.players[0], q = near(p), e = new Foe(PRISONERS[id].type, G.id++, q.x, q.z, p.yaw, 0); e.crew = id; e.pos.y = Math.max(0, q.y); e.cd = .5; e.f = { ...e.f, dmg: e.f.dmg * (1 + .12 * Math.max(0, G.wave - 1)) }; G.foes.push(e); G.fx.ring(q.x, e.pos.y, q.z, 1.8, '#6dffc0', .5); return e; }
G.crewIn = () => { if (!host() || G.daily || G.md || G.kind === 'crypt') return; const L = [...new Set([...(G.save.crew || []), ...G.crewIds])].filter(i => PRISONERS[i] && G.save.freed?.[i]); for (const id of L) { const e = G.foes.find(e => e.crew === id && e.state !== 'dead'); if (!e) joinIn(id); else { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * .4); if (G.kind === 'dungeon') { const q = near(G.players[0]); e.pos.copy(q); e.vel.set(0, 0, 0); } } } };
G.crewTick = dt => { if (!host()) return; const p = G.players.find(q => !q.down) || G.players[0]; if (!p) return; for (const e of G.foes) if (e.crew && !e.still && e.state !== 'dead') { e.goal = { x: p.pos.x, z: p.pos.z, r: 4.6 }; if (hyp(e.pos.x - p.pos.x, e.pos.z - p.pos.z) > (G.kind === 'dungeon' ? 17 : 30) && p.ground) { e.pos.copy(near(p)); e.vel.set(0, 0, 0); } if (e.f.healer && G.phase === 'fight' && (e.hT = (e.hT || 0) + dt) > 8) { e.hT = 0; for (const q of locals()) if (!q.down && q.hp < q.maxHp && far(q.pos, e.pos) < 14) { q.heal(10); G.ui.trick(q, 'Maryam heals you', 0, 1); G.fx.ring(q.pos.x, q.pos.y + .1, q.pos.z, 1.8, '#6dffc0', .5); } } } };
export function camp() { // the ones you freed sit in the courtyard
  const C = G.world.camp; if (!C) return; const F = Object.keys(PRISONERS).filter(i => G.save.freed?.[i]); F.forEach((id, k) => { const a = 2.2 + k * .82, x = C.x + Math.sin(a) * 2.5, z = C.z + Math.cos(a) * 2.5, e = new Foe(PRISONERS[id].type, G.id++, x, z, Math.atan2(C.x - x, C.z - z) + Math.PI, 0); e.still = e.crew = id; G.foes.push(e); G.world.col('c', x, z, { r: .35, h: 1.8 }); G.world.stations.push({ id: 'crew', who: id, x, z, r: 1.35 }); });
}
export function cages() { // two prisoners wait in every Dungeon until everyone is free
  const W = G.world; if (!W.cages) return; const L = Object.keys(PRISONERS).filter(i => !G.save.freed?.[i]); W.cages.forEach((c, i) => { c.who = L[i] || null; if (c.who) { const e = new Foe(PRISONERS[c.who].type, G.id++, c.x, c.z, c.g.rotation.y, 0); e.still = 'cage'; c.e = e; G.foes.push(e); } else c.door.rotation.y = -1.9; });
}
export function cageNear() { const p = G.players[0], W = G.world; return W.cages?.find(c => c.who && !c.open && Math.hypot(c.x - p.pos.x, c.z - p.pos.z) < 3.3); }
export function free(c) { const id = c.who; c.open = true; c.door.rotation.y = -1.9; c.col.up = false; c.col.h = 0; (G.save.freed ||= {})[id] = 1; const L = G.save.crew ||= []; if (L.length < CREW) L.push(id); G.crewIds.push(id); if (c.e) { c.e.gone = true; c.e.rig.dispose(); G.foes = G.foes.filter(e => e !== c.e); } if (host()) joinIn(id); G.ui.persist(); Sound.play('gate'); Sound.play('cheer'); Sound.play('rank'); G.ui.banner(PRISONERS[id].name + ' is free', 'and fights beside you', 2.4); }
