// The Sultan's trials: hard things to do, each paid once
import { G } from './game.js';
import { Sound } from './util.js';
export const TRIALS = [
  ['kills', 500, 10000, 'The butcher', 'Beat 500 enemies'], ['kills', 5000, 101000, 'The name they whisper', 'Beat 5,000 enemies'],
  ['air1', 6, 12500, 'Nothing touches the sand', 'Beat 6 enemies in the air in one wave'], ['air', 300, 30500, 'Hawk of the arena', 'Beat 300 enemies in the air'],
  ['trap1', 7, 15500, 'Let the arena do it', 'Beat 7 enemies in one wave with spikes, pits, fire, maces or chariots'], ['trap', 250, 35000, 'The arena is mine', 'Beat 250 enemies with the arena itself'],
  ['parryrun', 12, 20000, 'Wall of iron', 'Land 12 perfect parries in one run'],
  ['combo', 100, 30500, 'They are standing', 'Reach a combo of 100 moves'], ['combohard', 250, 151000, 'They have lost their voices', 'Reach a combo of 250 moves on Hard'],
  ['gloryt', 120, 40500, 'Loved by thousands', 'Stay GLORIOUS for 2 minutes without dropping'],
  ['cleanrow', 3, 25000, 'Untouched', 'Clear 3 waves in a row without being hit'], ['cleanhard', 5, 126000, 'A ghost in the sand', 'Clear 5 waves in a row without being hit on Hard'],
  ['bossclean', 5, 30500, 'He never laid a hand on you', 'Beat 5 round bosses without being hit'], ['bosshard', 10, 126000, 'Giant slayer', 'Beat 10 round bosses without being hit on Hard'],
  ['favrun', 4, 30500, 'The Sultan’s favourite', 'Keep your word to the Sultan 4 times in one run'],
  ['ride1', 7, 20000, 'Out of the way', 'Run over 7 enemies in one ride'], ['trample', 200, 40500, 'Lord of the camels', 'Run over 200 enemies on a camel'],
  ['wincloth', 1, 60500, 'What you walked in with', 'Win a full run on Normal or harder in Pit cloth'], ['winbare', 1, 75500, 'Nothing but the blade', 'Win a full run on Normal or harder with no shield and no potions'],
  ['winhard', 3, 126000, 'Champion', 'Win 3 full runs on Hard'], ['winimp', 1, 252000, 'Legend of HALABA', 'Win a full run on Impossible'],
  ['winclean', 1, 504000, 'The one they could not touch', 'Win a full run on Hard or Impossible being hit fewer than 10 times'],
  ['combos', 19, 50500, 'Every three in a row', 'Do all 19 combos'], ['moves', 100, 101000, 'The whole book', 'Find all 100 moves']
];
const S = () => G.save.feats ||= {}, key = t => 'x' + t[0] + t[1];
export const at = k => S()[k] || 0, done = i => !!S()[key(TRIALS[i])], count = () => TRIALS.filter((_, i) => done(i)).length;
export function add(k, n = 1) { set(k, at(k) + n); }
export function set(k, v) { const s = S(); if (G.daily || G.map || G.md || (G.diff === 0 && k !== 'moves' && k !== 'combos')) return; if (v > (s[k] || 0)) s[k] = v; TRIALS.forEach((t, i) => { if (t[0] === k && (s[k] || 0) >= t[1] && !done(i)) { s[key(t)] = 1; G.save.points += t[2]; queue.push(t); G.ui?.persist(); } }); }
// Things that start again every wave or every run
let W = {}, R = {}; export const wave = () => { W = {}; }, run = () => { R = {}; G.gloryT = 0; };
export const inWave = k => set(k, W[k] = (W[k] || 0) + 1), inRun = k => set(k, R[k] = (R[k] || 0) + 1);
export function clean(ok, boss) { R.row = ok ? (R.row || 0) + 1 : 0; if (ok) { set('cleanrow', R.row); if (boss) add('bossclean'); if (G.diff >= 2) { set('cleanhard', R.row); if (boss) add('bosshard'); } } }
export const struck = () => { R.hits = (R.hits || 0) + 1; };
export function tick(p, dt) { if (p.rank >= 4) { G.gloryT = (G.gloryT || 0) + dt; if (G.gloryT >= 1) set('gloryt', Math.floor(G.gloryT)); } else G.gloryT = 0; }
export function won() { const p = G.players.find(q => !q.remote), d = G.diff ?? 1; if (!p || G.mode !== 'classic') return; if (d >= 1 && p.loadout.a === 'cloth') add('wincloth'); if (d >= 1 && p.sh.none && p.drank !== G.runId) add('winbare'); if (d === 2) add('winhard'); if (d === 3) add('winimp'); if (d >= 2 && (R.hits || 0) < 10) add('winclean'); }
const queue = []; let T = 0;
export const next = dt => { if ((T -= dt) > 0 || !queue.length) return null; T = 3; Sound.play('rank'); return queue.shift(); };
