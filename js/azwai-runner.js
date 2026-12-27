/* =========================================================
   AzwAI — the locked box
   Runs a game, or builds a 3D print, inside a sandboxed frame.
   The code in there was written by an AI, so it gets nothing:
   no access to this page, your sign-in, your data or the web.
   It can only send messages out: errors, pictures, results.
   ========================================================= */
(function () {
  'use strict';
  const LOCAL = 'https://game.local/', SITE = new URL('./', location.href).href;
  const b64 = (s) => { const u = typeof s === 'string' ? new TextEncoder().encode(s) : new Uint8Array(s); let o = ''; for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(o); };
  const jsUrl = (t) => 'data:text/javascript;base64,' + b64(t), safe = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
  const cache = {}; const load = (u, bin) => cache[u] = cache[u] || fetch(u).then((r) => { if (!r.ok) throw new Error('Could not load ' + u); return bin ? r.arrayBuffer() : r.text(); }).catch((e) => { delete cache[u]; throw e; });

  /* ---------- the brake: a loop that never ends would freeze this page too ---------- */
  // adds a check to every loop in a new game, only in the preview. Lines stay where they are
  function brake(t) {
    let o = '', i = 0, last = ''; const n = t.length, word = /[\w$]/; const skip = (k) => { // end of a string, comment, template or regex starting at k, or k if there is none
      const c = t[k]; if (c === '/' && t[k + 1] === '/') { const e = t.indexOf('\n', k); return e < 0 ? n : e; } if (c === '/' && t[k + 1] === '*') { const e = t.indexOf('*/', k + 2); return e < 0 ? n : e + 2; }
      if (c === '"' || c === "'") { let e = k + 1; while (e < n && t[e] !== c && t[e] !== '\n') e += t[e] === '\\' ? 2 : 1; return e + 1; }
      if (c === '`') { let e = k + 1; while (e < n && t[e] !== '`') { if (t[e] === '\\') e += 2; else if (t[e] === '$' && t[e + 1] === '{') { let d = 1; e += 2; while (e < n && d) { const s = skip(e); if (s > e) { e = s; continue; } if (t[e] === '{') d++; if (t[e] === '}') d--; e++; } } else e++; } return e + 1; }
      if (c === '/' && !/[\w$)\]}]/.test(last || '(')) { let e = k + 1, set = false; while (e < n && t[e] !== '\n' && (set || t[e] !== '/')) { if (t[e] === '\\') e++; else if (t[e] === '[') set = true; else if (t[e] === ']') set = false; e++; } if (t[e] === '/') return e + 1; } return k;
    };
    while (i < n) {
      const s = skip(i); if (s > i) { o += t.slice(i, s); if (!/^\/[/*]/.test(t.slice(i, i + 2))) last = 'x'; i = s; continue; }
      if (word.test(t[i])) { let e = i; while (e < n && word.test(t[e])) e++; const w = t.slice(i, e), dot = last === '.'; o += w; last = /^(return|typeof|case|in|of|else|do|void|delete|throw|new)$/.test(w) ? '(' : 'x'; i = e; if (dot || !/^(for|while|do)$/.test(w)) continue;
        if (w === 'do') { const m = t.slice(i).match(/^\s*\{/); if (m) { o += m[0] + '__brake();'; i += m[0].length; last = ';'; } continue; }
        const m = t.slice(i).match(/^\s*\(/); if (!m) continue; o += m[0]; i += m[0].length; last = '('; if (w === 'while') { o += '__brake(),'; continue; }
        let d = 1; const a = i; while (i < n && d) { const q = skip(i); if (q > i) { i = q; last = 'x'; continue; } if (t[i] === '(') d++; if (t[i] === ')') d--; if (!/\s/.test(t[i])) last = t[i]; i++; } o += t.slice(a, i); const b = t.slice(i).match(/^\s*\{/); if (b) { o += b[0] + '__brake();'; i += b[0].length; last = ';'; } continue; }
      if (!/\s/.test(t[i])) last = t[i]; o += t[i++];
    } const fine = (x) => { try { new Function('return async function(){' + x.replace(/(^|[;\n])\s*import\b(?!\s*[(.])[^;]*?["'][^"'\n]*["'];?/g, '$1').replace(/(^|[;\n}])\s*export\s*(default\b|\{[^}]*\};?)?/g, '$1;') + '\n}'); return true; } catch (e) { return false; } }; return fine(o) || !fine(t) ? (fine(o) ? o : t) : t;
  }

  /* ---------- runs inside the frame, before the game ---------- */
  function guard(cfg) {
    const send = (type, data) => parent.postMessage(Object.assign({ azm: cfg.id, type }, data), '*'), seen = {}; let n = 0;
    const err = (message, line, stack, file) => { message = String(message).slice(0, 300); const k = message + line; if (seen[k] || n > 25) return; seen[k] = 1; n++; send('error', { message, line: line || 0, file: String(file || '').slice(-90), stack: String(stack || '').replace(/data:[^\s):]{80,}/g, 'script').slice(0, 700) }); };
    addEventListener('error', (e) => { const t = e.target; if (t && t !== window && t.tagName) return err('File did not load: ' + String(t.src || t.href || t.tagName).slice(0, 140)); const inPage = /^about:|^$/.test(e.filename || ''); let ln = e.lineno; if (inPage && ln <= cfg.off) { const m = [...String(e.error && e.error.stack || '').matchAll(/srcdoc:(\d+)/g)].map((q) => +q[1]).find((q) => q > cfg.off); ln = m || cfg.off; } err(e.message, inPage ? ln - cfg.off : ln, e.error && e.error.stack, /^data:/.test(e.filename || '') ? 'script' : e.filename); }, true);
    addEventListener('unhandledrejection', (e) => err(e.reason && e.reason.message || e.reason, 0, e.reason && e.reason.stack));
    addEventListener('securitypolicyviolation', (e) => /fonts\.g(oogleapis|static)\.com/.test(e.blockedURI) || err('Blocked: the game tried to load ' + String(e.blockedURI).slice(0, 100) + ', but it has to work without the internet'));
    const ce = console.error; console.error = (...a) => { err(a.map((x) => x && x.message || String(x)).join(' ')); ce.apply(console, a); };
    const mem = () => { const m = new Map(); return { getItem: (k) => m.has(k + '') ? m.get(k + '') : null, setItem: (k, v) => { m.set(k + '', v + ''); }, removeItem: (k) => { m.delete(k + ''); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] || null, get length() { return m.size; } }; };
    const def = (o, k, v) => { try { Object.defineProperty(o, k, { configurable: true, get: () => v }); } catch (e) { /* leave it */ } };
    def(window, 'localStorage', mem()); def(window, 'sessionStorage', mem()); def(navigator, 'serviceWorker', { controller: null, ready: new Promise(() => {}), addEventListener() {}, register: () => new Promise(() => {}) });
    def(navigator, 'storage', { persist: () => Promise.resolve(false), persisted: () => Promise.resolve(false), estimate: () => Promise.resolve({}) }); def(window, 'indexedDB', undefined);
    window.alert = window.open = () => {}; window.confirm = () => true; window.prompt = () => '';
    // files that belong to the game
    const F = window.AZWA_FILES = cfg.files, find = (u) => { try { const p = decodeURIComponent(String(u)); if (/^(data|blob):/.test(p)) return null; const q = p.replace(cfg.base, '').replace(/^\.?\//, '').split(/[?#]/)[0]; return F[q] || F[q.split('/').pop()] || null; } catch (e) { return null; } };
    const of = window.fetch; window.fetch = (u, o) => { const f = find(u && u.url || u); return of(f || u, o); };
    for (const C of [HTMLImageElement, HTMLMediaElement, HTMLSourceElement]) { const d = Object.getOwnPropertyDescriptor(C.prototype, 'src'); Object.defineProperty(C.prototype, 'src', { configurable: true, get: d.get, set(v) { d.set.call(this, find(v) || v); } }); }
    const xo = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u, ...r) { return xo.call(this, m, find(u) || u, ...r); };
    // so pictures of a 3D game aren't black
    const gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, o) { return gc.call(this, t, /webgl/.test(t) ? Object.assign({}, o, { preserveDrawingBuffer: true }) : o); };
    let frames = 0; const raf = window.requestAnimationFrame.bind(window); // the brake
    let beat = performance.now(), spins = 0, stamp = -1, same = 0; const fresh = () => { beat = performance.now(); spins = 0; }; setInterval(fresh, 200);
    window.__brake = () => { if (++spins > 100000 && spins % 5000 === 0 && performance.now() - beat > 1500) { fresh(); throw new Error('A loop never ends, so the game froze. It was stopped here'); } };
    window.requestAnimationFrame = (f) => raf((t) => { if (t === stamp) { if (++same > 60) { if (same === 61) err('requestAnimationFrame is called more and more often (over 60 times in one frame). A new game loop is started without ending the old one'); return; } } else { stamp = t; same = 0; frames++; } fresh(); f(t); });
    const NA = window.AudioContext; let songs = 0; if (NA) window.AudioContext = window.webkitAudioContext = new Proxy(NA, { construct(C, a) { if (++songs === 7) err('More than 6 AudioContexts were made. Make one and use it again'); if (songs > 12) throw new Error('Too many AudioContexts'); return new C(...a); } });

    function shot() {
      const c = document.createElement('canvas'); c.width = 640; c.height = 360; const x = gc.call(c, '2d'); x.fillStyle = getComputedStyle(document.body).backgroundColor || '#000'; x.fillRect(0, 0, 640, 360); const k = Math.min(640 / innerWidth, 360 / innerHeight); let any = 0;
      for (const q of document.querySelectorAll('canvas,img')) { if (q.tagName === 'IMG' && !/^(data|blob):/.test(q.currentSrc || q.src)) continue; const r = q.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || getComputedStyle(q).display === 'none') continue; try { x.drawImage(q, r.left * k, r.top * k, r.width * k, r.height * k); if (q.tagName === 'CANVAS') any = 1; } catch (e) { /* skip */ } }
      // page text isn't on the canvas, so it's written on roughly where it sits
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t, texts = []; while ((t = w.nextNode()) && texts.length < 60) { const s = t.textContent.trim(), p = t.parentElement; if (!s || /SCRIPT|STYLE/.test(p.tagName)) continue; const r = p.getBoundingClientRect(), cs = getComputedStyle(p); if (!r.width || !r.height || cs.visibility === 'hidden' || +cs.opacity === 0 || p.closest('#azwa-intro')) continue; texts.push(s); x.fillStyle = cs.color; x.font = Math.max(7, parseFloat(cs.fontSize) * k) + 'px sans-serif'; x.fillText(s.slice(0, 80), r.left * k, (r.top + r.height * .7) * k); }
      let blank = true; try { const d = x.getImageData(0, 0, 640, 360).data; for (let i = 0; i < d.length; i += 404) if (Math.abs(d[i] - d[0]) + Math.abs(d[i + 1] - d[1]) + Math.abs(d[i + 2] - d[2]) > 24) { blank = false; break; } } catch (e) { blank = false; }
      return { url: c.toDataURL('image/jpeg', .7), blank: blank && !texts.length, canvas: !!any, text: texts.join(' | ').slice(0, 900) };
    }
    const nap = (ms) => new Promise((r) => setTimeout(r, ms)), KEYS = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68, Space: 32, Enter: 13, KeyE: 69 };
    const key = (code, down) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code === 'Space' ? ' ' : code.startsWith('Key') ? code[3].toLowerCase() : code, keyCode: KEYS[code], which: KEYS[code], bubbles: true, cancelable: true }));
    const mouse = (type, x, y) => { const el = document.elementFromPoint(x, y) || document.body, o = { clientX: x, clientY: y, bubbles: true, cancelable: true, button: 0, buttons: type === 'up' ? 0 : 1, movementX: 6, view: window, pointerId: 1, isPrimary: true, pointerType: 'mouse' }; el.dispatchEvent(new PointerEvent('pointer' + type, o)); el.dispatchEvent(new MouseEvent('mouse' + type, o)); if (type === 'up') el.dispatchEvent(new MouseEvent('click', o)); };
    async function play() {
      await nap(900); if (window.AzwaIntro) { window.AzwaIntro.skip(); await nap(700); } const shots = [shot()];
      const go = [...document.querySelectorAll('button,[role=button],a')].filter((b) => b.offsetWidth && !b.disabled).sort((a, b) => /start|play|begin|ابدأ|العب/i.test(b.textContent) - /start|play|begin|ابدأ|العب/i.test(a.textContent))[0];
      if (go) go.click(); else { mouse('down', innerWidth / 2, innerHeight / 2); mouse('up', innerWidth / 2, innerHeight / 2); } await nap(150); key('Enter', 1); key('Enter', 0); key('Space', 1); await nap(60); key('Space', 0);
      const f0 = frames, t0 = performance.now(), M = [['ArrowRight', 'KeyD'], ['Space'], ['ArrowUp', 'KeyW'], ['ArrowLeft', 'KeyA'], ['KeyE'], ['ArrowDown', 'KeyS'], ['ArrowRight', 'KeyD', 'Space']]; let i = 0;
      while (performance.now() - t0 < cfg.ms) { const L = M[i++ % M.length], x = innerWidth * (.3 + .4 * Math.random()), y = innerHeight * (.35 + .4 * Math.random()); L.forEach((k) => key(k, 1)); mouse('move', x, y); mouse('down', x, y); await nap(260); mouse('up', x, y); L.forEach((k) => key(k, 0)); await nap(60); if (i === 6 || i === 14) shots.push(shot()); }
      shots.push(shot()); send('report', { shots, fps: Math.round((frames - f0) / (performance.now() - t0) * 1000), secs: Math.round((performance.now() - t0) / 1000) });
    }
    addEventListener('load', () => { send('loaded'); if (cfg.test) play().catch((e) => { err('The test could not finish: ' + e.message); send('report', { shots: [], fps: 0, secs: 0 }); }); });
    addEventListener('message', (e) => { if (e.data && e.data.azm === cfg.id && e.data.ask === 'shot') send('shot', shot()); });
  }

  /* ---------- putting a game's files together into one page ---------- */
  // project: { site: 'HALABA/' or null, files: { path: {text} or {url} }, intro, base files changed }
  async function compose(p, opt) {
    const base = p.site ? SITE + p.site : LOCAL, has = (q) => p.files[q], text = (q) => has(q) && has(q).text != null ? has(q).text : null; let html = text('index.html'); if (html == null) throw new Error('There is no index.html in this game.');
    const abs = (from, to) => new URL(to, base + from).href, rel = (u) => u.startsWith(base) ? decodeURIComponent(u.slice(base.length).split(/[?#]/)[0]) : null;
    const fix = (t, from) => t.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(["'])(\.{1,2}\/[^"'\n]+)\2/g, (m, a, q, u) => a + q + abs(from, u) + q);
    const guarded = (t) => opt.preview && !p.site && t.length < 400000 ? brake(t) : t;
    const imports = {}; for (const q in p.files) if (/\.m?js$/.test(q) && text(q) != null) imports[base + q] = jsUrl(fix(guarded(text(q)), q));
    html = html.replace(/<script[^>]*type=["']importmap["'][^>]*>([\s\S]*?)<\/script>/gi, (m, j) => { try { const I = JSON.parse(j).imports || {}; for (const k in I) if (/^\.{0,2}\//.test(I[k])) imports[k] = imports[abs('', I[k])] || abs('', I[k]); else if (k === 'three') imports.three = ''; } catch (e) { /* rebuilt below */ } return ''; });
    const all = html + Object.values(p.files).map((f) => f.text || '').join('\n'); if (!imports.three && /(from|import)\s*\(?\s*["']three["']/.test(all)) imports.three = jsUrl(await load(SITE + 'FYRD/lib/three.module.min.js'));
    if (imports.three === '') delete imports.three;
    // plain scripts and styles that belong to the game go inline; module scripts are found through the map
    html = html.replace(/<script([^>]*?)\ssrc=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (m, a, u, b) => { const q = rel(abs('', u)); if (q == null || text(q) == null) return m; const mod = /type=["']module["']/i.test(a + b); return mod ? '<script type="module">import ' + JSON.stringify(base + q) + ';<\/script>' : '<script' + a + b + '>' + guarded(text(q)).replace(/<\/script/gi, '<\\/script') + '<\/script>'; });
    if (opt.preview && !p.site) html = html.replace(/(<script(?![^>]*(?:\ssrc=|json|importmap|x-shader|text\/plain))[^>]*>)([\s\S]*?)(<\/script>)/gi, (m, a, t, z) => t.trim() ? a + guarded(t) + z : m);
    html = html.replace(/<link([^>]*?)href=["']([^"']+)["']([^>]*)>/gi, (m, a, u, b) => { const q = rel(abs('', u)); if (/manifest|icon/i.test(a + b)) return ''; return q != null && text(q) != null && /stylesheet/i.test(a + b) ? '<style>' + text(q) + '</style>' : m; });
    html = html.replace(/(<script[^>]*type=["']module["'][^>]*>)([\s\S]*?)(<\/script>)/gi, (m, a, t, z) => a + fix(t, 'index.html') + z);
    const files = {}; for (const q in p.files) { if (q === 'index.html' || /\.m?js$/.test(q)) continue; const f = p.files[q]; files[q] = f.url || 'data:' + (/\.json$/.test(q) ? 'application/json' : 'text/plain') + ';base64,' + b64(f.text); }
    let head = ''; const site = p.site ? ' ' + new URL(SITE).origin : '';
    if (opt.preview) head += '<meta http-equiv="Content-Security-Policy" content="default-src \'unsafe-inline\' \'unsafe-eval\' data: blob:' + site + '; connect-src data: blob:' + site + '; form-action \'none\'">';
    if (opt.preview || p.site) head += '<base href="' + base + '">';
    const cfg = { id: opt.id, test: !!opt.test, ms: opt.ms || 7000, files, base, off: 0 };
    head += opt.preview ? '<script>(' + guard.toString().replace(/\n/g, ' \n') + ')(@@CFG@@)<\/script>' : Object.keys(files).length ? '<script>(' + (function (F, B) { window.AZWA_FILES = F; const find = (u) => { const p = String(u); if (/^(data|blob):/.test(p)) return null; const q = decodeURIComponent(p.replace(B, '').replace(/^\.?\//, '').split(/[?#]/)[0]); return F[q] || F[q.split('/').pop()] || null; }; const of = window.fetch; window.fetch = (u, o) => of(find(u && u.url || u) || u, o); for (const C of [HTMLImageElement, HTMLMediaElement]) { const d = Object.getOwnPropertyDescriptor(C.prototype, 'src'); Object.defineProperty(C.prototype, 'src', { configurable: true, get: d.get, set(v) { d.set.call(this, find(v) || v); } }); } }).toString() + ')(' + safe(files) + ',"https://game.local/")<\/script>' : '';
    if (Object.keys(imports).length) head += '<script type="importmap">' + safe({ imports }) + '<\/script>';
    if (p.intro && !p.site) head += '<script>' + (await load(SITE + 'FYRD/js/azwa-intro.js')).replace(/<\/script/gi, '<\\/script') + '\naddEventListener("DOMContentLoaded",function(){playIntro()});<\/script>';
    const at = html.match(/<head[^>]*>/i) || html.match(/<html[^>]*>/i) || html.match(/<!doctype[^>]*>/i), i = at ? at.index + at[0].length : 0;
    // line numbers in errors should match the game's own file
    cfg.off = head.split('\n').length - 1 + (p.site ? 0 : 0); head = head.replace('@@CFG@@', () => safe(cfg));
    return html.slice(0, i) + head + html.slice(i);
  }

  // one frame, one listener. on: { error, loaded, report, shot, model }
  let count = 0;
  function frame(box, page, id, on) {
    const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts allow-pointer-lock'); f.setAttribute('allow', 'autoplay; fullscreen; gamepad'); f.title = 'AzwAI preview'; f.srcdoc = page;
    const hear = (e) => { if (e.source !== f.contentWindow || !e.data || e.data.azm !== id) return; const h = on[e.data.type]; if (h) h(e.data); }; addEventListener('message', hear); box.textContent = ''; box.appendChild(f);
    return { el: f, ask: (m) => f.contentWindow.postMessage(Object.assign({ azm: id }, m), '*'), close() { removeEventListener('message', hear); f.remove(); } };
  }
  async function show(box, p, on) { const id = 'g' + (++count) + Math.random().toString(36).slice(2); return frame(box, await compose(p, { preview: true, id }), id, on || {}); }
  // plays the game by itself for a few seconds and tells what happened
  async function test(box, p, ms) {
    const id = 't' + (++count) + Math.random().toString(36).slice(2), errors = []; const page = await compose(p, { preview: true, test: true, id, ms: ms || 7000 }); let f;
    const r = await new Promise((ok) => { const t = setTimeout(() => ok({ shots: [], fps: 0, secs: 0, frozen: true }), (ms || 7000) + (p.site ? 30000 : 14000)); f = frame(box, page, id, { error: (e) => { if (errors.length < 12) errors.push(e); }, report: (d) => { clearTimeout(t); ok(d); } }); });
    f.close(); r.errors = errors; r.blank = r.shots.length > 0 && r.shots.every((s) => s.blank); return r;
  }

  /* ---------- 3D prints ---------- */
  function solid(cfg) {
    const send = (type, data, move) => parent.postMessage(Object.assign({ azm: cfg.id, type }, data), '*', move || []);
    (async () => {
      const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); const T = await import('three');
      const mod = await (await import(cfg.lib)).default({ wasmBinary: bytes(cfg.wasm).buffer, locateFile: () => 'manifold.wasm' }); mod.setup(); const { Manifold, CrossSection, Mesh } = mod;
      const readSTL = (u8) => {
        const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), n = u8.length > 84 ? dv.getUint32(80, true) : 0; let v;
        if (84 + n * 50 === u8.length) { v = new Float32Array(n * 9); for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) v[i * 9 + k] = dv.getFloat32(84 + i * 50 + 12 + k * 4, true); }
        else { const m = new TextDecoder().decode(u8).match(/vertex\s+\S+\s+\S+\s+\S+/g) || []; v = new Float32Array(m.flatMap((l) => l.split(/\s+/).slice(1).map(Number))); }
        const map = new Map(), P = [], I = new Uint32Array(v.length / 3); for (let i = 0; i < v.length; i += 3) { const k = Math.round(v[i] * 2e4) + ',' + Math.round(v[i + 1] * 2e4) + ',' + Math.round(v[i + 2] * 2e4); let q = map.get(k); if (q == null) { q = P.length / 3; map.set(k, q); P.push(v[i], v[i + 1], v[i + 2]); } I[i / 3] = q; }
        const t = []; for (let i = 0; i < I.length; i += 3) if (I[i] !== I[i + 1] && I[i + 1] !== I[i + 2] && I[i] !== I[i + 2]) t.push(I[i], I[i + 1], I[i + 2]);
        const me = new Mesh({ numProp: 3, vertProperties: new Float32Array(P), triVerts: new Uint32Array(t) }); me.merge(); return new Manifold(me);
      };
      // letters as solids, in any language: drawn big, then traced around the edges
      const text = (str, size = 10, height = 2, o = {}) => {
        const S = 96, c = document.createElement('canvas'), x = c.getContext('2d'), font = (o.bold === false ? '' : 'bold ') + S + 'px ' + (o.font || 'Arial, "IBM Plex Sans Arabic", sans-serif'); x.font = font; const W = c.width = Math.ceil(x.measureText(str).width) + 40, H = c.height = S * 2; x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.fillText(str, 20, S); const d = x.getImageData(0, 0, W, H).data, v = (i, j) => i < 0 || j < 0 || i >= W || j >= H ? 0 : d[(j * W + i) * 4 + 3] / 255 - .5;
        const next = new Map(), pt = new Map(), kk = (p) => p[0].toFixed(3) + ',' + p[1].toFixed(3), lerp = (a, b) => a / (a - b);
        for (let j = -1; j < H; j++) for (let i = -1; i < W; i++) { const a = v(i, j) || -.5, b = v(i + 1, j) || -.5, e = v(i + 1, j + 1) || -.5, f = v(i, j + 1) || -.5, n = (a > 0 ? 8 : 0) | (b > 0 ? 4 : 0) | (e > 0 ? 2 : 0) | (f > 0 ? 1 : 0); if (!n || n === 15) continue; const t = () => [i + lerp(a, b), j], r = () => [i + 1, j + lerp(b, e)], m = () => [i + lerp(f, e), j + 1], l = () => [i, j + lerp(a, f)]; const G = { 1: [[l, m]], 2: [[m, r]], 3: [[l, r]], 4: [[r, t]], 5: [[l, t], [r, m]], 6: [[m, t]], 7: [[l, t]], 8: [[t, l]], 9: [[t, m]], 10: [[t, r], [m, l]], 11: [[t, r]], 12: [[r, l]], 13: [[r, m]], 14: [[m, l]] }[n]; for (const [p, q] of G) { const A = p(), B = q(), k = kk(A); pt.set(k, A); next.set(k, B); } }
        const loops = []; while (next.size) { const k0 = next.keys().next().value; let k = k0; const L = []; while (next.has(k)) { L.push(pt.get(k)); const n = next.get(k); next.delete(k); k = kk(n); } if (L.length > 6) loops.push(L.map(([a, b]) => [(a - W / 2) * size / S / .72, -(b - H / 2) * size / S / .72])); }
        if (!loops.length) throw new Error('text("' + str + '") drew nothing'); const cs = CrossSection.evenOdd(loops).simplify(size / 250); return Manifold.extrude(cs, height);
      };
      const PARTS = {}; for (const k in cfg.parts) { try { PARTS[k] = readSTL(bytes(cfg.parts[k].split(',')[1])); } catch (e) { PARTS[k] = null; send('error', { message: k + ' is not a closed solid, so it can\'t be cut or joined (' + e.message + ')', line: 0 }); } }
      // outlines work whichever way round their points go, and a single outline needs no extra brackets
      const Outline = new Proxy(CrossSection, { construct: (C, [p]) => CrossSection.nonZero(p && p[0] && typeof p[0][0] === 'number' ? [p] : p) });
      // helpers, so nobody has to work out rotations. Front is -y, up is z
      const cs = (o) => Array.isArray(o) ? new Outline(o) : o;
      const side = (o, width) => Manifold.extrude(cs(o), width, 0, 0, [1, 1], true).rotate([90, 0, 90]);            // outline of [y, z] seen from the side, stretched along x
      const front = (o, depth) => Manifold.extrude(cs(o), depth, 0, 0, [1, 1], true).rotate([90, 0, 0]);              // outline of [x, z] seen from the front, stretched along y
      const label = (s, size, depth, op) => text(s, size, depth || 1.5, op).rotate([90, 0, 0]);                         // upright letters, back at y=0, sticking out to -y
      const box = (v, r) => { r = Math.max(.01, Math.min(r == null ? 2 : r, Math.min(...v) / 2 - .01)); const c = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) c.push(Manifold.sphere(r, 32).translate([x * (v[0] / 2 - r), y * (v[1] / 2 - r), z * (v[2] / 2 - r)])); return Manifold.hull(c); }; // rounded box, centred
      const plate = (v, r) => Manifold.extrude(CrossSection.square([v[0] - 2 * r, v[1] - 2 * r], true).offset(r, 'Round', 2, 64), v[2]);  // flat plate with round corners
      const flat = (o) => Array.isArray(o) ? o.flatMap(flat) : [o]; const H = { Manifold, CrossSection: Outline, PARTS, text, side, front, label, box, plate }, run = (c) => new Function(...Object.keys(H), '"use strict";\n' + c)(...Object.values(H)); let out = await run(cfg.code);
      if (out === undefined) { const m = [...cfg.code.matchAll(/^(?:const|let|var|function)\s+(\w+)/gm)].pop(); if (m) out = await run(cfg.code + '\nreturn ' + m[1] + ';'); } if (typeof out === 'function') out = await out(...Object.values(H));
      out = flat(out); if (!out[0] || !out[0].getMesh) throw new Error('model.js must end by returning a Manifold solid'); let S = out.length > 1 ? Manifold.union(out) : out[0]; if (S.isEmpty()) throw new Error('The model is empty: everything was cut away');
      const b0 = S.boundingBox(); S = S.translate([-(b0.min[0] + b0.max[0]) / 2, -(b0.min[1] + b0.max[1]) / 2, -b0.min[2]]);
      const m = S.getMesh(), P = m.vertProperties, np = m.numProp, I = m.triVerts, n = I.length / 3, tri = new Float32Array(n * 9); let foot = 0, over = 0, area = 0;
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) tri[i * 9 + k * 3 + q] = P[I[i * 3 + k] * np + q]; const a = tri.subarray(i * 9, i * 9 + 9), ux = a[3] - a[0], uy = a[4] - a[1], uz = a[5] - a[2], vx = a[6] - a[0], vy = a[7] - a[1], vz = a[8] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1, A = L / 2, low = Math.max(a[2], a[5], a[8]); area += A; if (nz / L < -.72) { if (low < .05) foot += A; else over += A; } }
      const pieces = S.decompose(), loose = pieces.filter((q) => q.boundingBox().min[2] > .05).length, bb = S.boundingBox();
      const stats = { size: [0, 1, 2].map((q) => +(bb.max[q] - bb.min[q]).toFixed(1)), volume: +(S.volume() / 1000).toFixed(1), triangles: n, pieces: pieces.length, loose, foot: Math.round(foot), overhang: Math.round(over / area * 100) };
      // plastic and time, estimated: a 0.8 mm skin, 20% inside, 18 g an hour. Bambu Studio knows the real numbers
      const skin = Math.min(stats.volume, area / 100 * .08); stats.grams = Math.max(1, Math.round(1.24 * (skin + .2 * (stats.volume - skin)))); stats.hours = Math.max(.5, Math.round(stats.grams / 18 * 2) / 2);
      // the viewer
      const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); document.body.append(R.domElement); const sc = new T.Scene(); sc.background = new T.Color('#1a1a1e'); const cam = new T.PerspectiveCamera(35, 1, 1, 5000), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(tri, 3)); g.computeVertexNormals();
      sc.add(new T.Mesh(g, new T.MeshStandardMaterial({ color: cfg.color || '#ff5757', roughness: .65 }))); sc.add(new T.HemisphereLight('#fff', '#556', 1.6)); const sun = new T.DirectionalLight('#fff', 2.4); sc.add(sun); const w = Math.max(...stats.size), grid = new T.GridHelper(Math.ceil(w / 10) * 20 + 40, Math.ceil(w / 10) * 2 + 4, '#555', '#333'); grid.rotation.x = Math.PI / 2; sc.add(grid);
      let az = -.7, el = .5, dist = 1; const far = Math.hypot(...stats.size) * 1.75; cam.up.set(0, 0, 1);
      const draw = (W, H) => { const c = Math.cos(el), z = stats.size[2] / 2; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.position.set(Math.cos(az) * c * far * dist, Math.sin(az) * c * far * dist, z + Math.sin(el) * far * dist); cam.lookAt(0, 0, z); sun.position.copy(cam.position).add(new T.Vector3(-far * .4, far * .2, far * .6)); R.setSize(W, H, false); R.render(sc, cam); };
      const shots = [[-.7, .5], [2.3, .35], [-Math.PI / 2, 0], [-.7, -.6]].map(([a, e]) => { az = a; el = e; draw(480, 360); return { url: R.domElement.toDataURL('image/jpeg', .75) }; }); az = -.7; el = .5; const dark = sc.background; sc.background = new T.Color('#fafafa'); grid.visible = false; draw(800, 600); const card = R.domElement.toDataURL('image/jpeg', .82); sc.background = dark; grid.visible = true; const fit = () => draw(innerWidth || 480, innerHeight || 360); fit(); addEventListener('resize', fit);
      let on = null; addEventListener('pointerdown', (e) => { on = [e.clientX, e.clientY]; }); addEventListener('pointerup', () => { on = null; }); addEventListener('pointermove', (e) => { if (!on) return; az -= (e.clientX - on[0]) * .01; el = Math.max(-1.5, Math.min(1.5, el + (e.clientY - on[1]) * .01)); on = [e.clientX, e.clientY]; fit(); }); addEventListener('wheel', (e) => { e.preventDefault(); dist = Math.max(.3, Math.min(4, dist * Math.exp(e.deltaY * .001))); fit(); }, { passive: false });
      const stl = new ArrayBuffer(84 + n * 50), dv = new DataView(stl); dv.setUint32(80, n, true); for (let i = 0; i < n; i++) { const a = tri.subarray(i * 9, i * 9 + 9), o = 84 + i * 50, u = [a[3] - a[0], a[4] - a[1], a[5] - a[2]], q = [a[6] - a[0], a[7] - a[1], a[8] - a[2]], N = [u[1] * q[2] - u[2] * q[1], u[2] * q[0] - u[0] * q[2], u[0] * q[1] - u[1] * q[0]], L = Math.hypot(...N) || 1; for (let k = 0; k < 3; k++) dv.setFloat32(o + k * 4, N[k] / L, true); for (let k = 0; k < 9; k++) dv.setFloat32(o + 12 + k * 4, a[k], true); }
      send('model', { stats, shots, stl, card }, [stl]);
    })().catch((e) => { const m = String(e && e.stack || '').match(/<anonymous>:(\d+)/); send('error', { message: String(e && e.message || e).slice(0, 400), line: m ? Math.max(0, +m[1] - 3) : 0 }); send('failed'); });
  }
  // builds model.js. Resolves with { stats, shots, stl, errors } and leaves the viewer in the box
  async function build(box, p) {
    const id = 'm' + (++count) + Math.random().toString(36).slice(2), errors = []; const [three, lib, wasm] = await Promise.all([load(SITE + 'FYRD/lib/three.module.min.js'), load(SITE + 'js/lib/manifold.js'), load(SITE + 'js/lib/manifold.wasm', true)]); const parts = {}; for (const q in p.files) if (/\.stl$/i.test(q)) parts[q] = p.files[q].url;
    const page = '<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src \'unsafe-inline\' \'unsafe-eval\' data: blob:"><style>html,body{margin:0;height:100%;overflow:hidden;background:#1a1a1e;cursor:grab;touch-action:none}canvas{width:100%;height:100%;display:block}</style><script type="importmap">' + safe({ imports: { three: jsUrl(three) } }) + '<\/script></head><body><script>(' + solid.toString() + ')(' + safe({ id, lib: jsUrl(lib), wasm: b64(wasm), parts, color: p.color, code: p.files['model.js'].text }) + ')<\/script></body></html>'; let f;
    const r = await new Promise((ok) => { const t = setTimeout(() => { errors.push({ message: 'Building the model took over 60 seconds, so it was stopped', line: 0 }); ok({ failed: true }); }, 60000), end = (d) => { clearTimeout(t); ok(d); }; f = frame(box, page, id, { error: (e) => errors.push(e), model: end, failed: () => end({ failed: true }) }); });
    r.errors = errors; r.frame = f; return r;
  }
  window.AzwaRunner = { brake, compose, show, test, build, load, SITE };
})();
