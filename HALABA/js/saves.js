// Saving: in this browser all the time, on your Claude account when that is possible, and as a code you can keep anywhere
import { encode, decode } from './maker.js';
import { encode as packT, decode as readT } from './tracks.js';
const OBJ = ['own', 'found', 'parts', 'freed', 'bests', 'daily', 'rival', 'dummy', 'endings', 'race', 'times', 'met', 'duels', 'bossT', 'oil', 'city', 'bits', 'feuds', 'looks', 'feats'], LIST = ['crew', 'forge'], TEXT = ['style', 'shield', 'weapon', 'armor', 'skill', 'nick', 'mode', 'uid', 'lang', 'boss', 'foe'], NUM = ['points', 'potions', 'best', 'wins', 'vol', 'music', 'sens', 'shake', 'tilt', 'fov', 'roof', 'thiefAt', 'size', 'diff', 'seen', 'trained'], YES = ['open', 'fullspin', 'blood', 'low', 'thief', 'drums', 'cycle', 'hard', 'shots'];
const sum = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
const flat = (o, deep = 0) => { const r = {}; for (const k of Object.keys(o || {}).slice(0, 120)) { const v = o[k]; if (/^(__proto__|constructor|prototype)$/.test(k)) continue; if (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'boolean' || v === null) r[k] = v; else if (typeof v === 'string') r[k] = v.slice(0, 40); } return r; };
// Reads anything and keeps only what a save may hold
export function tidy(q) {
  if (!q || typeof q !== 'object' || Array.isArray(q)) return null; const o = {}; for (const k of NUM) if (Number.isFinite(q[k])) o[k] = Math.max(0, Math.min(1e13, q[k])); for (const k of YES) if (typeof q[k] === 'boolean') o[k] = q[k]; for (const k of TEXT) if (typeof q[k] === 'string') o[k] = q[k].slice(0, 24); else if (q[k] === null) o[k] = null; for (const k of OBJ) if (q[k] && typeof q[k] === 'object' && !Array.isArray(q[k])) o[k] = flat(q[k]); for (const k of LIST) if (Array.isArray(q[k])) o[k] = q[k].filter(v => typeof v === 'string').slice(0, 5).map(v => v.slice(0, 20));
  if (Array.isArray(q.maps)) o.maps = q.maps.slice(0, 20).map(m => { try { const d = decode(encode(m)); return d && { ...d, won: m.won ? 1 : 0, best: Number(m.best) || 0, shared: !!m.shared }; } catch (e) { return null; } })
    .filter(Boolean); if (Array.isArray(q.tracks)) o.tracks = q.tracks.slice(0, 20).map(t => { try { const d = readT(packT(t)); return d && { ...d, best: Number(t.best) || 0, shared: t.shared ? 1 : 0 }; } catch (e) { return null; } }).filter(Boolean); return Number.isFinite(o.points) && o.own ? o : null;
}
export const toCode = s => { const j = JSON.stringify(tidy(s)), b = btoa(String.fromCharCode(...new TextEncoder().encode(j))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); return 'HSAVE1.' + b + '.' + sum(b); };
export function fromCode(c) { try { const [a, b, d] = String(c).replace(/\s+/g, '').split('.'); if (a !== 'HSAVE1' || sum(b) !== d) return null; return tidy(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b.replace(/-/g, '+').replace(/_/g, '/')), x => x.charCodeAt(0))))); } catch (e) { return null; } }

export const cloud = { ref: null, state: 'off', other: null, last: '', busy: false, onChange: null,
  async start(db, id, save, loadedAt, use) { // loadedAt: when this browser last saved, before today
    if (!db || !id) return; try {
      const ref = db.doc('data/users/' + id + '/save'), s = await ref.get(); if (s.metadata?.fromCache) { this.state = 'off'; return; } const d = s.exists ? s.data() : null, q = d && tidy(d.save); this.ref = ref;
      if (q && d.dev !== save.dev && d.at > loadedAt + 5000) { if (!save.seen && save.points < 1) { use(q); this.state = 'on'; } else { this.other = { save: q, at: d.at }; this.state = 'ask'; } } else this.state = 'on'; this.onChange?.(); if (this.state === 'on') this.push(save);
    } catch (e) { this.state = 'off'; this.onChange?.(); }
  },
  async push(save) { if (this.state !== 'on' || this.busy) return; const t = tidy(save), j = JSON.stringify(t); if (j === this.last) return; this.busy = true; try { await this.ref.set({ save: JSON.parse(j), at: Date.now(), dev: save.dev }); this.last = j; this.when = Date.now(); } catch (e) { if (e?.code !== 'unavailable') this.state = 'off'; } this.busy = false; this.onChange?.(); }
};
