// The oil dig: follow the needle, dig in the right place, and mind what else is down there.
// Where things are buried comes from the run's seed, so everyone in a game digs the same field. The host decides what each hole holds
import * as THREE from 'three';
import { G, Foe, beginWave, finish, host, hitFoe } from './game.js';
import { TAU, rng, rand, hyp, clamp, damp, Sound } from './util.js';
import { net } from './net.js';
import { fuse } from './street.js';

export const TIME = 180, GOAL = 150, DIG = 6, PRICE = 40; const [DRY, WELL, GREAT, CHEST, NEST] = [0, 1, 2, 3, 4], SIZE = { [WELL]: 2.4, [GREAT]: 3, [CHEST]: 1.8, [NEST]: 1.7 };
const locals = () => G.players.filter(p => !p.remote), rod = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), $ = id => document.getElementById(id);
const shovel = () => { const g = fuse([[rod(.035, .035, 1.3, 6), '#8a5a30', 0, .95, 0], [box(.34, .42, .05), '#b9bec4', 0, .2, 0], [box(.3, .06, .06), '#5b3418', 0, 1.6, 0]]); return g; };
const rig = big => { const L = []; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) L.push([rod(.07, .1, 4.4, 6), '#7a4a26', x * .62, 2.1, z * .62, -z * .19, 0, x * .19]); for (const y of [1, 2.2, 3.3]) { const w = 1.9 - y * .4; for (const e of [-1, 1]) L.push([box(w, .08, .08), '#5b3418', 0, y, e * w / 2], [box(.08, .08, w), '#5b3418', e * w / 2, y, 0]); } L.push([box(.6, .12, .6), big ? '#f0b542' : '#a3212e', 0, 4.25, 0]); const g = fuse(L); if (big) g.scale.setScalar(1.5); return g; };

