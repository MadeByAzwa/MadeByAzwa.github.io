// Each stall owner has something they need. You bring it, and they make something that is not for sale
import { G } from './game.js';
import { hyp, Sound } from './util.js';
import * as shields from './shields.js';
import { has } from './story.js';

export const MATS = { wood: ['Shield wood', 'from soldiers with shields'], hide: ['Drum hide', 'from war drummers'], iron: ['Axe iron', 'from headsmen and palace guards'], venom: ['Scorpion venom', 'from giant scorpions'], silk: ['Spider silk', 'from cave spiders'], star: ['Star iron', 'falls in the empty desert at night'] };
export const JOBS = [
  { id: 'hadi1', who: 'hadi', shop: ['armor'], n: 'A sword for a small hand', ask: '“The boy fights my dummy with a stick. Bring me good wood.”', need: ['wood', 6], gift: 'A wooden sword for Rashid', give: () => { (G.save.twins ||= {}).sword = 1; } },
  { id: 'hadi2', who: 'hadi', shop: ['armor'], n: 'Iron from the sky', ask: '“My father told me about it. I thought he was lying.”', need: ['star', 2], gift: 'Star mail', give: () => { G.save.own.starmail = 1; } },
  { id: 'zafir1', who: 'zafir', shop: ['weapon'], n: 'The loudest hammer', ask: '“I want to hear it from my stall when you hit somebody.”', need: ['hide', 4], gift: 'War drum hammer', give: () => { G.save.own.drum = 1; } },
  { id: 'zafir2', who: 'zafir', shop: ['weapon'], n: 'An anchor, for the sand', ask: '“Good iron. The kind they use on people. Let me use it better.”', need: ['iron', 3], gift: 'The sand anchor', give: () => { G.save.own.anchor = 1; } },
  { id: 'salma1', who: 'salma', shop: ['heal'], n: 'Bitter medicine', ask: '“The sting and the cure are the same thing. It only depends how much.”', need: ['venom', 8], gift: 'Carry one more potion, always', give: () => { } },
  { id: 'salma2', who: 'salma', shop: ['heal'], n: 'Clean thread', ask: '“For her eyes I need thread nobody can see.”', need: ['silk', 10], gift: 'The healer asks 10% less for Reema', give: () => { } },
  { id: 'idris1', who: 'idris', shop: ['skill'], n: 'You hold it like a door', ask: '“A shield is not a wall. Show me eight things it can do.”', need: ['shield', 8], gift: 'Your shield hits 50% harder', give: () => { } }
];
export const done = id => !!G.save.jobs?.[id], count = j => j.need[0] === 'shield' ? shields.found() : G.save.mats?.[j.need[0]] || 0, ready = j => !done(j.id) && count(j) >= j.need[1];
export const waiting = shop => JOBS.find(j => j.shop.includes(shop) && !done(j.id));
const FROM = { guard: 'wood', phalanx: 'wood', drummer: 'hide', headsman: 'iron', palace: 'iron', scorpion: 'venom', spider: 'silk' };
export function add(k, p) { const j = JOBS.find(j => j.need[0] === k && !done(j.id)); if (!j || (!has(j.who) && k !== 'star')) return; const S = G.save.mats ||= {}; if ((S[k] || 0) >= j.need[1]) return; S[k] = (S[k] || 0) + 1; if (p) G.ui.trick(p, MATS[k][0] + '  ·  ' + S[k] + ' of ' + j.need[1], 0, 1); if (S[k] >= j.need[1]) { G.ui.persist(); Sound.play('gift'); } }
export function loot(p, type) { const k = FROM[type]; if (k && !p.remote && !G.map && !G.md?.tale && G.kind !== 'crypt') add(k, p); }
export function finish(j) { if (!ready(j)) return false; (G.save.jobs ||= {})[j.id] = 1; if (G.save.mats) G.save.mats[j.need[0]] = 0; j.give(); G.ui.persist(); for (const s of ['rank', 'gift', 'clang']) Sound.play(s); return true; }
// The card at the top of a stall
export function card(L, shop, el, again) {
  const j = waiting(shop); if (!j) return; const n = Math.min(j.need[1], count(j)), ok = ready(j), d = el('div', 'good job' + (ok ? ' on' : '')), x = el('div'), b = el('button', '', ok ? 'Give it' : n + ' of ' + j.need[1]); x.append(el('b', '', j.n), el('span', '', j.ask), el('span', 'jobn', j.need[0] === 'shield' ? 'Shield moves you have done' : MATS[j.need[0]][0]), el('span', 'jobf', j.need[0] === 'shield' ? 'They are in the Move book' : MATS[j.need[0]][1]), el('span', 'jobg', 'You get: '), el('span', 'jobw', j.gift)); b.disabled = !ok; b.onclick = () => { if (finish(j)) again(); }; d.append(x, b); L.append(d);
}
