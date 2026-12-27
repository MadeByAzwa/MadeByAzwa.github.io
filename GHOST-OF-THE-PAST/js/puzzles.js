/* The close-up puzzles. Each one is { html, on }: html() draws it, on() wires it up.
   $, G and the helpers come from game.js. */
const CARS = [[2, 0, 2, 1], [1, 3, 3, 0], [0, 1, 2, 1], [0, 5, 2, 0], [3, 1, 2, 0], [4, 3, 2, 1], [2, 2, 2, 0], [0, 4, 3, 0], [2, 5, 2, 0], [4, 2, 2, 0]]; // row, column, length, sideways?
const CARSTART = CARS.map(c => c[3] ? c[1] : c[0]);
const TUNE = [2, 4, 5, 4, 3, 2, 1, 0], NOTE = [60, 62, 64, 65, 67, 69, 71, 72];

const Puzzles = ({ $, G, shut, open, say, card }) => {
  const F = () => G.S.f, img = (w, h, k, fn) => { const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.scale(k, k); Art.on(x, 7); fn(x); return c; };
  // after a while the player may ask Noor to finish a fiddly one
  let easyT; const easy = fn => { clearTimeout(easyT); easyT = setTimeout(() => { const p = $('#easy'); if (p) { p.hidden = false; p.onclick = fn; } }, 90000); };
  const easyB = '<button id="easy" class="soft" hidden>Let Noor work it out</button>';
  const swapper = (sel, get, set, done) => { let a = null; card.querySelector(sel).onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; const i = +b.dataset.s; if (a === null) { a = i; b.classList.add('held'); Sound.fx('look'); return; } const arr = get().slice(); [arr[a], arr[i]] = [arr[i], arr[a]]; a = null; set(arr); Sound.fx('plate'); done(); }; };
  const WHO = { S: ['Sami', '#6d9a55'], N: ['Noor', '#c98a1c'], M: ['Mum', '#b5534b'], D: ['Dad', '#3f6a96'] };

  return {
    scribble: { html: () => '<h2>On a peppermint wrapper</h2><p class="kid big">Winding key is in the table drawer, where S. can’t lose it.<br>Smallest first, up to me!<br>This year’s, not last year’s.</p>', on() { G.note('scribble'); } },
    chart: {
      html: () => { const M = [['S', 101, 2024], ['S', 108, 2025], ['S', 115, 2026], ['N', 149, 2024], ['N', 160, 2025], ['N', 168, 2026], ['M', 165, 2024], ['D', 181, 2024]], y = c => 392 - (c - 95) * 4.2; return `<h2>On the door frame</h2><svg class="chart" viewBox="0 0 440 410" role="img" aria-label="Height marks. Sami: 101 in 2024, 108 in 2025, 115 in 2026. Noor: 149 in 2024, 160 in 2025, 168 in 2026. Mum: 165. Dad: 181."><rect x="190" y="4" width="60" height="402" fill="#c9ad84" stroke="#221f2d" stroke-width="3"/>${M.map(m => { const left = m[0] === 'M' || m[0] === 'D', c = WHO[m[0]][1]; return `<path d="M190 ${y(m[1])}H250" stroke="${c}" stroke-width="6"/><text x="${left ? 178 : 262}" y="${y(m[1]) + 8}" text-anchor="${left ? 'end' : 'start'}" fill="${c}">${WHO[m[0]][0]}${left ? '' : ' ' + m[2]}</text>`; }).join('')}</svg><p>Dad and Mum only needed doing once.</p>`; },
      on() { G.note('chart'); }
    },
    lock: {
      html: () => `<h2>The table drawer</h2><p>Four wooden letters that turn. Dad made it.</p><div class="dials">${G.S.dials.map((d, i) => `<button id="dial-${i}" data-d="${i}" style="background:${WHO[d][1]}" aria-label="Letter ${i + 1}: ${d}">${d}</button>`).join('')}</div><p id="locksay">Tap a letter to turn it.</p>`,
      on() { card.querySelector('.dials').onclick = e => { const b = e.target.closest('button'); if (!b || F().drawer1) return; const i = +b.dataset.d, o = 'SNMD'; G.S.dials[i] = o[(o.indexOf(G.S.dials[i]) + 1) % 4]; const d = G.S.dials[i]; b.textContent = d; b.style.background = WHO[d][1]; b.setAttribute('aria-label', `Letter ${i + 1}: ${d}`); Sound.fx('look');
          if (G.S.dials.join('') === 'SMND') { F().drawer1 = F().windkey = 1; Sound.fx('unlock'); setTimeout(() => { shut(); G.take('scribble'); G.give('windkey'); say(["Sami, Mum, me, Dad. It clicks.", "I'd forgotten I was taller than Mum. It only happened this summer. She pretended to be furious."]); }, 450); } }; }
    },
    jugs: {
      html: () => `<h2>Four cups</h2><p>The big jug holds 5 cups. The little one holds 3. There are no marks on either.</p><div class="jugs">${[['Big jug', 5], ['Little jug', 3]].map((j, i) => `<div><svg viewBox="0 0 120 150" class="${i ? 'little' : ''}"><path d="M92 40q26 6 20 44q-4 16-26 18" fill="none" stroke="#4d6c80" stroke-width="9"/><path d="M18 14H98L92 40L100 100L90 142H26L16 100L24 40Z" fill="#c4d8de" stroke="#221f2d" stroke-width="4" stroke-linejoin="round"/><clipPath id="jc${i}"><path d="M20 16H96L90 40L98 100L88 140H28L18 100L26 40Z"/></clipPath><rect id="jw${i}" x="0" width="120" height="150" fill="#5f9dc0" clip-path="url(#jc${i})"/></svg><b id="jn${i}"></b><button id="fill${i}" data-a="f${i}">Fill</button><button id="pour${i}" data-a="p${i}">Pour ${i ? '←' : '→'}</button><button id="tip${i}" data-a="e${i}">Empty</button></div>`).join('')}</div><p id="jugsay" class="kid">Four cups. One for each of us.</p>${easyB}`,
      on() {
        const w = G.S.jugs, cap = [5, 3], show = () => w.forEach((v, i) => { $('#jw' + i).setAttribute('y', 142 - v / cap[i] * 118); $('#jn' + i).textContent = `${v} ${v === 1 ? 'cup' : 'cups'}`; });
        const win = () => { Sound.fx('good'); $('#jugsay').textContent = 'Four, exactly.'; F().water = 1; setTimeout(() => { shut(); G.take('jug'); G.give('water'); say(['Four cups. One for each of us.', "I hold my hand under the tap for a while. I can't tell if it's hot or cold."]); }, 800); };
        card.querySelector('.jugs').onclick = e => { const a = e.target.dataset.a; if (!a || F().water) return; const i = +a[1], o = 1 - i; if (a[0] === 'f') { w[i] = cap[i]; Sound.fx('water'); } else if (a[0] === 'e') { w[i] = 0; Sound.fx('plop'); } else { const n = Math.min(w[i], cap[o] - w[o]); w[i] -= n; w[o] += n; Sound.fx('water'); } show(); if (w[0] === 4) win(); };
        easy(() => { w[0] = 4; w[1] = 3; show(); win(); }); show();
      }
    },
    rack: {
      html: () => `<h2>Mum's rack</h2><p>Mum's jars always stood in the same places. They've been muddled, and one place is empty.</p><div class="jars">${G.S.rack.map((k, i) => `<button data-s="${i}" id="jar-${i}">${k < 0 ? '<i></i>Empty' : `<img src="${img(100, 110, 1.6, x => { x.translate(50, 52); Items._jar(LIDS[k][1], LIDS[k][2])(); }).toDataURL()}" alt="">${LIDS[k][0]}`}</button>`).join('')}</div><p id="jarsay">Tap one place, then another, to swap them.</p>${easyB}`,
      on() {
        const done = () => { G.draw(); if (G.S.rack.join() !== LIDS.TARGET.join()) return open('rack'); F().rack = 1; Sound.fx('unlock'); shut(); G.set(); say(['Something clicks behind the empty place.', "A little door in the back of the rack. And there it is: blue lid, white star.", 'She hid it from all of us.']); };
        swapper('.jars', () => G.S.rack, a => G.S.rack = a, done); easy(() => { G.S.rack = LIDS.TARGET.slice(); done(); });
      }
    },
    films: {
      html: () => `<h2>Dad's films</h2><p>He drew one picture right across all six boxes. Somebody has put them back anyhow.</p><div class="spines" id="spines"></div><p>Tap two boxes to swap them.</p>${easyB}`,
      on() {
        const pic = img(600, 300, 1.5, () => Rooms.spines()), box = $('#spines');
        const show = () => { box.innerHTML = ''; G.S.films.forEach((k, i) => { const b = document.createElement('button'); b.dataset.s = i; b.id = 'film-' + i; b.setAttribute('aria-label', `Box ${i + 1}, picture part ${k + 1}`); const c = document.createElement('canvas'); c.width = 150; c.height = 450; c.getContext('2d').drawImage(pic, k * 150, 0, 150, 450, 0, 0, 150, 450); b.append(c); box.append(b); }); };
        const done = () => { show(); if (G.S.films.join() !== '0,1,2,3,4,5') return; F().films = 1; Sound.fx('unlock'); box.style.pointerEvents = 'none'; setTimeout(() => { shut(); G.set(); say(['The cupboard next to it pops open. Of course it does.', "Dad couldn't make a shelf without putting a trick in it."]); }, 1100); };
        show(); swapper('#spines', () => G.S.films, a => G.S.films = a, done); easy(() => { G.S.films = [0, 1, 2, 3, 4, 5]; done(); });
      }
    },
    sheet: { html: () => `<h2>My recital piece</h2><p class="kid big">E &nbsp; G &nbsp; A &nbsp; G &nbsp; …</p><p>The page is torn across after the fourth note. In the margin, in Dad's writing: “Four more, all white keys. Middle C has the scratch.”</p>`, on() { G.note('sheet'); } },
    page: { html: () => `<h2>Sami's page</h2><img class="wide" alt="A caterpillar drawn on music paper. Its body has four stickers: a green square, a yellow star, an orange triangle and a red ring." src="${img(600, 300, 1.4, () => Rooms.pageArt()).toDataURL()}"><p>It's drawn on the back of my music. He's covered up the notes, and stuck his own on top.</p>`, on() { G.note('page'); } },
    piano: {
      html: () => `<h2>The piano</h2><p class="kid">${F().page ? 'E G A G, and then a caterpillar.' : 'E &nbsp;G &nbsp;A &nbsp;G &nbsp;… and the rest is torn off.'}</p>${F().page ? `<img class="wide low" alt="Sami's caterpillar: green square, yellow star, orange triangle, red ring" src="${img(600, 300, 1.2, () => Rooms.pageArt()).toDataURL()}">` : ''}<div id="keys">${NOTE.map((_, i) => `<button data-k="${i}" id="key-${i}" aria-label="Key ${i + 1}, ${['scratched, red ring', 'orange triangle', 'yellow star', 'green square', 'blue moon', 'purple heart', 'pink cross', 'grey dot'][i]}"><img alt="" src="${img(40, 40, 2, () => Rooms.sticker(i, 20, 20, 13)).toDataURL()}"></button>`).join('')}</div><p id="psay2">Dad put the stickers on for Sami. The left-hand key has a long scratch in it.</p><div class="row"><button class="soft" id="lidb">${F().lid ? 'Look under the lid' : 'Lift the lid'}</button><button class="soft" id="sheetb">Look at the music</button></div>`,
      on() {
        G.note('sheet'); let last = [], over = false; const tell = t => $('#psay2').textContent = t;
        $('#keys').onclick = e => {
          const b = e.target.closest('button'); if (!b || over) return; const k = +b.dataset.k;
          if (k === 5 && !F().rex) { Sound.fx('thunk'); tell('That one only goes thunk. Something is stuck in there.'); return; }
          Sound.key(NOTE[k]); last.push(k); last = last.slice(-8);
          if (last.slice(-4).join() === '2,4,5,4' && !F().page) tell("That's how it starts. But I can't remember how it ends, and the rest of the page is gone.");
          else if (last.slice(-4).join() === '2,4,5,4') tell("That's the start. Now the caterpillar.");
          if (last.join() === TUNE.join() && F().page) { over = true; tell('That\'s it. That\'s all of it.'); F().tune = 1; setTimeout(() => { shut(); G.take('page'); G.lesson(); }, 1500); }
        };
        $('#lidb').onclick = () => { F().lid = 1; if (!F().rex) { F().rex = 1; shut(); G.give('rex'); say(["There's a dinosaur in the piano.", "It's Rex, lying across the hammers. Sami looked for him for a week.", 'He said Rex guards his bedroom door, and nobody gets in without him.']); } else tell('Hammers, strings and dust. No more dinosaurs.'); };
        $('#sheetb').onclick = () => open('sheet');
      }
    },
    phone: {
      html: () => `<h2>My phone</h2><div class="phone"><p class="miss">31 missed calls</p>${[['Maya', 'are you up'], ['Maya', "there's police on your road. tell me you're not home"], ['Maya', 'noor please'], ['Maya', 'i still text you. is that weird'], ['Maya', 'they played your piece in assembly. i went out before the end']].map(m => `<p><b>${m[0]}</b>${m[1]}</p>`).join('')}<button id="thumb">Press to unlock</button></div>`,
      on() { let n = 0; $('#thumb').onclick = () => { Sound.fx('no'); $('#thumb').textContent = ['Not recognised', 'Try again', 'Not recognised'][n++ % 3]; if (n === 3) { shut(); say(["It doesn't know my thumb. My hands are always cold.", "She thinks I've gone away. I should ring her.", 'I will. Later.']); } }; }
    },
    cars: {
      html: () => `<h2>Sami's traffic jam</h2><p>Get the red fire engine out of the gap on the right. Cars only roll forwards and backwards.</p><div id="park"></div><div class="row"><button class="soft" id="reset">Put them all back</button>${easyB}</div>`,
      on() {
        const park = $('#park'), S = G.S, col = ['#c2503f', '#4c77b8', '#e3c64a', '#8a5b9e', '#dd8a3c', '#5f9a55', '#d98aa0', '#76858a', '#c98a54', '#6fa0a8'];
        const grid = me => { const g = {}; CARS.forEach((c, i) => { if (i !== me) for (let k = 0; k < c[2]; k++) g[c[3] ? [c[0], S.cars[i] + k] : [S.cars[i] + k, c[1]]] = 1; }); return g; };
        const range = i => { const c = CARS[i], g = grid(i), free = v => !g[c[3] ? [c[0], v] : [v, c[1]]]; let a = S.cars[i], b = a; while (a > 0 && free(a - 1)) a--; while (b + c[2] < 6 && free(b + c[2])) b++; return [a, b]; };
        const win = () => { F().garage = 1; Sound.fx('good'); park.style.pointerEvents = 'none'; $('#car-0').style.left = '110%'; setTimeout(() => { shut(); G.set(); say(['Nee-naw, nee-naw, all the way across the floor and into the garage.', 'The door springs up. There\'s something folded inside.']); }, 1000); };
        park.innerHTML = CARS.map((c, i) => `<button id="car-${i}" aria-label="${i ? 'Car ' + i : 'Fire engine'}, use the arrow keys"></button>`).join('');
        [...park.children].forEach((b, i) => {
          const c = CARS[i], W = c[3] ? c[2] : 1, H = c[3] ? 1 : c[2]; b.style.width = W / 6 * 100 + '%'; b.style.height = H / 6 * 100 + '%';
          b.append(img(W * 80, H * 80, 1.5, x => { if (!c[3]) { x.translate(80, 0); x.rotate(Math.PI / 2); } const L = c[2] * 80; [[16, 8], [L - 34, 8], [16, 64], [L - 34, 64]].forEach(p => Art.box(p[0], p[1], 20, 9, '#2c2838', { w: 1 })); Art.blob([[8, 20], [20, 12], [L - 20, 12], [L - 7, 22], [L - 7, 58], [L - 20, 68], [20, 68], [8, 60]], col[i]); Art.box(L - 48, 20, 18, 40, '#c9d8e4', { w: 1.8 }); Art.box(22, 22, 10, 36, '#c9d8e4', { w: 1.6 }); if (!i) { Art.box(44, 32, L - 104, 16, '#f4eedd', { w: 1.8 }); Art.oval(L - 58, 40, 7, 7, '#6fb0e8', { w: 1.6 }); } }));
          const place = v => { b.style[c[3] ? 'left' : 'top'] = v / 6 * 100 + '%'; b.style[c[3] ? 'top' : 'left'] = c[c[3] ? 0 : 1] / 6 * 100 + '%'; }; b.place = place; place(S.cars[i]);
          const drop = v => { if (v !== S.cars[i]) Sound.fx('look'); S.cars[i] = v; place(v); G.save(); if (!i && v === 4) win(); };
          let d = null; b.onpointerdown = e => { d = [c[3] ? e.clientX : e.clientY, range(i), S.cars[i]]; b.setPointerCapture(e.pointerId); };
          b.onpointermove = e => { if (!d) return; d[2] = Math.max(d[1][0], Math.min(d[1][1], S.cars[i] + ((c[3] ? e.clientX : e.clientY) - d[0]) / (park.clientWidth / 6))); place(d[2]); };
          b.onpointerup = b.onpointercancel = () => { if (d) { const v = Math.round(d[2]); d = null; drop(v); } };
          b.onkeydown = e => { const k = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!k) return; e.preventDefault(); const r = range(i), v = S.cars[i] + k; if (v >= r[0] && v <= r[1]) drop(v); };
        });
        $('#reset').onclick = () => { S.cars = CARSTART.slice(); [...park.children].forEach((b, i) => b.place(S.cars[i])); G.save(); }; easy(win);
      }
    },
    stars: {
      html: () => `<h2>Glow stars</h2><p>A picture in eight lines. Sami's rule: never lift your finger, never use the same line twice.</p><svg id="sky" viewBox="0 0 320 330"><rect width="320" height="330" rx="14" fill="#1c2440"/><g id="lines"></g>${[[70, 290], [250, 290], [70, 150], [250, 150], [160, 45]].map((p, i) => `<g data-n="${i}" id="star-${i}" tabindex="0" role="button" aria-label="${['Bottom left', 'Bottom right', 'Middle left', 'Middle right', 'Top'][i]} star" transform="translate(${p})"><circle r="34" fill="transparent"/><path d="M0-17L5-6L17-5L8 4L11 16L0 10L-11 16L-8 4L-17-5L-5-6Z"/></g>`).join('')}</svg><p id="starsay">Tap a star to start. The faint lines are where he rubbed it out.</p><div class="row"><button class="soft" id="again">Start again</button>${easyB}</div>`,
      on() {
        const P = [[70, 290], [250, 290], [70, 150], [250, 150], [160, 45]], E = ['01', '02', '13', '23', '03', '12', '24', '34'], sky = $('#sky'); let path = [], used = new Set(), over = false;
        const key = (a, b) => a < b ? '' + a + b : '' + b + a;
        const show = () => { $('#lines').innerHTML = E.map(e => `<path d="M${P[e[0]]}L${P[e[1]]}" class="${used.has(e) ? 'on' : ''}"/>`).join(''); sky.querySelectorAll('[data-n]').forEach(g => g.classList.toggle('at', +g.dataset.n === path.at(-1))); };
        const win = () => { over = true; F().house = 1; Sound.fx('good'); $('#starsay').textContent = "It's a house."; setTimeout(() => { shut(); G.set(); say(["It's a house. Our house.", 'All the stars come on at once.', 'He used to say it only worked if we were both looking.'], G.fort); }, 1300); };
        const hit = n => { if (over) return; if (!path.length) { path = [n]; Sound.key(72 + n * 2); show(); return; } const e = key(path.at(-1), n); if (!E.includes(e) || used.has(e)) { if (n !== path.at(-1)) Sound.fx('no'); return; } used.add(e); path.push(n); Sound.key(72 + n * 2); show(); if (used.size === 8) return win(); if (!E.some(x => !used.has(x) && x.includes(n))) $('#starsay').textContent = `Stuck, with ${8 - used.size} to go. Where you start matters.`; };
        const reset = () => { path = []; used = new Set(); $('#starsay').textContent = 'Tap a star to start.'; show(); };
        sky.onclick = e => { const g = e.target.closest('[data-n]'); if (g) hit(+g.dataset.n); }; sky.onkeydown = e => { const g = e.target.closest('[data-n]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); hit(+g.dataset.n); } };
        $('#again').onclick = reset; easy(() => { reset(); [0, 1, 3, 0, 2, 4, 3, 2, 1].forEach((n, i) => setTimeout(() => hit(n), i * 260)); }); show();
      }
    },
    book: {
      html: () => { const N = { rules: 'House rules', scribble: 'The peppermint wrapper', chart: 'Heights on the door frame', recipe: "Mum's soup", photo: 'Our photo', sheet: 'My recital piece', page: "Sami's caterpillar" }, have = G.S.notes.filter(k => N[k] && (k !== 'photo' || F().mended)); return `<h2>Notebook</h2>${have.length ? `<div class="notes">${have.map(k => `<button data-n="${k}" id="note-${k}">${N[k]}</button>`).join('')}</div>` : "<p>Empty. I'll write things down as I find them.</p>"}`; },
      on() { card.onclick = e => { const b = e.target.closest('[data-n]'); if (b && card.className === 'book') { card.onclick = null; open(b.dataset.n); } }; }
    }
  };
};
