/* =========================================================
   AZWA — News page
   Posts are written in the admin panel. Each post has an
   English title and text, and can also have Arabic ones,
   which show when the site is switched to Arabic.
   Everything from the database is shown as plain text.
   ========================================================= */
(function () {
  'use strict';
  const list = document.getElementById('news-list');
  const status = document.getElementById('news-status');
  if (!list || !window.AzwaStore) return;

  const GAMES = {
    azwa: { en: 'AZWA', ar: 'AZWA', href: 'index.html' },
    halaba: { en: 'Halaba', ar: 'حلبة', href: 'halaba.html' },
    terrune: { en: 'Terrune', ar: 'Terrune', href: 'terrune.html' },
    'sorrow-tomorrow': { en: 'Sorrow Tomorrow', ar: 'Sorrow Tomorrow', href: 'sorrow-tomorrow.html' },
    fyrd: { en: 'Fyrd', ar: 'Fyrd', href: 'studio.html#fyrd' },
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

  function render() {
    if (!posts) return;
    const ar = lang() === 'ar';
    list.textContent = '';
    if (!posts.length) { status.textContent = 'No news yet. Check back soon.'; status.hidden = false; return; }
    status.hidden = true;
    posts.forEach((p) => {
      const useAr = ar && p.titleAr && p.bodyAr;
      const art = el('article', 'news-post');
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
      art.appendChild(el('h2', null, useAr ? p.titleAr : p.title));
      art.appendChild(el('p', 'news-body', useAr ? p.bodyAr : p.body));
      list.appendChild(art);
    });
  }

  window.addEventListener('azwa:lang', render);
  window.AzwaStore.get()
    .then((store) => store.listNews())
    .then((p) => { posts = p; render(); })
    .catch(() => { status.textContent = 'News could not be loaded right now.'; });
})();
