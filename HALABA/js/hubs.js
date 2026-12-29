// What you can do in the quiet places: the Dungeon's hall, the room above the Crypt, and the camel camp
import { G } from './game.js';
import { PRISONERS, CREW, FOES, RUNS, BOSSES } from './data.js';
import { hyp, clamp, Sound } from './util.js';
import * as places from './places.js';
import * as under from './under.js';
import * as crypt from './crypt.js';
import * as camp from './camp.js';
import { net } from './net.js';
import { tr } from './lang.js';

let C = null, out = null; export const init = c => { C = c; }; // everything the page lends us
const cryptOpen = () => !!G.save.crypt;
// A sheet with a list of things to buy or choose. rows: [name, text, button, on, action, class]
export function list(title, sub, rows, note = '') {
  const { $, el, show } = C; $('trt').textContent = title; $('trs').textContent = sub; $('trn').textContent = note; const L = $('trg'); L.replaceChildren(); for (const [n, t, b, on, f, dim] of rows) { const r = el('div', 'good' + (on === 'on' ? ' on' : '')), x = el('div'); x.append(el('b', '', n), el('span', '', t)); r.append(x); if (b) { const q = el('button', '', b); q.disabled = on === 'on' || on === 'no'; if (dim) q.classList.add('alt'); if (f) q.onclick = f; r.append(q); } L.append(r); } if (!$('trade').classList.contains('on')) { Sound.play('ui'); show('trade'); }
}
export function enter(id, from) {
  out = null; const W = G.world; if (id === 'cellar') { if (from === 'hub') { W.arr = 2.3; W.liftUp.position.y = 16; } under.apply(); under.settle(W, PRISONERS); W.setGate(cryptOpen()); if (cryptOpen()) { W.gateCol.up = false; W.gateCol.h = 0; } } if (id === 'tomb') { const e = under.stand('m_trader', W.azm); W.col('c', W.azm.x, W.azm.z, { r: .4, h: 1.8 }); } if (id === 'camp') camp.enter(W); paint();
}
export const paint = () => { const W = G.world; if (W?.slab1) C.boards.paint(W.slab1); };
const mealPanel = () => list('Dabbous', 'One bowl each. It lasts until the run is over', under.MEALS.map((m, i) => [m[0], m[1], G.save.meal === i + 1 ? 'Eating' : 'Eat', G.save.meal === i + 1 ? 'on' : '', () => { G.save.meal = i + 1; C.persist(); Sound.play('gift'); mealPanel(); }]), 'It waits for your next run in the Dungeon');
const mapPanel = () => { const N = under.ROOMS, best = G.save.bests.droom || 0; list('Noura’s map', 'Fifteen rooms. She draws the ones you have seen', N.map((n, i) => { const b = RUNS.dungeon.bosses[i + 1], seen = i < best; return [(i + 1) + '. ' + tr(seen ? n : '???'), seen ? (b ? tr('Boss') + ': ' + tr(FOES[b].name) : '') : '', '', '']; })); };
export function shop() { const S = G.save.tomb ||= {}, D = G.save.dinars || 0; list('The Stranger', '“Gold. Only gold. It is the one thing that does not rot.”', [...Object.entries(crypt.STALL).map(([k, [n, t, c]]) => [n, t, S[k] ? 'Yours' : c + ' dinars', S[k] ? 'on' : D < c ? 'no' : '', () => { G.save.dinars -= c; S[k] = 1; Sound.play('buy'); C.persist(); shop(); }]), ...(G.save.andalus ? [['A gold dinar stamped “al-Andalus”', 'It came a long way to end up here. This one is not for sale', '', 'on']] : [])], D.toLocaleString('en') + ' dinars'); }
export function trade(first) { // in between two rooms
  const W = G.world, T = W.trader, p = C.locals()[0], D = G.save.dinars || 0; if (!T || !p) return; T.sold ||= {}; list('The Stranger', '“You again. Or somebody wearing your face.”', crypt.TRADE.map(([n, t, c, f], i) => { const cost = c(); return [n, t, T.sold[i] ? 'Sold' : cost + ' dinars', T.sold[i] ? 'on' : D < cost ? 'no' : '', () => { G.save.dinars -= cost; T.sold[i] = 1; Sound.play('buy'); C.persist(); if (f) { for (const q of C.locals()) f(q); trade(); } else C.cryptPick(() => C.show(null)); }]; }), D.toLocaleString('en') + ' dinars');
}
const startPanel = go => list('The sealed door', 'Where do you want to go in?', [[tr('From the start'), 'The only way that counts for the scoreboard', 'Go', '', () => go(0)], [tr('Room 4'), 'Jabir’s first shortcut', 'Go', '', () => go(3), 1], [tr('Room 7'), 'Jabir’s second shortcut', 'Go', '', () => go(6), 1]]);

