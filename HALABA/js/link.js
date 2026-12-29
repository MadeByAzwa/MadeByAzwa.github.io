// Online play for the website: players' browsers talk straight to each other, through whoever made the room.
// It answers the same calls as the room the game already knows, so nothing else in the game has to change.
(() => {
  const P = window.Peer; if (!P || !window.RTCPeerConnection) return;
  const ID = n => 'azwa-' + n, MAX = 3, err = m => Object.assign(new Error(m), { code: m }), okP = d => d && typeof d === 'object' && !Array.isArray(d), OPT = window.HALABA_PEER || { debug: 0 };
  function room(name, hosting) {
    return new Promise((yes, no) => {
      const all = new Map(), wire = new Map(), ears = [], subs = {}, seen = new Map(); let me = '', done = false, over = false, queued = false, beat = 0, up = null, t0 = setTimeout(() => fail('net'), 20000);
      const peer = hosting ? new P(ID(name), OPT) : new P(OPT);
      const fail = m => { if (done) return; done = true; clearTimeout(t0); stop(); no(err(m)); };
      const tell = () => { if (queued || over) return; queued = true; setTimeout(() => { queued = false; if (over) return; const peers = [...all.values()]; for (const f of ears) try { f({ peers }); } catch (e) { console.warn(e); } }, 12); };
      const seat = (id, presence) => { all.set(id, { peer: id, by: null, kind: 'viewer', guest: false, isMe: id === me, sameTab: id === me, presence, updatedAt: Date.now() }); tell(); };
      const drop = id => { if (all.delete(id)) tell(); };
      const hear = (topic, from, data) => { for (const f of subs[topic] || []) try { f({ topic, peer: from, sameTab: from === me, isMe: from === me, kind: 'viewer', guest: false, by: null, data }); } catch (e) { console.warn(e); } };
      // State is sent whole every time, so a slow line may skip some. Events may not be skipped
      const put = (c, m) => { if (!c?.open) return; if (m[0] === 'p' && (c.dataChannel?.bufferedAmount || 0) > 40000) return; try { c.send(m); } catch (e) { } };
      const others = (m, but) => { for (const [id, c] of wire) if (id !== but) put(c, m); };
      const stop = () => { if (over) return; over = true; clearInterval(beat); removeEventListener('pagehide', bye); for (const c of wire.values()) try { c.close(); } catch (e) { } try { peer.destroy(); } catch (e) { } };
      const bye = () => { hosting ? others(['x', me]) : put(up, ['x', me]); stop(); };
      const api = {
        name, web: true, connected: () => !over, onConnection: () => () => { }, peers: () => [...all.values()],
        async presence(patch) { if (over) throw err('upstream_error'); const o = { ...(all.get(me)?.presence || {}), ...patch }; for (const k in o) if (o[k] === null) delete o[k]; seat(me, o); hosting ? others(['p', me, o]) : put(up, ['p', me, o]); },
        async emit(topic, data) { if (over) throw err('upstream_error'); hosting ? others(['e', me, topic, data]) : put(up, ['e', me, topic, data]); hear(topic, me, data); },
        on(topic, f) { (subs[topic] ||= []).push(f); return () => { subs[topic] = subs[topic].filter(q => q !== f); }; },
        onPeers(f) { ears.push(f); tell(); return () => { const i = ears.indexOf(f); if (i >= 0) ears.splice(i, 1); }; },
        kick(id) { const c = wire.get(id); if (!hosting || !c) return; try { c.close(); } catch (e) { } lost(id); },
        async leave() { bye(); }
      };
      const start = () => { if (done) return; done = true; clearTimeout(t0); addEventListener('pagehide', bye); beat = setInterval(() => { others(['b']); const now = Date.now(); for (const [id, t] of seen) if (now - t > 20000) { seen.delete(id); const c = wire.get(id); try { c?.close(); } catch (e) { } lost(id); } }, 2500); yes(api); };
      const lost = id => { if (!wire.delete(id)) return; seen.delete(id); if (hosting) { drop(id); others(['x', id]); } else { all.clear(); if (me) seat(me, {}); tell(); } };
      peer.on('error', e => { const k = e?.type; if (k === 'peer-unavailable') fail('gone'); else if (k === 'unavailable-id') fail('taken'); else if (['network', 'server-error', 'socket-error', 'socket-closed', 'browser-incompatible', 'ssl-unavailable'].includes(k)) fail('net'); });
      peer.on('disconnected', () => { if (!over && done) setTimeout(() => { if (!over && !peer.destroyed) try { peer.reconnect(); } catch (e) { } }, 1500); });
      if (hosting) {
        peer.on('open', id => { me = id; if (!all.size) seat(me, {}); start(); });
        peer.on('connection', c => c.on('open', () => {
          if (over) return; if (wire.size >= MAX) { c.send(['full']); setTimeout(() => c.close(), 600); return; }
          const id = c.peer; wire.set(id, c); seen.set(id, Date.now()); seat(id, {}); put(c, ['hi', id, [...all.keys()].map(q => [q, {}])]); for (const q of all.values()) if (q.peer !== id) put(c, ['p', q.peer, q.presence]); others(['p', id, {}], id);
          c.on('data', m => { // a guest speaks for itself only, whatever name it writes
            if (!Array.isArray(m) || !wire.has(id)) return; seen.set(id, Date.now()); if (m[0] === 'p' && okP(m[2])) { if (JSON.stringify(m[2]).length > 6000) return; seat(id, m[2]); others(['p', id, m[2]], id); } else if (m[0] === 'e' && typeof m[2] === 'string') { if (JSON.stringify(m[3] ?? 0).length > 6000) return; others(['e', id, m[2], m[3]], id); hear(m[2], id, m[3]); } else if (m[0] === 'x') { c.close(); lost(id); }
          }); c.on('close', () => lost(id)); c.on('error', () => lost(id));
        }));
      } else peer.on('open', () => {
        const c = up = peer.connect(ID(name), { serialization: 'json', reliable: true }), host = ID(name); wire.set(host, c);
        c.on('data', m => {
          if (!Array.isArray(m)) return; seen.set(host, Date.now()); if (m[0] === 'full') { fail('full'); return; } if (m[0] === 'hi') { me = String(m[1]); for (const [id, p] of (m[2] || []).slice(0, 8)) seat(String(id), okP(p) ? p : {}); start(); return; }
          if (!me) return; if (m[0] === 'p' && m[1] !== me && okP(m[2])) seat(String(m[1]), m[2]); else if (m[0] === 'e' && m[1] !== me) hear(String(m[2]), String(m[1]), m[3]); else if (m[0] === 'x') { if (m[1] === host) lost(host); else drop(String(m[1])); }
        }); c.on('close', () => { done ? lost(host) : fail('gone'); }); c.on('error', () => done ? lost(host) : fail('net'));
      });
    });
  }
  window.HALABA_LINK = { web: true, hosting: false, join(name) { return room(name, this.hosting); } };
})();
