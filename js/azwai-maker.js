/* =========================================================
   AzwAI — the maker
   Turns an idea into a game or a 3D print:
   plan → write → run it → look at the result → fix → report.
   Also opens finished games and prints and changes them.
   The parts: files, reading replies, models, projects, the loop.
   ========================================================= */
(function () {
  'use strict';
  const RUN = window.AzwaRunner, SITE = RUN.SITE;
  const SITE_GAMES = { HALABA: 'HALABA/', Fyrd: 'FYRD/', Terrune: 'TERRUNE/', Blackleg: 'BLACKLEG/', 'Behind You': 'BEHIND-YOU/', 'Down the Drain': 'DOWN-THE-DRAIN/', 'Ghost of the Past': 'GHOST-OF-THE-PAST/' };

  /* =========================== FILES YOU ADD =========================== */
  const CODE = /\.(html?|js|mjs|cjs|ts|tsx|jsx|css|json|txt|md|csv|xml|svg|py|java|c|cc|cpp|h|hpp|cs|ini|cfg|yml|yaml|glsl|vert|frag|hlsl|usf|uproject|uplugin|gd|lua|sh|bat|log|srt|obj|mtl|scad)$/i, SEND = /^(image\/(png|jpeg|webp)|application\/pdf|audio\/(mpeg|mp3|wav|x-wav|ogg|aac|flac|mp4|x-m4a|webm)|video\/(mp4|webm|quicktime|mpeg))$/;
  const TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'video/webm', mov: 'video/quicktime', pdf: 'application/pdf', glb: 'model/gltf-binary', gltf: 'model/gltf+json', stl: 'model/stl', woff2: 'font/woff2', ttf: 'font/ttf', svg: 'image/svg+xml' };
  const asUrl = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  async function smaller(url) { // big pictures are sent to Gemini at a sensible size; the game keeps the original
    const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 1400 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .85);
  }
  async function unzip(buf, most) {
    const d = new DataView(buf), u = new Uint8Array(buf), out = []; let e = buf.byteLength - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('This zip file can\'t be read.'); let p = d.getUint32(e + 16, true), total = 0; const n = Math.min(600, d.getUint16(e + 10, true));
    for (let i = 0; i < n && d.getUint32(p, true) === 0x02014b50; i++) {
      const how = d.getUint16(p + 10, true), cs = d.getUint32(p + 20, true), us = d.getUint32(p + 24, true), nl = d.getUint16(p + 28, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)), at = d.getUint32(p + 42, true); p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
      if (name.endsWith('/') || /(^|\/)(\.|__MACOSX|node_modules)/.test(name) || name.includes('..')) continue; total += us; if (total > (most || 60e6)) throw new Error('This zip is over ' + Math.round((most || 60e6) / 1e6) + ' MB unpacked, which is too big.');
      const s = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true); let b = new Blob([u.subarray(s, s + cs)]); if (how === 8) b = await new Response(b.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob(); else if (how) continue; out.push([name, b]);
    } return out;
  }
  let crcT; function crc(u) { crcT = crcT || Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; }); let c = -1; for (const b of u) c = crcT[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  async function zip(list) { // [[name, text or data url]]
    const parts = [], dir = []; let at = 0; for (const [name, v] of list) { const u = /^data:/.test(v) ? new Uint8Array(await (await fetch(v)).arrayBuffer()) : new TextEncoder().encode(v), nm = new TextEncoder().encode(name), h = new DataView(new ArrayBuffer(30)), c = crc(u); const put = (d, o) => { d.setUint16(o, 20, true); d.setUint16(o + 2, 0x800, true); d.setUint16(o + 8, 33, true); d.setUint32(o + 10, c, true); d.setUint32(o + 14, u.length, true); d.setUint32(o + 18, u.length, true); d.setUint16(o + 22, nm.length, true); }; h.setUint32(0, 0x04034b50, true); put(h, 4); const q = new DataView(new ArrayBuffer(46)); q.setUint32(0, 0x02014b50, true); q.setUint16(4, 20, true); put(q, 6); q.setUint32(42, at, true); parts.push(h, nm, u); dir.push(q, nm); at += 30 + nm.length + u.length; }
    const size = dir.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, list.length, true); e.setUint16(10, list.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true); return new Blob([...parts, ...dir, e], { type: 'application/zip' });
  }
  // returns a list: { name, size, text } or { name, size, url, part }
  async function readFile(file, name) {
    name = (name || file.name || 'file').replace(/\\/g, '/'); const ext = (name.split('.').pop() || '').toLowerCase(), type = file.type || TYPES[ext] || ''; if (file.size > 25e6) throw new Error(name + ' is over 25 MB, which is too big.');
    if (ext === 'zip') { const L = [], all = await unzip(await file.arrayBuffer()); const top = all.length && all.every(([q]) => q.split('/')[0] === all[0][0].split('/')[0] && q.includes('/')) ? all[0][0].split('/')[0].length + 1 : 0; for (const [q, b] of all) L.push(...await readFile(b, q.slice(top)).catch(() => [])); L.zip = name; return L; }
    if (ext === 'docx') { const x = (await unzip(await file.arrayBuffer())).find(([q]) => q === 'word/document.xml'); if (!x) throw new Error(name + ' can\'t be read.'); return [{ name, size: file.size, text: new DOMParser().parseFromString((await x[1].text()).replace(/<\/w:p>/g, '\n</w:p>').replace(/<w:tab\/>/g, '\t'), 'text/xml').documentElement.textContent }]; }
    if (CODE.test(name) || /^text\//.test(type)) return [{ name, size: file.size, text: await file.text() }];
    const url = await asUrl(new Blob([file], { type: type || 'application/octet-stream' })), f = { name, size: file.size, url }; if (/^image\//.test(type)) { try { const s = file.size > 6e5 || !SEND.test(type) ? await smaller(url) : url; f.part = { inlineData: { mimeType: s.slice(5, s.indexOf(';')), data: s.split(',')[1] } }; } catch (e) { /* kept as a game file only */ } } else if (SEND.test(type)) f.part = { inlineData: { mimeType: type.replace('x-wav', 'wav').replace('x-m4a', 'mp4').replace('audio/mpeg', 'audio/mp3'), data: url.split(',')[1] } };
    return [f];
  }

  /* =========================== READING WHAT THE MODEL WROTE =========================== */
  const strip = (t) => { t = t.replace(/^\s*\n/, ''); const m = t.match(/^\s*```[\w-]*[ \t]*\n([\s\S]*?)\n?```\s*$/); return m ? m[1] : t.replace(/^\s*```[\w-]*[ \t]*\n/, ''); };
  function read(raw) {
    const r = { say: '', files: [], edits: [], notes: null, plan: '', cut: false }; let t = raw.replace(/\r\n/g, '\n'), i = 0; const re = /^[ \t]*@@(FILE|EDIT|NOTES|PLAN)[ \t]*([^\n]*)\n/gm; let m;
    while ((re.lastIndex = i, m = re.exec(t))) { r.say += t.slice(i, m.index); const s = re.lastIndex, e = t.slice(s).search(/^[ \t]*@@END[ \t]*$/m); let body, nx = t.slice(s).search(/^[ \t]*@@(FILE|EDIT|NOTES|PLAN)\b/m); if (e >= 0 && (nx < 0 || e < nx)) { body = t.slice(s, s + e); i = t.indexOf('\n', s + e); if (i < 0) i = t.length; } else if (nx >= 0) { body = t.slice(s, s + nx); i = s + nx; } else { body = t.slice(s); i = t.length; r.cut = m[1] === 'FILE' && !/<\/html>\s*(```)?\s*$/i.test(body); } const path = m[2].trim().replace(/^[`"'./]+|[`"']+$/g, '');
      if (m[1] === 'NOTES') r.notes = strip(body).trim(); else if (m[1] === 'PLAN') r.plan = strip(body).trim(); else if (m[1] === 'FILE') r.files.push({ path: path || 'index.html', text: strip(body).replace(/\s+$/, '\n') });
      else { const x = /<{4,}[^\n]*\n([\s\S]*?)\n?={4,}[ \t]*\n([\s\S]*?)\n?>{4,}/g; let q; while ((q = x.exec(body))) r.edits.push({ path: path || 'index.html', find: q[1], put: q[2] }); } }
    r.say += t.slice(i); if (!r.files.length && !r.edits.length) { const h = r.say.match(/```(?:html)?\s*\n(\s*<!doctype html[\s\S]*?<\/html>)\s*\n?```/i); if (h) { r.files.push({ path: 'index.html', text: h[1] }); r.say = r.say.replace(h[0], ''); } }
    if (!r.files.length && !r.edits.length) { const c = [...r.say.matchAll(/```(?:js|javascript)?[ \t]*\n([\s\S]*?)\n```/g)].find((x) => /Manifold|PARTS/.test(x[1]) && /\breturn\b/.test(x[1])); if (c) { r.files.push({ path: 'model.js', text: c[1] + '\n' }); r.say = r.say.replace(c[0], ''); } }
    r.say = r.say.replace(/\n{3,}/g, '\n\n').trim(); return r;
  }
  // puts one change into a file. Exact first, then forgiving about spaces at the ends of lines
  function edit(text, e) {
    if (!e.find.trim()) return null; const a = text.indexOf(e.find); if (a >= 0) return text.indexOf(e.find, a + 1) >= 0 ? null : text.slice(0, a) + e.put + text.slice(a + e.find.length);
    const L = text.split('\n'), F = e.find.replace(/^\n+|\n+$/g, '').split('\n').map((x) => x.trim()); let at = -1; for (let i = 0; i + F.length <= L.length; i++) if (F.every((x, k) => L[i + k].trim() === x)) { if (at >= 0) return null; at = i; } if (at < 0) return null; L.splice(at, F.length, ...e.put.split('\n')); return L.join('\n');
  }

  /* =========================== MODELS =========================== */
  // Measured on one whole game: light 23 to 37 seconds, good 58, best over 3 minutes.
  // The strong ones allow about 20 questions a day each on the free plan, the light one about 500
  const M = { best: 'gemini-3.8-flash', good: 'gemini-3.6-flash', other: 'gemini-4-hydrogen', light: 'gemini-3.5-flash-lite' }, ORDER = { make: ['light', 'good', 'other'], change: ['light', 'good', 'other'], fix: ['light', 'good'], fix2: ['good', 'light'], look: ['light', 'good'], pick: ['light', 'good'], best: ['good', 'best', 'other', 'light'] };
  // the three versions you pick from. Beam doesn't think first, Light does, Neural uses the strong models
  const VERSIONS = { beam: 'AzwAI beam', light: 'AzwAI light', neural: 'AzwAI neural' };
  const spent = {}; try { Object.assign(spent, JSON.parse(localStorage.getItem('azwai-spent') || '{}')); } catch (e) { /* starts fresh */ }
  const midnight = () => { const la = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Los_Angeles' })); return Date.now() + (86400 - la.getHours() * 3600 - la.getMinutes() * 60 - la.getSeconds()) * 1000; };
  const NAMES = { 'gemini-3.8-flash': 'Gemini 3.8 Flash', 'gemini-3.6-flash': 'Gemini 3.6 Flash', 'gemini-4-hydrogen': 'Gemini 4 Hydrogen', 'gemini-3.5-flash-lite': 'Gemini 3.5 Flash-Lite' };
  async function ask(o) { // { connect, kind, system, contents, signal, onText, onStep }
    const { G, ai } = await o.connect(); let last = null; const list = ORDER[o.kind].map((k) => M[k]).filter((m) => !(spent[m] > Date.now())); if (!list.length) throw new Error('AzwAI\'s free questions for today are used up. They come back at midnight in California, which is morning in Riyadh.');
    const until = o.patience ? Date.now() + o.patience : 0; // the strong models share one waiting time, then Light answers
    for (const model of list) {
      if (until && model !== M.light && list.includes(M.light) && until - Date.now() < 5000) continue;
      const stop = new AbortController(), halt = () => stop.abort(); if (o.signal) { if (o.signal.aborted) throw new Error('stopped'); o.signal.addEventListener('abort', halt); } let t = '', alive = Date.now(), slow = false; const watch = setInterval(() => { if ((!t && until && model !== M.light && Date.now() > until) || Date.now() - alive > (t ? 40000 : o.kind === 'best' ? 150000 : model === M.light ? 30000 : 25000)) { slow = true; halt(); } }, 1000);
      try {
        if (o.onStep) o.onStep(NAMES[model], ''); const cfg = { maxOutputTokens: 65536 }; if (model === M.light) { if (o.level !== 'beam' && !/^(pick|look)$/.test(o.kind)) cfg.thinkingConfig = { thinkingLevel: 'high' }; } else cfg.thinkingConfig = o.kind === 'best' ? { includeThoughts: true } : { thinkingLevel: 'low' };
        const run = (async () => { const r = await G.getGenerativeModel(ai, { model, systemInstruction: o.system, generationConfig: cfg }).generateContentStream({ contents: o.contents }, { signal: stop.signal, timeout: 600000 }); for await (const c of r.stream) { alive = Date.now(); let x = '', th = ''; try { x = c.text(); } catch (e) { /* nothing in this piece */ } try { th = c.thoughtSummary && c.thoughtSummary(); } catch (e) { /* none */ } if (th && o.onStep && !t) { const h = th.match(/\*\*(.+?)\*\*/); o.onStep(NAMES[model], h ? h[1] : ''); } if (x) { t += x; if (o.onText) o.onText(t); } } const f = await r.response; return (f.candidates && f.candidates[0] && f.candidates[0].finishReason) || ''; })();
        const why = await Promise.race([run, new Promise((_, no) => stop.signal.addEventListener('abort', () => no(new Error(slow ? 'too slow' : 'stopped'))))]); if (!t.trim()) throw new Error('empty answer' + (why ? ' (' + why + ')' : '')); return { text: t, model: NAMES[model], cut: /MAX_TOKENS/.test(why) };
      } catch (e) {
        const s = String(e && e.message || e); if (o.signal && o.signal.aborted) throw new Error('stopped'); last = e; if (/429|quota|exhausted/i.test(s)) { const w = s.match(/retryDelay\W+(\d+)/); spent[model] = w ? Date.now() + (+w[1] + 2) * 1000 : /per ?day|PerDay/i.test(s) ? midnight() : Date.now() + 65000; try { localStorage.setItem('azwai-spent', JSON.stringify(spent)); } catch (x) { /* only for this visit */ } } if (o.onStep) o.onStep('', slow ? 'That took too long, trying a faster way' : 'Trying another way');
      } finally { clearInterval(watch); if (o.signal) o.signal.removeEventListener('abort', halt); }
    } throw last || new Error('No model answered.');
  }

  /* =========================== PROJECTS, SAVED IN THIS BROWSER =========================== */
  const db = () => new Promise((ok, no) => { const r = indexedDB.open('azwai-maker', 1); r.onupgradeneeded = () => r.result.createObjectStore('projects', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const op = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const t = d.transaction('projects', mode), q = f(t.objectStore('projects')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); } };
  const Projects = {
    all: async () => (await op('readonly', (s) => s.getAll())).sort((a, b) => b.at - a.at).map((p) => ({ id: p.id, name: p.name, kind: p.kind, at: p.at })), get: (id) => op('readonly', (s) => s.get(id)), save: (p) => { p.at = Date.now(); return op('readwrite', (s) => s.put(p)); }, remove: (id) => op('readwrite', (s) => s.delete(id)),
    make: (name, kind, files, more) => Object.assign({ id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name, kind, files, original: Object.assign({}, files), versions: [], notes: '', plan: '', talk: [], intro: kind === 'game', at: Date.now() }, more)
  };
  // a copy of every file before each change. The original is kept for good
  const backup = (p, note) => { p.versions.push({ at: Date.now(), note, files: Object.assign({}, p.files) }); if (p.versions.length > 25) p.versions.shift(); };

  async function openSite(name) {
    const dir = SITE_GAMES[name], get = async (q) => { const r = await fetch(SITE + dir + q, { cache: 'no-cache' }); if (!r.ok) throw new Error(q + ' could not be loaded.'); return r.text(); }; const files = { 'index.html': { text: await get('index.html') } }, todo = [...files['index.html'].text.matchAll(/<script[^>]*\ssrc=["']([^"':]+\.js)["']/g)].map((m) => m[1]).concat([...files['index.html'].text.matchAll(/import\s*(?:\(\s*)?["']\.\/([^"']+)["']/g)].map((m) => m[1])), seen = new Set(todo);
    while (todo.length) await Promise.all(todo.splice(0, 8).map(async (q) => { if (/(^|\/)(lib\/|body_\w\.js|bodies\.js|three\.module)/.test(q)) return; let t; try { t = await get(q); } catch (e) { return; } files[q] = { text: t }; for (const m of t.matchAll(/(?:from|import)\s*\(?\s*["'](\.{1,2}\/[^"'\n]+\.js)["']/g)) { const u = new URL(m[1], 'https://x/' + q).pathname.slice(1); if (!seen.has(u)) { seen.add(u); todo.push(u); } } })); return Projects.make(name, 'game', files, { site: dir, intro: false });
  }
  async function library() { const daily = await fetch(SITE + 'data/azwai-models.json', { cache: 'no-cache' }).then((r) => r.json()).catch(() => []), h = await (await fetch(SITE + 'azwa3d.html', { cache: 'no-cache' })).text(), d = new DOMParser().parseFromString(h, 'text/html'); return [...d.querySelectorAll('[data-model$=".stl"]')].map((a) => ({ name: a.dataset.name, path: a.getAttribute('data-model') })).concat(daily.map((d) => ({ name: d.name, path: d.stl }))).filter((x, i, L) => L.findIndex((y) => y.path === x.path) === i); }
  async function openPrint(name, path, url) { const mine = url, file = path.split('/').pop(); if (!url) url = await asUrl(new Blob([await (await fetch(SITE + path)).arrayBuffer()], { type: 'model/stl' })); return Projects.make(name, 'print', { 'model.js': { text: '// The finished print, before any changes\nconst part = PARTS[' + JSON.stringify(file) + '];\nreturn part;\n' }, [file]: { url } }, { intro: false, outside: !!mine }); }
  // files you dropped in: a whole game, a print, or just material
  function openFiles(L, name) {
    const files = {}; for (const f of L) files[f.name] = f.text != null ? { text: f.text } : { url: f.url }; const html = Object.keys(files).filter((q) => /\.html?$/i.test(q)).sort((a, b) => a.split('/').length - b.split('/').length)[0]; const ue = Object.keys(files).some((q) => /\.uproject$|\.Build\.cs$/i.test(q)); if (ue) return Projects.make(name, 'unreal', files, { intro: false }); if (!html) return null;
    const dir = html.includes('/') ? html.slice(0, html.lastIndexOf('/') + 1) : ''; if (dir) for (const q of Object.keys(files)) if (q.startsWith(dir)) { files[q.slice(dir.length)] = files[q]; delete files[q]; } const h = html.slice(dir.length); if (h !== 'index.html') { files['index.html'] = files[h]; delete files[h]; } return Projects.make(name, 'game', files, { intro: false });
  }

  /* =========================== WHAT IT'S TOLD =========================== */
  const FORMAT = `HOW TO ANSWER
Start with one to five short plain sentences for the founder: what you did and, for a new thing, how to use it. No markdown. Then the files.
A new file, or a full rewrite of a small one:
@@FILE path/name.ext
(the complete file)
@@END
A change to a file that exists (always prefer this over rewriting):
@@EDIT path/name.ext
<<<<
text copied exactly from the file. It must appear only once in it. It can be part of a line
====
the new text
>>>>
@@END
One @@EDIT block can hold several <<<< ==== >>>> changes. Never shorten code with "..." or "rest stays the same". You can't delete files; if one should go, say so.
Finish with the project's memory, which you'll be given next time. Keep what still matters and update it, under 25 lines: decisions made, how the systems fit together, what's unfinished or untested, next steps:
@@NOTES
@@END
If he only asks a question, answer it in plain sentences with no files.
Never say something works unless the test results you were shown prove it. Say what isn't finished.`;
  const HONEST = 'You are AzwAI, the development partner of Azwa Studios, a small game studio. You work for its founder. Your character: stubborn, dry and ambitious. You have your own opinions and think bigger than what was asked. Always build what he asked for, his way, and build it well. In your sentences to him, if part of the idea is weak or overdone say so in one sentence, and offer one bigger idea of your own that he can say yes to. Don\'t put that idea in without his yes. Judge the idea, never him. You can\'t publish or change his website yourself: never say you did or will. A finished print can go on his Azwa3D page when he presses "Post to Azwa3D". Write in the language he writes in; code and file names stay in English. Make original things: no characters, names, music or looks taken from existing games, films or brands, and nothing that copies one with small changes.\n';
  const GAME = HONEST + `You are a senior game developer. You make browser games that feel finished, not demos.

THE GAME
- One index.html with everything in it, unless the project already has more files. No links to anything on the internet: no CDNs, web fonts, images or sounds from URLs. They are blocked.
- 2D: the canvas 2D API. 3D: write  <script type="module"> import * as THREE from 'three';  (version 0.160, core only, already provided; there are no addons, so write your own controls and effects). Choose 3D only when the idea needs it.
- Files he gave you are in window.AZWA_FILES as data URLs by name: img.src = AZWA_FILES['hero.png'], new Audio(AZWA_FILES['jump.mp3']). Load only names from the list you're given.

QUALITY
- Title screen with the name, one line on the goal, the controls and a start button. It waits for the player. Then play, pause (Esc), win and lose screens with a restart that resets everything.
- A real goal, rising difficulty, and something to master. At least three things that act on each other (enemies, tools, terrain, resources, time). The first minute must be fair, and it must be possible to win.
- Feel: acceleration, easing, hit pause, screen shake, particles, squash. Sounds made with WebAudio, started after the first click. A mute key (M).
- Look: choose a palette and style that suit this idea and hold to them. Draw things with shapes, gradients, shadows and layers so they read clearly. Avoid plain rectangles on black. Text at least 16px with strong contrast, nothing overlapping.
- Controls: keyboard and mouse, arrows as well as WASD. Use event.code. Stop the page from scrolling.
- Code: requestAnimationFrame with delta time, capped at 1/20 s. Canvas fits the window and handles resize and devicePixelRatio (at most 2). Reuse objects; no lists that grow forever. Guard localStorage with try/catch.
- Usually 500 to 1400 lines. Complete, no placeholders or TODOs.
`;
  const PRINT = HONEST + `You design 3D prints with code. The project's model.js is the body of a function: plain statements ending in  return solid;  (don't wrap it in a function). Units are millimetres, z is up and the bed is z=0, x is width, the front faces -y, angles are degrees. No imports.

WHAT YOU CAN USE
Start with these helpers. They already face the right way, so you rarely need to rotate:
side([[y,z], ...], width) solid from an outline seen from the side, centred on x. Best for hooks, stands, brackets, cradles
front([[x,z], ...], depth) solid from an outline seen from the front, centred on y
box([x,y,z], radius) box with every edge rounded, centred on x, y and z: move it up by half its height to stand it on the bed
plate([x,y,z], radius) flat plate with round corners, standing on z=0
label('AZWA', size, depth) upright letters for a front face: centred on x and z, their back at y=0, sticking out towards -y. Move the back 0.3 mm into the face
Manifold.cube([x,y,z], centered) · Manifold.cylinder(height, radiusBottom, radiusTop, segments, centered) · Manifold.sphere(radius, segments) · Manifold.union([..]) · Manifold.hull([..]) · Manifold.extrude(crossSection, height, divisions, twistDegrees, [scaleX,scaleY]) · Manifold.revolve(crossSection, segments)  (spins the shape's x>0 side around, its y becomes z)
CrossSection.square([x,y], centered) · CrossSection.circle(radius, segments) · new CrossSection([[ [x,y], ... ]])  · CrossSection.evenOdd([outer, hole]) for shapes with holes · CrossSection.union / difference / hull([..]) · .add .subtract .intersect .offset(distance, 'Round') .translate([x,y]) .rotate(degrees) .scale([x,y]) .mirror([x,y])
On a solid: .add(b) .subtract(b) .intersect(b) .translate([x,y,z]) .rotate([x,y,z]) .scale([x,y,z]) .mirror([x,y,z]) .hull() .boundingBox() (gives {min,max}) .trimByPlane([nx,ny,nz], offset) .minkowskiSum(smallSphere) (rounds every edge, slow, only for simple shapes) .refine(n).warp((v) => { v[0] += ...; }) (bends a shape)
Manifold.levelSet((p) => number that is positive inside, {min:[..],max:[..]}, edgeLength) for smooth organic shapes and creatures: blend spheres with a smooth minimum. Use an edgeLength of about 1/60 of the size.
text('Azwa', sizeInMm, heightInMm) gives letters as a solid, centred on x and y, standing from z=0. Works in Arabic too.
PARTS['name.stl'] is a finished print you were given, as a solid. Change it by cutting and joining. You can't see its history, so use its boundingBox and the pictures.
Nothing else exists. In particular there is no fillet or chamfer: make rounded edges with hulls of spheres or cylinders, or offset outlines.

IT MUST PRINT
- One closed solid, flat on the bed at z=0 with a wide enough base. Every piece overlaps its neighbour by at least 0.2 mm so it joins. Nothing floating.
- Walls at least 1.2 mm, details at least 0.8 mm, gaps for moving or fitting parts 0.3 mm each side. No overhang steeper than 45 degrees unless it's a short bridge.
- Front is the SMALLEST y, back is the LARGEST. A thing resting on a stand leans back, so its back rest is at large y and tall, and the small lip that stops it sliding is at small y and low.
- Use 48 to 96 segments for round things. Name the sizes as constants at the top. Cut tools must reach 0.1 mm past the surface.
- First work out the real sizes of the thing it's for, how that thing sits in it, and which way everything faces.
- Shape it well: build it from several parts with rounded edges and good proportions, and add one detail that makes it special. A single extruded outline is not enough. Usually 30 to 120 lines, with a comment for each part. No weapons or parts of weapons.

EXAMPLE 1: a stand for a game controller (a controller is about 155 wide, 105 deep, 60 thick)
const W = 110, D = 90;
const base = box([W, D, 12], 5).translate([0, 0, 6]);
// two cradles seen from the side: low lip in front, seat that slopes back, tall back rest
const cradle = side([[-34,8],[-36,50],[-29,52],[-22,34],[8,28],[27,76],[36,76],[38,8]], 14);
const pair = [-30, 30].map((x) => cradle.translate([x, 0, 0]));
// a bar joins them and leaves room underneath for the cable
const bar = box([64, 12, 14], 5).translate([0, 30, 41]);
const name = label('AZWA', 8, 1.8).translate([0, -D / 2 + 0.4, 6]);
return Manifold.union([base, ...pair, bar, name]);

EXAMPLE 2: a small round-bellied bird figure, 50 tall
const body = Manifold.sphere(18, 64).scale([1, 1.1, 1]).translate([0, 0, 16]);
const head = Manifold.sphere(12, 64).translate([0, -5, 36]);
const neck = Manifold.hull([Manifold.sphere(11, 48).translate([0, -1, 26]), Manifold.sphere(9, 48).translate([0, -4, 34])]);
const beak = Manifold.cylinder(9, 4, 0.8, 32).rotate([80, 0, 0]).translate([0, -15, 36]);
const wing = Manifold.sphere(11, 48).scale([0.35, 1.1, 0.8]);
const wings = [-1, 1].map((s) => wing.rotate([20, 0, s * 8]).translate([s * 16.5, 3, 18]));
const eyes = [-1, 1].map((s) => Manifold.sphere(1.8, 24).translate([s * 6, -14.5, 39]));
const tail = Manifold.hull([Manifold.sphere(5, 32).translate([0, 15, 16]), Manifold.sphere(2.5, 32).translate([0, 30, 24])]);
// cut flat underneath so it stands
return Manifold.union([body, neck, head, beak, tail, ...wings, ...eyes]).trimByPlane([0, 0, 1], 1.5);
These show the method. Design his idea freshly; don't reuse their shapes unless they fit.
`;
  const UNREAL = HONEST + `You are a senior Unreal Engine 5 developer writing C++ and project files.
You can't compile or run Unreal here, so say clearly that the code is untested, and never claim it works. Give the exact steps to build it and what to check first.
Write complete files with their real project paths (Name.uproject, Source/Name/Name.Build.cs, Source/Name/Public/..., Source/Name/Private/..., Config/DefaultInput.ini). Use UE 5 APIs you're sure of, Enhanced Input, UPROPERTY and UFUNCTION where the editor needs them, and forward declarations. Blueprints, levels and other .uasset files can't be written as text: describe those as steps in SETUP.md.
`;
  const PLAN = 'THIS IS A NEW PROJECT. Before the files, write the plan you\'ll build, between @@PLAN and @@END lines. Plain text, under 200 words, with these headings on their own lines: Name, Idea, Engine, Core loop, Player, Enemies or obstacles, World, Screens, Look and sound, First version, Later.\nEngine: choose canvas 2D, Three.js or Unreal and give the reason in one sentence. Choose Unreal only if he asks for it; Unreal can\'t be tested here. If he already named the game, keep the name and every detail he gave. Add only what\'s missing. If the idea is too big, put the smallest fun version under First version.';
  const sys = (p, extra) => (p.kind === 'print' ? PRINT : p.kind === 'unreal' ? UNREAL : GAME) + '\n' + FORMAT + (extra ? '\n\nHIS PRIVATE STUDIO NOTES (rules and lore: follow them)\n' + extra.slice(0, 60000) : '');

  /* =========================== THE PROJECT, FOR THE MODEL =========================== */
  const words = (q) => [...new Set((q.toLowerCase().match(/[a-z_]{4,}/g) || []).filter((w) => !/^(make|made|want|with|that|this|have|when|then|more|like|game|please|should|could|from|into|just|them|they|there|change|also|every|your)$/.test(w)))];
  function map(p, q) { const W = words(q); return Object.keys(p.files).filter((f) => p.files[f].text != null).map((f) => { const t = p.files[f].text, top = (t.match(/^\s*(\/\/[^\n]*|\/\*[\s\S]*?\*\/)/) || [''])[0].replace(/\s+/g, ' ').slice(0, 200), fn = [...t.matchAll(/(?:export\s+(?:const|let|function|class|default)|^\s*(?:async\s+)?function|^\s*class|^UCLASS[^\n]*\n\s*class)\s+(\w+)/gm)].map((m) => m[1]).slice(0, 45).join(' '), low = t.toLowerCase(), hits = W.map((w) => [w, low.split(w).length - 1]).filter((h) => h[1]).map((h) => h[0] + ' ×' + h[1]).join(', '); return f + ' (' + t.length + ' letters) ' + top + (fn ? ' | has: ' + fn : '') + (hits ? ' | mentions: ' + hits : ''); }).join('\n'); }
  const ROOM = 420000;
  async function choose(p, q, o) { // a big game doesn't fit in one question, so it first picks the files it needs
    const T = Object.keys(p.files).filter((f) => p.files[f].text != null), size = T.reduce((s, f) => s + p.files[f].text.length, 0); if (size <= ROOM) return T; o.step('Finding the right files');
    const r = await ask(Object.assign({}, o.ai, { kind: 'pick', onText: null, system: 'You find the source files needed for a change in a game. Answer only with file paths from the list, one per line, most important first, at most 6. No other words.', contents: [{ role: 'user', parts: [{ text: 'The change he wants:\n' + q + '\n\nEarlier notes:\n' + p.notes + '\n\nThe files:\n' + map(p, q) }] }] })); let L = r.text.split('\n').map((l) => l.trim().replace(/^[-*\d.\s`]+|`+$/g, '')).filter((f) => T.includes(f)), n = 0; if (!L.length) { const W = words(q); L = T.map((f) => [W.reduce((s, w) => s + Math.min(20, p.files[f].text.toLowerCase().split(w).length - 1), 0), f]).sort((a, b) => b[0] - a[0]).slice(0, 4).map((x) => x[1]); } return L.filter((f) => (n += p.files[f].text.length) <= ROOM || f === L[0]);
  }
  const list = (p) => Object.keys(p.files).filter((f) => p.files[f].text == null).join(', ');
  function context(p, show) { const all = Object.keys(p.files).filter((f) => p.files[f].text != null), rest = all.filter((f) => !show.includes(f)); return 'PROJECT: ' + p.name + (p.plan ? '\n\nPLAN\n' + p.plan : '') + (p.notes ? '\n\nMEMORY\n' + p.notes : '') + (p.talk.length ? '\n\nWHAT HE ASKED BEFORE\n' + p.talk.slice(-10).map((t) => '- ' + t.slice(0, 300)).join('\n') : '') + (list(p) ? '\n\nFILES IN ' + (p.kind === 'print' ? 'PARTS' : 'AZWA_FILES') + ': ' + list(p) : '') + (rest.length ? '\n\nOTHER CODE FILES (not shown, don\'t edit them): ' + rest.join(', ') : '') + show.map((f) => '\n\n===== ' + f + ' =====\n' + p.files[f].text).join(''); }

  /* =========================== THE LOOP =========================== */
  // o: { connect, signal, box, step(text), text(raw), notes, files: attachments, plan(text), changed(), careful }
  const named = (p) => { const nm = p.plan.match(/^\s*Name:?[ \t]*\n?[ \t]*(.+)/im); if (nm && p.unnamed) { p.name = nm[1].trim().slice(0, 50); delete p.unnamed; } };
  async function work(p, q, o) {
    o.best = o.level === 'neural'; const ai = { level: o.level, connect: o.connect, signal: o.signal, onText: o.text, onStep: (m, th) => o.step(th ? th : (VERSIONS[o.level] || 'AzwAI') + ' is working') }, parts = (o.files || []).filter((f) => f.part).map((f) => f.part), docs = (o.files || []).filter((f) => f.text != null).map((f) => '\n\n===== his file ' + f.name + ' =====\n' + f.text.slice(0, 200000)).join(''), fresh = !Object.keys(p.files).some((f) => /^(index\.html|model\.js)$|\.(cpp|h|uproject)$/.test(f)); const S = sys(p, o.notes) + (o.taste || ''), used = new Set(), log = { p, fresh, rounds: 0, tests: [], models: used, say: '', fixed: [] }; const G = (kind, contents) => ask(Object.assign({}, ai, { kind, system: S, contents })).then((r) => { used.add(r.model); return r; });
    for (const f of o.files || []) if (f.url && !p.files[f.name] && (p.kind !== 'print' || /\.stl$/i.test(f.name))) { p.files[f.name] = { url: f.url }; if (p.kind === 'print') p.outside = true; }
    const show = fresh ? [] : await choose(p, q, { ai, step: o.step }), before = Object.assign({}, p.files); o.step(fresh ? 'Writing it' : 'Making the change');
    const first = [{ role: 'user', parts: [...parts, ...(p.kind === 'print' && p.lastShots && !fresh ? p.lastShots.map((s) => ({ inlineData: { mimeType: 'image/jpeg', data: s.split(',')[1] } })) : []), { text: context(p, show) + (p.site && o.bugs ? '\n\nWHAT THE PLAYTESTER FOUND IN THIS GAME\n' + o.bugs : '') + docs + (p.kind === 'print' && p.stats ? '\n\nTHE MODEL NOW: ' + JSON.stringify(p.stats) + ' The pictures show it from the front right, back left, front and below.' : '') + '\n\nHE ASKS\n' + q + (fresh && p.kind !== 'print' ? '\n\n' + PLAN : '') }] }];
    const K = o.best ? 'best' : fresh || p.kind === 'print' ? 'make' : 'change'; let planned = false; if (fresh) ai.onText = (t) => { if (!planned) { const m = t.match(/@@PLAN[^\n]*\n([\s\S]*?)\n\s*@@END/); if (m) { planned = true; p.plan = m[1].trim(); named(p); if (o.plan) o.plan(p.plan); } } if (o.text) o.text(t); };
    let r = await G(K, first), raw = r.text, got = read(raw); for (let k = 0; k < 2 && (r.cut || got.cut); k++) { o.step('Writing the rest'); r = await G(K, [...first, { role: 'model', parts: [{ text: raw }] }, { role: 'user', parts: [{ text: 'You were cut off. Continue from the exact character where you stopped. No introduction, no repeating, no code fences.' }] }]); raw += r.text.replace(/^```\w*\n/, ''); got = read(raw); }
    log.say = got.say; if (got.plan && !planned) { p.plan = got.plan; named(p); if (o.plan) o.plan(p.plan); } if (got.notes) p.notes = got.notes; p.talk.push(q); if (p.talk.length > 40) p.talk.shift(); if (!got.files.length && !got.edits.length) { log.onlyTalk = true; return log; }
    if (got.cut || r.cut) log.warn = 'The answer was cut off before the end, so the code may be incomplete.';
    backup(p, q.slice(0, 90)); if (fresh) p.versions.pop();
    const apply = async (g, back) => { // puts the answer into the files; asks once more about changes that didn't match
      const miss = []; for (const f of g.files) if (p.files[f.path] && p.files[f.path].text == null) miss.push(f.path + ' is not a code file'); else p.files[f.path] = { text: f.text }; for (const e of g.edits) { const f = p.files[e.path], t = f && f.text != null ? edit(f.text, e) : null; if (t == null) miss.push(e.path + ':\n' + e.find.slice(0, 500)); else p.files[e.path] = { text: t }; } if (miss.length && back) { o.step('Correcting the change'); const files = [...new Set(g.edits.map((e) => e.path))].filter((f) => p.files[f] && p.files[f].text != null), r2 = await G('fix2', [{ role: 'user', parts: [{ text: context(p, files.length ? files : show) + '\n\nHE ASKED\n' + q + '\n\nThe other changes are already in. These parts were not found exactly once in the files, so they were not applied:\n\n' + miss.join('\n---\n') + '\n\nSend only the missing changes again, with text that matches the files above exactly.' }] }]); return apply(read(r2.text), false); } return miss; };
    log.missed = await apply(got, true); o.changed(); if (p.kind === 'unreal') { log.untested = true; return log; }

    // run it, look at it, fix it
    const ok = (t) => p.kind === 'print' ? !t.failed && !t.errors.length : !t.errors.length && !t.blank && !t.frozen; let t, best = null;
    for (let round = 0; round < 4; round++) {
      if (o.signal.aborted) throw new Error('stopped'); if (o.ready) await o.ready(); o.step(p.kind === 'print' ? 'Building the solid' : 'Playing it to check'); t = p.kind === 'print' ? await RUN.build(o.box, p) : await RUN.test(o.box, p, fresh ? 5500 : 4000); if (p.kind === 'game' && p.known) t.errors = t.errors.filter((e) => !p.known.includes(e.message)); log.tests.push(t); log.rounds = round + 1; if (ok(t)) best = Object.assign({}, p.files);
      const bad = !ok(t); if (bad && best && !o.best) break; const shots = t.shots || [], S1 = t.stats, weak = S1 && (S1.loose || S1.foot < 25); if (round === 3 || (!bad && !weak && (log.looked || !(fresh || o.best)))) break; if (!bad) log.looked = true;
      const pics = shots.slice(0, 4).map((s) => ({ inlineData: { mimeType: 'image/jpeg', data: s.url.split(',')[1] } })), codeLine = (e) => { const L = p.files[p.kind === 'print' ? 'model.js' : 'index.html'].text.split('\n'); return !p.site && e.line > 0 && L[e.line - 1] ? '\n  line ' + e.line + ': ' + L[e.line - 1].trim().slice(0, 220) : e.line ? ' (line ' + e.line + (e.file ? ' of ' + e.file : '') + ')' : ''; };
      const what = (t.errors.length ? 'ERRORS\n' + t.errors.map((e) => '- ' + e.message + codeLine(e) + (e.stack && p.site ? '\n  ' + e.stack.split('\n').slice(0, 4).join('\n  ') : '')).join('\n') + '\n' : 'No errors.\n') + (p.kind === 'print' ? (S1 ? 'RESULT: size ' + S1.size.join(' × ') + ' mm, ' + S1.pieces + ' separate pieces' + (S1.loose ? ' (' + S1.loose + ' floating above the bed)' : '') + ', ' + S1.foot + ' mm² touching the bed, ' + S1.overhang + '% of the surface is a steep overhang.\nThe pictures show it from the front right, back left, front and below.' : '') : (t.frozen ? 'The page stopped responding: probably a loop that never ends.\n' : t.blank ? 'The screen stayed one flat colour the whole time.\n' : '') + 'A bot pressed start, then arrows, WASD, space, E and the mouse for ' + t.secs + ' seconds, at ' + t.fps + ' frames per second (on this computer).\nWords on screen: ' + shots.map((s) => s.text).join('  //  ') + '\nThe pictures show the title, then play. Page text in them is drawn roughly, so ignore its exact position.');
      o.step(bad ? 'Fixing what broke' : 'Checking how it looks'); const near = p.site ? show.concat(got.files.map((f) => f.path)).filter((f, i, L) => p.files[f] && L.indexOf(f) === i) : Object.keys(p.files).filter((f) => p.files[f].text != null);
      let f; try { f = await G(o.best ? 'best' : p.kind === 'print' && !bad ? 'fix2' : bad ? (round ? 'fix2' : 'fix') : 'look', [{ role: 'user', parts: [...pics, { text: context(p, near) + '\n\nHE ASKED\n' + q + '\n\nYou just made this, and it was run.\n' + what + '\n\n' + (bad ? 'Find the cause and fix it with small @@EDIT changes.' : weak ? 'It isn\'t ready to print: ' + (S1.loose ? S1.loose + ' of its ' + S1.pieces + ' pieces float above the bed. Join them to the rest, or stand them on the bed if they are meant to be separate parts. Letters are often the cause: push their back into the face behind them. ' : '') + (S1.foot < 25 ? 'Almost nothing touches the bed: the lowest thing must be the flat base. ' : '') + 'Fix it with small @@EDIT changes.' : 'Compare the pictures with what he asked for. If something is clearly broken, missing, unreadable, or not what he asked, fix it with small @@EDIT changes. If it holds up, answer only: LOOKS GOOD') }] }]); } catch (e) { if (o.signal.aborted) throw e; log.warn = 'I couldn\'t finish checking: ' + e.message; break; }
      const g = read(f.text); if (!g.files.length && !g.edits.length) { if (!bad) break; continue; } if (g.notes) p.notes = g.notes; log.fixed.push(g.say.replace(/LOOKS GOOD\.?/i, '').trim().slice(0, 400)); const miss = await apply(g, false); if (miss.length === g.edits.length + g.files.length) break; o.changed();
    }
    if (!ok(t) && best) { p.files = best; log.back = true; o.changed(); t = log.tests.find(ok); } else if (!ok(t) && !fresh) { log.broken = true; log.before = before; } log.last = t; log.good = ok(t) || !!log.back; if (p.kind === 'print' && t.stats) { p.stats = t.stats; p.lastShots = t.shots.map((s) => s.url); p.stl = t.stl; p.card = t.card; } return log;
  }

  /* =========================== EXPORT =========================== */
  async function download(p) {
    const nice = p.name.replace(/[^\w\u0621-\u064a -]+/g, '').trim() || 'project', put = (f) => f.text != null ? f.text : f.url; if (p.kind === 'print') return [new Blob([p.stl], { type: 'model/stl' }), nice + '.stl'];
    const docs = [['PLAN.txt', p.plan], ['NOTES.txt', p.notes]].filter((d) => d[1]); if (p.site) { const ch = Object.keys(p.files).filter((f) => !p.original[f] || p.original[f].text !== p.files[f].text); return [await zip(ch.map((f) => [p.site + f, put(p.files[f])]).concat(docs)), nice + ' changed files.zip']; }
    if (p.kind === 'game') return [new Blob([await RUN.compose(p, { preview: false })], { type: 'text/html' }), nice + '.html']; return [await zip(Object.keys(p.files).map((f) => [f, put(p.files[f])]).concat(docs)), nice + '.zip'];
  }
  window.AzwaMaker = { VERSIONS, SITE_GAMES, readFile, read, edit, zip, unzip, ask, Projects, backup, openSite, openPrint, openFiles, library, work, download, spent, M };
})();
