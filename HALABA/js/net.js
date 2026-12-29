// Online play over the page's live room. The host runs enemies and waves; everyone runs their own fighter.
export const net = {
  lobby: null, room: null, me: null, host: false, hostPeer: null, on: false, out: [], timer: 0, pt: 0, handlers: null, status: 'checking', code: '', web: false, linked: true,
  async init(cb) { try { this.lobby = window.claude?.use ? await window.claude.use('room') : window.HALABA_LINK || null; this.web = !!this.lobby?.web; } catch (e) { this.lobby = null; } this.status = this.lobby ? 'ready' : 'none'; cb();
    // Hosts put their open room in the lobby, which is everyone who has the game open right now
    try { this.lobby?.onPeers?.(c => { const L = []; for (const p of c.peers) { const q = p.presence?.hr; if (p.sameTab || p.kind !== 'viewer' || !Array.isArray(q) || !/^[A-Z]{4}$/.test(q[0]) || L.length > 11 || L.some(r => r.code === q[0])) continue; L.push({ code: q[0], name: String(q[1] || '').slice(0, 14), n: Math.min(4, Math.max(1, q[2] | 0)), kind: ['arena', 'dungeon', 'race', 'desert', 'crypt'].includes(q[3]) ? q[3] : '', wave: q[4] | 0 }); } this.rooms = L; this.onRooms?.(L); this.onLobby?.(c.peers); }); } catch (e) { console.warn(e); } },
  rooms: [], ad: '', sc: '', onRooms: null, onLobby: null,
  showScore(c) { const k = JSON.stringify(c); if (!this.lobby?.presence || k === this.sc) return; this.sc = k; try { this.lobby.presence({ sc: c })?.catch?.(() => { }); } catch (e) { } },
  advertise(a) { const k = JSON.stringify(a); if (!this.lobby?.presence || k === this.ad) return; this.ad = k; try { this.lobby.presence({ hr: a })?.catch?.(() => { }); } catch (e) { } },
  // People who opened a shared link may not be allowed to send events, so theirs travel in their presence instead
  late: [], seq: 0, seen: {}, slow: false, tail(b) { for (const e of b) this.late.push([++this.seq, e]); let n = 0, i = this.late.length; while (i > 0 && (n += JSON.stringify(this.late[i - 1]).length + 1) < 1300) i--; this.late.splice(0, i); },
  catchUp(p) { const x = p.presence.x; if (!Array.isArray(x)) { this.seen[p.peer] ??= 0; return; } const top = +x[x.length - 1]?.[0] || 0; if (this.seen[p.peer] === undefined) { this.seen[p.peer] = top; return; } for (const q of x.slice(0, 80)) if (Array.isArray(q) && +q[0] > this.seen[p.peer] && Array.isArray(q[1])) { this.seen[p.peer] = +q[0]; try { this.handlers.event(p.peer, q[1]); } catch (e) { console.warn(e); } } },
  async join(code, host, handlers) {
    if (!this.lobby) throw new Error('none'); if (this.web) this.lobby.hosting = host; const room = await this.lobby.join('halaba-' + code.toLowerCase()); this.room = room; this.host = host; this.on = true; this.out1 = new Set(); this.code = code; this.handlers = handlers; this.out = []; this.late = []; this.seq = 0; this.seen = {}; this.slow = false;
    this.joined = Date.now(); await room.presence({ host: host ? 1 : 0, t: this.joined });
    room.on('ev', m => { if (m.sameTab || !Array.isArray(m.data) || this.out1.has(m.peer)) return; for (const e of m.data.slice(0, 40)) if (Array.isArray(e)) { try { handlers.event(m.peer, e); } catch (x) { console.warn(x); } } });
    room.onPeers(c => { const self = c.peers.find(p => p.sameTab); if (self) this.me = self.peer; const h = c.peers.filter(p => p.presence.host === 1 && p.kind === 'viewer').sort((a, b) => (a.presence.t || 0) - (b.presence.t || 0))[0]; this.hostPeer = h ? h.peer : null; if (this.room !== room) return; const V = c.peers.filter(p => p.kind === 'viewer' && !this.out1.has(p.peer)); handlers.peers(V); for (const p of V) if (!p.sameTab) this.catchUp(p); }, e => { if (this.room === room) handlers.lost?.(e?.code); });
    this.linked = true; let away = 0; try { room.onConnection?.(on => { if (this.room !== room) return; clearTimeout(away); if (on) { this.linked = true; handlers.link?.(); } else away = setTimeout(() => { if (this.room === room) { this.linked = false; handlers.link?.(); } }, 2500); }); } catch (e) { console.warn(e); }
  },
  out1: new Set(), kick(peer) { if (!this.host || !this.room || peer === this.me) return; const r = this.room; this.out1.add(peer); r.emit('ev', [['out', peer]]).catch(() => { }); setTimeout(() => { try { r.kick?.(peer); } catch (e) { } }, 500); },
  leave() { this.advertise(null); this.on = this.host = false; this.hostPeer = null; const r = this.room; this.room = null; r?.leave().catch(() => { }); },
  send(...e) { if (this.on) this.out.push(e); },
  tick(dt, state) {
    if (!this.on || !this.room) return; this.timer += dt; this.pt += dt;
    if (this.timer > .09 && this.out.length) { this.timer = 0; const b = []; let n = 2; while (this.out.length && n < 3400) { n += JSON.stringify(this.out[0]).length + 1; b.push(this.out.shift()); } if (this.slow) this.tail(b); else this.room.emit('ev', b).catch(() => { this.slow = true; this.tail(b); }); }
    if (this.pt > .07) { this.pt = 0; const o = state(); if (this.slow) o.x = this.late; this.room.presence(o).catch(() => { }); }
  }
};
