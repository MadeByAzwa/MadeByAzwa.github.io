// The Sultan's favour: agree to something hard before a wave and be paid for it. What you give and what you get are always written in full, and nothing is left to luck
import { G } from './game.js';
import { Sound } from './util.js';
import * as feats from './feats.js';
const cash = w => 1500 + 500 * w;
export const FAVOURS = [
  { id: 'half', risk: 'You start the next wave with half your health', gain: () => 'Pick two rewards after it', on: p => { p.hp = Math.min(p.hp, p.maxHp * .5); }, win: () => { G.twice = 1; } },
  { id: 'iron', risk: 'Weapon hits do half damage next wave. Use kicks, slams and traps', gain: w => '+' + cash(w).toLocaleString('en') + ' dirhams', win: (p, w) => { G.save.points += cash(w); } },
  { id: 'heal', risk: 'Nothing heals you next wave', gain: () => '20 more health until the run ends', win: p => { p.maxHp += 20; p.hp += 20; } },
  { id: 'twice', risk: 'Every hit hurts you twice as much next wave', gain: () => '25% more weapon damage until the run ends', win: p => { p.m.dmg *= 1.25; } },
  { id: 'bare', risk: 'No shield next wave', gain: w => '+' + cash(w).toLocaleString('en') + ' dirhams', ok: () => G.players.some(p => !p.remote && !p.sh.none), win: (p, w) => { G.save.points += cash(w); } },
  { id: 'slow', risk: 'You move 20% slower next wave', gain: () => 'Move 10% faster until the run ends', on: p => { p.m.spd *= .8; }, off: p => { p.m.spd /= .8; }, win: p => { p.m.spd *= 1.1; } }
];
export const open = boss => G.kind === 'arena' && !G.daily && !G.map && !G.md && !G.train && G.wave >= 2 && G.mode !== 'boss' && !boss(G.wave + 1);
export function offer() { const L = FAVOURS.filter(f => !f.ok || f.ok()); return L[(G.favN = (G.favN || 0) + 1, G.favN - 1) % L.length]; } // always the next one on the list
export const has = (p, id) => p.fav === id && G.phase === 'fight';
export function begin() { feats.wave(); const f = G.favour; G.favour = null; for (const p of G.players) if (!p.remote) { p.fav = f ? f.id : null; p.taken0 = p.taken; if (f?.on) f.on(p); } if (f) setTimeout(() => { if (G.phase === 'fight') G.ui?.banner('The Sultan is watching', f.risk, 2.6); }, 2700); }
export function end(win) { // before anyone is helped up
  let paid = null; for (const p of G.players) if (!p.remote) { const f = FAVOURS.find(f => f.id === p.fav); p.fav = null; if (win) feats.clean(!p.down && p.taken === p.taken0, G.boss); if (!f) continue; f.off?.(p); if (win && !p.down) { if (!paid || !/dirhams|two/.test(f.gain(G.wave))) f.win(p, G.wave); paid = f; } }
  if (paid) { feats.inRun('favrun'); Sound.play('buy'); G.ui?.trick(G.players.find(p => !p.remote), 'The Sultan keeps his word', 300, 1); G.ui?.persist(); } return paid;
}
export function clear() { G.favour = null; G.twice = 0; G.favN = 0; for (const p of G.players) { p.fav = null; p.taken0 = -1; } }
