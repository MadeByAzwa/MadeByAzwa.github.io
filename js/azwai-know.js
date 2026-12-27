/* =========================================================
   AzwAI — what he knows about YOUR work
   1. The real code of your games: finds the parts that match a
      question, so answers use your numbers and not guesses.
   2. Your taste: what you marked as good or not, with your reason.
   ========================================================= */
(function () {
  'use strict';
  const GAMES = { HALABA: /halaba|حلبة|حلبه/i, Fyrd: /\bfyrd\b|فيرد/i, Terrune: /terrune|تيرون/i, Blackleg: /black ?leg/i, 'Behind You': /\bbehind you\b/i, 'Down the Drain': /down the drain/i, 'Ghost of the Past': /ghost of the past/i };
  const SKIP = /(^|\/)(arabic|words|athar|sky_a|intro|azwa-intro|lib\/.*|vendor\/.*|three[^/]*|body_\w+|bodies)\.js$|(^|\/)(lib|vendor|models)\//i, SECRET = /athar|cipher|\bsky_a/i;
  const SAME = { crowd: 'hype', meter: 'hype', bar: 'hype', multiply: 'ranks', multiplier: 'ranks', rank: 'ranks', beats: 'keeps weak text', health: 'hp', life: 'hp', damage: 'dmg', money: 'dirham coin gold silver pay price', price: 'cost', enemy: 'foe', enemies: 'foe', sword: 'blade weapon', combo: 'rank repeat hype', style: 'rank', armour: 'armor', guard: 'foe', soldier: 'foe', music: 'music', horse: 'horse', shield: 'shield block', hard: 'mult hp dmg', easy: 'mult hp dmg', upgrade: 'upgrades skills', camel: 'ride race camel', controls: 'keys guide', stamina: 'breath', dungeon: 'rooms dungeon' };
  const stem = (w) => w.length > 4 ? w.replace(/(ing|ers?|ed|es|s)$/, '') : w, COMMON = new Set('the a an is are was of to in on for and or it that this what who how why when where did do does i my me you we about with from have has can should would could game games make more less const let var function return if else new true false null export import math too fast slow'.split(' ').map(stem));
  const tok = (s) => (s.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().match(/[a-z]{2,}|\d+/g) || []).map(stem);
  const cut = (file, text) => { // pieces of about 900 letters. Some lines in these games are very long, so they are split too
    const L = []; for (const l of text.split('\n')) { if (/[A-Za-z0-9+/]{400}/.test(l)) continue; for (let r = l; r;) { if (r.length < 1000) { L.push(r); break; } let i = r.lastIndexOf('; ', 900); if (i < 300) i = 900; L.push(r.slice(0, i + 1)); r = r.slice(i + 1); } }
    const out = []; let b = ''; for (const l of L) { if (b && b.length + l.length > 900) { out.push(b); b = ''; } b += l + '\n'; } if (b.trim()) out.push(b); return out.map((t) => ({ file, text: t, n: null }));
  };
  const lib = {}; let last = '';
  function shelf(name, get) { return lib[name] = lib[name] || get().then((F) => { const P = F.filter(([f]) => !SKIP.test(f)).flatMap(([f, t]) => cut(f, t)), df = {}; for (const p of P) { p.n = {}; for (const w of tok(p.file + ' ' + p.file + ' ' + p.text)) p.n[w] = (p.n[w] || 0) + 1; for (const w in p.n) df[w] = (df[w] || 0) + 1; } return { P, df }; }).catch((e) => { delete lib[name]; throw e; }); }
  const site = (n) => shelf(n, async () => { const p = await window.AzwaMaker.openSite(n); return Object.keys(p.files).map((f) => [f, p.files[f].text || '']); });
  function pick(S, q, room, secret) {
    const W = new Set(tok(q).filter((w) => !COMMON.has(w))); for (const w of (q.toLowerCase().match(/[a-z]+/g) || [])) if (SAME[w]) tok(SAME[w]).forEach((x) => W.add(x)); const N = S.P.length;
    const R = S.P.filter((p) => secret || !SECRET.test(p.text)).map((p) => { let s = 0, k = 0; for (const w of W) if (p.n[w]) { k++; s += Math.log(1 + N / S.df[w]) * p.n[w] / (p.n[w] + 1.2); } if (k > 1) s *= 1 + .3 * (k - 1); for (const w of W) if (w.length > 1 && p.n[w] && new RegExp('\\b' + w + '\\w*\\s*([:=]|[-+]=)\\s*[^=]', 'i').test(p.text)) s += 1.6; // where a thing is set or defined beats where it's only used
      if (/(^|\/)(data|guide|gear|quests)\.js$/.test(p.file)) s *= 1.4; if (/\.html$/.test(p.file)) s *= .55; return [s, p]; }).filter((x) => x[0] > 1.5).sort((a, b) => b[0] - a[0]); let left = room; const out = []; for (const [, p] of R) { if (p.text.length > left) break; left -= p.text.length; out.push(p); } return out;
  }
  // o: { room, secret: may use unreleased games and lore }
  async function context(q, o) {
    if (!window.AzwaMaker) return ''; let G = Object.keys(GAMES).filter((n) => GAMES[n].test(q)); const mine = o.secret && window.AzwaLab ? (await window.AzwaLab.list()).filter((g) => q.toLowerCase().includes(g.name.toLowerCase().replace(/^the /, ''))) : [];
    if (!G.length && !mine.length) { if (/\b(new|original|another|next) (game )?ideas?\b|brainstorm|news post/i.test(q)) return ''; if (/\b(it|its|the same)\b/i.test(q) && last) G = [last]; else if (/\b(my|our|both|the) games?\b|\b(enem|weapon|boss|combo|crowd|arena|dungeon|sword|damage|balance|difficult|upgrade|camel|horse|waves?|bug|crash|score|rank|meter|hype|health|breath|stamina|quest|lion|golem|sultan)/i.test(q)) G = ['HALABA', 'Fyrd']; }
    if (!G.length && !mine.length) return ''; last = G.length === 1 ? G[0] : last; const all = [...G.map((n) => [n, site(n)]), ...mine.map((g) => [g.name, shelf('lab ' + g.id + g.at, () => window.AzwaLab.code(g.id))])], room = Math.floor(o.room / all.length), out = [];
    for (const [n, S] of all) { try { const L = pick(await S, q, room, o.secret); if (L.length) out.push('##### ' + n + ' #####\n' + L.map((p) => '--- ' + p.file + ' ---\n' + p.text).join('\n')); } catch (e) { /* answer without it */ } }
    return out.length ? '\n\nTHE REAL CODE of his games: the parts that match his question. Use it. Quote the current numbers and name the file, so your advice fits the game he already has. If what he asks isn\'t in these parts, say you can\'t see it instead of guessing.\n' + out.join('\n\n') : '';
  }

  /* ---------- taste ---------- */
  let taste = [];
  const Taste = {
    set(L) { taste = Array.isArray(L) ? L : []; }, all: () => taste, add(t) { taste = [...taste, Object.assign({ at: Date.now() }, t)].slice(-120); return taste; },
    text() { const f = (up) => taste.filter((t) => t.up === up).slice(-12).map((t) => '- He asked "' + t.q.slice(0, 120) + '". You said: "' + t.a.slice(0, 220).replace(/\s+/g, ' ') + '"' + (t.why ? ' His words: "' + t.why.slice(0, 240) + '"' : '')).join('\n'), g = f(true), b = f(false); return g || b ? '\n\nHIS TASTE, from answers he marked. Learn what he likes from it. Don\'t mention it, and still tell him when something is wrong or weak.' + (g ? '\nGood:\n' + g : '') + (b ? '\nNot his taste:\n' + b : '') : ''; }
  };
  window.AzwaKnow = { context, Taste, warm: () => { ['HALABA', 'Fyrd'].forEach((n) => site(n).catch(() => {})); } };
})();