export function tick(dt, use) {
  const { $, put, MENU } = C, W = G.world, p = C.locals()[0], pr = $('prompt'), guest = net.on && !net.host; places.live(W, dt, G.fx, Sound); if (G.place === 'camp') camp.tick(dt);
  if (W.arr > 0) { // riding down
    pr.hidden = true; W.arr = Math.max(0, W.arr - dt); const k = W.arr / 2.3, y = 16 * k * k * (3 - 2 * k); W.liftUp.position.y = y; for (const q of C.locals()) { q.pos.set((q.i - (G.players.length - 1) / 2) * .8, .18 + y, W.liftUp.position.z); q.vel.set(0, 0, 0); q.ground = true; } if (!W.arr) { Sound.play('gate'); for (const q of C.locals()) { q.pos.y = .18; q.shake = .25; } } return;
  }
  if (out) { // walking out of here
    pr.hidden = true; out.t += dt; if (W.door && out.door) { const k = clamp(out.t / 1.1, 0, 1); W.door.l0.rotation.y = -k * 1.5; W.door.l1.rotation.y = k * 1.5; W.seal.visible = W.seal2.visible = false; if (W.doorCol) { W.doorCol.up = false; W.doorCol.h = 0; } if (out.t > .8) for (const q of C.locals()) { q.pos.x += (0 - q.pos.x) * Math.min(1, dt * 2.5); q.pos.z = Math.min(W.R - .8, q.pos.z + dt * 3.4); q.cam.yaw += Math.atan2(Math.sin(Math.PI - q.cam.yaw), Math.cos(Math.PI - q.cam.yaw)) * Math.min(1, dt * 4); q.cam.pitch *= 1 - Math.min(1, dt * 4); } } if (out.well) { const w = W.well; for (const q of C.locals()) { let a = q.pos.x * w.s + q.pos.z * w.c, l = q.pos.x * w.c - q.pos.z * w.s; a += dt * 3.3; l *= 1 - Math.min(1, dt * 3); q.pos.set(a * w.s + l * w.c, -Math.max(0, a - w.A0) * .667, a * w.c - l * w.s); q.vel.set(0, 0, 0); q.ground = true; const y = Math.atan2(w.s, w.c) + Math.PI; q.cam.yaw += Math.atan2(Math.sin(y - q.cam.yaw), Math.cos(y - q.cam.yaw)) * Math.min(1, dt * 5); q.cam.pitch += (.28 - q.cam.pitch) * Math.min(1, dt * 3); } } if (out.lift) { const y = Math.max(0, out.t - .4) ** 2 * 3; W.liftUp.position.y = y; for (const q of C.locals()) { q.pos.set((q.i - (G.players.length - 1) / 2) * .8, .18 + y, W.liftUp.position.z); q.vel.set(0, 0, 0); } } $('fade').style.opacity = clamp((out.t - out.at + .5) / .5, 0, 1); if (out.t > out.at) { const f = out.f; out = null; f(); C.fadeIn(1); } return;
  }
  const down = () => { out = { t: 0, at: 2.3, f: () => C.toPlace('tomb', 'cellar'), well: 1 }; Sound.play('gate'); }; if (W.well && cryptOpen()) { const a = p.pos.x * W.well.s + p.pos.z * W.well.c, l = p.pos.x * W.well.c - p.pos.z * W.well.s; if (a > W.well.A0 + .1 && a < W.well.A1 && Math.abs(l) < W.well.w) { down(); return; } }
  if (W.home && p.pos.z < W.home && Math.abs(p.pos.x) < 4) { out = { t: 0, at: .55, f: () => C.toHub() }; return; }
  const s = W.stations.filter(s => hyp(s.x - p.pos.x, s.z - p.pos.z) < s.r).sort((a, b) => hyp(a.x - p.pos.x, a.z - p.pos.z) - hyp(b.x - p.pos.x, b.z - p.pos.z))[0]; pr.hidden = !s || MENU(); if (!s) return; const say = (t, f) => { put(pr, t); if (use && !MENU() && f) f(); }, leave = (at, f, o = {}) => { out = { t: 0, at, f, ...o }; Sound.play('gate'); };
  const ready = k => say('E: tell everyone you are ready  ·  The host starts', () => { if (tick.w > G.t) return; tick.w = G.t + 4; net.send('want', k); C.banner('You are ready', 'Waiting for the host to start.', 2); });
  if (s.id === 'board') return say('E: scoreboard', () => C.boards.panel(W.slab1?.kind || 'camel'));
  if (s.id === 'crew') return say(PRISONERS[s.who].name + '  ·  ' + PRISONERS[s.who].text + '  ·  ' + (G.save.crew.includes(s.who) ? 'E: stay here' : G.save.crew.length >= CREW ? 'You already have ' + CREW + ' with you' : 'E: come with me'), () => { const L = G.save.crew, i = L.indexOf(s.who); if (i >= 0) L.splice(i, 1); else if (L.length < CREW) L.push(s.who); Sound.play('buy'); C.persist(); });
  if (G.place === 'cellar') {
    if (s.id === 'up') return say('E: ride the lift back up', () => leave(2.6, () => C.toHub(), { lift: 1 })); if (s.id === 'azm') return say('Abu Azm  ·  E: trade with him', () => C.azm(true));
    if (s.id === 'door') { if (guest) return ready('dungeon'); return say('E: open the sealed door', () => { const go = k => { C.show(null); G.skip = k; leave(2.5, () => C.depart('dungeon'), { door: 1 }); }; if (under.saved('jabir') && !net.on) startPanel(go); else go(0); }); }
    if (s.id === 'crypt') { if (!cryptOpen()) return say('The way down to the Crypt is locked  ·  The Ifrit Below has the key', () => Sound.play('clang')); return say('E: go down to the Crypt', down); }
    if (s.id === 'dabbous') { const m = G.save.meal; return say(m ? under.MEALS[m - 1][0] + '  ·  E: choose something else' : 'Dabbous  ·  E: eat before the run', mealPanel); } if (s.id === 'noura') return say('Noura  ·  E: look at her map', mapPanel); const q = under.PEOPLE[s.id]; if (q) return say(q.name + '  ·  ' + q.gives);
  }
  if (G.place === 'tomb') { if (s.id === 'up') return say('E: back up to the Dungeon', () => leave(.7, () => C.toPlace('cellar', 'tomb'))); if (s.id === 'shop') return say('The Stranger  ·  E: spend your dinars', shop); if (s.id === 'door') { if (guest) return ready('crypt'); return say('E: walk into the mist', () => leave(1.2, () => C.depart('crypt'))); } }
  if (G.place === 'camp') return camp.use(s, say, leave, { ...C, list, guest, ready });
}
