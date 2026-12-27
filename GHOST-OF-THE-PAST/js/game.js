{
  const $ = s => document.querySelector(s), W = 1600, H = 900, K = Math.min(1.5, Math.max(1, devicePixelRatio || 1));
  const base = $('#base'), fade = $('#fade'), live = $('#live'), stage = $('#stage'), wrap = $('#wrap'), spots = $('#spots'), bag = $('#bag'), cap = $('#cap'), card = $('#card'), modal = $('#modal');
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  base.width = fade.width = W * K; base.height = fade.height = H * K; live.width = W; live.height = H;
  const KEY = 'ghost-of-the-past-1', OPT = 'ghost-of-the-past-options';
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const fresh = () => ({ view: 'hall', inv: [], f: {}, n: {}, pot: [], pot2: [], seats: {}, stir: 0, pieces: [], notes: [], dials: ['D', 'D', 'D', 'D'], jugs: [0, 0], rack: [0, 4, 1, -1, 3, 5], films: [3, 0, 5, 1, 4, 2], cars: CARSTART.slice(), pup: { n: 0, r: [2, 5, 3] }, lesson: 0 });
  const opt = { music: .7, sound: .7, cues: false, big: false, ...read(OPT) };
  let lit = [0, -1e9], S = fresh(), playing = false, sel = null, queue = [], after = null, busy = false;

  const G = {
    get S() { return S; }, has: i => S.inv.includes(i),
    give(i) { if (!G.has(i)) S.inv.push(i); Sound.fx('take'); G.set(i); },
    take(i) { S.inv = S.inv.filter(x => x !== i); if (sel === i) sel = null; G.set(); },
    set(fresh) { if (!playing) return; G.draw(); drawBag(fresh); drawSpots(); save(); },
    draw() { paint(S.view); }, say, open, go, wake, ask, cue: t => cue(t), save: () => save(), fort: () => T.fortIn(), lesson: () => T.lesson(), lit: k => { lit = [k, performance.now()]; },
    note(k) { if (S.notes.includes(k)) return; S.notes.push(k); save(); $('#book').classList.add('new'); setTimeout(() => $('#book').classList.remove('new'), 1500); },
    end() { playing = false; busy = false; store(KEY, S); Sound.fx('unlock'); black(() => { screen('end'); }); }
  };
  const T = Story(G);
  const save = () => playing && store(KEY, S);

  /* drawing */
  function paint(view, now) {
    const c = base.getContext('2d'), f = fade.getContext('2d');
    if (!now) { f.setTransform(1, 0, 0, 1, 0, 0); f.drawImage(base, 0, 0); fade.style.transition = 'none'; fade.style.opacity = 1; fade.offsetWidth; fade.style.transition = 'opacity .5s'; fade.style.opacity = 0; }
    c.setTransform(K, 0, 0, K, 0, 0); c.globalAlpha = 1; Art.on(c); Rooms[view](S);
  }
  const iconCache = {};
  function icon(i) { if (!iconCache[i]) { const c = document.createElement('canvas'); c.width = c.height = 160; const x = c.getContext('2d'); x.setTransform(1.5, 0, 0, 1.5, 80, 80); Art.on(x, 31); Items[i].draw(); iconCache[i] = c.toDataURL(); } return iconCache[i]; }
  function drawBag(neu) {
    bag.innerHTML = S.inv.map(i => `<button data-i="${i}" id="bag-${i}" class="${i === neu ? 'new' : ''}" aria-pressed="${sel === i}" aria-label="${Items[i].name}"><img src="${icon(i)}" alt=""><span>${Items[i].name}</span></button>`).join('') || '<p>Nothing in my pockets.</p>';
  }
  function drawSpots() {
    const list = T.rooms[S.view].filter(h => !h.if || h.if()).sort((a, b) => (b.back || 0) - (a.back || 0));
    spots.innerHTML = list.map(h => { const [x, y, w, hh] = h.r; return `<button data-h="${h.id}" id="spot-${h.id}" aria-label="${h.label}" style="left:${x / 16}%;top:${y / 9}%;width:${w / 16}%;height:${hh / 9}%"><span class="${y < 190 ? 'in' : ''}">${h.label}</span></button>`; }).join('');
    $('#stirpad').hidden = S.view !== 'stir';
  }

  /* captions */
  function say(lines, then) { if (!playing) return; queue = lines.map(l => Array.isArray(l) ? l : [null, l]); after = then || null; nextLine(); }
  let hideT;
  function nextLine() {
    clearTimeout(hideT); const l = queue.shift();
    if (!l) { cap.classList.remove('on'); $('#shield').hidden = true; const a = after; after = null; if (a) a(); return; }
    cap.querySelector('b').textContent = l[0] || ''; cap.querySelector('span').textContent = l[1];
    const more = queue.length > 0 || !!after; cap.querySelector('i').hidden = !more; $('#shield').hidden = !more; cap.classList.add('on');
    if (!more) hideT = setTimeout(() => cap.classList.remove('on'), 3500 + l[1].length * 60);
  }
  Sound.oncue = t => { if (!opt.cues || !playing) return; const c = $('#cue'); c.textContent = `[${t}]`; c.classList.add('on'); setTimeout(() => c.classList.remove('on'), 2600); };
  const cue = t => Sound.oncue(t);

  /* choices: [words, what happens]; null means she never said it */
  function ask(opts) {
    const c = $('#ask'); c.innerHTML = opts.map((o, i) => `<button id="ask-${i}" data-o="${i}">${o[0]}</button>`).join(''); c.hidden = false;
    c.onclick = e => { const b = e.target.closest('button'); if (!b) return; const o = opts[b.dataset.o]; if (o[1]) { c.hidden = true; o[1](); return; } if (b.classList.contains('cut')) return; b.classList.add('cut'); b.setAttribute('aria-disabled', 'true'); Sound.fx('no'); say(["That's what I should have said."]); };
  }

  /* moving between rooms */
  function black(fn, t = 700) { const b = $('#black'); busy = true; b.classList.add('on'); setTimeout(() => { fn(); setTimeout(() => { b.classList.remove('on'); busy = false; }, 120); }, still ? 200 : t); }
  function go(view, then) {
    const mem = v => ['cook', 'stir', 'table', 'quarrel', 'fort', 'duet'].includes(v), glow = mem(view) !== mem(S.view); $('#black').classList.toggle('white', glow);
    if (view === 'stir') { S.view = view; enter(); if (then) then(); return; }
    black(() => { S.view = view; if (view === 'table') S.inv = ['pSami', 'pNoor', 'pDad', 'pMum']; enter(); setTimeout(() => then && then(), 600); }, glow ? 1300 : 700);
  }
  function enter() { sel = null; $('#ask').hidden = true; const dawn = S.view === 'hall' && S.f.supper && !S.f.day; if (dawn) S.f.day = 1; document.body.dataset.view = S.view; G.set(); fade.style.transition = 'none'; fade.style.opacity = 0; Sound.scene(S.view, S.f.day); Sound.clock(!!S.f.clock && !S.f.supper && S.view === 'hall' || S.view === 'quarrel'); fit(true); if (S.view === 'hall') cue(S.f.day ? 'Silence. The clock has stopped.' : S.f.clock ? 'Rain, and a clock ticking' : 'Rain'); if (dawn) setTimeout(() => say(["It's daylight.", "The policeman's gone. Somebody has shut the door, and boarded up the window.", 'How long have I been in there? I only made soup.']), 900); }
  function wake() {
    $('#black').classList.remove('white');
    black(() => { S.view = 'kitchen'; S.inv = []; S.f.supper = 1; enter(); setTimeout(() => say(['…', "The kitchen's dark again.", "The soup is still warm. There are bowls out. Plates.", "I only cooked. I didn't lay the table.", 'Four places.'], () => { setTimeout(() => { Sound.fx('knock'); cue('Two knocks, from the hallway'); say(['…', 'There it is again. Two knocks.', "That's not the pipes."]); }, 1200); }), 900); }, 1800);
  }

  /* clicking */
  spots.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || busy) return; const h = T.rooms[S.view].find(x => x.id === b.dataset.h); if (!h) return;
    if (sel) { const i = sel; sel = null; drawBag(); if (h.any) return h.any(i); if (h.use && h.use[i]) return h.use[i](); Sound.fx('no'); return say([["That doesn't go together.", 'No. Not there.', "That won't help."][Math.random() * 3 | 0]]); }
    Sound.fx('look'); h.look();
  });
  const combo = (a, b, x, y) => a === x && b === y || a === y && b === x;
  bag.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || busy) return; const i = b.dataset.i;
    if (sel && sel !== i) { const a = sel; sel = null; drawBag(); if (combo(a, i, 'photo', 'piece') || combo(a, i, 'photo', 'tape')) return open('photo');
      if (combo(a, i, 'torch', 'batteries')) { G.take('batteries'); G.take('torch'); G.give('torchlit'); return say(['Click.', 'It works. The monster stick is back in service.']); }
      if (combo(a, i, 'torch', 'remote')) return say(['The batteries are inside the remote. I need to open it first.']);
      if (S.view === 'table') { sel = i; drawBag(); return say([Items[i].say]); } Sound.fx('no'); return say(["Those two don't go together."]); }
    if (sel === i) { sel = null; drawBag(); if (i === 'photo' || i === 'mended') open('photo'); if (i === 'scribble' || i === 'page') open(i);
      if (i === 'remote') { G.take('remote'); G.give('batteries'); say(['Two batteries. Sorry, telly.']); } return; }
    sel = i; drawBag(); say([Items[i].say + (['photo', 'scribble', 'mended', 'page'].includes(i) ? ' Tap it again to look closer.' : '')]);
  });
  $('#shield').addEventListener('click', nextLine);
  $('#look').onclick = () => { spots.classList.add('show'); clearTimeout(spots.t); spots.t = setTimeout(() => spots.classList.remove('show'), 3200); };
  let hintFor = '', hintAt = 0;
  $('#think').onclick = () => { const h = T.hint(); if (h[0] !== hintFor) { hintFor = h[0]; hintAt = 0; } const i = Math.min(hintAt++, h.length - 1); say([h[i] + (i < h.length - 1 ? ' (Think again for more.)' : '')]); };
  $('#book').onclick = () => open('book');
  $('#pause').onclick = () => screen('menu');

  /* close-ups */
  let closeFn = null;
  function open(k) { closeFn = null; card.className = k; card.innerHTML = Views[k].html(); modal.hidden = false; Sound.fx('paper'); Views[k].on && Views[k].on(); $('#shut').focus({ preventScroll: true }); }
  function shut() { if (modal.hidden) return; modal.hidden = true; const c = closeFn; closeFn = null; if (c) c(); }
  $('#shut').onclick = shut; modal.addEventListener('click', e => { if (e.target === modal) shut(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (!modal.hidden) shut(); else if (playing) screen('menu'); }
    if ((e.key === ' ' || e.key === 'Enter') && !$('#shield').hidden && $('#menu').hidden) { e.preventDefault(); nextLine(); }
  });

  const Views = {
    rules: { html: () => `<h2>House rules</h2><ol><li>Shoes off at the door.</li><li>Homework until half past five. Then Sami's bath: three quarters of an hour (he floods it). Dinner is three quarters of an hour after that. <b>Everybody.</b></li><li>No biscuits after bedtime. (SAMI.)</li><li>If you shout, you say sorry before you sleep.</li></ol><p class="kid">5. dinosors ARE alowd at the tabel</p>`, on() { G.note('rules'); closeFn = () => { if (S.f.photo && !S.n.rule4) { S.n.rule4 = 1; say(['Rule four.', 'I went to bed.']); } }; } },
    recipe: { html: () => `<h2>Mum's soup</h2><ol><li>Water: four cups, no more, no less</li><li>One onion</li><li>Red lentils</li><li>A good pinch of <s aria-label="smudged word">secret</s></li><li>Lemon, last of all</li></ol><p>Stir it slowly, until it smells like home.</p><p class="kid">${S.f.spice ? 'The star jar. That was it.' : 'The fourth line is smudged. It was whatever lived in the star jar, and the star jar is gone.'}</p>`, on() { G.note('recipe'); } },
    rack: {
      html: () => `<h2>Which one?</h2><div class="jars">${[['Red lid', '#8a3b2c', '#b5533f'], ['Green lid', '#6d7a45', '#5f8a5a'], ['Blue lid with a star', '#c98a3a', '#3f6fb0'], ['Yellow lid', '#b58a2e', '#d9a93c'], ['White lid', '#d8cba8', '#e8e2d0'], ['Purple lid', '#6a4238', '#8a5b8e']].map((j, i) => { const c = document.createElement('canvas'); c.width = c.height = 180; const x = c.getContext('2d'); x.setTransform(1.9, 0, 0, 1.9, 90, 88); Art.on(x, 9 + i); Items._jar(j[1], j[2], i === 2 ? () => Items._star(0, -29, 8, '#f4f0e2') : null)(); return `<button data-j="${i}" id="jar-${i}"><img src="${c.toDataURL()}" alt="">${j[0]}</button>`; }).join('')}</div><p id="jarsay">The one from the photo.</p>`,
      on() { card.querySelector('.jars').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.j !== '2') { Sound.fx('no'); $('#jarsay').textContent = ['Too hot. Dad cried once.', "Smells like a garden. That isn't it.", '', 'Pretty, but no.', "That's just salt.", 'That one was only for biscuits.'][b.dataset.j]; return; } S.f.spice = 1; shut(); G.give('spice'); say(['Blue lid, white star.', "I open it and there she is. Just for a second."]); }; }
    },
    clock: {
      html: () => `<h2>Dad's clock</h2><svg id="face" viewBox="-160 -160 320 320" tabindex="0" role="slider" aria-label="Clock hands" aria-valuemin="0" aria-valuemax="719"><circle r="150" fill="#6b4636" stroke="#221f2d" stroke-width="4"/><circle r="132" fill="#e8dcc0" stroke="#221f2d" stroke-width="3"/>${[...Array(12)].map((_, i) => { const a = (i + 1) * Math.PI / 6; return `<text x="${Math.sin(a) * 106}" y="${-Math.cos(a) * 106 + 11}">${i + 1}</text>`; }).join('')}<path id="hh" d="M-6 14L-4 -62L0 -74L4 -62L6 14Z"/><path id="mh" d="M-4 18L-2.5 -100L0 -114L2.5 -100L4 18Z"/><circle r="9" fill="#c39a4e" stroke="#221f2d" stroke-width="3"/></svg><p>Drag the hands to set the time.</p>`,
      on() {
        const face = $('#face'); let m = S.mins ?? 167, drag = null, last = 0;
        const show = () => { $('#hh').setAttribute('transform', `rotate(${m / 2})`); $('#mh').setAttribute('transform', `rotate(${m * 6})`); face.setAttribute('aria-valuenow', Math.round(m)); face.setAttribute('aria-valuetext', `${Math.floor(m / 60) || 12}:${String(Math.round(m % 60)).padStart(2, '0')}`); };
        const done = () => { m = (Math.round(m / 5) * 5 + 720) % 720; S.mins = m; show(); save(); if (m === 420) { S.f.clock = 1; face.style.pointerEvents = 'none'; setTimeout(() => { shut(); G.set(); Sound.fx('chime'); cue('The clock strikes seven'); Sound.clock(true); say(['Seven.', 'The little door swings open.']); }, 500); } };
        const pos = e => { const b = face.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2; return [(Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, Math.hypot(x, y) / b.width * 320]; };
        const gap = (a, b) => Math.abs((a - b + 540) % 360 - 180);
        face.onpointerdown = e => { const [a, r] = pos(e); drag = r < 84 && gap(a, m / 2) < gap(a, m * 6 % 360) + 8 ? 'h' : 'm'; last = a; face.setPointerCapture(e.pointerId); };
        face.onpointermove = e => { if (!drag) return; const [a] = pos(e), d = (a - last + 540) % 360 - 180; last = a; m = (m + d * (drag === 'h' ? 2 : 1 / 6) + 720) % 720; show(); };
        face.onpointerup = face.onpointercancel = () => { if (drag) { drag = null; done(); } };
        face.onkeydown = e => { const d = { ArrowRight: 5, ArrowUp: 60, ArrowLeft: -5, ArrowDown: -60 }[e.key]; if (d) { e.preventDefault(); m = (m + d + 720) % 720; done(); } };
        show();
      }
    },
    photo: {
      html: () => S.f.mended ? '<h2>All four of us</h2><img id="whole" alt="The family at the kitchen table. Dad, Noor, Sami, and Mum holding the star jar. On the wall behind them is the spice rack. Top row: purple, an empty place, yellow. Bottom row: red, white, green."><p class="kid">Mum has the star jar in her hand. So there must be a gap on the wall behind us.</p>' : '<h2>Our photo</h2><div id="board"><div id="frame"></div></div><p id="psay"></p><button id="mend" class="big" hidden>Tape it together</button>',
      on() {
        const pic = document.createElement('canvas'); pic.width = 600; pic.height = 400; Art.on(pic.getContext('2d'), 5); Rooms.photo();
        if (S.f.mended) { const x = pic.getContext('2d'); tears(x); x.globalAlpha = .55; x.fillStyle = '#f0e2b0'; [[180, -5, 44, 410], [380, -5, 44, 410], [-5, 184, 610, 40]].forEach(r => x.fillRect(...r)); $('#whole').src = pic.toDataURL(); G.note('photo'); return; }
        if (G.has('piece')) { S.f.piece = 1; G.take('piece'); }
        const n = S.f.piece ? 6 : 5, board = $('#board'), home = [[30, 60], [690, 30], [700, 250], [60, 420], [500, 440], [300, 460]];
        for (let i = 0; i < n; i++) {
          const p = shape(i), xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs) - 4, y0 = Math.min(...ys) - 4, w = Math.max(...xs) - x0 + 4, h = Math.max(...ys) - y0 + 4;
          const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), path = new Path2D(); p.forEach((q, j) => j ? path.lineTo(...q) : path.moveTo(...q)); path.closePath();
          x.translate(-x0, -y0); x.save(); x.clip(path); x.drawImage(pic, 0, 0); x.strokeStyle = '#f8f0dc'; x.lineWidth = 7; x.stroke(path); x.restore();
          c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', `Photo piece ${i + 1}`); c.style.width = w / 9 + '%';
          const tx = 150 + x0, ty = 10 + y0; let X, Y; const place = () => { c.style.left = X / 9 + '%'; c.style.top = Y / 6.2 + '%'; };
          const fix = () => { X = tx; Y = ty; place(); c.classList.add('ok'); c.tabIndex = -1; };
          if (S.pieces.includes(i)) fix(); else { [X, Y] = home[i]; place(); }
          const snap = () => { fix(); S.pieces.push(i); save(); Sound.fx('paper'); state(); };
          let d = null;
          c.onpointerdown = e => { if (c.classList.contains('ok')) return; d = [e.clientX, e.clientY, X, Y]; c.setPointerCapture(e.pointerId); board.append(c); };
          c.onpointermove = e => { if (!d) return; const k = 900 / board.clientWidth; X = Math.max(-40, Math.min(860, d[2] + (e.clientX - d[0]) * k)); Y = Math.max(-40, Math.min(560, d[3] + (e.clientY - d[1]) * k)); place(); };
          c.onpointerup = c.onpointercancel = () => { if (!d) return; d = null; if (Math.hypot(X - tx, Y - ty) < 48) snap(); };
          c.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && !c.classList.contains('ok')) { e.preventDefault(); snap(); } };
          board.append(c);
        }
        function state() { const k = S.pieces.length; $('#psay').textContent = k === 6 ? G.has('tape') ? 'All of it. Now to hold it together.' : 'All of it. It needs something to hold it together.' : k === 5 && n === 5 ? "One piece missing. It's the part in Mum's hands." : 'Drag the pieces back where they belong.'; $('#mend').hidden = !(k === 6 && G.has('tape')); }
        $('#mend').onclick = () => { S.f.mended = 1; G.take('photo'); G.take('tape'); G.give('mended'); Sound.fx('good'); open('photo'); closeFn = () => say(["There. You can hardly see where I tore it.", "Sorry, Dad."]); };
        state();
      }
    }
  };
  Object.assign(Views, Puzzles({ $, G, shut, open, say, card }));
  // torn edges, shared by neighbouring pieces
  const V = [[[0, 0], [212, 0], [392, 0], [600, 0]], [[0, 196], [190, 212], [410, 190], [600, 206]], [[0, 400], [206, 400], [388, 400], [600, 400]]];
  function edge(a, b) { const flip = a[0] + a[1] * 7 > b[0] + b[1] * 7, p = flip ? b : a, q = flip ? a : b, rim = p[0] === q[0] && (p[0] === 0 || p[0] === 600) || p[1] === q[1] && (p[1] === 0 || p[1] === 400), o = []; for (let i = 0; i < 9; i++) { const t = i / 9, z = i && !rim ? Math.sin(i * 12.9 + p[0] + q[1]) * 8 : 0, dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); o.push([p[0] + dx * t - dy / l * z, p[1] + dy * t + dx / l * z]); } o.push(q); return flip ? o.reverse() : o; }
  function shape(i) { const c = i % 3, r = i / 3 | 0, a = V[r][c], b = V[r][c + 1], d = V[r + 1][c + 1], e = V[r + 1][c]; return [...edge(a, b), ...edge(b, d), ...edge(d, e), ...edge(e, a)]; }
  function tears(x) { x.strokeStyle = 'rgba(248,240,220,.8)'; x.lineWidth = 2.5; for (let i = 0; i < 6; i++) { x.beginPath(); shape(i).forEach((q, j) => j ? x.lineTo(...q) : x.moveTo(...q)); x.stroke(); } }

  /* stirring */
  let sa = 0, sd = null; const pad = $('#stirpad');
  const ang = e => { const b = pad.getBoundingClientRect(); return Math.atan2((e.clientY - b.top - b.height / 2) * 1.7, e.clientX - b.left - b.width / 2); };
  function stirBy(d) { if (S.view !== 'stir' || S.stir >= 1) return; sa += d; const was = S.stir; S.stir = Math.min(1, S.stir + Math.abs(d) / 25); if (Math.floor(was * 9) !== Math.floor(S.stir * 9)) Sound.fx('stir'); if (was < .5 && S.stir >= .5) say([mum("When you're cross with someone, make them soup. It's hard to stay cross with soup.")]); if (S.stir >= 1) { Sound.fx('good'); say([noor('It smells like home!'), mum("Then it's done. Quick, the table. You know where everyone goes.")], () => go('table', T.clue)); } }
  pad.onpointerdown = e => { sd = ang(e); pad.setPointerCapture(e.pointerId); }; pad.onpointermove = e => { if (sd === null) return; const a = ang(e), d = Math.atan2(Math.sin(a - sd), Math.cos(a - sd)); sd = a; stirBy(d); }; pad.onpointerup = pad.onpointercancel = () => sd = null;
  pad.onclick = e => { if (e.detail === 0) stirBy(3); };

  /* the moving layer: rain, steam, torchlight, the pendulum */
  const drops = [...Array(130)].map(() => [Math.random(), Math.random(), .6 + Math.random() * .6]), motes = [...Array(26)].map(() => [Math.random() * W, Math.random() * H, Math.random() * 6]);
  const lx = live.getContext('2d');
  function rainIn(x, y, w, h, t, k) { lx.save(); lx.beginPath(); lx.rect(x, y, w, h); lx.clip(); lx.strokeStyle = 'rgba(200,218,245,.34)'; lx.lineWidth = 1.5; lx.beginPath(); drops.slice(0, k).forEach(d => { const yy = y + ((d[1] + t * .0011 * d[2]) % 1) * (h + 40) - 30, xx = x + ((d[0] - (yy - y) / h * .06 + 1) % 1) * w; lx.moveTo(xx, yy); lx.lineTo(xx - 4 * d[2], yy + 26 * d[2]); }); lx.stroke(); lx.restore(); }
  function steam(x, y, t, a, s = 1) { for (let i = 0; i < 7; i++) { const p = (t * .00016 + i / 7) % 1; Art.glow(x + Math.sin(p * 5 + i * 2) * 26 * s, y - p * 150 * s, (22 + p * 46) * s, '#fff2dc', a * Math.sin(p * Math.PI)); } }
  // the crystal: something very far off that sometimes catches the light, and sometimes slips
  function crystal(x, y, s, t) {
    const slip = !still && t % 11000 < 260 ? Math.sin(t * .09) * 9 : 0, a = .24 + .14 * Math.sin(t * .0007), turn = Math.sin(t * .00013) * .35;
    Art.glow(x, y, s * 2.6, '#a9d4ff', a * .5, 'screen'); lx.save(); lx.translate(x, y); lx.rotate(.12);
    [[-1, turn, .9], [turn, 1, .55]].forEach(f => [[-1.5, 1], [1.5, .7]].forEach((v, i) => { const o = i ? -slip : slip; lx.fillStyle = `rgba(190,224,255,${a * f[2] * v[1] * 1.6})`; lx.beginPath(); lx.moveTo(o, v[0] * s); lx.lineTo(f[0] * s * .8 + o, 0); lx.lineTo(f[1] * s * .8 + o, 0); lx.fill(); })); lx.restore();
  }
  const pane = (x, y, w, h, fn) => { lx.save(); lx.beginPath(); lx.rect(x, y, w, h); lx.clip(); fn(); lx.restore(); };
  let lastF = 0;
  function frame(t) {
    requestAnimationFrame(frame); if (t - lastF < 33 || document.hidden) return; lastF = t; if (still) t = 4000;
    lx.clearRect(0, 0, W, H); Art.on(lx, 5); const v = playing ? S.view : 'title';
    if (v === 'title') { crystal(1500, 120, 26, t); rainIn(0, 0, W, H, t, 130); }
    if (v === 'sami') pane(708, 218, 186, 214, () => { crystal(850, 266, 11, t); lx.fillStyle = 'rgba(255,255,255,.85)'; drops.slice(0, 46).forEach(d => { lx.beginPath(); lx.arc(708 + (d[0] * 186 + Math.sin(t * .0008 + d[2] * 9) * 10 + 186) % 186, 218 + (d[1] * 214 + t * .022 * d[2]) % 214, 1.4 + d[2], 0, 7); lx.fill(); }); });
    if (v === 'living' && !S.f.duet) pane(674, 198, 152, 440, () => drops.slice(0, 5).forEach(d => { const q = (d[1] + t * .00007 * d[2]) % 1; Art.oval(674 + (d[0] * 152 + Math.sin(q * 14) * 22 + 152) % 152, 190 + q * 440, 6, 3.6, '#a8663a', { w: 1 }); }));
    if (v === 'duet') { const a = 1 - (performance.now() - lit[1]) / 480; if (a > 0) Art.glow(308 + lit[0] * 140, 760, 130, '#ffc24a', a); }
    if (v === 'fort') Art.glow(800, 380, 460, '#ffd98a', .05 + .03 * Math.sin(t * .004), 'screen');
    if (v === 'hall' && !S.f.supper) {
      rainIn(90, 184, 242, 518, t, 60); rainIn(398, 228, 76, 288, t, 16); const p = .5 + .5 * Math.sin(t * .0016); Art.glow(200, 430, 460, '#6f9cff', .05 + p * .13, 'screen');
      if (S.f.clock) { const a = Math.sin(t * .00314) * .16, x = 1151 + Math.sin(a) * 140, y = 384 + Math.cos(a) * 140; Art.line([[1151, 384], [x, y]], 4, '#a88748'); Art.oval(x, y, 18, 18, '#b8924c'); }
    }
    if (v === 'kitchen') { if (!S.f.day) rainIn(618, 156, 226, 214, t, 34); const p = (t * .00007) % 1; if (p < .4 && !still && !S.f.supper) { const q = p / .4, x = 560 + q * 1000, y = 250 + Math.sin(q * 3) * 130; Art.glow(x, y, 210, '#dfeaff', .3 * Math.sin(q * Math.PI), 'screen'); } if (S.f.supper) steam(1170, 670, t, .13, .8); }
    if (v === 'cook' || v === 'stir') { steam(800, 490, t, v === 'stir' ? .1 + S.stir * .16 : S.pot2.length * .018, 1.5); }
    if (v === 'stir') { const x = 800 + Math.cos(sa) * 70, y = 512 + Math.sin(sa) * 12; Art.on(lx, 5); Art.at(x, y - 62, 2, () => { Art.poly([[-4, -62], [4, -62], [5, 30], [-5, 30]], '#b98554'); }, Math.cos(sa) * .22); if (S.stir < 1) { lx.strokeStyle = 'rgba(255,248,225,.85)'; lx.lineWidth = 8; lx.lineCap = 'round'; lx.beginPath(); lx.ellipse(800, 512, 156, 52, 0, -1.57, -1.57 + 6.283 * Math.max(.02, S.stir)); lx.stroke(); } }
    if (v === 'table') steam(800, 430, t, .12, 1.2);
    lx.fillStyle = v === 'hall' || v === 'kitchen' ? 'rgba(220,228,255,.22)' : 'rgba(255,244,205,.5)'; if (v !== 'title') motes.forEach(m => { lx.beginPath(); lx.arc(m[0] + Math.sin(t * .0003 + m[2]) * 40, (m[1] + t * .006) % H, 1.6 + m[2] % 1.6, 0, 7); lx.fill(); });
  }

  /* size: on a tall phone the room is bigger than the screen and you slide it sideways */
  function fit(center) {
    const w = wrap.clientWidth, h = wrap.clientHeight, tall = h > w * .8, sh = tall ? Math.min(h, w * (playing && S.view === 'duet' ? .77 : 1.25)) : Math.min(h, w * 9 / 16);
    stage.style.height = sh + 'px'; stage.style.width = sh * 16 / 9 + 'px'; if (center === true) wrap.scrollLeft = playing ? (stage.offsetWidth - w) * (S.view === 'hall' ? .28 : S.view === 'kitchen' && S.f.supper ? 1 : S.view === 'quarrel' ? .52 : .5) : (stage.offsetWidth - w) * .78;
    document.body.classList.toggle('slide', sh * 16 / 9 > w + 4);
  }
  new ResizeObserver(fit).observe(wrap);

  /* menus */
  function screen(n) {
    $('#menu').hidden = n !== 'menu'; $('#end').hidden = n !== 'end'; $('#intro').hidden = n !== 'intro'; document.body.classList.toggle('playing', !n);
    if (n === 'menu') { queue = []; const a = after; if (a) { after = null; } cap.classList.remove('on'); $('#shield').hidden = $('#ask').hidden = true; save(); playing = false; paint('title', true); fade.style.opacity = 0; Sound.scene('title'); Sound.clock(false); const s = read(KEY); $('#cont').hidden = !s; $('#new').className = s ? '' : 'big'; $('#sure').hidden = true; fit(true); if (a) resume = a; }
    if (n === 'end') { const two = S.f.duet; $('#endh').textContent = two ? 'End of part two' : 'End of part one'; $('#endp').textContent = two ? "The garden door isn't locked any more. Outside, in the rain, somebody has lit the candles on a cake." : 'Behind the door, somebody plays one note on the piano, and waits.'; $('#endn').textContent = two ? 'Next: the garden.' : 'Next: the living room.'; Sound.silence(); setTimeout(() => Sound.fx('note'), 900); }
  }
  let resume = null;
  function play(s) { S = s; playing = true; screen(null); enter(); }
  $('#cont').onclick = () => { Sound.start(); const r = resume; resume = null; const s = read(KEY); if (s) black(() => { play({ ...fresh(), ...s }); if (r) setTimeout(r, 500); else recover(); }); };
  // a save made in the middle of a scene change must never be a dead end
  function recover() { if (S.view === 'quarrel') T.quarrel(); else if (S.view === 'fort' || S.f.house && !S.f.fort) T.fortIn(); else if (S.view === 'duet' || S.f.tune && !S.f.duet) { if (S.lesson >= 3) T.after(); else T.lesson(); } else if (S.view === 'cook' && S.pot2.length === 5) { S.stir = 0; go('stir'); } else if (S.view === 'stir' && S.stir >= 1) go('table', T.clue); else if (S.view === 'table' && Object.keys(S.seats).length === 4 && S.seats.n === 'pDad' && S.seats.e === 'pMum' && S.seats.s === 'pSami') wake(); else if (S.f.windkey && !S.f.wound && !G.has('windkey')) G.give('windkey'); else if (S.f.kkey && !S.f.kitchen && !G.has('kitchenkey')) G.give('kitchenkey'); if (S.f.photo && !S.f.mended && !G.has('photo')) G.give('photo'); if (S.f.drawer && !S.f.mended) { if (!S.f.piece && !G.has('piece')) G.give('piece'); if (!G.has('tape')) G.give('tape'); }
    if (S.f.water && !S.f.supper && !G.has('water') && !['cook', 'stir', 'table'].includes(S.view)) { G.take('jug'); G.give('water'); } if (S.f.rex && !S.f.samidoor && !G.has('rex')) G.give('rex'); if (S.f.scribble && !S.f.windkey && !G.has('scribble')) G.give('scribble'); }
  $('#new').onclick = () => { if (read(KEY) && $('#sure').hidden) { $('#sure').hidden = false; $('#yes').focus(); return; } begin(); };
  $('#yes').onclick = begin;
  let introT;
  function begin() {
    Sound.start(); resume = null; Sound.scene('title'); let i = 0; const p = $('#introt'); screen('intro'); p.textContent = '';
    const step = () => { clearTimeout(introT); if (i >= INTRO.length) { $('#intro').onclick = null; return black(() => { play(fresh()); setTimeout(() => say(['The hallway.', "I'll start here. One room at a time."]), 900); }, 500); } p.classList.remove('on'); setTimeout(() => { p.textContent = INTRO[i++]; p.classList.add('on'); }, still ? 0 : 450); introT = setTimeout(step, 5600); };
    $('#intro').onclick = step; step();
  }
  $('#toMenu').onclick = () => screen('menu'); $('#stay').onclick = () => black(() => { play(S); });
  [['music', 'music'], ['sound', 'sound']].forEach(([id, k]) => { const e = $('#' + id); e.value = opt[k]; Sound.setVol(k, +e.value); e.oninput = () => { opt[k] = +e.value; Sound.start(); Sound.setVol(k, opt[k]); store(OPT, opt); }; });
  $('#cues').checked = opt.cues; $('#cues').onchange = e => { opt.cues = e.target.checked; store(OPT, opt); };
  $('#bigt').checked = opt.big; document.body.classList.toggle('large', opt.big); $('#bigt').onchange = e => { opt.big = e.target.checked; document.body.classList.toggle('large', opt.big); store(OPT, opt); };

  window.__ghost = { G, play, fresh, nextLine, T };
  const boot = d => { screen('menu'); requestAnimationFrame(frame); if (d && d.playing && read(KEY)) { play({ ...fresh(), ...read(KEY) }); recover(); }
    else playIntro(null, () => { Sound.start(); Sound.scene('title'); }, { prompt: 'Tap or press any key', volume: opt.sound }); /* the studio intro opens every Azwa game */ $('#load').remove(); };
  window.claude?.hot?.snapshot?.(() => ({ playing }));
  const font = Promise.race([document.fonts.load('40px "Nanum Pen Script"', 'window').catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  font.then(() => { const h = window.claude?.hot; h?.ready ? h.ready(boot) : boot(h?.data ?? {}); });
}
