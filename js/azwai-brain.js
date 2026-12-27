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
  class Mind {
    constructor(K) { this.K = K; this.game = null; }
    ask(text, live) {
      const K = this.K, ar = /[\u0621-\u064a]/.test(text), L = ar ? 'ar' : 'en', A = K.answers, say = (a, more) => Object.assign({ lang: L, text: a[L], links: a.links || [], chips: a.chips || [] }, more);
      if (HURT.test(norm(text))) return say(A.sad, { plain: true });
      const g = findGame(text, K); let [[top, p], [second]] = classify(g.text); if (top === 'other' || p < (g.id ? .42 : .55)) top = g.id && g.text.split(' ').length < 4 ? 'what' : g.id && p >= .25 && PER_GAME.includes(top) ? top : 'unknown';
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
