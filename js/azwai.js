/* =========================================================
   AzwAI — the chat page (azwai.html)
   Everything is shown as plain text, never as HTML.
   ========================================================= */
(function () {
  'use strict';
  const K = window.AZWAI_KNOWLEDGE, $ = (id) => document.getElementById(id), log = $('ai-log'); if (!log || !K) return;
  window.AzwaBrain.load(window.AZWAI_MODEL); const mind = new window.AzwaBrain.Mind(K), face = document.querySelector('.ai-face');
  const lang = () => (window.AZWA_LANG && window.AZWA_LANG.get()) || 'en';

  // buttons in Arabic
  const AR = {
    'Tell me some lore': 'أخبرني عن لور الألعاب', 'More lore': 'المزيد عن القصة', 'Give me a tip': 'أعطني نصيحة', 'Another tip': 'نصيحة أخرى',
    'What should I play?': 'ماذا ألعب؟', 'What is AZWA?': 'ما هي AZWA؟', 'Quiz me': 'اختبرني', 'Any news?': 'ما الجديد؟', 'How do you work?': 'كيف تعمل؟', 'What games are coming?': 'ما الألعاب القادمة؟',
    'What was the first finished game?': 'ما أول لعبة انتهيتم منها؟', 'How long did it take to finish HALABA?': 'كم استغرق إنهاء HALABA؟', 'How many bosses are in HALABA?': 'كم زعيم في HALABA؟', 'What colours are there?': 'ما الألوان المتوفرة؟', 'What can you do?': 'ماذا تستطيع؟',
    'What\'s the story?': 'ما القصة؟', 'What are the controls?': 'ما أزرار التحكم؟', 'How many players?': 'كم لاعب؟', 'What\'s in it?': 'ما المميزات؟', 'What\'s it about?': 'عن ماذا اللعبة؟', 'Another question': 'سؤال آخر', 'Stop': 'توقف',
    'About AZWA': 'عن AZWA', 'Visit the Studio': 'زيارة الاستوديو', 'Send feedback': 'أرسل ملاحظاتك', 'Vote': 'صوّت', 'Request a print': 'اطلب طباعة', 'Projects': 'المشاريع', 'Privacy': 'الخصوصية', 'Watch the trailer': 'شاهد الإعلان', 'All news': 'كل الأخبار', 'See colours': 'شاهد الألوان'
  };
  const tr = (t, l) => l !== 'ar' ? t : AR[t] || t.replace(/^Play (.+)/, 'العب $1').replace(/^Download (.+)/, 'حمّل $1').replace(/^(.+) page$/, 'صفحة $1');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const down = () => window.scrollTo({ top: document.body.scrollHeight, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

  function bubble(who, text, l) { const b = el('div', 'ai-msg ' + who); const t = el('div', '', text); b.dir = l === 'ar' ? 'rtl' : 'auto'; b.lang = l; b.append(t); log.append(b); return b; }
  function links(b, L, l) { if (!L || !L.length) return; const r = el('div', 'ai-links'); L.forEach(([t, h]) => { const a = el('a', '', tr(t, l)); a.href = h; r.append(a); }); b.append(r); }
  function chips(list, l, fn) { const box = $('ai-chips'); box.textContent = ''; box.dir = l === 'ar' ? 'rtl' : 'ltr'; (list || []).forEach((t) => { const c = el('button', 'ai-chip', tr(t, l)); c.type = 'button'; c.lang = l; c.addEventListener('click', () => fn ? fn(t) : send(tr(t, l))); box.append(c); }); }
  let pending = null, busy = false;

  /* ---------- pick a game for me ---------- */
  function recommend(l) {
    const ar = l === 'ar', Q = ar ? ['قتال سريع وفوضوي', 'قصة وقتال بالسيف', 'مع أصدقائي', 'بناء واستكشاف'] : ['Fast and chaotic', 'A story and swordplay', 'Something with friends', 'Building and exploring'];
    bubble('bot', ar ? 'على ماذا مزاجك؟' : 'What are you in the mood for?', l);
    chips(Q, l, (t) => {
      bubble('me', t, l); const i = Q.indexOf(t); const A = [
        ['halaba', 'HALABA. It\'s a brawl where you run on walls and the crowd scores your style.', 'HALABA. قتال تركض فيه على الجدران والجمهور يقيّم أسلوبك.'], ['fyrd', 'Fyrd. You\'re a farmer with a dead man\'s sword and a whole island to take back.', 'Fyrd. أنت مزارع يحمل سيف رجل ميت، وأمامك جزيرة كاملة تستعيدها.'],
        ['halaba', 'HALABA. Up to four of you can play on one screen.', 'HALABA. يمكن لأربعة منكم اللعب على شاشة واحدة.'], ['terrune', 'Terrune. The prototype is free to play now, and you can build anything piece by piece.', 'Terrune. النسخة الأولية متاحة الآن مجانًا، وتبني فيها أي شيء قطعة قطعة.']][i];
      const b = bubble('bot', ar ? A[2] : A[1], l), G = K.games[A[0]]; mind.game = A[0]; links(b, [['Play ' + G.name, G.play], [G.name + ' page', G.page]], l); chips(['Give me a tip', 'Tell me some lore'], l); down();
    });
  }

  /* ---------- quiz ---------- */
  let deck = [], right = 0, asked = 0;
  function quiz(l, fresh) {
    if (fresh) { deck = []; right = asked = 0; } if (!deck.length) deck = K.quiz.map((q) => [Math.random(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]);
    const [q, opts] = deck.pop()[l === 'ar' ? 'ar' : 'en'], good = opts[0]; bubble('bot', q, l);
    chips(opts.map((o) => [Math.random(), o]).sort((a, b) => a[0] - b[0]).map((o) => o[1]), l, (t) => {
      bubble('me', t, l); asked++; const ok = t === good; if (ok) right++; const ar = l === 'ar';
      bubble('bot', (ok ? (ar ? 'صحيح!' : 'Correct!') : (ar ? 'ليس تمامًا. الجواب: ' : 'Not quite. It\'s ') + good + (ar ? '' : '.')) + ' ' + (ar ? 'نتيجتك ' + right + ' من ' + asked + '.' : 'You have ' + right + ' out of ' + asked + '.'), l);
      chips(['Another question', 'Stop'], l, (c) => { if (c === 'Stop') chips(start(), l); else quiz(l); down(); }); down();
    });
  }

  /* ---------- things that change: news and colours ---------- */
  async function live(what, l) {
    const ar = l === 'ar', wait = el('div', 'ai-msg bot wait'); wait.append(el('i'), el('i'), el('i')); log.append(wait); down(); face.classList.add('is-busy');
    let b; try {
      const store = await window.AzwaStore.get();
      if (what === 'news') { const n = (await store.listNews())[0]; const a = n && ar && n.titleAr && n.bodyAr; b = bubble('bot', n ? (a ? n.titleAr + '\n' + n.bodyAr : n.title + '\n' + n.body).slice(0, 500) : ar ? 'لا توجد أخبار بعد.' : 'There\'s no news yet.', l); links(b, [['All news', 'news.html']], l); }
      else {
        const L = (await store.listColors()).filter((c) => c.available !== false); b = bubble('bot', L.length ? (ar ? 'الألوان المتوفرة الآن:' : 'These colours are in stock:') : ar ? 'لا توجد ألوان متوفرة الآن.' : 'There are no colours in stock right now.', l);
        if (L.length) { const s = el('div', 'ai-swatches'); L.forEach((c) => { const x = el('span'), d = el('b'); if (/^#[0-9a-f]{6}$/i.test(c.hex)) d.style.background = c.hex; x.append(d, document.createTextNode(c.name)); s.append(x); }); b.append(s); } links(b, [['Request a print', 'azwa3d.html#order']], l);
      }
    } catch (e) { b = bubble('bot', ar ? 'لم أستطع تحميل ذلك الآن. جرّب الصفحة نفسها.' : 'I couldn\'t load that right now. Try the page itself.', l); links(b, [what === 'news' ? ['All news', 'news.html'] : ['See colours', 'azwa3d.html#colors']], l); }
    wait.remove(); face.classList.remove('is-busy'); down();
  }

  const start = () => ['What should I play?', 'Tell me some lore', 'Give me a tip', 'Quiz me'];
  function send(text) {
    text = text.trim(); if (!text || busy) return; const l0 = /[\u0621-\u064a]/.test(text) ? 'ar' : 'en'; bubble('me', text, l0); chips([]); down(); busy = true; face.classList.add('is-busy');
    let a = mind.ask(text); if (pending && mind.last && mind.last.game && !a.quiz) a = mind.aboutGame(pending, mind.last.game, a.lang, (q, m) => Object.assign({ lang: a.lang, text: q[a.lang], links: q.links || [], chips: q.chips || [] }, m)); pending = a.ask || null;
    setTimeout(() => {
      busy = false; face.classList.remove('is-busy'); const l = a.lang;
      if (a.quiz) quiz(l, true); else if (a.recommend) recommend(l); else if (a.live) live(a.live, l);
      else { const b = bubble('bot', a.text, l); links(b, a.links, l); chips(a.chips.length || a.plain ? a.chips : [], l); } down();
    }, 260);
  }
  $('ai-form').addEventListener('submit', (e) => { e.preventDefault(); const t = $('ai-text'); const v = t.value; t.value = ''; send(v); });
  function hello() { const l = lang(); log.textContent = ''; bubble('bot', K.answers.hello[l === 'ar' ? 'ar' : 'en'], l); chips(start(), l); }
  hello(); window.addEventListener('azwa:lang', () => { if (log.children.length < 2) hello(); });
})();
