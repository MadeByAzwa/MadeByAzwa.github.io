// The scoreboard. Saved scores live in the shared database. People who can't save there show
// their score to everyone online, and the owner's game writes it down for them.
import { net } from './net.js';
import { okName } from './words.js';
const num = v => Math.max(0, Math.min(5e7, Math.round(+v || 0)));
const clean = q => ({ n: okName(q?.n), a: num(q?.a), d: num(q?.d), w: Math.min(999, num(q?.w)), y: /^\d{4}-\d\d-\d\d$/.test(q?.y) ? q.y : '', s: num(q?.s) });
const today = () => new Date().toISOString().slice(0, 10);
const better = (a, b) => { const o = { n: b.n || a.n, a: Math.max(a.a, b.a), d: Math.max(a.d, b.d), w: Math.max(a.w || 0, b.w || 0), y: a.y, s: a.s }; if (b.y > a.y || (b.y === a.y && b.s > a.s)) { o.y = b.y; o.s = b.s; } return o; };
export const scores = {
  today, saved: {}, live: {}, mine: null, id: null, uid: '', db: null, owner: false, ready: false, canSave: false, busy: {}, shared: false, onChange: null, onDb: null,
  async init(uid, mine) {
    this.uid = uid; this.mine = clean(mine);
    try {
      const use = n => window.claude?.use ? window.claude.use(n) : null, [db, user] = await Promise.all([use('db'), use('user')]); if (!db) return;
      this.db = db; this.id = await user?.id?.() ?? null; this.owner = !!(await user?.isOwner?.()); this.canSave = !!this.id && (await user?.can?.('data.write')) !== false;
      this.onDb?.(db, this.canSave ? this.id : null); db.collection('scores').limit(300).onSnapshot(s => { const o = {}; for (const d of s.docs) o[d.id] = clean(d.data()); this.saved = o; this.shared = true; if (!s.metadata.fromCache) { this.ready = true; this.keep(); } this.onChange?.(); }, () => { this.shared = false; this.onChange?.(); });
    } catch (e) { console.warn(e); }
  },
  submit(mine) { const m = clean(mine); if (JSON.stringify(m) === JSON.stringify(this.mine)) return; this.mine = m; this.keep(); this.onChange?.(); },
  keep() { if (this.ready && this.canSave && (this.mine.a || this.mine.d || this.mine.w || this.mine.s)) this.put(this.id, this.mine); },
  async put(id, row) { // one write at a time for each fighter, and only when something changed
    if (this.busy[id]) { this.busy[id] = row; return; } const old = this.saved[id], next = old ? better(old, row) : row; if (old && JSON.stringify(old) === JSON.stringify(next)) return; if (!old && Object.keys(this.saved).length >= 280) return;
    this.busy[id] = 1; let ok = true; try { await this.db.doc('scores/' + id).set(next); this.saved[id] = next; } catch (e) { ok = false; if (id === this.id && e?.code === 'invalid_argument') this.canSave = false; } const more = this.busy[id]; delete this.busy[id]; if (ok && more !== 1) this.put(id, more);
  },
  peers(L) { // everyone who has the game open right now
    const o = {}; for (const p of L) { const q = p.presence?.sc; if (p.sameTab || p.kind !== 'viewer' || !q || !/^[a-z0-9]{8,16}$/.test(q.u)) continue; if (!q.w) o['g-' + q.u] = clean(q); } this.live = o; if (this.owner && this.ready) for (const k in o) if (o[k].a || o[k].d || o[k].w || o[k].s) this.put(k, o[k]); this.onChange?.();
  },
  card() { return { u: this.uid, w: this.canSave && this.ready ? 1 : 0, ...this.mine }; },
  rows() { const o = {}; for (const k in this.saved) if (k !== this.id && k !== 'g-' + this.uid) o[k] = this.saved[k]; for (const k in this.live) o[k] = o[k] ? better(o[k], this.live[k]) : this.live[k]; const old = this.saved[this.id] || this.saved['g-' + this.uid], me = this.mine || clean({}); return [{ ...(old ? better(old, me) : me), n: me.n, me: true }, ...Object.values(o)]; },
  lists() { const R = this.rows(), t = today(), f = (g, m) => R.map(r => ({ n: r.n || 'Fighter', v: g(r), me: r.me })).filter(r => r.v > 0).sort((a, b) => b.v - a.v).slice(0, m); return { day: f(r => r.y === t ? r.s : 0, 10), all: f(r => Math.max(r.a, r.d), 10), far: f(r => r.w || 0, 10) }; }
};
