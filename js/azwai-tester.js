/* =========================================================
   AzwAI — playtester
   Loads a game from this site in a frame, gives it a clock of
   its own and plays it much faster than real time. It learns
   which moves work, and writes down everything that breaks.

   - Nothing it does touches your real saves: inside the frame
     the game gets an empty, temporary storage.
   - To add a game, copy one of the entries in GAMES.
   ========================================================= */
(function () {
  'use strict';

  const FRAME = 1000 / 60;      // one game frame, in ms
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hyp = Math.hypot;
  const turnTo = (a, b) => { let d = (a - b) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------------------------------------------------------
     Runs INSIDE the game's frame, before any of its code.
     Replaces the clock, the dice, storage, sound and the mouse
     lock, and listens for errors.
     --------------------------------------------------------- */
  function shim(cfg) {
    const Z = window.__azw = { now: 0, errors: [], text: [], raf: [], timers: new Map(), id: 1 };
    let a = cfg.seed >>> 0;
    Math.random = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

    // the clock
    const RD = Date, E = cfg.epoch;
    function VD(...x) { if (!new.target) return new RD(E + Z.now).toString(); return x.length ? new RD(...x) : new RD(E + Z.now); }
    VD.now = () => Math.floor(E + Z.now); VD.UTC = RD.UTC; VD.parse = RD.parse; VD.prototype = RD.prototype; window.Date = VD;
    performance.now = () => Z.now;
    const add = (fn, ms, every, args) => { const id = Z.id++; Z.timers.set(id, { fn, at: Z.now + Math.max(0, +ms || 0), every, args }); return id; };
    window.setTimeout = (fn, ms, ...r) => add(fn, ms, 0, r);
    window.setInterval = (fn, ms, ...r) => add(fn, ms, Math.max(4, +ms || 4), r);
    window.clearTimeout = window.clearInterval = (id) => { Z.timers.delete(id); };
    window.requestAnimationFrame = (fn) => { const id = Z.id++; Z.raf.push([id, fn]); return id; };
    window.cancelAnimationFrame = (id) => { Z.raf = Z.raf.filter((q) => q[0] !== id); };
    const fail = (e) => note(e && e.message || String(e), e && e.stack);
    Z.advance = (ms) => {
      Z.now += ms;
      if (Z.timers.size) for (const [id, t] of [...Z.timers]) {
        if (t.at > Z.now || !Z.timers.has(id)) continue;
        if (t.every) t.at = Z.now + t.every; else Z.timers.delete(id);
        try { if (typeof t.fn === 'function') t.fn(...t.args); } catch (e) { fail(e); }
      }
      if (Z.raf.length) { const L = Z.raf; Z.raf = []; for (const q of L) { try { q[1](Z.now); } catch (e) { fail(e); } } }
    };

    // problems
    function note(message, stack, kind) { if (Z.errors.length < 60) Z.errors.push({ message: String(message).slice(0, 400), stack: String(stack || '').slice(0, 1600), kind: kind || 'error' }); }
    Z.note = note;
    addEventListener('error', (e) => {
      const t = e.target;
      if (t && t !== window && /^(AUDIO|VIDEO|SOURCE|LINK)$/.test(t.tagName) && cfg.lab) return;
      if (t && t !== window && t.tagName) note('File did not load: ' + (t.src || t.href || t.tagName), '', 'missing');
      else note(e.message, e.error && e.error.stack);
    }, true);
    addEventListener('unhandledrejection', (e) => { note(e.reason && e.reason.message || e.reason, e.reason && e.reason.stack); });
    const ce = console.error; console.error = (...x) => { note(x.map((q) => q && q.message || String(q)).join(' '), (x.find((q) => q && q.stack) || {}).stack, 'console'); ce.apply(console, x); };

    // storage that disappears with the frame
    const kept = cfg.lab && window.frameElement ? (window.frameElement.__kept = window.frameElement.__kept || [new Map(), new Map()]) : null, store = (i) => { const m = kept ? kept[i] : new Map(); return { getItem: (k) => m.has(String(k)) ? m.get(String(k)) : null, setItem: (k, v) => { m.set(String(k), String(v)); }, removeItem: (k) => { m.delete(String(k)); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] || null, get length() { return m.size; } }; };
    const def = (o, k, v) => { try { Object.defineProperty(o, k, { configurable: true, get: () => v }); } catch (e) { /* leave it */ } };
    def(window, 'localStorage', store(0)); def(window, 'sessionStorage', store(1)); def(window, 'indexedDB', undefined);
    def(navigator, 'serviceWorker', { controller: null, ready: new Promise(() => {}), addEventListener() {}, register: () => new Promise(() => {}) });
    def(document, 'hidden', false); def(document, 'visibilityState', 'visible'); navigator.getGamepads = () => [];
    window.alert = () => {}; window.confirm = () => true; window.prompt = () => null; window.open = () => null;
    def(window, 'WebSocket', class { constructor() { this.readyState = 3; } send() {} close() {} addEventListener() {} });

    // mouse lock without taking the real mouse
    def(window, 'innerWidth', 960); def(window, 'innerHeight', 540); // the same size even while the panel is hidden
    let lock = null; def(document, 'pointerLockElement', null);
    Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => lock });
    const lockTo = (el) => { if (lock === el) return; lock = el; document.dispatchEvent(new Event('pointerlockchange')); };
    Element.prototype.requestPointerLock = function () { lockTo(this); return Promise.resolve(); }; document.exitPointerLock = () => lockTo(null);
    HTMLElement.prototype.requestFullscreen = () => Promise.resolve();

    // sound that costs nothing: every node answers, nothing plays
    const node = () => new Proxy(function () {}, {
      get(t, k) { if (k === Symbol.toPrimitive) return () => 0; if (k === 'then') return undefined; if (k in t && k !== 'name' && k !== 'length') return t[k]; return t[k] = k === 'value' ? 0 : node(); },
      set(t, k, v) { t[k] = v; return true; }, apply: () => node()
    });
    function Silent() {
      const buf = (c, n, r) => { const d = Array.from({ length: c || 1 }, () => new Float32Array(n || 1)); return { length: n, sampleRate: r, duration: n / r, numberOfChannels: c, getChannelData: (i) => d[i] || d[0], copyToChannel() {}, copyFromChannel() {} }; };
      const own = { state: 'running', sampleRate: 44100, destination: node(), resume: () => Promise.resolve(), suspend: () => Promise.resolve(), close: () => Promise.resolve(), createBuffer: buf, listener: node(), decodeAudioData: (d, ok) => { const b = Z.sound = Z.sound || buf(1, 441000, 44100); if (typeof ok === 'function') ok(b); return Promise.resolve(b); }, addEventListener() {} };
      return new Proxy(own, { get(t, k) { if (k === 'currentTime') return Z.now / 1000; if (k in t) return t[k]; if (k === 'then') return undefined; return () => node(); } });
    }
    window.AudioContext = window.webkitAudioContext = Silent; if (cfg.lab) window.OfflineAudioContext = window.webkitOfflineAudioContext = Silent;

    // words drawn on a canvas that should never be there
    const bad = /\b(undefined|NaN|Infinity)\b|\[object /; const ft = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { if (typeof t !== 'string' || bad.test(t)) { if (bad.test(String(t)) && Z.text.length < 20) Z.text.push(String(t).slice(0, 120)); } return ft.call(this, t, ...r); };
    if (cfg.flags) Object.assign(window, cfg.flags);

    // a game added in the test lab: we don't know its insides, so we watch the graphics card instead
    if (cfg.lab) {
      Z.said = []; Z.paint = false; Z.frames = 0; const fr = window.requestAnimationFrame; window.requestAnimationFrame = (fn) => { Z.frames++; return fr(fn); };
      const words = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { const k = String(t).replace(/[\d.,:%/]+/g, '#').trim().slice(0, 80); if (k.length > 3 && Z.said.length < 40) Z.said.push(k); return Z.paint ? words.call(this, t, ...r) : undefined; };
      for (const G of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!G) continue; const P = G.prototype, names = new WeakMap(), bf = P.bindFramebuffer, used = new WeakMap(); let warm = false; P.bindFramebuffer = function (t, b) { warm = false; if (b) { const u = used.get(b) || { at: -1, n: 0 }; if (u.at !== Z.frames) { u.at = Z.frames; u.n++; } used.set(b, u); warm = u.n <= 3; } return bf.call(this, t, b); }; // lighting a game prepares once, off screen, is still drawn
        for (const k of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'readPixels', 'finish', 'flush', 'generateMipmap', 'blitFramebuffer']) { const f = P[k]; if (f) P[k] = function (...a) { if (Z.paint || warm) return f.apply(this, a); }; }
        const gl = P.getUniformLocation, um = P.uniformMatrix4fv; const progs = new WeakMap(); P.getUniformLocation = function (p, n) { const l = gl.call(this, p, n); if (l && (n === 'viewMatrix' || n === 'projectionMatrix')) { if (!progs.has(p)) progs.set(p, {}); names.set(l, [n, progs.get(p)]); } return l; };
        P.uniformMatrix4fv = function (l, t, v, ...r) { const n = l && names.get(l); if (n && n[0] === 'projectionMatrix') n[1].flat = v[11] !== -1; else if (n && !n[1].flat) { const x = -(v[0] * v[12] + v[1] * v[13] + v[2] * v[14]), y = -(v[4] * v[12] + v[5] * v[13] + v[6] * v[14]), q = -(v[8] * v[12] + v[9] * v[13] + v[10] * v[14]); if (x || y || q) Z.cam = [x, y, q]; } return um.call(this, l, t, v, ...r); }; }
      const M = HTMLMediaElement.prototype; M.play = () => Promise.resolve(); M.load = () => {}; M.pause = () => {};
    }
  }

  /* ---------------------------------------------------------
     The learner. For each move it keeps a list of weights: how
     good that move is when an enemy is close, when health is
     low, and so on. After every move it nudges the weights
     towards what really happened (Q-learning).
     --------------------------------------------------------- */
  class Mind {
    constructor(nf, na, saved) {
      this.nf = nf; this.na = na; this.tired = -.05; this.steps = 0; this.runs = 0; this.scores = [];
      this.w = Array.from({ length: na }, () => new Float32Array(nf));
      if (saved && saved.nf === nf && saved.na === na) { saved.w.forEach((r, i) => this.w[i].set(r)); this.tired = saved.tired; this.steps = saved.steps; this.runs = saved.runs; this.scores = saved.scores || []; }
    }
    q(f, i, used) { let s = this.tired * used[i]; const w = this.w[i]; for (let k = 0; k < this.nf; k++) s += w[k] * f[k]; return s; }
    best(f, used) { let b = 0, v = -Infinity; for (let i = 0; i < this.na; i++) { const q = this.q(f, i, used); if (q > v) { v = q; b = i; } } return [b, v]; }
    learn(f, i, usedAt, r, f2, used2, end) {
      const t = r + (end ? 0 : .9 * this.best(f2, used2)[1]), e = clamp(t - this.q(f, i, usedAt), -3, 3);
      let n = 1; for (let k = 0; k < this.nf; k++) n += f[k] * f[k];
      const lr = .06 / n; const w = this.w[i];
      for (let k = 0; k < this.nf; k++) w[k] = clamp(w[k] + lr * e * f[k], -20, 20);
      this.tired = clamp(this.tired + lr * .3 * e * usedAt[i], -2, 0); this.steps++;
    }
    save() { return { nf: this.nf, na: this.na, w: this.w.map((r) => Array.from(r, (v) => Math.round(v * 1e4) / 1e4)), tired: this.tired, steps: this.steps, runs: this.runs, scores: this.scores.slice(-200) }; }
  }

  const bucket = (d) => [d < 2.3 ? 1 : 0, d >= 2.3 && d < 4.5 ? 1 : 0, d >= 4.5 && d < 10 ? 1 : 0, d >= 10 ? 1 : 0];

  /* ---------------------------------------------------------
     The games
     --------------------------------------------------------- */
  const GAMES = {
    halaba: {
      name: 'HALABA', dir: 'HALABA/', flags: { __nointro: 1, __noshot: 1 },
      places: { arena: 'The Colosseum', dungeon: 'The Dungeon', endless: 'Endless', mod: 'Modifier', boss: 'Boss fight', hub: 'Courtyard', race: 'Camel race' },
      ready: (w) => !!(w.__H && w.__H.G.world && w.__H.G.phase === 'title'),
      renderer: (w) => w.__H.R, canvas: (w) => [w.document.getElementById('game')],
      features: 21,
      actions: [
        { n: 'walk in', keys: ['KeyW'] }, { n: 'back off', keys: ['KeyS'] }, { n: 'strafe left', keys: ['KeyA'] }, { n: 'strafe right', keys: ['KeyD'] },
        { n: 'swing', keys: ['KeyW'], tap: ['m0'] }, { n: 'swing twice', tap: ['m0'], tap2: ['m0'] }, { n: 'heavy swing', hold: ['m0'] },
        { n: 'block', keys: ['KeyL'] }, { n: 'kick', keys: ['KeyW'], tap: ['KeyK'] }, { n: 'slide', keys: ['KeyW'], tap: ['ShiftLeft'] },
        { n: 'jump', keys: ['KeyW'], tap: ['Space'] }, { n: 'jump and slam', keys: ['KeyW'], tap: ['Space'], tap2: ['m0'] }, { n: 'flip', keys: ['KeyW'], tap: ['KeyQ'] },
        { n: 'jump, flip, swing', keys: ['KeyW'], tap: ['Space'], tap2: ['KeyQ', 'm0'] }, { n: 'throw', tap: ['KeyX'] }, { n: 'sword on a chain', keys: ['KeyC'], tap: ['m0'] },
        { n: 'rage', tap: ['KeyR'] }, { n: 'style move', keys: ['KeyW'], tap: ['KeyV'] }, { n: 'dash', keys: ['KeyA'], tap: ['KeyA'], tap2: ['KeyA'] }, { n: 'run at a wall', keys: ['KeyW'], tap: ['KeyW'], tap2: ['KeyW'], wall: true, jump: true }
      ],
      begin(w, place) {
        const H = w.__H, S = H.save; S.guide = 1; S.seen = 1; S.potions = 3; S.met = Object.assign(S.met || {}, { mane: 1, rival: 1, colossus: 1, champion: 1 });
        if (H.cine) H.endCine(); H.G.count = 1; H.G.train = false; H.makePlayers(1);
        if (place === 'hub') return H.toHub();
        if (place === 'race') return H.goRace();
        if (place === 'boss') S.boss = ['mane', 'rival', 'colossus', 'champion'][Math.floor(w.Math.random() * 4)];
        S.mode = place === 'dungeon' || place === 'arena' ? 'classic' : place; H.go(place === 'dungeon' ? 'dungeon' : 'arena');
      },
      see(w) {
        const H = w.__H, G = H.G, p = G.players[0]; if (!p) return null;
        const foes = G.foes.filter((e) => e.team !== p.team && e.state !== 'dead' && e.hp > 0); let n = null, nd = 1e9;
        for (const e of foes) { const d = hyp(e.pos.x - p.pos.x, e.pos.z - p.pos.z); if (d < nd) { nd = d; n = e; } }
        const near = foes.filter((e) => hyp(e.pos.x - p.pos.x, e.pos.z - p.pos.z) < 5).length;
        const f = [1, ...bucket(n ? nd : 99), p.hp / p.maxHp, p.hp < p.maxHp * .35 ? 1 : 0, near > 1 ? 1 : 0, near > 3 ? 1 : 0, p.ground ? 1 : 0, p.vel.y < -1 ? 1 : 0,
          n && n.state === 'windup' && nd < 6 ? 1 : 0, n && (n.state === 'stun' || n.state === 'hurt') ? 1 : 0, n && n.f && n.f.boss ? 1 : 0, n ? clamp((n.pos.y - p.pos.y) / 4, -1, 1) : 0,
          p.hype / 100, p.rank / 6, p.state === 'idle' ? 1 : 0, p.state === 'wall' ? 1 : 0, G.shots.length ? 1 : 0, p.fin ? 1 : 0];
        return { f, target: n && n.pos, foes, foe: n, me: p.pos, vel: p.vel, hp: p.hp, maxHp: p.maxHp, foeHp: foes.reduce((s, e) => s + Math.max(0, e.hp), 0), score: p.score, stage: G.wave, phase: G.phase, busy: ['fight', 'walk', 'break'].includes(G.phase), fighting: G.phase === 'fight', moveOk: p.state === 'idle' && p.ground, menu: !!w.document.querySelector('.panel.on') };
      },
      aim(w, s, turn) {
        const H = w.__H, G = H.G, p = G.players[0]; let t = s.target;
        if (G.phase === 'walk') { const R = G.world.rooms && G.world.rooms[G.wave], nx = G.world.rooms && G.world.rooms[G.wave + 1]; if (R && R.ex) t = hyp(R.ex.x - p.pos.x, R.ex.z - p.pos.z) < 3 || !G.world.within(p.pos, G.wave) ? nx : R.ex; }
        if (t) p.cam.yaw = Math.atan2(p.pos.x - t.x, p.pos.z - t.z) + turn; else p.cam.yaw += turn * .3; p.cam.pitch = 0;
      },
      // menus, rewards and restarts. Returns 'over' when a run has ended
      tend(w, s, press, r) {
        const d = w.document, G = w.__H.G; if (w.__H.cine) { w.__H.endCine(); return 'wait'; }
        const on = d.querySelector('.panel.on');
        if (G.phase === 'over' || G.phase === 'ending') return 'over';
        if (on && on.id === 'pick') { press('Digit' + (1 + Math.floor(r() * 3))); return 'wait'; }
        if (on && on.id !== 'title') { const c = on.querySelector('[data-close]'); if (c) c.click(); else press('Escape'); return 'wait'; }
        if (G.phase === 'offer') return 'go'; return '';
      },
      scene: (w) => w.__H.G.world.scene,
      where: (w) => { const G = w.__H.G; return G.phase + ', wave ' + G.wave + (G.boss ? ', boss ' + G.boss : ''); },
      // is this spot part of the world? The dungeon is a chain of rooms spread far apart
      inside: (w, x, z) => { const R = w.__H.G.world.rooms; return R ? R.some((q) => q && hyp(q.x - x, q.z - z) < 70) : hyp(x, z) < 400; },
      floor: -12, short: ['hub', 'race'],
      ignore: [/PeerJS|peer/i]
    },

    fyrd: {
      name: 'Fyrd', dir: 'FYRD/', hash: '#test',
      places: { village: 'Kent, the first night', lunden: 'Lunden and the story', lands: 'A random land' },
      ready: (w) => !!(w.__g && w.__g.G.mode === 'title'),
      frame: (w) => { w.__g.tick(FRAME / 1000); },
      renderer: (w) => w.__g.renderer, canvas: (w) => [w.document.getElementById('c'), w.document.getElementById('hud')],
      features: 18,
      actions: [
        { n: 'walk in', keys: ['KeyW'] }, { n: 'back off', keys: ['KeyS'] }, { n: 'strafe left', keys: ['KeyA'] }, { n: 'strafe right', keys: ['KeyD'] },
        { n: 'cut left', keys: ['KeyW'], sweep: [-1, 0] }, { n: 'cut right', keys: ['KeyW'], sweep: [1, 0] }, { n: 'cut down', keys: ['KeyW'], sweep: [0, -1] }, { n: 'cut back and forth', sweep: [1, 0], back: true },
        { n: 'stab', keys: ['KeyW'], hold: ['m0'] }, { n: 'shield up', hold: ['m2'] }, { n: 'step aside', keys: ['KeyA'], tap: ['Space'] }, { n: 'step back', keys: ['KeyS'], tap: ['Space'] },
        { n: 'kick', keys: ['KeyW'], tap: ['KeyQ'] }, { n: 'run', keys: ['KeyW', 'ShiftLeft'] }
      ],
      begin(w, place, r) {
        const g = w.__g; if (g.G.mode !== 'title') g.E.toTitle(); w.localStorage.clear();
        if (place === 'village') return g.begin();
        g.begin(); g.G.armed = true; g.C.start(['Hild', 'Beorn', 'Wynn']);
        if (place === 'lands') { const S = g.C.S; S.told = 1; S.quest = 2; const L = Object.keys(g.C.REG); g.C.enter(L[Math.floor(r() * L.length)]); }
      },
      see(w) {
        const g = w.__g, G = g.G, p = g.pl; if (!p) return null; const foes = g.foes.filter((h) => !h.dead && h.ai !== 'idle'); let n = null, nd = 1e9;
        for (const h of foes) { const d = hyp(h.x - p.x, h.z - p.z); if (d < nd) { nd = d; n = h; } } if (nd > 25) n = null;
        const near = foes.filter((h) => hyp(h.x - p.x, h.z - p.z) < 4).length, f = [1, ...bucket(n ? nd : 99), p.hp / 100, p.hp < 35 ? 1 : 0, near > 1 ? 1 : 0, near > 2 ? 1 : 0, n && n.atk ? 1 : 0, n && n.ai === 'stagger' ? 1 : 0, n && n.boss ? 1 : 0, n && n.smesh ? 1 : 0, n ? n.hp / n.maxHp : 0, p.armed ? 1 : 0, (G.breath == null ? 100 : G.breath) / 100, G.winded ? 1 : 0, G.grip ? 1 : 0];
        return { f, target: n, foes, foe: n, me: { x: p.x, y: p.gy || 0, z: p.z }, vel: p.mv, hp: p.hp, maxHp: 100, foeHp: foes.reduce((s, e) => s + Math.max(0, e.hp), 0), score: (G.kills || 0) * 100, stage: (G.stage || 0) + (g.C.S ? 10 + (g.C.S.quest || 0) : 0), phase: G.mode, busy: G.mode === 'play', fighting: G.mode === 'play' && !!n, moveOk: G.mode === 'play' && !G.talk && !G.paused && !(G.took >= 0) && !g.H.menu && !p.dead && !(G.stage === 0 && G.wake < 7), menu: !!g.H.menu };
      },
      aim(w, s, turn) {
        const g = w.__g, G = g.G, p = g.pl; let t = s.target;
        if (!t) {
          if (!g.C.S) t = !G.armed && G.stage >= 1 && G.took < 0 ? { x: .1, z: 4 } : G.stage === 0 ? { x: 0, z: 3 } : { x: Math.sin((p.z + 5) * .05) * 5 * (p.z < 98 && p.z > 6 ? 1 : 0), z: 118 };
          else { const m = g.UI.compass && g.UI.compass.marks.find((q) => q.track); if (m && m.gx != null) t = { x: m.gx, z: m.gz }; }
        }
        if (t) { const d = turnTo(Math.atan2(t.x - p.x, t.z - p.z) + turn, p.yaw); G.turn = (G.turn || 0) - d * .35; } else G.turn = (G.turn || 0) + turn * .1;
      },
      tend(w, s, press, r) {
        const g = w.__g, G = g.G;
        if (G.mode === 'end') { if (g.UI.end && g.UI.end.a > 1.4) { if (!g.C.S) { press('KeyE'); return 'wait'; } return 'over'; } return 'wait'; }
        if (G.mode === 'title') return 'over'; if (G.mode === 'dead') return G.deadT > 1.7 ? 'over' : 'wait'; if (G.mode !== 'play') return 'wait';
        if (g.H.menu) { press(r() < .75 ? 'Digit' + (1 + Math.floor(r() * 4)) : 'Tab'); return 'wait'; }
        if (G.talk || g.H.talk) { press(g.H.talk && g.H.talk.opts ? 'Digit' + (1 + Math.floor(r() * g.H.talk.opts.length)) : 'KeyE'); return 'wait'; }
        const tip = g.tip || ''; if (tip.startsWith('[E]') && !s.foe && r() < .6) { press('KeyE'); return ''; }
        if (g.pl.sheathed && s.foe) press('KeyE'); if (G.linen > 0 && s.hp < 45 && !s.foe) press('KeyH');
        return '';
      },
      scene: (w) => w.__g.scene,
      where: (w) => { const g = w.__g, S = g.C.S; return S ? (g.C.here || 'Lunden') + ', day ' + S.day : 'Kent, part ' + g.G.stage; },
      inside: (w, x, z) => hyp(x, z) < 900, floor: -14, ignore: []
    }
  };

  const CHAOS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'KeyQ', 'KeyE', 'KeyF', 'KeyR', 'KeyV', 'KeyX', 'KeyC', 'KeyK', 'KeyL', 'KeyH', 'KeyB', 'KeyP', 'KeyT', 'KeyI', 'KeyM', 'Tab', 'Escape', 'Digit1', 'Digit2', 'Digit3', 'Enter', 'm0', 'm2', 'm1'];

  /* ---------------------------------------------------------
     One test session
     --------------------------------------------------------- */
  class Session {
    // o: { game, box, style: 'win'|'break'|'both', place, minutes, show, mind, on: {status, finding, done}, base }
    constructor(o) {
      this.o = o; this.g = GAMES[o.game]; this.findings = new Map(); this.stopped = false; this.gameMs = 0; this.realMs = 0; this.runs = []; this.tried = {}; this.warm = 0;
      this.mind = new Mind(this.g.features, this.g.actions.length, o.mind); this.dt = []; this.log = []; this.fastest = 0;
    }

    // lab games draw through the graphics card directly, so that's where drawing is switched off
    get paint() { return this._paint; } set paint(v) { this._paint = v; if (this.g.lab && this.Z) this.Z.paint = v; }
    async boot(seed) {
      const g = this.g, dir = new URL(g.dir, this.o.base || location.href.split('#')[0]).href; this.seed = seed; this.drop();
      if (!this.html) { const r = g.local ? await (await caches.open('azwai-lab')).match(dir + 'index.html') : await fetch(dir + 'index.html', { cache: 'no-cache' }); if (!r || !r.ok) throw new Error(g.name + ' could not be loaded' + (r ? ' (' + r.status + ').' : '. Add it again.')); this.html = await r.text(); }
      const cfg = JSON.stringify({ seed, epoch: 1798761600000, flags: g.flags || {}, lab: !!g.lab });
      const head = (g.local ? '' : '<base href="' + dir + '">') + '<script>(' + shim.toString() + ')(' + cfg + ')<\/script>';
      const page = (/<head[^>]*>/i.test(this.html) ? this.html : this.html.replace(/^(\s*<!doctype[^>]*>)?(\s*<html[^>]*>)?/i, (m) => m + '<head></head>')).replace(/<head[^>]*>/i, (m) => m + head).replace(/<link[^>]*rel="manifest"[^>]*>/ig, '');
      let url; if (g.local) { url = dir + '__play.html'; await (await caches.open('azwai-lab')).put(url, new Response(page, { headers: { 'content-type': 'text/html' } })); url += '?' + seed; } else url = this.url = URL.createObjectURL(new Blob([page], { type: 'text/html' }));
      const f = this.frame = document.createElement('iframe'); f.title = g.name + ' being tested'; f.setAttribute('tabindex', '-1'); f.width = 960; f.height = 540; f.src = url + (g.hash || '');
      this.o.box.appendChild(f);
      const t0 = performance.now();
      while (!this.stopped) {
        await new Promise((r) => setTimeout(r, 30)); const w = f.contentWindow;
        try { if (w && w.__azw) { w.__azw.advance(30); if (w.document.readyState === 'complete' && g.ready(w)) break; } } catch (e) { /* still loading */ }
        if (performance.now() - t0 > (g.lab ? 120000 : 60000)) { const er = w && w.__azw && w.__azw.errors[0]; throw new Error(g.name + ' did not reach its title screen.' + (er ? ' First error: ' + er.message : '')); }
      }
      if (this.stopped) return; const w = this.w = f.contentWindow; this.Z = w.__azw; this.r = rng(seed ^ 0x5bd1e995);
      const R = g.renderer(w), real = R.render.bind(R); this.paint = false; R.render = (s, c) => { if (this.paint) real(s, c); };
      this.collect(); this.held = new Set();
    }
    drop() { if (this.frame) { try { const R = this.g.renderer(this.w); R.dispose(); R.forceContextLoss(); } catch (e) { /* gone already */ } this.frame.remove(); this.frame = null; } if (this.url) URL.revokeObjectURL(this.url); this.url = null; }

    /* ---- hands ---- */
    key(code, down) {
      const w = this.w, d = w.document;
      if (code[0] === 'm' && code.length === 2) {
        const c = this.g.canvas(w)[0], b = +code[1], o = { button: b, buttons: down ? 1 : 0, bubbles: true, cancelable: true, clientX: 480, clientY: 270, view: w };
        if (down) c.dispatchEvent(new w.PointerEvent('pointerdown', o)); c.dispatchEvent(new w.MouseEvent(down ? 'mousedown' : 'mouseup', o)); if (!down) c.dispatchEvent(new w.PointerEvent('pointerup', o));
      } else (d.body || d).dispatchEvent(new w.KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code.replace(/^Key|^Digit/, ''), bubbles: true, cancelable: true }));
      if (down) this.held.add(code); else this.held.delete(code);
    }
    press(code) { this.key(code, true); this.tapUp.push(code); }
    // for lab games: did it stop, or go blank?
    alive() {
      const Z = this.Z, L = this.life; if (Z.frames > 300) { if (Z.frames === L.frames) { if (this.runMs - L.t > 6000 && !L.told) { L.told = 1; this.report('frozen', 3, 'The game stopped running', 'It was drawing pictures, then it asked for no more. After an error this usually means the main loop died.'); } } else { L.frames = Z.frames; L.t = this.runMs; } }
      if (this.runMs - L.look > 30000) { L.look = this.runMs; const flat = this.flat(); L.flat = flat ? L.flat + 1 : 0; if (L.flat === 4) this.report('blank', 2, 'The picture was one flat colour for 90 seconds', 'Nothing could be seen in the game view. It can be meant (a long fade), so check it yourself.'); }
    }
    flat() { try { const q = this.g.canvas(this.w)[0]; if (!q.getContext) return false; this.paint = true; this.Z.advance(1); const c = document.createElement('canvas'); c.width = 48; c.height = 27; const x = c.getContext('2d'); x.drawImage(q, 0, 0, 48, 27); this.paint = false; const d = x.getImageData(0, 0, 48, 27).data; for (let i = 4; i < d.length; i += 4) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 24) return false; return true; } catch (e) { this.paint = false; return false; } }
    // a game that reloads its own page (new world, back to title): wait for it, then carry on
    async again() { const w = this.w, M = this.keepMem, t0 = performance.now(); this.held = new Set(); this.tapUp = []; while (!this.stopped) { await new Promise((r) => setTimeout(r, 30)); try { if (w.__azw) { w.__azw.advance(30); if (w.document.readyState === 'complete' && this.g.ready(w)) break; } } catch (e) { /* between pages */ } if (performance.now() - t0 > 120000) throw new Error(this.g.name + ' reloaded and never came back.'); } if (this.stopped) return; this.Z = w.__azw; this.paint = false; this.g.begin(w); if (M) w.__mem = Object.assign(M, { last: null }); this.life = { frames: 0, t: this.runMs, look: this.runMs, flat: 0, told: 0 }; }
    letGo() { for (const c of [...this.held]) this.key(c, false); }
    mouse(dx, dy) { this.g.canvas(this.w)[0].dispatchEvent(new this.w.MouseEvent('mousemove', { movementX: dx, movementY: dy, clientX: 480 + dx, clientY: 270 + dy, bubbles: true })); }

    // one frame of the game
    step() {
      const t = performance.now(); this.Z.advance(FRAME);
      if (this.g.frame) { try { this.g.frame(this.w); } catch (e) { this.Z.note(e && e.message || e, e && e.stack); if (++this.broken > 300) throw e; } }
      const ms = performance.now() - t; this.gameMs += FRAME; this.runMs += FRAME; if (this.runMs > 4000 && !this.paint) { this.dt.push(ms); if (this.dt.length > 1500) this.dt.shift(); if (ms > 60) this.slow.push([Math.round(ms), this.g.where(this.w)]); }
    }

    // hold a move for a fifth of a second
    act(a, i, s) {
      const turn = a.wall ? 1.1 : 0; this.tapUp = []; this.letGo(); for (const k of a.keys || []) this.key(k, true); for (const k of a.hold || []) this.key(k, true); for (const k of a.tap || []) this.press(k);
      for (let n = 0; n < 12; n++) {
        if (n === 2 && this.tapUp.length) { for (const k of this.tapUp) if (!(a.keys || []).includes(k) || a.tap2) this.key(k, false); this.tapUp = []; }
        if (n === 5) { for (const k of a.tap2 || []) this.press(k); if (a.jump) this.press('Space'); }
        if (n === 8) { for (const k of this.tapUp) if (!(a.keys || []).includes(k)) this.key(k, false); this.tapUp = []; }
        if (a.sweep) { const k = a.back && n > 5 ? -1 : 1; if (n < 2 && !a.back) this.mouse(-a.sweep[0] * 180, a.sweep[1] * -160); else this.mouse(a.sweep[0] * 75 * k, -a.sweep[1] * 70 * k); }
        if (a.turnBy && n > 1) this.mouse(a.turnBy, 0); if (n === 3) { if (a.at) this.g.at(this.w, this.r); if (a.ui) { const t = this.g.ui(this.w, this.r); if (t) this.note('pressed "' + t + '"'); } }
        this.g.aim(this.w, s, turn); this.step();
      }
    }
    // mash anything
    mash() {
      const r = this.r; this.tapUp = []; const n = 1 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const k = CHAOS[Math.floor(r() * CHAOS.length)]; if (this.held.has(k)) this.key(k, false); else this.key(k, true); this.note(k); }
      if (this.held.size > 5) this.letGo(); if (r() < .02) { this.w.dispatchEvent(new this.w.Event('blur')); this.note('left the window'); }
      const f = 1 + Math.floor(r() * 14); for (let i = 0; i < f; i++) { if (r() < .5) this.mouse((r() - .5) * 300, (r() - .5) * 120); this.step(); }
    }
    note(t) { this.log.push(t); if (this.log.length > 14) this.log.shift(); }

    /* ---- eyes ---- */
    report(kind, level, title, detail, stack) {
      const key = kind + '|' + title.replace(/-?\d+(\.\d+)?/g, '#'); let f = this.findings.get(key);
      if (!f) {
        f = { key, kind, level, title, detail, stack: stack || '', count: 0, game: this.o.game, where: this.safeWhere(), at: Math.round(this.runMs / 1000), place: this.place, seed: this.seed, style: this.how, moves: this.log.slice(), shot: this.photo() };
        this.findings.set(key, f);
      }
      f.count++; if (f.count === 1 || f.count % 25 === 0) this.o.on.finding(f, this);
    }
    safeWhere() { try { return this.g.where(this.w); } catch (e) { return ''; } }
    photo() {
      try {
        const g = this.g, w = this.w, R = g.renderer(w); this.paint = true; if (g.frame) g.frame(w); else this.Z.advance(1);
        const c = document.createElement('canvas'); c.width = 480; c.height = 270; const x = c.getContext('2d'); for (const q of g.canvas(w)) if (q.getContext) x.drawImage(q, 0, 0, 480, 270); this.paint = false; void R; if (g.lab && !g.canvas(w)[0].getContext) return ''; return c.toDataURL('image/jpeg', .7);
      } catch (e) { this.paint = false; return ''; }
    }
    collect() {
      const Z = this.Z, skip = this.g.ignore; for (const e of Z.errors.splice(0)) { if (skip.some((q) => q.test(e.message))) continue; this.report(e.kind, e.kind === 'console' ? 2 : 3, e.message, e.kind === 'missing' ? 'A file the game asks for is not on the site.' : 'The game threw an error.', e.stack.replace(/https?:\/\/[^\s)]*\/((?:HALABA|FYRD|TERRUNE|BLACKLEG|BEHIND-YOU|DOWN-THE-DRAIN|GHOST-OF-THE-PAST)\/)/g, '$1').replace(/https?:\/\/[^\s)]*\/azwai-lab\/[^/]+\//g, '').replace(/__play\.html\?\d+/g, 'index.html')); }
      for (const t of Z.text.splice(0)) this.report('text', 2, 'Broken text on screen: "' + t + '"', 'A value was missing when this text was written.');
    }
    look(s) {
      if (!s) return; const g = this.g, bad = (v) => typeof v === 'number' && !Number.isFinite(v);
      if ([s.me.x, s.me.y, s.me.z, s.hp, s.score].some(bad)) this.report('nan', 3, 'The player has a broken number (NaN)', g.lab ? 'The camera stopped being at a real position, so the picture disappears.' : 'Position or health stopped being a real number.');
      for (const e of s.foes) { const p = e.pos || e; if ([p.x, p.z, e.hp].some(bad)) { this.report('nan', 3, 'An enemy has a broken number (NaN)', 'Its position or health stopped being a real number.'); break; } }
      if (s.me.y < g.floor || !g.inside(this.w, s.me.x, s.me.z)) this.report('out', 3, 'The player left the world', 'Position ' + [s.me.x, s.me.y, s.me.z].map((v) => Math.round(v)).join(', '));
      for (const e of s.foes) { const p = e.pos || e; if (p.y < g.floor || !g.inside(this.w, p.x, p.z)) { this.report('out', 2, 'An enemy left the world', 'Position ' + Math.round(p.x) + ', ' + Math.round(p.y || 0) + ', ' + Math.round(p.z) + '. If it has to die to finish the wave, the wave cannot end.'); break; } }
      if (s.hp > s.maxHp + 1) this.report('hp', 1, 'Health went over the maximum', s.hp + ' of ' + s.maxHp);
      // a fight that will not end
      const M = this.mem; if (s.fighting && s.foes.length && s.stage === M.stage && s.foeHp >= M.foeHp - .5 && s.hp >= M.hp - .5) { if (this.runMs - M.t > 90000) { this.report('stuck', 2, 'A fight went nowhere for 90 seconds', s.foes.length + ' enemy left, and neither side could hurt the other. It may be out of reach. Check the picture.'); M.t = this.runMs + 1e9; } } else { M.stage = s.stage; M.foeHp = s.foeHp; M.hp = s.hp; M.t = this.runMs; }
      // walking, but not moving
      if (this.how === 'win' && s.moveOk && this.walks) { if (hyp(s.me.x - M.x, s.me.z - M.z) > .6 || s.fighting) { M.x = s.me.x; M.z = s.me.z; M.w = this.runMs; } else if (this.runMs - M.w > 25000) { this.report('wall', 1, 'The player walked for 25 seconds without getting anywhere', 'At ' + Math.round(s.me.x) + ', ' + Math.round(s.me.z) + '. It could be a real trap or just the bot not finding the way.'); M.w = this.runMs; this.lost = 8; } } else M.w = this.runMs;
      // words in the page
      if (++this.looks % 20 === 0) { const T = this.w.document.body.innerText || '', m = T.match(/.{0,30}(\bundefined\b|\bNaN\b|\[object ).{0,30}/); if (m) this.report('text', 2, 'Broken text on screen: "' + m[0].trim() + '"', 'A value was missing when this text was written.'); }
      if (this.looks % 100 === 0) { let n = 0; g.scene(this.w).traverse(() => { n++; }); const k = this.place + s.phase; (this.size[k] = this.size[k] || []).push(n); }
    }
    finishRun(s) {
      for (const k in this.size) { const L = this.size[k]; if (L.length > 12) { const a = Math.min(...L.slice(1, 4)), b = Math.min(...L.slice(-3)); if (b > a * 2.5 && b - a > 1500) this.report('leak', 2, 'Objects keep piling up', 'The scene grew from ' + a + ' to ' + b + ' objects in one run. That slows the game down over time.'); } }
      if (this.slow.length > 25) { const by = {}; for (const q of this.slow) by[q[1]] = (by[q[1]] || 0) + 1; const w = Object.entries(by).sort((a, b) => b[1] - a[1])[0]; this.report('slow', 1, 'Stutters while playing', this.slow.length + ' frames took over 60 ms before any drawing, most of them at: ' + w[0] + '. The worst was ' + Math.max(...this.slow.map((q) => q[0])) + ' ms on this computer.'); }
      const run = { place: this.place, how: this.how, score: s ? Math.round(s.score) : 0, stage: s ? s.stage : 0, secs: Math.round(this.runMs / 1000), total: Math.round(this.gain * 10) / 10 }; this.runs.push(run);
      if (this.how === 'win') { this.mind.runs++; this.mind.scores.push([run.place, run.score, run.stage, run.total]); }
      this.o.on.status(this);
    }

    /* ---- the whole session ---- */
    async go() {
      const o = this.o, g = this.g, places = o.place && o.place !== 'all' ? [o.place] : Object.keys(g.places), limit = o.minutes * 60000, start = performance.now(); let n = 0, last = null;
      const breath = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
      const left = () => !this.stopped && performance.now() - start < limit;
      try {
        while (left()) {
          this.place = places[n % places.length]; this.how = o.style === 'both' ? (n % 3 === 2 ? 'break' : 'win') : o.style; const seed = o.seed != null ? o.seed + n : (Date.now() ^ (n * 7919)) >>> 0;
          Object.assign(this, { runMs: 0, slow: [], size: {}, looks: 0, log: [], broken: 0, gain: 0, lost: 0, walks: false, tapUp: [], life: { frames: 0, t: 0, look: 0, flat: 0, told: 0 }, mem: { t: 0, foeHp: 1e9, hp: 1e9, stage: -1, x: 0, z: 0, w: 0 } });
          await this.boot(seed); if (this.stopped) break; this.how0 = this.how;
          g.begin(this.w, this.place, this.r); const cap = (g.short || []).includes(this.place) ? 90000 : this.how === 'break' ? 150000 : 420000; let used = new Float32Array(g.actions.length), prev = null, s = null, end = '', shown = 0, gap = 120;
          while (left() && this.runMs < cap && !end) {
            if (g.lab && (this.w.__azw !== this.Z || !this.w.__mem)) { prev = null; await this.again(); if (this.stopped) break; }
            const slice = performance.now();
            while (performance.now() - slice < 24 && !end) {
              if (g.lab) { if (this.w.__azw !== this.Z || !this.w.__mem) break; this.keepMem = this.w.__mem; }
              s = g.see(this.w); this.look(s); this.collect(); if (g.lab) this.alive();
              const m = s ? g.tend(this.w, s, (k) => { this.tapUp = this.tapUp || []; this.press(k); this.note(k); }, this.r) : 'wait';
              if (this.how === 'break' && m !== 'over') { this.mash(); this.tried.mash = (this.tried.mash || 0) + 1; continue; }
              if (m === 'over') end = 'over';
              if (s && prev) { // what did that last move bring?
                const hurt = Math.max(0, prev.s.hp - s.hp), dealt = prev.s.stage === s.stage ? Math.max(0, prev.s.foeHp - s.foeHp) : 0;
                const r = clamp(dealt / 18 + Math.max(0, s.score - prev.s.score) / 250 - hurt / 10 + (s.stage > prev.s.stage ? 2 : 0) - (end && s.hp <= 0 ? 4 : 0), -5, 5);
                this.gain += r; if (prev.i >= 0 && (prev.s.fighting || end)) this.mind.learn(prev.s.f, prev.i, prev.used, r, s.f, used, !!end);
              }
              if (end) break;
              if (m === 'wait' || !s) { this.letGo(); for (let i = 0; i < 6; i++) this.step(); for (const k of this.tapUp || []) this.key(k, false); this.tapUp = []; prev = null; continue; }
              let i; if (this.lost > 0) { this.lost--; i = 1 + Math.floor(this.r() * 3); } else if (!s.fighting || m === 'go') { i = this.r() < .1 ? Math.floor(this.r() * g.actions.length) : 0; this.walks = i === 0; }
              else { const eps = o.eps != null ? o.eps : Math.max(.08, .5 * Math.exp(-this.mind.steps / 4000)); i = this.r() < eps ? Math.floor(this.r() * g.actions.length) : this.mind.best(s.f, used)[0]; }
              const was = used.slice(); this.act(g.actions[i], i, s); this.note(g.actions[i].n); this.tried[g.actions[i].n] = (this.tried[g.actions[i].n] || 0) + 1;
              for (let k = 0; k < used.length; k++) used[k] *= .8; used[i] += 1; prev = { s, i, used: was };
            }
            if (o.show && performance.now() - shown > gap) { const t = performance.now(); this.paint = true; this.step(); this.paint = false; shown = performance.now(); gap = Math.max(120, (shown - t) * 8); } // slow graphics get fewer pictures, not a slower test
            this.realMs = performance.now() - start; o.on.status(this); await breath();
          }
          last = s; this.letGo(); this.collect(); this.finishRun(last); n++;
        }
      } catch (e) { this.error = e && e.message || String(e); if (this.w) { try { this.collect(); } catch (x) { /* fine */ } } }
      this.realMs = performance.now() - start; this.drop(); o.on.done(this);
    }
    stop() { this.stopped = true; }
    speed() { return this.realMs ? this.gameMs / this.realMs : 0; }
  }

  window.AzwaTester = { GAMES, Session, Mind };
})();
