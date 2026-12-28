/* =========================================================
   AzwAI — brain
   A small neural network (made by tools/azwai/train.mjs) that
   works out what a question is about, then picks the answer
   from js/azwai-knowledge.js. Runs fully in the browser.
   ========================================================= */
(function (root) {
  'use strict';
  const D = 2048; // input size: every word and word-piece is hashed into one of these

  /* ---------- reading ---------- */
  function norm(s) {
    return String(s).toLowerCase().normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640\u0300-\u036f]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[’'`]/g, '').replace(/[^a-z0-9\u0621-\u064a]+/g, ' ').trim();
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) % D; }
  function features(text) {
    const w = norm(text).split(' ').filter(Boolean), f = new Map(), add = (k, v) => { const i = hash(k); f.set(i, (f.get(i) || 0) + v); };
    w.forEach((x, i) => { add('w' + x, 1.4); if (i) add('b' + w[i - 1] + '_' + x, 1); const q = '<' + x + '>'; for (let k = 0; k + 3 <= q.length; k++) add('c' + q.slice(k, k + 3), .35); });
    let n = 0; for (const v of f.values()) n += v * v; n = Math.sqrt(n) || 1; return [...f].map(([i, v]) => [i, v / n]);
  }

  /* ---------- spotting a game's name, typos included ---------- */
  function dist(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; } return p[b.length]; }
  function findGame(text, K) {
    const t = norm(text), w = t.split(' ');
    for (const id in K.names) for (const n0 of K.names[id]) {
      const n = norm(n0), L = n.split(' ').length;
      for (let i = 0; i + L <= w.length; i++) {
        const s = w.slice(i, i + L).join(' '), bare = s.replace(/^(ال|ل|ب|و|ف)(?=.{4})/, ''), slack = n.length >= 11 ? 2 : n.length >= 6 ? 1 : 0;
        if (s === n || bare === n || (slack && s[0] === n[0] && dist(s, n) <= slack)) return { id, text: (w.slice(0, i).join(' ') + ' gamex ' + w.slice(i + L).join(' ')).trim() };
      }
    }
    return { id: null, text: t };
  }

  /* ---------- the network ---------- */
  let net = null;
  function load(M) {
    const un = (b64) => { const s = atob(b64), a = new Int8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
    net = { H: M.hidden, labels: M.labels, A: un(M.A), a: M.sa, b: M.b, B: un(M.B), s: M.sb, c: M.c };
  }
  function classify(text) {
    const { H, labels, A, a, b, B, s, c } = net, f = features(text), h = new Float32Array(H), N = labels.length;
    for (let j = 0; j < H; j++) h[j] = b[j]; for (const [i, v] of f) for (let j = 0; j < H; j++) h[j] += A[i * H + j] * a * v;
    for (let j = 0; j < H; j++) if (h[j] < 0) h[j] = 0;
    const o = new Float32Array(N); let m = -1e9; for (let k = 0; k < N; k++) { let q = c[k]; for (let j = 0; j < H; j++) q += B[j * N + k] * s * h[j]; o[k] = q; if (q > m) m = q; }
    let z = 0; for (let k = 0; k < N; k++) { o[k] = Math.exp(o[k] - m); z += o[k]; } return labels.map((l, k) => [l, o[k] / z]).sort((x, y) => y[1] - x[1]);
  }

  /* ---------- answering ---------- */
  const PER_GAME = ['what', 'story', 'release', 'price', 'platform', 'controls', 'players', 'features', 'language', 'blood', 'offline', 'play', 'trailer'];
  const OF_HALABA = ['howlong', 'halabaname', 'moves', 'bosses', 'reema', 'voices'], OF_FYRD = ['fyrdname', 'fyrdidea', 'fyrdyear'];
  // never left to a guess: someone who may be hurting gets the kind answer
  const HURT = /\b(kill|hurt|harm|cut|end) (my ?self|my life|it all)\b|\bsuicid|\bwant(ed)? to die\b|\bwanna die\b|\bself ?harm|\bbetter off dead\b|انتحر|الانتحار|(اريد|ابغي|ابي|ودي) ان? ?ا?موت|اقتل نفسي|اذي نفسي|اؤذي نفسي/;
  /* ---------- lore and tips (js/azwai-lore.js) ---------- */
  const TIPS = /\b(tips?|advice|hints?|tricks|im stuck|i am stuck|stuck (in|on|at)|get better|help me (win|play|with|beat|in))\b|نصيح|نصايح|نصائح|تلميح|عالق|علقت/, LORE = /\b(lore|back ?story|legends?|tell me more|more about the world|secrets? (of|in) gamex|the world of)\b|لور|اساطير|خلفيه القصه|المزيد عن/, SPOIL = /\b(ending|spoilers?|spoil|plot twist|the twist|how does (gamex|it) end|betray\w*|who dies|what happens (at|in) the end)\b|نهايه|حرق القصه/;
  const HIDDEN = /\bathars?\b|\bal athar\b|الاثر\b|الاثار/, SIGNS = /\b(cipher|diamond|infinity|secret (language|writing|alphabet|code|symbols?)|(strange|weird|carved) (writing|symbols?|letters|carvings?)|carvings?|(crystal|thing|shape|light|glow\w*) (in|on) the sky)\b|لغه سريه|رموز|نقوش|في السماء/;
  const stem = (w) => /[\u0621-\u064a]/.test(w) ? w.replace(/^(وال|بال|ال|لل)(?=.{3})/, '') : w.length > 4 ? w.replace(/(ies|es|s)$/, '') : w;
  // everyday words: they only count when we know which game you mean
  const PLAIN = new Set(('real history light lamp water order command king money coin rich block engine place race dinosaur brother mum dad mother father wind storm horse boat ship sea sail map lost draw friend bread crew island clock letter star clean health heal food village soldier farmer battle loud safe weapon sword armor armour mail boot share gold loot wave dig pistol duel quiet noise hear heard voice memory learn build building roof seed fox pet place notes light treasure chest land banner score rank swing cut stab shield parry orders charge radio detective impossible difficulty heart pulse guardian altar follow remember farther survive prison jail thief gift rock blind eye cure healer shop wish merchant tired tide water cup drawer dial recipe soup spice ' +
    'ملك ملوك بحر سفينه قارب حصان خيل ضوء ماء اخ ام اب امي ابي صديق خبز ذهب مال فلوس درع سيف سلاح جزيره جزر خريطه كنز بناء بيت قريه تاريخ معركه نجوم ساعه حروف نفس تعب ارض راضي ريح عاصفه موج امواج اوامر بصمات تنظيف هدوء ضجيج صوت اصوات مرآه درج رسم ارسم سباق صعوبه علاج عيون نقاط سجن سرق طاقم خلفي وحش وصفه').split(' ').map((w) => stem(norm(w))));
  // questions the network already answers well by itself
  const NOT_LORE = ['players', 'price', 'platform', 'release', 'offline', 'language', 'trailer', 'play', 'bosses', 'moves', 'voices', 'engine', 'intro', 'print', 'azwa3d', 'arabic', 'who', 'studio', 'oldslogan', 'feedback', 'azwa', 'howlong', 'firstgame', 'firstproject', 'maingame', 'howmany', 'name', 'idea', 'fyrdyear', 'withai', 'privacy', 'contact', 'founder', 'colours', 'news', 'coming', 'azwaos', 'sad'];
  let shelf = null, last = null;
  function facts() { const F = root.AZWAI_LORE || []; if (last !== F) { last = F; const df = {}; shelf = F.map((f) => { const keys = f[2].split(',').map((k) => norm(k).split(' ').map(stem)); new Set(keys.flat()).forEach((w) => { df[w] = (df[w] || 0) + 1; }); return { g: f[0], kind: f[1], keys, a: { en: f[3], ar: f[4] } }; }); shelf.df = df; } return shelf; }
  // the fact a question points to. A keyword of several words has to be there whole
  function findFact(text, game) {
    const W = norm(text).split(' ').filter((w) => w !== 'gamex').map(stem), same = (a, b) => a === b || (a.length > 6 && b.length > 6 && a[0] === b[0] && dist(a, b) === 1); let best = null, top = 0;
    for (const f of facts()) { if (game && f.g !== game) continue; let s = 0; for (const k of f.keys) { let hit = false; for (let i = 0; i + k.length <= W.length && !hit; i++) hit = k.every((w, j) => same(w, W[i + j])); if (hit && (game || k.length > 1 || !PLAIN.has(k[0]))) s += k.reduce((n, w) => n + 1 + 1 / (shelf.df[w] || 1), 0) * (k.length > 1 ? 1.3 : 1); } if (s > top) { top = s; best = f; } } return best;
  }
  class Mind {
    constructor(K) { this.K = K; this.game = null; this.told = new Set(); }
    // the next tip or piece of lore you haven't heard yet
    next(kind, id, L, say) {
      // asked for a game's lore: its story first, then the details
      if (kind === 'lore' && id && !this.told.has(id)) { this.told.add(id); this.game = id; return say(this.K.games[id].story, { chips: ['More lore', 'Give me a tip'], fact: true }); }
      const all = facts().filter((f) => f.kind === kind && (!id || f.g === id)); let left = all.filter((f) => !this.told.has(f)); if (!all.length) return say({ en: 'I don\'t have any ' + (kind === 'tip' ? 'tips' : 'lore') + ' for ' + this.K.games[id].name + ' yet.', ar: 'ليس لدي ' + (kind === 'tip' ? 'نصائح' : 'قصص') + ' عن ' + this.K.games[id].name + ' بعد.' });
      if (!left.length) { all.forEach((f) => this.told.delete(f)); left = all; } return this.tell(left[Math.floor(Math.random() * left.length)], L, say, !id);
    }
    tell(f, L, say, named) { this.told.add(f); this.game = f.g; const n = this.K.games[f.g].name + ': '; return say({ en: (named ? n : '') + f.a.en, ar: (named ? n : '') + f.a.ar }, { chips: f.kind === 'tip' ? ['Another tip', 'Tell me some lore'] : ['More lore', 'Give me a tip'], fact: true }); }
    ask(text, live) {
      const K = this.K, ar = /[\u0621-\u064a]/.test(text), L = ar ? 'ar' : 'en', A = K.answers, say = (a, more) => Object.assign({ lang: L, text: a[L], links: a.links || [], chips: a.chips || [] }, more);
      if (HURT.test(norm(text))) return say(A.sad, { plain: true });
      const g0 = findGame(text, K), t = g0.text;
      if (HIDDEN.test(norm(text))) return say(A.unknown, { unknown: true }); if (SIGNS.test(t) && (g0.id || this.game) !== 'terrune') return say(A.secrets);
      if (root.AZWAI_LORE) {
        if (SPOIL.test(t)) return say(A.spoilers); const [[q0, qp]] = classify(t), clear = qp > .6 && NOT_LORE.includes(q0);
        const kind = TIPS.test(t) ? 'tip' : LORE.test(t) ? 'lore' : '';
        if (!clear || kind) { const f = g0.id ? findFact(t, g0.id) : (this.game && q0 !== 'other' && findFact(text, this.game)) || findFact(text) || (this.game && findFact(text, this.game)); if (f) return this.tell(f, L, say, !g0.id && f.g !== this.game); }
        if (kind) return this.next(kind, g0.id || this.game, L, say);
      }
      const g = g0; let [[top, p], [second]] = classify(g.text); if (top === 'other' || p < (g.id ? .42 : .55)) top = g.id && g.text.split(' ').length < 4 ? 'what' : g.id && p >= .25 && PER_GAME.includes(top) ? top : 'unknown';
      if (top === 'azwa' && g.id) top = 'what'; if (g.id) this.game = g.id; this.last = { top, p, second, game: g.id };
      // questions with one fixed game in them
      if (top === 'howlong' && this.game && this.game !== 'halaba' && (g.id || this.game)) { const G = K.games[this.game]; return say({ en: 'I don\'t have that for ' + G.name + '. HALABA took only one day.', ar: 'ليس لدي هذه المعلومة عن ' + G.name + '. أما HALABA فاستغرقت يومًا واحدًا فقط.' }); }
      if (top === 'name') { top = this.game === 'fyrd' ? 'fyrdname' : this.game === 'halaba' ? 'halabaname' : 'unknown'; }
      if (top === 'idea') top = this.game === 'fyrd' ? 'fyrdidea' : 'founder';
      if ((OF_HALABA.includes(top) && this.game && this.game !== 'halaba' && top !== 'reema') || (OF_FYRD.includes(top) && this.game && this.game !== 'fyrd')) return say(A.unknown);
      if (OF_HALABA.includes(top)) this.game = 'halaba'; if (OF_FYRD.includes(top)) this.game = 'fyrd';
      if (PER_GAME.includes(top)) return this.aboutGame(top, this.game, L, say);
      if (top === 'quiz') return { lang: L, quiz: true };
      if (top === 'recommend') return { lang: L, recommend: true };
      if (top === 'news' || top === 'colours') return { lang: L, live: top };
      return say(A[top] || A.unknown, { unknown: top === 'unknown' });
    }
    aboutGame(what, id, L, say) {
      const K = this.K; if (!id) {
        if (what === 'play') return say({ en: 'You can play seven games right now, free, in your browser: HALABA, Fyrd, Terrune, Blackleg, Behind You, Ghost of the Past and Down the Drain.', ar: 'يمكنك لعب سبع ألعاب الآن مجانًا من متصفحك: HALABA و Fyrd و Terrune و Blackleg و Behind You و Ghost of the Past و Down the Drain.' }, { links: [['All games', 'studio.html']] });
        if (what === 'price') return say({ en: 'Every game you can play on the site is free.', ar: 'كل الألعاب المتاحة في الموقع مجانية.' }, { links: [['Play HALABA', 'HALABA/'], ['Play Fyrd', 'FYRD/']] });
        return say({ en: 'Which game do you mean?', ar: 'أي لعبة تقصد؟' }, { chips: ['HALABA', 'Fyrd', 'Terrune', 'Sorrow Tomorrow'], ask: what });
      }
      const G = K.games[id];
      if (G.soon && !G.what) return say({ en: G.name + ' is ' + G.soon.en + ' that Azwa Studios is making right now. There\'s nothing more to share yet.', ar: G.name + ' هي ' + G.soon.ar + ' يصنعها Azwa Studios الآن. ولا يوجد المزيد لمشاركته بعد.' }, { links: [['Visit the Studio', 'studio.html']] });
      const links = []; if (['what', 'play', 'price', 'release', 'platform', 'offline'].includes(what) && G.play) links.push(['Play ' + G.name, G.play]); if (['offline', 'platform', 'play'].includes(what) && G.file) links.push(['Download ' + G.name, G.file]);
      if (what === 'trailer') return G.trailer ? say({ en: 'Here\'s the ' + G.name + ' trailer.', ar: 'هذا إعلان ' + G.name + '.' }, { links: [['Watch the trailer', G.trailer]] }) : say({ en: G.name + ' doesn\'t have a trailer yet.', ar: 'لا يوجد إعلان للعبة ' + G.name + ' بعد.' }, { links: [[G.name, G.page]] });
      if (what === 'play' && !G.play) return say({ en: 'You can\'t play ' + G.name + ' yet. ' + G.release.en, ar: 'لا يمكنك لعب ' + G.name + ' بعد. ' + G.release.ar }, { links: [[G.name, G.page]] });
      if (what === 'play') return say({ en: G.name + ' is free. Play it in your browser or download it.', ar: G.name + ' مجانية. العبها من المتصفح أو حمّلها.' }, { links });
      if (!G[what]) return say({ en: 'I don\'t know that about ' + G.name + ' yet.', ar: 'لا أعرف هذا عن ' + G.name + ' بعد.' }, { links: [[G.name, G.page]] });
      if (!links.length || what === 'what') links.push([G.name + ' page', G.page]);
      const next = { what: ['What\'s the story?', 'What are the controls?'], controls: ['How many players?'], story: ['What\'s in it?'], release: ['What\'s it about?'] }[what] || [];
      return say(G[what], { links, chips: next });
    }
  }
  root.AzwaBrain = { D, norm, features, findGame, load, classify, Mind };
})(typeof window === 'undefined' ? globalThis : window);
