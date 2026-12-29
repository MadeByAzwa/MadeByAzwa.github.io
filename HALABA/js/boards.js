// The scoreboards. A score is kept here first, sent to the website when there is a connection, and read back by everyone's game.
// On the website a score can only ever be added. Nobody can change or remove one except from the admin page
import { okName, rude } from './words.js';
import { DIFF, FOES } from './data.js';
import { tr } from './lang.js';

const ROOT = 'https://firestore.googleapis.com/v1/projects/azwa-6909f/databases/(default)/documents', KEY = 'AIzaSyDXE8MXCjaITs7shpbIpzAAH7M-Fxtj8Cs', DOCS = 'projects/azwa-6909f/databases/(default)/documents';
const time = t => Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60).toFixed(1), num = v => v.toLocaleString('en');
// One number for each board, bigger is always better. show turns it back into something to read
export const KINDS = {
  arena: { name: 'The Colosseum', sub: 'Classic mode, most points', v: q => q.score, show: v => num(v), max: 5e7 }, endless: { name: 'Endless', sub: 'Highest round, then points', v: q => q.room * 1e8 + Math.min(99999999, q.score), show: v => tr('Round') + ' ' + Math.floor(v / 1e8), max: 3e10 },
  dungeon: { name: 'The Dungeon', sub: 'Furthest room, then fastest time', v: q => q.room * 1e5 - Math.min(99999, Math.round(q.time)), show: v => { const r = Math.ceil(v / 1e5); return tr('Room') + ' ' + r + '  ·  ' + time(r * 1e5 - v).slice(0, -2); }, max: 15e5 - 200 }, crypt: { name: 'The Crypt', sub: 'Deepest room, then points', v: q => q.room * 1e8 + Math.min(99999999, q.score), show: v => tr('Room') + ' ' + Math.floor(v / 1e8), max: 5e10 },
  vast: { name: 'The Vast Track', sub: 'Best time on the only race that counts', v: q => 1e6 - Math.round(q.time * 10), show: v => time((1e6 - v) / 10), max: 1e6 - 3300 }
};
const GROUP = { arena: ['arena', 'endless'], dungeon: ['dungeon'], crypt: ['crypt'], camel: ['vast'] };
let C = null, S = null, db = null, id = null, busy = false, tries = 0; const rows = {}, asked = {}, claude = () => typeof window !== 'undefined' && !!window.claude?.use;
const mem = () => { const s = C.save(); return s.boards ||= { mine: {}, diff: {}, q: {}, top: {} }; }, uid = () => C.save().uid, valid = (k, v) => Number.isInteger(v) && v > 0 && v <= KINDS[k].max;
const clean = q => ({ n: okName(q.n) || 'Fighter', u: String(q.u || '').slice(0, 14), v: Math.round(+q.v || 0), d: Math.max(0, Math.min(3, q.d | 0)) });

