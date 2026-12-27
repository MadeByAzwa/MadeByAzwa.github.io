/* =========================================================
   AzwAI — the workspace in Admin → AzwAI
   The chat, the files you add, and the game or print beside it.
   The work itself happens in js/azwai-maker.js.
   ========================================================= */
(function () {
  'use strict';
  const MK = window.AzwaMaker, RUN = window.AzwaRunner, $ = (id) => document.getElementById(id);
  let o = null, h = null, p = null, files = [], stop = null, live = null, ready = false, kind = 'chat', dirty = false, runNo = 0;
  const lines = (t) => t.split('\n').length, when = (t) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const btn = (text, fn, cls) => { const b = h('button', { type: 'button', class: 'btn btn-sm ' + (cls || 'btn-ghost'), text }); b.addEventListener('click', fn); return b; };
  const scroll = () => { const L = $('ah-log'); L.scrollTop = L.scrollHeight; };
  const say = (text, who) => { const b = o.bubble(who || 'bot', text); scroll(); return b; };
  const level = () => MK.VERSIONS[$('az-ver').value] ? $('az-ver').value : 'light';
  const save = () => p && MK.Projects.save(p).catch(() => say('This browser wouldn\'t save the project. Download it so you don\'t lose it.'));

  /* ---------- files you add ---------- */
  function paintFiles() { const L = $('az-files'); L.textContent = ''; L.hidden = !files.length; files.forEach((f) => { const x = h('button', { type: 'button', class: 'az-file', 'aria-label': 'Remove ' + f.name }, [f.url && /^data:image/.test(f.url) ? h('img', { src: f.url, alt: '' }) : null, h('span', { text: f.name }), h('b', { text: '×', 'aria-hidden': 'true' })]); x.addEventListener('click', () => { files = files.filter((q) => q !== f); paintFiles(); }); L.appendChild(x); }); }
  async function add(list) {
    for (const f of [...list]) {
      try {
        const L = await MK.readFile(f), name = (L.zip || f.name || 'project').replace(/\.\w+$/, '');
        if (!p && (L.zip || /\.html?$/i.test(f.name))) { const q = MK.openFiles(L, name); if (q) { await use(q, true); say('I opened ' + name + '. Tell me what to change.'); continue; } }
        if (!p && /\.stl$/i.test(f.name)) { await use(await MK.openPrint(name, f.name, L[0].url), true); say('I opened ' + name + '. Tell me what to change.'); continue; }
        if (L.zip && L.length > 40) { say(f.name + ' has ' + L.length + ' files. Close this project first to open it as its own project.'); continue; } files.push(...L);
      } catch (e) { say(e.message); }
    }
    const big = files.reduce((s, f) => s + (f.part ? f.part.inlineData.data.length : f.text ? f.text.length : 0), 0); if (big > 18e6) { files.pop(); say('That\'s too much for one message. The limit is about 13 MB of pictures, sound, video and PDFs together, so I left the last file out.'); } paintFiles();
  }

  /* ---------- the view beside the chat ---------- */
  async function use(q, run) { p = q; dirty = false; kind = q ? q.kind : 'chat'; paint(); if (q) { await save(); if (run) await play(true); } menu(); }
  function paint() {
    const on = !!p; $('az-work').classList.toggle('open', on); $('az-side').hidden = !on; document.querySelectorAll('#az-kind button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === kind))); $('ah-text').placeholder = on ? 'What should I change?' : { chat: 'Ask me anything, or tell me a game idea', game: 'Tell me your game idea', print: 'What should I design?', unreal: 'Tell me your Unreal game idea' }[kind]; $('ah-chips').hidden = on || kind !== 'chat';
    if (!on) { if (live) { live.close(); live = null; } $('az-stage').textContent = ''; return; } $('az-name').textContent = p.name; $('az-kind').hidden = true; $('az-undo').disabled = !p.versions.length; $('az-play').textContent = p.kind === 'print' ? 'Rebuild' : 'Restart'; $('az-play').hidden = $('az-full').hidden = p.kind === 'unreal'; $('az-intro-l').hidden = p.kind !== 'game' || !!p.site; $('az-intro').checked = !!p.intro;
    $('az-post').hidden = p.kind !== 'print'; $('az-postbox').hidden = true; $('az-down').textContent = p.kind === 'print' ? 'Download STL' : p.site ? 'Download changed files' : 'Download'; tab(p.kind === 'unreal' ? 'code' : 'view'); code(); info(); history();
  }
  function tab(k) { ['view', 'code', 'info', 'past'].forEach((x) => { $('az-t-' + x).setAttribute('aria-selected', String(x === k)); $('az-p-' + x).hidden = x !== k; }); }
  async function play(first) {
    if (!p || p.kind === 'unreal') return; const n = ++runNo, box = $('az-stage'), bad = $('az-err'); bad.textContent = ''; if (live) { live.close(); live = null; } box.classList.remove('az-test'); const errs = [], seen = (e) => { errs.push(e.message); if (first && p.site) p.known = errs.slice(); else if (!(p.known || []).includes(e.message)) { bad.textContent = 'Something broke: ' + e.message; $('az-fix').hidden = false; p.lastError = e; } }; $('az-fix').hidden = true;
    try { if (p.kind === 'print') { bad.textContent = 'Building the solid…'; const r = await RUN.build(box, p); if (n !== runNo) return; live = r.frame; bad.textContent = r.failed ? 'It didn\'t build: ' + (r.errors[0] || {}).message : ''; if (!r.failed) { p.stats = r.stats; p.stl = r.stl; p.card = r.card; p.lastShots = r.shots.map((s) => s.url); bad.textContent = facts(r.stats); } } else live = await RUN.show(box, p, { error: seen }); } catch (e) { bad.textContent = e.message; }
  }
  const facts = (s) => s.size.join(' × ') + ' mm, ' + s.volume + ' cm³' + (s.pieces > 1 ? ', ' + s.pieces + ' separate pieces' : ', one solid piece');
  function code() { const S = $('az-pick'), was = S.value; S.textContent = ''; Object.keys(p.files).filter((f) => p.files[f].text != null).sort((a, b) => (a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b))).forEach((f) => S.append(new Option(f, f))); if (p.files[was]) S.value = was; $('az-code').value = S.value ? p.files[S.value].text : ''; dirty = false; $('az-keep').disabled = true; }
  function info() { $('az-plan').textContent = p.plan || 'No plan. Plans are written when a new game starts.'; $('az-notes').value = p.notes || ''; }
  function history() {
    const L = $('az-past'); L.textContent = ''; const back = (F, note) => async () => { if (stop) return; MK.backup(p, 'Before going back to: ' + note); p.files = Object.assign({}, F); await save(); paint(); play(); };
    p.versions.slice().reverse().forEach((v) => L.appendChild(h('div', { class: 'az-ver' }, [h('span', null, [h('b', { text: 'Before: ' + v.note }), h('span', { class: 'muted small', text: when(v.at) })]), btn('Go back to this', back(v.files, v.note))])));
    if (Object.keys(p.original).length) L.appendChild(h('div', { class: 'az-ver' }, [h('span', null, [h('b', { text: 'The original' }), h('span', { class: 'muted small', text: 'Always kept' })]), btn('Go back to this', back(p.original, 'the original'))]));
    let sure = false; const d = btn('Delete this project', async () => { if (!sure) { sure = true; d.textContent = 'Tap again to delete it for good'; setTimeout(() => { sure = false; d.textContent = 'Delete this project'; }, 4000); return; } if (stop) stop.abort(); const id = p.id; p = null; await MK.Projects.remove(id); use(null); }); L.appendChild(d);
  }

  /* ---------- the Open menu ---------- */
  async function menu() {
    const S = $('az-open'); S.textContent = ''; S.append(new Option('Open…', '')); const group = (l, L) => { if (!L.length) return; const g = document.createElement('optgroup'); g.label = l; L.forEach(([t, v]) => g.append(new Option(t, v))); S.append(g); };
    group('Your projects', (await MK.Projects.all().catch(() => [])).map((q) => [q.name, 'p:' + q.id])); group('Games on the website', Object.keys(MK.SITE_GAMES).map((n) => [n, 's:' + n])); group('Azwa3D library', (await MK.library().catch(() => [])).map((x) => [x.name, 'l:' + x.path + '|' + x.name])); S.value = '';
  }
  async function openIt(v) {
    if (!v || stop) return; const [k, id] = [v[0], v.slice(2)], b = say('Opening…'); try { if (k === 'p') { const q = await MK.Projects.get(id); await use(q, true); b.textContent = q.name + ' is open. What should I change?'; } else if (k === 's') { await use(await MK.openSite(id), true); b.textContent = 'I opened a copy of ' + id + ' (' + Object.keys(p.files).length + ' code files). The game on your website stays as it is. What should I change?'; } else { const [path, name] = id.split('|'); await use(await MK.openPrint(name, path), true); b.textContent = 'I opened a copy of ' + name + '. What should I change?'; } } catch (e) { b.textContent = 'I couldn\'t open that: ' + e.message; } $('az-open').value = '';
  }

  /* ---------- working ---------- */
  function guess(q) { // "make me a game about..." typed into the normal chat
    const t = q.toLowerCase(); if (/\b(unreal|ue5)\b/.test(t) && /\b(make|build|create|write)\b/.test(t)) return 'unreal'; if (/\b(make|build|create|design|model)\b/.test(t) && /\b(3d ?prints?|printable|stl|keychain|3d model)\b/.test(t) || /(صمم|اصنع|سو).*(طباعة|مجسم|ميدالية)/.test(t)) return 'print'; if (/\b(make|build|create|code|develop)\b[^.?!]{0,60}\bgame\b/.test(t) && !/\b(idea|ideas|should i|how (do|can|would|to)|post|trailer|name)\b/.test(t) || /(اصنع|سو|سوي|ابن|اعمل).{0,20}لعب/.test(t)) return 'game'; return 'chat';
  }
  function report(L) {
    const T = L.last, out = []; if (L.onlyTalk) return ''; if (L.untested) return 'Not tested: Unreal code can\'t be compiled here. Build it in Unreal, and paste any errors back to me.';
    if (p.kind === 'print') { if (T.failed) out.push('Tested: it doesn\'t build. ' + ((T.errors[0] || {}).message || '')); else { const s = T.stats; out.push('Checked: it builds as a closed solid, ' + facts(s) + '.'); if (s.pieces > 1) out.push(s.loose ? s.loose + ' of the pieces float above the bed, so it won\'t print as it is.' : 'Check that the separate pieces are meant to be separate.'); if (s.foot < 25) out.push('Very little of it touches the bed, so it needs a brim.'); if (s.overhang > 8) out.push(s.overhang + '% of the surface is a steep overhang, so it may need supports.'); out.push('I haven\'t checked it in a slicer.'); } }
    else if (L.good && !L.back) out.push('Tested: a bot pressed start and played for ' + T.secs + ' seconds with no errors, at ' + T.fps + ' frames per second. It didn\'t play to the end, so check winning and losing yourself.'); else if (!L.back) out.push('Tested: it still has a problem. ' + (T.frozen ? 'The game stops responding.' : T.blank ? 'The screen stays empty.' : (T.errors[0] || {}).message) + (L.broken ? ' Press Undo to go back to how it was.' : ' Ask me to fix it, or press Undo.'));
    if (L.back) out.push('My last change broke something, so I went back to the version that passed the test.'); if (L.rounds > 2) out.push('It took ' + (L.rounds - 1) + ' rounds of fixes.'); if (L.missed && L.missed.length) out.push(L.missed.length + (L.missed.length === 1 ? ' part of the change' : ' parts of the change') + ' didn\'t go in. Ask me again for what\'s missing.'); if (L.warn) out.push(L.warn); if (L.fresh && L.models.has('Gemini 3.5 Flash-Lite') && ![...L.models].some((m) => /3\.8|3\.6|4 Hyd/.test(m))) out.push(level() === 'neural' ? 'Neural has no free questions left right now, so Light wrote this.' : 'For a stronger version, pick AzwAI neural and ask me to improve it.'); return out.join(' ');
  }
  async function send(q) {
    q = q.trim(); if (stop) { stop.abort(); return; } if (!q && !files.length) return; if (!q) q = 'Look at the files I added.'; const L = files; const shown = q + (L.length ? '\n' + L.map((f) => f.name).slice(0, 8).join(', ') + (L.length > 8 ? ' and ' + (L.length - 8) + ' more' : '') : ''); let k = p ? p.kind : kind; if (k === 'chat') k = guess(q);
    if (k === 'chat' || !o.on) { files = []; paintFiles(); if (k !== 'chat') { say(shown, 'me'); return void say('AzwAI has to be connected before he can make things. The steps are under "Connect AzwAI" below.'); } stop = new AbortController(); busy(true); try { await o.chat(q, L, shown, level(), stop.signal); } finally { stop = null; busy(false); } return; }
    files = []; paintFiles(); say(shown, 'me'); if (!p) { const q0 = MK.Projects.make(k === 'print' ? q.slice(0, 40) : 'New game', k, {}, { intro: k === 'game', unnamed: true }); if (k === 'print') delete q0.unnamed; p = q0; kind = k; paint(); $('az-stage').textContent = ''; } const me = p; if (live) { live.close(); live = null; } runNo++;
    stop = new AbortController(); busy(true); const b = say('Starting…'), t0 = Date.now(); let st = 'Starting', extra = ''; const tick = () => { const s = Math.round((Date.now() - t0) / 1000); b.textContent = st + extra + ' · ' + (s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + s % 60 + ' s'); o.resetIdle(); }, iv = setInterval(tick, 1000); $('az-stage').classList.add('az-test');
    const box = $('az-stage');
    try {
      const R = await MK.work(me, q, { connect: o.connect, signal: stop.signal, box, level: level(), notes: o.notes(), taste: window.AzwaKnow.Taste.text(), bugs: p.site ? o.bugs(p.name) : '', files: L, step(s) { st = s; if (!/is working$/.test(s)) extra = ''; tick(); scroll(); }, text(t) { extra = ', ' + lines(t) + ' lines'; }, plan(t) { say('The plan:\n\n' + t); $('ah-log').appendChild(b); info(); scroll(); }, changed() { if (p === me) { $('az-name').textContent = me.name; code(); history(); $('az-undo').disabled = !me.versions.length; } save(); },
        ready: async () => { while (!box.offsetWidth || document.hidden) { if (stop.signal.aborted) throw new Error('stopped'); st = 'Waiting for you to open this tab, so I can test it'; tick(); await new Promise((r) => setTimeout(r, 500)); } } });
      clearInterval(iv); const rep = report(R); b.textContent = (R.say || 'Done.') + (rep ? '\n\n' + rep : ''); o.rate(b, q, (R.say || '') + (me.kind === 'print' ? ' (a 3D print)' : ' (a ' + me.kind + ')')); await MK.Projects.save(me).catch(() => {});
    } catch (e) { clearInterval(iv); const s = String(e && e.message || e); b.textContent = s === 'stopped' ? 'Stopped. ' + (Object.keys(me.files).length ? 'What I had so far is saved.' : '') : /429|quota|exhausted/i.test(s) ? 'AzwAI\'s free questions are used up for now. Wait a minute and try again. If it still says this, the daily limit is reached.' : 'I couldn\'t finish: ' + s.slice(0, 260); if (!Object.keys(me.files).some((f) => me.files[f].text != null)) { files = L; paintFiles(); $('ah-text').value = q; if (p === me) use(null); } }
    finally { clearInterval(iv); stop = null; busy(false); if (p === me) { paint(); play(); } menu(); scroll(); }
  }
  // "Let him design one now": he picks the idea, you decide if it's posted
  async function design() {
    if (stop) return; if (!o.on) return void say('AzwAI has to be connected first. The steps are under "Connect AzwAI" below.'); if (p) { await save(); use(null); $('az-kind').hidden = false; } const box = $('az-stage'); kind = 'print'; p = MK.Projects.make('His own idea', 'print', {}, { intro: false }); paint(); const hold = p; box.textContent = ''; box.classList.add('az-test'); stop = new AbortController(); busy(true); $('po-make').disabled = true; const b = say('Looking for an idea'), t0 = Date.now(); let st = 'Looking for an idea'; $('ah-log').scrollIntoView({ block: 'center', behavior: 'smooth' }); const iv = setInterval(() => { const s = Math.round((Date.now() - t0) / 1000); b.textContent = st + ' · ' + (s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + s % 60 + ' s'); o.resetIdle(); }, 1000); let R = null, err = '';
    try { const [lib, mine] = await Promise.all([MK.library().catch(() => []), o.store.listModels().catch(() => [])]); R = await window.AzwaDaily.run({ connect: o.connect, signal: stop.signal, box, taste: window.AzwaKnow.Taste.text(), have: [...lib.map((x) => x.name), ...mine.filter((m) => !m.hidden).map((m) => m.name)], off: mine.filter((m) => m.hidden).map((m) => m.name), step: (s) => { st = s; }, say: (t) => { if (/^(Idea|Rejected|Judge)/.test(t)) { say(t); $('ah-log').appendChild(b); scroll(); } }, ready: async () => { while (!box.offsetWidth || document.hidden) { if (stop.signal.aborted) throw new Error('stopped'); st = 'Waiting for you to open this tab'; await new Promise((r) => setTimeout(r, 500)); } } }); } catch (e) { err = String(e && e.message || e); }
    clearInterval(iv); stop = null; busy(false); $('po-make').disabled = false; box.classList.remove('az-test'); if (p === hold) p = null; if (!R) { use(null); $('az-kind').hidden = false; b.textContent = err === 'stopped' ? 'Stopped.' : err ? 'I couldn\'t finish: ' + err.slice(0, 200) : 'I made a few and none of them was good enough for your page. Try again later.'; return; } await use(R.p, true); b.textContent = 'This is mine: ' + R.idea.name + '. ' + R.idea.why + '\n\nHappy with it? Press Post it. Or tell me what to change.'; window.AzwaPost.open(R.p, o); scroll();
  }
  function busy(on) { $('az-send').textContent = on ? 'Stop' : 'Send'; $('az-send').classList.toggle('btn-primary', !on); $('az-send').classList.toggle('btn-ghost', on); ['az-open', 'az-close', 'az-undo', 'az-play', 'az-down', 'az-post', 'az-keep'].forEach((i) => { $(i).disabled = on || (i === 'az-undo' && p && !p.versions.length) || (i === 'az-keep' && !dirty); }); }

  /* ---------- set up once ---------- */
  function open(opt) {
    o = opt; h = o.h; if (ready) { menu(); return; } ready = true; const grow = () => { const t = $('ah-text'); t.style.height = 'auto'; t.style.height = Math.min(220, t.scrollHeight + 2) + 'px'; };
    try { const v = localStorage.getItem('azwai-version'); if (MK.VERSIONS[v]) $('az-ver').value = v; } catch (e) { /* starts on Light */ } $('az-ver').addEventListener('change', () => { try { localStorage.setItem('azwai-version', $('az-ver').value); } catch (e) { /* only for now */ } });
    // games run at full size and are shrunk to fit, so menus never get cut off
    const S = $('az-stage'); new ResizeObserver(() => S.style.setProperty('--k', Math.min(S.clientWidth / 1280, S.clientHeight / 720))).observe(S);
    $('ah-form').addEventListener('submit', (e) => { e.preventDefault(); const t = $('ah-text'), v = t.value; if (!stop) { t.value = ''; grow(); } send(v); }); $('ah-text').addEventListener('input', grow); $('ah-text').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!stop) $('ah-form').requestSubmit(); } });
    $('az-add').addEventListener('change', (e) => { add(e.target.files).then(() => { e.target.value = ''; }); }); $('ah-text').addEventListener('paste', (e) => { if (e.clipboardData.files.length) { e.preventDefault(); add([...e.clipboardData.files].map((f, i) => new File([f], f.name === 'image.png' ? 'picture-' + Date.now().toString(36) + i + '.png' : f.name, { type: f.type }))); } });
    const W = $('az-work'); ['dragenter', 'dragover'].forEach((k) => W.addEventListener(k, (e) => { if ([...e.dataTransfer.types].includes('Files')) { e.preventDefault(); W.classList.add('drop'); } })); W.addEventListener('dragleave', (e) => { if (!W.contains(e.relatedTarget)) W.classList.remove('drop'); }); W.addEventListener('drop', (e) => { W.classList.remove('drop'); if (e.dataTransfer.files.length) { e.preventDefault(); add(e.dataTransfer.files); } });
    document.querySelectorAll('#az-kind button').forEach((b) => b.addEventListener('click', () => { kind = b.dataset.k; paint(); $('ah-text').focus(); })); $('az-open').addEventListener('change', (e) => openIt(e.target.value)); $('az-close').addEventListener('click', () => { if (stop) return; $('az-kind').hidden = false; use(null); say('Closed. It\'s saved under Open.'); });
    ['view', 'code', 'info', 'past'].forEach((k) => $('az-t-' + k).addEventListener('click', () => tab(k))); $('az-play').addEventListener('click', () => play()); $('az-full').addEventListener('click', () => { const s = $('az-stage'); (s.requestFullscreen || s.webkitRequestFullscreen).call(s); const f = s.querySelector('iframe'); if (f) f.focus(); });
    $('az-undo').addEventListener('click', async () => { const v = p.versions.pop(); if (!v) return; p.files = Object.assign({}, v.files); await save(); paint(); play(); }); $('az-fix').addEventListener('click', () => send('Fix this error: ' + (p.lastError ? p.lastError.message + (p.lastError.line ? ' (line ' + p.lastError.line + ')' : '') + '\n' + p.lastError.stack : '')));
    $('az-down').addEventListener('click', async () => { try { if (p.kind === 'print' && !p.stl) return void ($('az-err').textContent = 'It has to build first.'); const [b, n] = await MK.download(p), a = h('a', { href: URL.createObjectURL(b), download: n }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); } catch (e) { $('az-err').textContent = e.message; } });
    $('az-post').addEventListener('click', () => { tab('view'); window.AzwaPost.open(p, o); }); window.AzwaPost.list(o); $('po-make').addEventListener('click', design);
    $('az-intro').addEventListener('change', (e) => { p.intro = e.target.checked; save(); play(); }); $('az-pick').addEventListener('change', code); $('az-code').addEventListener('input', () => { dirty = true; $('az-keep').disabled = false; }); $('az-keep').addEventListener('click', async () => { MK.backup(p, 'your own edit of ' + $('az-pick').value); p.files[$('az-pick').value] = { text: $('az-code').value }; dirty = false; await save(); const t = $('az-pick').value; paint(); $('az-pick').value = t; code(); play(); });
    $('az-notes').addEventListener('change', (e) => { p.notes = e.target.value; save(); }); paint(); menu();
  }
  function close() { if (stop) stop.abort(); if (live) live.close(); live = null; if (!ready) return; p = null; files = []; paintFiles(); $('az-kind').hidden = false; kind = 'chat'; paint(); }
  window.AzwaStudio = { open, close };
})();
