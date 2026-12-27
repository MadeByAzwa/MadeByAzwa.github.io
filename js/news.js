/* =========================================================
   AZWA — News
   Posts are written in the admin panel. Each post has an
   English title and text, and can also have Arabic ones,
   which show when the site is switched to Arabic.
   Used on the News page (all posts) and the home page
   (the newest few, in a section that stays hidden until
   there's at least one post).
   Everything from the database is shown as plain text.
   ========================================================= */
(function () {
  'use strict';
  const lists = document.querySelectorAll('[data-news]');
  if (!lists.length || !window.AzwaStore) return;

  const GAMES = {'behind-you':{href:'behind-you.html'},'blackleg':{href:'blackleg.html'},'down-the-drain':{href:'down-the-drain.html'},'ghost-of-the-past':{href:'ghost-of-the-past.html'},
    azwa: { en: 'AZWA', ar: 'AZWA', href: 'index.html' },
    halaba: { en: 'Halaba', ar: 'حلبة', href: 'halaba.html' },
    terrune: { en: 'Terrune', ar: 'Terrune', href: 'terrune.html' },
    'sorrow-tomorrow': { en: 'Sorrow Tomorrow', ar: 'Sorrow Tomorrow', href: 'sorrow-tomorrow.html' },
    fyrd: { en: 'Fyrd', ar: 'Fyrd', href: 'fyrd.html' },
    azwa3d: { en: 'Azwa3D', ar: 'Azwa3D', href: 'azwa3d.html' }
  };
  let posts = null;

  const lang = () => (window.AZWA_LANG && window.AZWA_LANG.get()) || 'en';
  function fmtDate(ms, ar) {
    if (!ms) return '';
    try {
      return new Intl.DateTimeFormat(ar ? 'ar-u-ca-gregory-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));
    } catch (e) { return new Date(ms).toDateString(); }
  }
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const byId = (list, attr) => list.getAttribute(attr) ? document.getElementById(list.getAttribute(attr)) : null;

  function postEl(p, ar, compact) {
    const useAr = ar && p.titleAr && p.bodyAr;
    const art = el('article', 'news-post' + (compact ? ' news-post-sm' : ''));
    art.setAttribute('data-no-tr', '');
    if (useAr) art.lang = 'ar'; else if (ar) { art.lang = 'en'; art.dir = 'ltr'; }
    const meta = el('p', 'news-meta');
    if (ar) { meta.dir = 'rtl'; meta.lang = 'ar'; }
    const time = el('time', null, fmtDate(p.createdAt, ar));
    if (p.createdAt) time.dateTime = new Date(p.createdAt).toISOString();
    meta.appendChild(time);
    const g = GAMES[p.game];
    if (g) {
      meta.appendChild(document.createTextNode(' · '));
      const a = el('a', 'news-tag', ar ? g.ar : g.en);
      a.href = g.href;
      meta.appendChild(a);
    }
    art.appendChild(meta);
    art.appendChild(el(compact ? 'h3' : 'h2', null, useAr ? p.titleAr : p.title));
    art.appendChild(el('p', 'news-body', useAr ? p.bodyAr : p.body));
    return art;
  }

  function render() {
    if (!posts) return;
    const ar = lang() === 'ar';
    lists.forEach((list) => {
      const limit = parseInt(list.getAttribute('data-limit'), 10) || 0;
      const shown = limit ? posts.slice(0, limit) : posts;
      const status = byId(list, 'data-status');
      const section = byId(list, 'data-section');
      list.textContent = '';
      if (section) section.hidden = !shown.length;
      if (!shown.length) { if (status) { status.textContent = 'No news yet. Check back soon.'; status.hidden = false; } return; }
      if (status) status.hidden = true;
      shown.forEach((p) => list.appendChild(postEl(p, ar, !!limit)));
    });
  }

  window.addEventListener('azwa:lang', render);
  window.AzwaStore.get()
    .then((store) => store.listNews())
    .then((p) => { posts = p; render(); })
    .catch(() => {
      lists.forEach((list) => {
        const status = byId(list, 'data-status');
        if (status) status.textContent = 'News could not be loaded right now.';
      });
    });
})();