async function post(k, row) { // add one row on the website
  const doc = DOCS + '/halaba/' + k + '/rows/' + row.u + '_' + Date.now().toString(36), r = await fetch(ROOT + ':commit?key=' + KEY, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ writes: [{ update: { name: doc, fields: { n: { stringValue: row.n }, u: { stringValue: row.u }, v: { integerValue: String(row.v) }, d: { integerValue: String(row.d) } } }, updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }], currentDocument: { exists: false } }] }) }); if (!r.ok) throw Object.assign(new Error('board ' + r.status), { status: r.status });
}
async function get(k) { // the best of everybody
  const r = await fetch(ROOT + '/halaba/' + k + ':runQuery?key=' + KEY, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'rows' }], orderBy: [{ field: { fieldPath: 'v' }, direction: 'DESCENDING' }], limit: 100 } }) }); if (!r.ok) throw new Error('board ' + r.status); return (await r.json()).filter(q => q.document).map(q => { const f = q.document.fields; return clean({ n: f.n?.stringValue, u: f.u?.stringValue, v: f.v?.integerValue, d: f.d?.integerValue }); });
}
// Only the best row of each fighter, best first
const best = (L, k) => { const M = {}; for (const q of L) if (valid(k, q.v) && (!M[q.u] || q.v > M[q.u].v)) M[q.u] = q; return Object.values(M).sort((a, b) => b.v - a.v); };
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
export const boards = {
  ok: false,
  init(c) { C = c; { const M = mem(), b = C.save().bests || {}; if (!M.old) { M.old = 1; for (const [k, v] of [['arena', Math.round(b.arena || 0)], ['endless', Math.round(b.wave || 0) * 1e8]]) if (v > (M.mine[k] || 0) && valid(k, v)) { M.mine[k] = v; M.diff[k] = Math.max(0, Math.min(3, C.save().diff ?? 1)); M.q[k] = 1; } } } if (claude()) this.join(); else addEventListener('online', () => { tries = 0; this.flush(); }); setTimeout(() => this.flush(), 4000); },
  async join() { try { const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!d) return; db = d; id = await u?.id?.() ?? null; db.collection('boards').limit(300).onSnapshot(s => { for (const k in KINDS) rows[k] = []; for (const q of s.docs) { const a = q.data(); for (const k in KINDS) if (a[k]) rows[k].push(clean({ n: a.n, u: a.u, v: a[k], d: a['d_' + k] })); } this.ok = true; for (const k in KINDS) { rows[k] = best(rows[k], k); mem().top[k] = rows[k].slice(0, 10); } C.repaint(); this.redraw(); this.flush(); }, () => { }); } catch (e) { } },
  send(k, q) { const B = KINDS[k]; if (!B || !C) return; const v = Math.round(B.v(q)), M = mem(); if (!valid(k, v) || v <= (M.mine[k] || 0)) return; M.mine[k] = v; M.diff[k] = k === 'arena' || k === 'endless' || k === 'dungeon' || k === 'crypt' ? Math.max(0, Math.min(3, C.save().diff ?? 1)) : 1; M.q[k] = 1; C.persist(); C.repaint(); tries = 0; this.flush(); },
  async flush() { // whatever has not been sent yet
    if (busy || !C || tries > 4) return; const M = mem(), L = Object.keys(M.q).filter(k => KINDS[k] && M.mine[k]); if (!L.length) return; const name = C.nick(); if (!name || (claude() ? !db || !id || !this.ok : offline())) return; busy = true;
    try { if (claude()) { const a = { n: name, u: uid() }; for (const k in KINDS) if (M.mine[k]) { a[k] = M.mine[k]; a['d_' + k] = M.diff[k] ?? 1; } await db.doc('boards/' + id).set(a); M.q = {}; } else for (const k of L) { const v = M.mine[k]; await post(k, { n: name, u: uid(), v, d: M.diff[k] ?? 1 }); if (M.mine[k] === v) delete M.q[k]; (rows[k] ||= []).push({ n: name, u: uid(), v, d: M.diff[k] ?? 1 }); rows[k] = best(rows[k], k); } tries = 0; C.persist(); C.repaint(); this.redraw(); } catch (e) { tries++; if (e.status !== 403 && e.status !== 404) setTimeout(() => this.flush(), 20000 * tries); } busy = false;
  },
  async load(k) { if (claude() || offline() || asked[k] > Date.now() - 45000) return; asked[k] = Date.now(); try { rows[k] = best(await get(k), k); this.ok = true; mem().top[k] = rows[k].slice(0, 10); C.persist(); C.repaint(); this.redraw(); } catch (e) { asked[k] = Date.now() - 30000; } },
  // Ten rows, and yours under them with whoever is just ahead of you
  list(k, n = 10) { const M = mem(), me = M.mine[k], u = uid(), L = best([...(rows[k] || M.top[k] || []).filter(q => q.u !== u), ...(me ? [{ n: C.nick() || tr('You'), u, v: me, d: M.diff[k] ?? 1 }] : [])], k).map((q, i) => ({ ...q, at: i + 1, me: q.u === u })), i = L.findIndex(q => q.me); return i < n ? L.slice(0, n) : [...L.slice(0, n - 2), ...L.slice(i - 1, i + 1)]; },
  open: null, redraw() { if (this.open && C.$('bd').classList.contains('on')) this.panel(this.open, true); },
  panel(group, again) {
    const { $, el, show } = C, ks = GROUP[group] || [group]; this.open = group; $('bdt').textContent = group === 'camel' ? 'The fastest riders' : ks.length > 1 ? 'Scoreboards' : KINDS[ks[0]].name; const W = $('bdl'); W.replaceChildren(); W.dataset.n = ks.length;
    for (const k of ks) { const d = el('div', 'bdc'); if (ks.length > 1) d.append(el('h3', '', KINDS[k].name)); d.append(el('p', 'fn', KINDS[k].sub)); const L = this.list(k), o = el('ol'); if (!L.length) d.append(el('p', '', 'Nobody yet. Be the first')); for (const q of L) { const r = el('li', q.me ? 'me' : ''); r.append(el('span', '', q.at + '. ' + q.n), el('em', 'df d' + q.d, k === 'vast' ? '' : ['I', 'II', 'III', 'IV'][q.d]), el('b', '', KINDS[k].show(q.v))); r.querySelector('em').title = DIFF[q.d].name; o.append(r); } d.append(o); W.append(d); this.load(k); }
    const s = C.save(), wait = Object.keys(mem().q).length; $('bdn').value = s.nick || ''; $('bds').textContent = !C.nick() ? 'Type a name first, so your scores can go up. Use a nickname, not your real name.' : !this.ok ? (offline() ? 'You are offline. Your scores are kept and sent when you are back.' : 'Showing the scores saved on this computer.') : wait ? 'Sending your scores…' : ''; $('bdk').textContent = ks.some(k => k !== 'vast') ? 'I Easy  ·  II Normal  ·  III Hard  ·  IV Impossible' : ''; if (!again) show('bd');
  },
  named(v) { const s = C.save(), b = rude(v); C.$('bdb').textContent = b ? 'Please pick another name. This one won’t be shown.' : ''; s.nick = v.slice(0, 14); C.persist(); }, renamed() { tries = 0; const M = mem(); if (claude()) for (const k in M.mine) M.q[k] = 1; this.flush(); this.redraw(); },
  // Carved in stone in the Dungeon, scratched over the bones in the Crypt, painted on wood at the camp
  paint(B) {
    const g = B.c.getContext('2d'), W = B.c.width, H = B.c.height, F = 'Rakkas, serif', T = '"El Messiri", sans-serif', kind = B.kind, r = (() => { let q = 7; return () => { q = (q * 16807) % 2147483647; return q / 2147483647; }; })(); g.clearRect(0, 0, W, H); const st = kind === 'dungeon' ? ['#6f6883', '#d9fff0', '#2a2536', '#9fe8cf'] : kind === 'crypt' ? [null, '#d9cfb8', '#0c0a08', '#ffcf8a'] : ['#8a5a30', '#fff0cf', '#2a140a', '#ffd257'];
    if (st[0]) { g.fillStyle = st[0]; g.fillRect(0, 0, W, H); g.globalAlpha = .12; for (let i = 0; i < 260; i++) { g.fillStyle = i % 2 ? '#000' : '#fff'; kind === 'camel' ? g.fillRect(r() * W, r() * H, 60 + r() * 260, 2) : g.fillRect(r() * W, r() * H, 3 + r() * 14, 2 + r() * 6); } g.globalAlpha = 1; } const say = (t, x, y, w, c = st[1]) => { g.fillStyle = st[2]; g.fillText(t, x + (st[0] ? 2 : 3), y + (st[0] ? 3 : 3), w); g.fillStyle = c; g.fillText(t, x, y, w); };
    const ks = kind === 'camel' ? ['vast'] : [kind]; ks.forEach((k, j) => { this.load(k); const w = W / ks.length, x = j * w, L = this.list(k, 7); g.textAlign = 'center'; g.font = (ks.length > 1 ? 58 : 92) + 'px ' + F; say(tr(KINDS[k].name), x + w / 2, 110, w - 60, st[3]); g.font = '500 32px ' + T; say(tr(KINDS[k].sub), x + w / 2, 160, w - 60); if (!L.length) { g.font = '500 40px ' + T; say(tr('Nobody yet. Be the first'), x + w / 2, 380, w - 60); } L.forEach((q, i) => { const y = 238 + i * 74; if (kind === 'crypt') { g.save(); g.translate(0, (r() - .5) * 8); } g.font = '700 ' + (ks.length > 1 ? 36 : 42) + 'px ' + T; g.textAlign = 'left'; say(q.at + '. ' + q.n, x + (ks.length > 1 ? 34 : 70), y, w * .52, q.me ? st[3] : st[1]); g.textAlign = 'right'; say(KINDS[k].show(q.v), x + w - (ks.length > 1 ? 34 : 70), y, w * .42, q.me ? st[3] : st[1]); if (kind === 'crypt') g.restore(); }); }); B.t.needsUpdate = true;
  }
};
