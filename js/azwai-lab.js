/* =========================================================
   AzwAI — the test lab
   Lets the playtester play ANY of your browser games, also the
   ones that aren't on the website.
   - The games you add stay in this browser. Nothing is uploaded.
   - He doesn't know a new game's insides, so he learns it the way
     a person would: he tries the keys its code listens to, presses
     its buttons, and is rewarded for reaching new places and
     seeing new things.
   ========================================================= */
(function () {
  'use strict';
  const T = window.AzwaTester, HOME = new URL('azwai-lab/', location.href).href, BOX = 'azwai-lab', LIST = HOME + '__list.json';
  const MIME = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', txt: 'text/plain', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', wasm: 'application/wasm', woff2: 'font/woff2' };
  const url = (id, path) => HOME + id + '/' + path.split('/').map(encodeURIComponent).join('/');
  const box = () => caches.open(BOX), reply = (b, path) => new Response(b, { headers: { 'content-type': MIME[(path.split('.').pop() || '').toLowerCase()] || 'application/octet-stream' } });
  const list = async () => { try { const r = await (await box()).match(LIST); return r ? await r.json() : []; } catch (e) { return []; } };
  const write = async (L) => (await box()).put(LIST, reply(JSON.stringify(L), 'a.json'));
  async function worker() { const r = await navigator.serviceWorker.register('azwai-lab/sw.js', { scope: 'azwai-lab/' }); for (let i = 0; i < 200 && !r.active; i++) await new Promise((k) => setTimeout(k, 50)); if (!r.active) throw new Error('This browser didn\'t start the test lab. Try again, or use Chrome.'); }

  /* ---------- adding games ---------- */
  const NOT_CODE = /(^|\/)(lib|libs|vendor|node_modules)\/|three(\.module)?(\.min)?\.js$|cannon|GLTFLoader|\.min\.js$/i;
  function keysOf(texts) { const n = {}; for (const t of texts) for (const m of t.matchAll(/\b(Key[A-Z]|Digit[1-9]|Arrow(?:Up|Down|Left|Right)|Space|ShiftLeft|ControlLeft|Enter|Tab)\b/g)) n[m[1]] = (n[m[1]] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a]); }
  // files: [[path, Blob]]. One zip can hold several games: every folder with an index.html is one
  async function add(files, fallback) {
    const heads = files.map(([p]) => p).filter((p) => /(^|\/)index\.html?$/i.test(p)).sort((a, b) => a.length - b.length), roots = []; for (const p of heads) { const d = p.slice(0, p.lastIndexOf('/') + 1); if (!roots.some((r) => d.startsWith(r))) roots.push(d); }
    if (!roots.length) throw new Error('I couldn\'t find an index.html in there, so I don\'t know how to start it.');
    await worker(); const c = await box(), L = await list(), done = [];
    for (const root of roots) {
      const mine = files.filter(([p]) => p.startsWith(root)).map(([p, b]) => [p.slice(root.length), b]), info = mine.find(([p]) => p === 'azwai.json'), tip = info ? JSON.parse(await info[1].text()) : {};
      const title = tip.name || root.replace(/\/$/, '').split('/').pop() || fallback || 'Game', id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'game-' + Date.now().toString(36); await drop(id, true);
      const code = []; for (const [p, b] of mine) { if (/\.(js|html?)$/i.test(p) && !NOT_CODE.test(p) && b.size < 2e6) code.push(await b.text()); await c.put(url(id, p.replace(/index\.htm$/i, 'index.html')), reply(b, p)); }
      for (const p of tip.stubs || []) await c.put(url(id, p), reply(/\.(png|jpe?g|webp)$/i.test(p) ? await blank() : new Blob([]), p.replace(/\.(jpe?g|webp)$/i, '.png')));
      const g = { id, name: title, keys: tip.keys || keysOf(code), look: tip.look !== false, hold: tip.hold || null, size: mine.reduce((s, [, b]) => s + b.size, 0), at: Date.now() }, now = (await list()).filter((x) => x.id !== id); now.push(g); await write(now); done.push(g); T.GAMES['lab-' + id] = auto(g);
    } void L; return done;
  }
  async function blank() { const k = document.createElement('canvas'); k.width = k.height = 4; const x = k.getContext('2d'); x.fillStyle = '#888'; x.fillRect(0, 0, 4, 4); return new Promise((r) => k.toBlob(r, 'image/png')); }
  async function addFiles(L) {
    const out = []; for (const f of L) { if (/\.zip$/i.test(f.name)) out.push(...await add(await window.AzwaMaker.unzip(await f.arrayBuffer(), 250e6), f.name.replace(/\.zip$/i, ''))); else if (/\.html?$/i.test(f.name)) out.push(...await add([['index.html', f]], f.name.replace(/\.html?$/i, ''))); else throw new Error(f.name + ' isn\'t a game I can open. Use the game\'s .html file, or a .zip with all its files.'); } return out;
  }
  async function drop(id, quiet) { const c = await box(), at = HOME + id + '/'; for (const r of await c.keys()) if (r.url.startsWith(at)) await c.delete(r); if (!quiet) { await write((await list()).filter((g) => g.id !== id)); delete T.GAMES['lab-' + id]; } }
  async function load() { const L = await list().catch(() => []); if (L.length) await worker().catch(() => {}); for (const g of L) T.GAMES['lab-' + g.id] = auto(g); return L; }
  // the readable code of an added game, for the chat (only when you allow it)
  async function code(id) { const c = await box(), at = HOME + id + '/', out = []; for (const r of await c.keys()) { if (!r.url.startsWith(at)) continue; const p = decodeURIComponent(r.url.slice(at.length)); if (!/\.(js|html|css)$/.test(p) || NOT_CODE.test(p) || /__play/.test(p)) continue; const b = await (await c.match(r)).blob(); if (b.size < 2e6) out.push([p, await b.text()]); } return out; }

  /* ---------- playing a game nobody explained ---------- */
  const SKIP = /\b(delete|erase|reset|forget|quit|exit|download|full ?screen|mute|sound|volume|music|language|share|copy|import|export|settings|credits)\b|عربي|English/i, START = /\b(start|play|begin|new game|continue|enter|go|resume|again|retry|next|skip|wake|walk)\b/i;
  const NAMES = { Space: 'space', ShiftLeft: 'shift', ControlLeft: 'ctrl', Enter: 'enter', Tab: 'tab' }, nice = (k) => NAMES[k] || k.replace(/^(Key|Digit|Arrow)/, '');
  function moves(g) {
    const K = g.keys, has = (k) => K.includes(k), wasd = has('KeyW') || !has('ArrowUp'), U = wasd ? 'KeyW' : 'ArrowUp', D = wasd ? 'KeyS' : 'ArrowDown', Le = wasd ? 'KeyA' : 'ArrowLeft', R = wasd ? 'KeyD' : 'ArrowRight';
    const A = [{ n: 'forward', keys: [U] }, { n: 'back', keys: [D] }, { n: 'left', keys: [Le] }, { n: 'right', keys: [R] }, { n: 'tap left', tap: [Le] }, { n: 'tap right', tap: [R] }, { n: 'click', keys: [U], tap: ['m0'] }, { n: 'hold click', hold: ['m0'] }, { n: 'right click', hold: ['m2'] }, { n: 'point and click', at: true }, { n: 'press a button', ui: true }];
    if (g.look) A.push({ n: 'look left', keys: [U], turnBy: -60 }, { n: 'look right', keys: [U], turnBy: 60 }, { n: 'look around', turnBy: 140 });
    for (const k of K) if (![U, D, Le, R, 'Escape'].includes(k) && A.length < 30) A.push({ n: 'press ' + nice(k), keys: k === 'Space' || k === 'ShiftLeft' ? [U] : [], tap: [k] }); if (g.hold) A.push({ n: 'hold ' + nice(g.hold), keys: [U, g.hold] }); return A;
  }
  const shown = (w, e) => { const b = e.getBoundingClientRect(); if (b.width < 6 || b.height < 6 || b.bottom < 0 || b.right < 0 || b.top > 540 || b.left > 960) return false; const s = w.getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > .05 && s.pointerEvents !== 'none'; };
  function buttons(w) { // things a player could press right now. The one on top wins
    const out = []; for (const e of w.document.querySelectorAll('button,[role=button],[onclick],[data-l],[data-a],[data-o],.btn,.spot,a[href^="#"]')) { if (e.disabled || out.length > 40 || !shown(w, e)) continue; const b = e.getBoundingClientRect(), top = w.document.elementFromPoint(Math.min(959, Math.max(0, b.left + b.width / 2)), Math.min(539, Math.max(0, b.top + b.height / 2))); if (top && top !== e && !e.contains(top) && !top.contains(e)) continue; out.push(e); } return out;
  }
  const label = (e) => ((e.innerText || e.getAttribute('aria-label') || e.title || e.id || e.className || '') + '').trim().replace(/\s+/g, ' ').slice(0, 40);
  function press(w, r) { const M = w.__mem, L = buttons(w).filter((e) => !SKIP.test(label(e))); if (!L.length) return ''; const n = (e) => (M.used[label(e)] || 0) - (START.test(label(e)) ? .5 : 0), low = Math.min(...L.map(n)), pick = L.filter((e) => n(e) <= low + .01), e = pick[Math.floor(r() * pick.length)], b = e.getBoundingClientRect(), t = label(e); M.used[t] = (M.used[t] || 0) + 1; tap(w, e, b.left + b.width / 2, b.top + b.height / 2); return t; }
  function tap(w, e, x, y) { const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, view: w, button: 0, detail: 1, pointerId: 1, isPrimary: true }; e.dispatchEvent(new w.PointerEvent('pointerdown', Object.assign({ buttons: 1 }, o))); e.dispatchEvent(new w.MouseEvent('mousedown', o)); e.dispatchEvent(new w.PointerEvent('pointerup', o)); e.dispatchEvent(new w.MouseEvent('mouseup', o)); if (e.click) e.dispatchEvent(new w.MouseEvent('click', o)); }
  function auto(g) {
    const canvas = (w) => { const L = [...w.document.querySelectorAll('canvas')].filter((c) => c.clientWidth > 200 && c.clientHeight > 120).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight); return L.length ? L : [w.document.body]; };
    return {
      name: g.name, dir: g.dir || 'azwai-lab/' + g.id + '/', lab: true, local: !g.dir, places: { all: 'From the start' }, features: 9, actions: moves(g), ignore: [/ResizeObserver loop/, /fonts\.g(oogleapis|static)/, /Context Lost|GPU stall|INVALID_OPERATION/, /AudioContext/], floor: -1e9, inside: () => true, canvas,
      ready(w) { const Z = w.__azw; if (Z.now < 2500) return false; const t = (w.document.body.innerText || '').slice(0, 3000); if (/\b(loading|building the world|raising)\b/i.test(t) && Z.now < 45000) return false; return Z.now > 20000 || buttons(w).some((e) => START.test(label(e))) || Z.now > 9000; },
      renderer: () => ({ render() {}, dispose() {}, forceContextLoss() {} }),
      begin(w) { w.__mem = { used: {}, top: {}, text: new Set(), cells: new Set(), clicked: '', score: 0, fresh: 0, look: 0, words: '', last: null, ui: 0, still: 0 }; },
      see(w) {
        const Z = w.__azw, M = w.__mem, c = Z.cam || [0, 0, 0], was = M.last || c, went = Math.hypot(c[0] - was[0], c[1] - was[1], c[2] - was[2]); M.last = c.slice(); M.still = went < .02 ? M.still + 1 : 0; let news = 0;
        const cell = c.map((v) => Math.floor(v / 4)).join(); if (Z.cam && !M.cells.has(cell) && c.every(Number.isFinite)) { M.cells.add(cell); if (went < 40) news += 60; }
        if (M.look++ % 5 === 0) { const t = w.document.body.innerText || ''; M.ui = buttons(w).length; if (t !== M.words) { M.words = t; for (const l of t.split('\n')) { const k = l.replace(/[\d.,:%/]+/g, '#').trim().slice(0, 80); if (k.length > 3 && !M.text.has(k)) { M.text.add(k); news += 120; } const v = parseFloat((l.match(/\d[\d,.]*/) || [''])[0].replace(/,/g, '')); if (k && v > (M.top[k] || 0) * 1.25 + 1) { M.top[k] = v; news += 40; } } } } // new words, and numbers that keep climbing (metres, points, level)
        for (const k of Z.said.splice(0)) if (!M.text.has(k)) { M.text.add(k); news += 90; }
        M.score += Math.min(500, news); if (news) M.fresh = Z.now; const quiet = Z.now - M.fresh;
        return { f: [1, went > .05 ? 1 : 0, Math.min(1, M.still / 15), news ? 1 : 0, M.ui ? 1 : 0, M.ui > 3 ? 1 : 0, quiet > 6000 ? 1 : 0, quiet > 20000 ? 1 : 0, w.document.pointerLockElement ? 1 : 0], target: null, foes: [], foe: null, me: { x: c[0], y: c[1], z: c[2] }, vel: null, hp: 1, maxHp: 1, foeHp: 0, score: M.score, stage: 0, phase: 'play', busy: true, fighting: true, moveOk: false, menu: M.ui > 0, quiet };
      },
      aim() {},
      tend(w, s, key, r) { const M = w.__mem; if (/press any|any key|click to (start|continue|play)|tap to/i.test(M.words) && r() < .5) { key('Enter'); this.at(w, r); return 'wait'; } if (s.quiet > 150000) return 'over'; if (M.ui && r() < (w.document.pointerLockElement ? .04 : s.quiet > 3000 ? .4 : .15)) { const t = press(w, r); if (t) { M.clicked = t; return 'wait'; } } return ''; },
      ui: (w, r) => press(w, r), at(w, r) { const x = 40 + r() * 880, y = 40 + r() * 460, e = w.document.elementFromPoint(x, y) || w.document.body; if (!SKIP.test(e.closest('button,a') ? label(e.closest('button,a')) : '')) tap(w, e, x, y); },
      scene: () => ({ traverse() {} }), where(w) { const M = w.__mem || {}, h = [...w.document.querySelectorAll('h1,h2,h3')].find((e) => shown(w, e)); const c = w.__azw.cam; return (h ? '"' + h.innerText.trim().slice(0, 40) + '"' : M.clicked ? 'after pressing "' + M.clicked + '"' : 'in the game') + (c ? ', at ' + c.map((v) => Math.round(v)).join(', ') : ''); }
    };
  }
  // games on the website that have no entry of their own in js/azwai-tester.js
  const WALK = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyE'], SITE = [
    { id: 'terrune', name: 'Terrune', dir: 'TERRUNE/', keys: [...WALK, 'Enter', 'Tab', 'ShiftLeft', 'KeyC', 'KeyX', 'KeyQ', 'KeyF', 'KeyR', 'KeyB', 'KeyG', 'KeyM', 'Digit1', 'Digit2', 'Digit3'] },
    { id: 'blackleg', name: 'Blackleg', dir: 'BLACKLEG/', keys: [...WALK, 'Tab', 'ShiftLeft', 'KeyM', 'Enter', 'KeyQ', 'KeyF', 'Digit1', 'Digit2'] },
    { id: 'behind-you', name: 'Behind You', dir: 'BEHIND-YOU/', keys: ['KeyW', 'KeyA', 'KeyD', 'Space', 'KeyE', 'ShiftLeft'], look: false },
    { id: 'down-the-drain', name: 'Down the Drain', dir: 'DOWN-THE-DRAIN/', keys: [...WALK, 'Tab', 'KeyF', 'KeyT', 'KeyQ', 'KeyC'] },
    { id: 'ghost-of-the-past', name: 'Ghost of the Past', dir: 'GHOST-OF-THE-PAST/', keys: ['Enter', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'], look: false }
  ]; SITE.forEach((g) => { T.GAMES[g.id] = auto(Object.assign({ look: true }, g)); });
  window.AzwaLab = { list, addFiles, drop, load, code, home: HOME };
})();