export class OilDig {
  constructor() {
    this.title = 'Oil dig'; this.sub = 'The needle swings when oil is near'; this.dig = true; this.T = TIME; this.e = null; this.holes = []; this.drawn = 0; this.things = []; this.live = new Map(); this.rods = []; this.bub = 0; const r = rng(G.runId + 77), W = G.world; for (const p of G.players) p.team = 0;
    const put = (k, n, near, gap) => { for (let i = 0, t = 0; i < n && t < 400; t++) { const a = r() * TAU, d = near + Math.sqrt(r()) * (W.R - 5 - near), x = Math.sin(a) * d, z = Math.cos(a) * d; if (this.things.some(q => hyp(q.x - x, q.z - z) < gap) || W.cols.some(c => hyp(c.x - x, c.z - z) < (c.r || 1) + 2.6)) continue; this.things.push({ k, x, z }); i++; } }; put(GREAT, 1, 26, 9); put(WELL, 9, 9, 9); put(CHEST, 5, 9, 5.5); put(NEST, 7, 9, 5.5);
  }
  begin() { G.wave = 1; beginWave(-1, -1); }
  up() { return TIME - this.T; }
  // What somebody has pumped so far: some at once, then a little every second
  barrels(i) { let n = 0; for (const h of this.holes) if (h.i === i) { const t = Math.max(0, this.up() - h.t); n += h.k === WELL ? 8 + t * .12 : h.k === GREAT ? 30 + t * .5 : 0; } return Math.floor(n); }
  feel(p) { // how strongly the needle pulls, 0 to 1, and whether it is the big one
    let s = 0, big = false, bad = false; for (const q of this.things) { if (q.k === CHEST || q.out) continue; // nests pull too, but they make it tremble
      const d = hyp(q.x - p.pos.x, q.z - p.pos.z), v = clamp(1.08 - d / (q.k === GREAT ? 30 : q.k === NEST ? 9 : 20), 0, 1); if (v > s) { s = v; big = q.k === GREAT; bad = q.k === NEST; } } return [s, big, bad];
  }
  stroke(p) { // one push of the shovel. It takes a few in the same spot
    if (p.down || !p.ground || p.digT > 0 || this.e !== null) return; const x = p.pos.x - Math.sin(p.cam.yaw) * 1.1, z = p.pos.z - Math.cos(p.cam.yaw) * 1.1; p.digT = .3; p.vel.x *= .2; p.vel.z *= .2; if (this.holes.some(h => hyp(h.x - x, h.z - z) < 1.7)) { G.ui.trick(p, 'Someone dug here already', 0, 1); return; } if (hyp(x, z) > G.world.R - 1 || G.world.cols.some(c => hyp(c.x - x, c.z - z) < (c.r || 1) + .3)) { G.ui.trick(p, 'Nothing but rock', 0, 1); return; }
    let s = this.live.get(p); if (!s || hyp(s.x - x, s.z - z) > 1.5) { if (s) G.world.root.remove(s.m); const m = new THREE.Group(), pile = new THREE.Mesh(new THREE.ConeGeometry(.9, .7, 12), new THREE.MeshStandardMaterial({ color: '#d9a765', roughness: 1 })), sh = shovel(); pile.position.set(.9, .1, 0); m.add(pile, sh); m.position.set(x, 0, z); m.rotation.y = p.cam.yaw; G.world.root.add(m); s = { x, z, n: 0, m, pile, sh }; this.live.set(p, s); }
    s.n++; s.pile.scale.setScalar(.35 + s.n * .13); s.sh.rotation.set(.35, 0, .2 * (s.n % 2 ? 1 : -1)); s.sh.position.y = -.12; p.shake = Math.max(p.shake, .12); Sound.play(s.n % 2 ? 'swing' : 'heavy'); G.fx.burst(x, .2, z, 14, '#e8c48c', 5, .28, .6); if (s.n >= DIG) { G.world.root.remove(s.m); this.live.delete(p); if (host()) this.settle(p, s.x, s.z); else net.send('dig', +s.x.toFixed(1), +s.z.toFixed(1)); }
  }
  settle(p, x, z) { // the host looks at what was under there
    if (this.e !== null || this.holes.length > 150 || this.holes.some(h => hyp(h.x - x, h.z - z) < 1.6)) return; let b = null, bd = 9; for (const q of this.things) if (!q.out) { const d = hyp(q.x - x, q.z - z); if (d < SIZE[q.k] && d < bd) { bd = d; b = q; } } this.holes.push({ x: b && b.k < CHEST ? b.x : x, z: b && b.k < CHEST ? b.z : z, k: b ? b.k : DRY, i: p.i, t: this.up() }); this.show();
    if (b?.k === NEST) for (let i = 0; i < 2; i++) { const a = rand(TAU), e = new Foe('scorpion', G.id++, x + Math.sin(a) * 1.2, z + Math.cos(a) * 1.2, a, 1); e.maxHp = e.hp = 34; e.cd = .9; G.foes.push(e); }
  }
  show() { // new holes, on every screen
    const W = G.world; for (; this.drawn < this.holes.length; this.drawn++) {
      const h = this.holes[this.drawn], p = G.players.find(q => q.i === h.i), me = p && !p.remote, oil = h.k === WELL || h.k === GREAT, g = h.g = new THREE.Group(); g.position.set(h.x, 0, h.z); W.root.add(g); for (const q of this.things) if (!q.out && hyp(q.x - h.x, q.z - h.z) < SIZE[q.k] && (q.k === h.k)) { q.out = true; break; }
      const pit = new THREE.Mesh(new THREE.CircleGeometry(oil ? h.k === GREAT ? 3.4 : 2.2 : .95, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: oil ? '#0c0a0d' : '#6b4423', roughness: oil ? .12 : 1, metalness: oil ? .4 : 0 })); pit.position.y = .035; pit.receiveShadow = true; g.add(pit); if (!oil) { const rim = new THREE.Mesh(new THREE.TorusGeometry(1, .22, 7, 18).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d9a765', roughness: 1 })); rim.scale.y = .7; g.add(rim); }
      if (oil) { const d = rig(h.k === GREAT); d.position.y = .02; g.add(d); h.jet = new THREE.Mesh(rod(.16, .3, 1, 10).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: '#120e14', roughness: .15, metalness: .35 })); g.add(h.jet); h.age = 0; W.col('c', h.x, h.z, { r: h.k === GREAT ? 1.25 : .85, h: 4.4 }); for (const q of locals()) { const a = q.pos.x - h.x, b = q.pos.z - h.z, l = hyp(a, b) || 1; if (l < 2) { q.pos.x = h.x + a / l * 2.1; q.pos.z = h.z + b / l * 2.1; } q.shake = Math.max(q.shake, h.k === GREAT ? .7 : .3); } }
      const who = me ? locals().length > 1 ? p.name + ': ' : '' : (p?.name || 'Someone') + ': '; if (h.k === GREAT) { Sound.play('roar'); Sound.play('cheer'); G.ui.banner(me ? 'The great well!' : (p?.name || 'Someone') + ' found the great well', me ? 'It never stops flowing' : '', 2.6); if (me) p.trick('The great well', 1500); } else if (me) { if (h.k === WELL) { Sound.play('cheer'); G.ui.banner('Oil!', 'It keeps pumping while you search', 1.6); p.trick('Oil strike', 400); } else if (h.k === CHEST) { Sound.play('gift'); p.trick('Buried silver', 900); G.fx.burst(h.x, .4, h.z, 40, '#e6edf1', 7, .2, 1, 12, 3); } else if (h.k === NEST) { Sound.play('hurt'); G.ui.banner('A scorpion nest!', '', 1.4); } else { Sound.play('hurt'); G.ui.trick(p, 'Dry hole', 0, 1); } }
    }
  }
  tick(dt) { // every screen
    if (G.phase !== 'fight') { this.gauge(true); return; } if (!this.on) { this.on = true; Sound.play('horn'); G.ui.banner('Find oil!', 'Dig with E, again and again. A trembling needle means scorpions', 3.4); } const up = this.up(); this.show(); G.boss = null; if (!host()) this.T = Math.max(0, this.T - dt);
    const storm = up > 78 && up < 112; G.mods ||= new Set(); if (storm !== G.mods.has('dust')) { if (storm) { G.mods.add('dust'); G.ui.banner('Sandstorm!', 'The needle can’t be trusted', 2.2); Sound.play('horn'); } else G.mods.delete('dust'); } if (this.T < 30 && !this.last) { this.last = 1; G.ui.banner('30 seconds left', '', 1.6); Sound.play('horn'); }
    for (const p of locals()) { p.hype = 40; p.digT = Math.max(0, (p.digT || 0) - dt); if (p.digs) { p.digs = false; this.stroke(p); } if (p.down) { p.koT = (p.koT || 0) + dt; if (p.koT > 3) { p.koT = 0; p.revive(); p.hp = p.maxHp; p.pos.set(p.i * 1.4, .1, 2); p.vel.set(0, 0, 0); p.inv = 2; } } } for (const s of this.live.values()) s.sh.position.y = damp(s.sh.position.y, .1, 8, dt);
    for (const h of this.holes) if (h.jet) { h.age += dt; const big = h.k === GREAT, k = big ? 1 : clamp(1 - (h.age - 5) / 3, .12, 1), y = (big ? 12 : 8) * k * Math.min(1, h.age * 2.4) * (1 + Math.sin(G.t * 17) * .04); h.jet.scale.set(1 + Math.sin(G.t * 23) * .12, y, 1); if (k > .3 && Math.random() < dt * 40) G.fx.burst(h.x + rand(-.3, .3), y, h.z + rand(-.3, .3), 2, '#17121a', 4.5, .34, 1.1, 14, 1.5); } // black rain
    if ((this.bub -= dt) <= 0) { this.bub = .5; const L = this.things.filter(q => !q.out && q.k < CHEST), q = L[Math.random() * L.length | 0]; if (q && locals().some(p => hyp(p.pos.x - q.x, p.pos.z - q.z) < 26)) G.fx.burst(q.x + rand(-1, 1), .1, q.z + rand(-1, 1), 3, '#1a141c', .8, .2, .9, -1, .8); } this.gauge();
  }
  gauge(off) { // the needle, one for each player on this screen
    const L = locals(), box = $('rods'); if (off || G.over) { box.replaceChildren(); this.rods = []; return; } if (this.rods.length !== L.length || !box.children.length) { const V = G.ui.views(L.length); box.replaceChildren(); this.rods = L.map((p, i) => { const e = $('rodT').content.firstElementChild.cloneNode(true); e.style.left = (V[i][0] + V[i][2] / 2) * 100 + '%'; e.style.bottom = (1 - V[i][1] - V[i][3]) * 100 + '%'; box.append(e); return { e, n: e.querySelector('i'), t: e.querySelector('b'), v: 0 }; }); }
    L.forEach((p, i) => { const q = this.rods[i], fast = hyp(p.vel.x, p.vel.z) > 10.5, [s, big, bad] = this.feel(p), dust = G.world.stormK > .4, shaky = fast || dust; q.v = damp(q.v, s, 6, 1 / 60); const v = clamp(q.v + Math.sin(G.t * 31) * (bad && s > .2 ? .06 : .012) + (shaky ? (Math.sin(G.t * 13) + Math.sin(G.t * 7.3)) * (fast ? .3 : .13) : 0), 0, 1); q.n.style.transform = `rotate(${-78 + v * 156}deg)`; const w = fast ? 'Too fast to read' : s > .97 ? 'Dig here!' : s > .8 ? 'Very close' : s > .5 ? 'Warm' : s > .12 ? 'Something is out there' : 'Nothing here'; if (q.t.textContent !== w && q.w !== w) { q.w = w; q.t.textContent = w; } q.e.dataset.big = big && s > .35 && !fast ? 1 : 0; });
  }
  host(dt) { this.T -= dt; if (this.T <= 0 && this.e === null) { this.e = 1; this.close(); } }
  close() {
    if (G.over) return; this.gauge(true); const L = locals(), N = G.players.map(p => [p, this.barrels(p.i)]), top = Math.max(...N.map(q => q[1])), mine = Math.max(...L.map(p => this.barrels(p.i))), solo = G.players.length === 1, first = N.filter(q => q[1] === top); for (const p of L) p.score += this.barrels(p.i) * PRICE; const S = G.save.oil ||= { best: 0 }; S.best = Math.max(S.best || 0, mine);
    G.result = solo ? mine >= GOAL ? 'You struck it rich!' : mine ? 'The field closes' : 'Nothing but sand' : first.length > 1 ? 'A draw' : L.length > 1 || !L.includes(first[0][0]) ? first[0][0].name + ' wins!' : 'You win!'; const win = solo ? mine >= GOAL : L.some(p => this.barrels(p.i) === top) && top > 0; Sound.play(win ? 'cheer' : 'horn'); this.rows = [...N.map(([p, n]) => [solo ? 'Barrels' : p.name, n]), ...(solo ? [['Goal', GOAL], ['Your best', S.best]] : [])]; finish(win);
  }
  clock() { const t = Math.max(0, Math.ceil(this.T)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); }
  text() { return (G.players.length === 1 ? this.barrels(0) + ' of ' + GOAL + ' barrels' : G.players.map(p => p.name + ' ' + this.barrels(p.i)).join('  –  ')) + '  ·  ' + this.clock(); }
  marks() { return []; }
  pack() { return { T: Math.round(this.T * 10) / 10, e: this.e, h: this.holes.slice(-90).map(h => [Math.round(h.x * 10), Math.round(h.z * 10), h.k, h.i, Math.round(h.t)]), n: this.holes.length }; }
  unpack(q) { if (Math.abs((+q.T || 0) - this.T) > .6) this.T = clamp(+q.T || 0, 0, TIME); if (Array.isArray(q.h)) { const from = (q.n | 0) - q.h.length; q.h.forEach((v, j) => { if (from + j === this.holes.length && Array.isArray(v)) this.holes.push({ x: v[0] / 10 || 0, z: v[1] / 10 || 0, k: clamp(v[2] | 0, 0, 4), i: v[3] | 0, t: +v[4] || 0 }); }); } if (q.e !== null && q.e !== undefined && this.e === null) { this.e = 1; this.show(); this.close(); } }
}
