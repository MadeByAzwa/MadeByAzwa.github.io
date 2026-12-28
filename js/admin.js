/* =========================================================
   AZWA admin panel: Azwa3D orders, colours, studio feedback
   All text from the database is shown with textContent,
   never as HTML.
   ========================================================= */
(function () {
  'use strict';
  const S = window.AzwaStore;
  const $ = (id) => document.getElementById(id);
  const HEX = /^#[0-9a-f]{6}$/i;
  const OPEN = ['new', 'in progress', 'printing', 'ready'];
  let store = null;
  let orders = [], colors = [], feedback = [], news = [], votes = [];

  /* ---------- tiny DOM helper ---------- */
  function h(tag, props, kids) {
    const e = document.createElement(tag);
    if (props) Object.keys(props).forEach((k) => {
      const v = props[k];
      if (v == null || v === false) return;
      if (k === 'text') e.textContent = v;
      else if (k === 'class') e.className = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'style') e.style.cssText = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach((c) => { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  const fmtDate = (ms) => ms ? new Date(ms).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
  const safeHref = (u) => /^https?:\/\//i.test(u || '') ? u : null;

  // A delete button that asks once before deleting
  function deleteButton(label, onConfirm) {
    let armed = false, timer = null;
    const b = h('button', { type: 'button', class: 'btn btn-ghost btn-sm btn-danger', text: label });
    b.addEventListener('click', async () => {
      if (!armed) {
        armed = true; b.textContent = 'Tap again to delete'; b.classList.add('is-armed');
        timer = setTimeout(() => { armed = false; b.textContent = label; b.classList.remove('is-armed'); }, 4000);
        return;
      }
      clearTimeout(timer); b.disabled = true; b.textContent = 'Deleting…';
      try { await onConfirm(); } catch (e) { b.disabled = false; b.textContent = 'Could not delete'; }
    });
    return b;
  }

  /* ---------- tabs ---------- */
  const tabs = ['orders', 'colors', 'feedback', 'news', 'votes', 'azwai', 'exp'];
  function showTab(name, focus) {
    tabs.forEach((t) => {
      const on = t === name;
      const tab = $('tab-' + t);
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
      $('panel-' + t).hidden = !on;
      if (on && focus) tab.focus();
    });
  }
  tabs.forEach((t, i) => {
    $('tab-' + t).addEventListener('click', () => showTab(t));
    $('tab-' + t).addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
        showTab(tabs[n], true);
      }
    });
  });

  /* ---------- ORDERS ---------- */
  async function loadOrders() {
    $('order-list').textContent = 'Loading orders…';
    try { orders = await store.listOrders(); }
    catch (e) { $('order-list').textContent = 'Orders could not be loaded.'; return; }
    renderOrders();
  }

  function renderStats() {
    const count = (fn) => orders.filter(fn).length;
    const stats = [
      ['New', count((o) => o.status === 'new')],
      ['In progress', count((o) => ['in progress', 'printing', 'ready'].indexOf(o.status) !== -1)],
      ['Completed', count((o) => o.status === 'completed')],
      ['Total', orders.length]
    ];
    const box = $('order-stats'); box.textContent = '';
    stats.forEach(([label, n]) => box.appendChild(h('div', { class: 'stat' }, [h('span', { class: 'stat-n', text: String(n) }), h('span', { class: 'stat-l', text: label })])));
    const fresh = count((o) => o.status === 'new');
    $('c-orders').textContent = fresh ? String(fresh) : '';
  }

  function colorHex(name) {
    const c = colors.find((x) => x.name === name);
    return c && HEX.test(c.hex) ? c.hex : null;
  }

  function orderCard(o) {
    const num = S.shortId(o.id);
    const status = h('select', { class: 'status-select', 'aria-label': 'Status of order ' + num, 'data-status': o.status });
    S.ORDER_STATUSES.forEach((s) => status.appendChild(h('option', { value: s, text: s.charAt(0).toUpperCase() + s.slice(1), selected: s === o.status })));
    status.addEventListener('change', async () => {
      const prev = o.status; o.status = status.value; status.dataset.status = o.status;
      try { await store.updateOrder(o.id, { status: o.status }); renderStats(); }
      catch (e) { o.status = prev; status.value = prev; status.dataset.status = prev; alertRow(card, 'Status could not be saved.'); }
    });

    const hex = colorHex(o.color);
    const link = safeHref(o.modelLink);
    const rows = [
      ['Name', o.name],
      ['Email', o.email ? h('a', { href: 'mailto:' + o.email, text: o.email }) : '—'],
      ['Phone', o.phone || '—'],
      ['Model', link ? h('a', { href: link, target: '_blank', rel: 'noopener noreferrer', class: 'model-link', text: o.modelLink }) : (o.modelLink || '—')],
      ['Quantity', String(o.quantity)],
      ['Colour', o.color ? h('span', { class: 'inline-color' }, [hex ? h('span', { class: 'swatch-chip sm', style: 'background:' + hex }) : null, o.color]) : '—'],
      ['Size', o.size || '—'],
      ['Needed by', o.neededBy || '—']
    ];
    const dl = h('dl', { class: 'kv' });
    rows.forEach(([k, v]) => dl.appendChild(h('div', null, [h('dt', { text: k }), h('dd', null, [typeof v === 'string' ? document.createTextNode(v) : v])])));

    const card = h('article', { class: 'card order-card' }, [
      h('div', { class: 'card-head' }, [
        h('div', null, [h('h3', { text: num }), h('p', { class: 'muted small', text: fmtDate(o.createdAt) })]),
        status
      ]),
      dl,
      o.notes ? h('div', { class: 'notes' }, [h('p', { class: 'notes-label', text: 'Notes' }), h('p', { text: o.notes })]) : null,
      h('div', { class: 'card-actions' }, [deleteButton('Delete order', async () => { await store.deleteOrder(o.id); orders = orders.filter((x) => x.id !== o.id); renderOrders(); })])
    ]);
    return card;
  }

  function alertRow(card, msg) {
    const p = h('p', { class: 'form-error', role: 'alert', text: msg });
    card.appendChild(p); setTimeout(() => p.remove(), 4000);
  }

  function renderOrders() {
    renderStats();
    const list = $('order-list'); list.textContent = '';
    const q = $('ord-search').value.trim().toLowerCase();
    const onlyOpen = $('ord-filter').value === 'active';
    const shown = orders.filter((o) =>
      (!onlyOpen || OPEN.indexOf(o.status) !== -1) &&
      (!q || [o.name, o.email, S.shortId(o.id), o.color, o.phone].join(' ').toLowerCase().indexOf(q) !== -1));
    if (!shown.length) {
      list.appendChild(h('p', { class: 'empty', text: orders.length ? 'No orders match.' : 'No orders yet. New Azwa3D orders will appear here.' }));
      return;
    }
    shown.forEach((o) => list.appendChild(orderCard(o)));
  }
  $('ord-filter').addEventListener('change', renderOrders);
  $('ord-search').addEventListener('input', renderOrders);
  $('ord-refresh').addEventListener('click', loadOrders);

  /* ---------- COLOURS ---------- */
  async function loadColors() {
    try { colors = await store.listColors(); } catch (e) { colors = []; $('color-list').textContent = 'Colours could not be loaded.'; return; }
    renderColors();
  }

  function renderColors() {
    const list = $('color-list'); list.textContent = '';
    if (!colors.length) { list.appendChild(h('p', { class: 'empty', text: 'No colours yet. Add your first one below.' })); return; }
    colors.forEach((c, i) => {
      const nameIn = h('input', { type: 'text', value: c.name, maxlength: '60', 'aria-label': 'Name of colour ' + (i + 1) });
      const hexIn = h('input', { type: 'color', value: HEX.test(c.hex) ? c.hex : '#888888', 'aria-label': 'Colour value for ' + c.name });
      const availIn = h('input', { type: 'checkbox', id: 'av-' + i, checked: !!c.available });
      const state = h('span', { class: 'save-state', 'aria-live': 'polite' });
      const save = async (patch) => {
        state.textContent = 'Saving…';
        try { await store.updateColor(c.id, patch); Object.assign(c, patch); state.textContent = 'Saved'; setTimeout(() => { state.textContent = ''; }, 1500); }
        catch (e) { state.textContent = 'Not saved'; }
      };
      nameIn.addEventListener('change', () => { const v = S.clean(nameIn.value, 60); if (v) save({ name: v }); else nameIn.value = c.name; });
      hexIn.addEventListener('change', () => save({ hex: hexIn.value }));
      availIn.addEventListener('change', () => save({ available: availIn.checked }));

      list.appendChild(h('div', { class: 'color-row' }, [
        hexIn,
        nameIn,
        h('label', { class: 'check', for: 'av-' + i }, [availIn, ' In stock']),
        state,
        deleteButton('Delete', async () => { await store.deleteColor(c.id); colors = colors.filter((x) => x.id !== c.id); renderColors(); })
      ]));
    });
  }

  $('color-add').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('ca-error'); err.hidden = true;
    const name = S.clean($('ca-name').value, 60);
    const hex = $('ca-hex').value;
    if (!name) { err.textContent = 'Give the colour a name.'; err.hidden = false; $('ca-name').focus(); return; }
    if (colors.some((c) => c.name.toLowerCase() === name.toLowerCase())) { err.textContent = 'That colour is already in the list.'; err.hidden = false; return; }
    try {
      await store.addColor({ name, hex: HEX.test(hex) ? hex : '#888888', available: true });
      $('ca-name').value = '';
      await loadColors();
    } catch (ex) { err.textContent = 'The colour could not be added.'; err.hidden = false; }
  });

  /* ---------- FEEDBACK ---------- */
  async function loadFeedback() {
    $('feedback-list').textContent = 'Loading feedback…';
    try { feedback = await store.listFeedback(); }
    catch (e) { $('feedback-list').textContent = 'Feedback could not be loaded.'; return; }
    renderFeedback();
  }

  function renderFeedback() {
    const unread = feedback.filter((f) => !f.read).length;
    $('c-feedback').textContent = unread ? String(unread) : '';
    const list = $('feedback-list'); list.textContent = '';
    const filter = $('fb-filter').value;
    const shown = feedback.filter((f) => filter === 'all' || (filter === 'unread' ? !f.read : f.game === filter));
    if (!shown.length) { list.appendChild(h('p', { class: 'empty', text: feedback.length ? 'No feedback matches.' : 'No feedback yet. Messages from the Studio page will appear here.' })); return; }
    shown.forEach((f) => {
      const readBtn = h('button', { type: 'button', class: 'btn btn-ghost btn-sm', text: f.read ? 'Mark as unread' : 'Mark as read' });
      readBtn.addEventListener('click', async () => {
        try { await store.updateFeedback(f.id, { read: !f.read }); f.read = !f.read; renderFeedback(); } catch (e) { readBtn.textContent = 'Could not update'; }
      });
      const stars = f.rating ? h('span', { class: 'stars', 'aria-label': 'Rated ' + f.rating + ' out of 5', text: '★'.repeat(f.rating) + '☆'.repeat(5 - f.rating) }) : null;
      list.appendChild(h('article', { class: 'card fb-card' + (f.read ? '' : ' is-unread') }, [
        h('div', { class: 'card-head' }, [
          h('div', null, [
            h('h3', { text: f.game || 'Feedback' }),
            h('p', { class: 'muted small', text: (f.name || 'Anonymous') + ' · ' + fmtDate(f.createdAt) })
          ]),
          stars
        ]),
        h('p', { class: 'fb-msg', text: f.message }),
        h('div', { class: 'card-actions' }, [readBtn, deleteButton('Delete', async () => { await store.deleteFeedback(f.id); feedback = feedback.filter((x) => x.id !== f.id); renderFeedback(); })])
      ]));
    });
  }
  $('fb-filter').addEventListener('change', renderFeedback);
  $('fb-refresh').addEventListener('click', loadFeedback);


  /* ---------- NEWS ---------- */
  const GAME_NAMES = { labs: 'Azwa Labs', 'behind-you':'Behind You','blackleg':'Blackleg','down-the-drain':'Down the Drain','ghost-of-the-past':'Ghost of the Past', azwa: 'AZWA', halaba: 'Halaba', terrune: 'Terrune', 'sorrow-tomorrow': 'Sorrow Tomorrow', fyrd: 'Fyrd', azwa3d: 'Azwa3D' };
  async function loadNews() {
    $('news-admin-list').textContent = 'Loading posts…';
    try { news = await store.listNews(); }
    catch (e) { $('news-admin-list').textContent = 'Posts could not be loaded.'; return; }
    renderNews();
  }
  // the post as visitors will see it
  function paper(n) {
    const b = h('div', { class: 'paper-body' }); b.appendChild(window.AzwaPaper.body(n.body, 4));
    return h('div', { class: 'news-post paper' + (n.game === 'labs' ? ' paper-lab' : '') }, [h('h3', { class: 'paper-title', text: n.title || 'Your title' }), b]);
  }
  function preview() {
    const box = $('na-preview'), body = window.AzwaPaper.tidy($('na-body').value, 20000); box.textContent = ''; $('na-pre-wrap').hidden = !body && !$('na-title').value.trim();
    if (!$('na-pre-wrap').hidden) box.appendChild(paper({ title: $('na-title').value.trim(), body, game: $('na-game').value }));
    $('na-count').textContent = body.length > 4000 ? body.length.toLocaleString('en') + ' of 20,000 characters' + (body.length > 5000 ? '. Posts over 5,000 need the newest firestore.rules published in Firebase.' : '') : '';
  }
  ['na-title', 'na-body', 'na-game'].forEach((id) => $(id).addEventListener('input', preview));
  window.AzwaPaper.keepPaste($('na-body')); window.AzwaPaper.keepPaste($('na-body-ar'));
  function renderNews() {
    const list = $('news-admin-list'); list.textContent = '';
    if (!news.length) { list.appendChild(h('p', { class: 'empty', text: 'No posts yet. Your first post will appear here and on the News page.' })); return; }
    news.forEach((n) => {
      list.appendChild(h('article', { class: 'card' }, [
        h('div', { class: 'card-head' }, [
          h('div', null, [
            h('h3', { text: n.title }),
            h('p', { class: 'muted small', text: (GAME_NAMES[n.game] || 'AZWA') + ' · ' + fmtDate(n.createdAt) + (n.titleAr && n.bodyAr ? ' · English and Arabic' : ' · English only') })
          ])
        ]),
        paper(n),
        n.titleAr ? h('p', { class: 'fb-msg', dir: 'rtl', lang: 'ar', text: n.titleAr + (n.bodyAr ? '\n' + n.bodyAr : '') }) : null,
        h('div', { class: 'card-actions' }, [deleteButton('Delete', async () => { await store.deleteNews(n.id); news = news.filter((x) => x.id !== n.id); renderNews(); })])
      ]));
    });
  }
  $('news-add').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('na-error'); err.hidden = true;
    const post = {
      title: S.clean($('na-title').value, 150),
      body: window.AzwaPaper.tidy($('na-body').value, 20000),
      titleAr: S.clean($('na-title-ar').value, 150),
      bodyAr: window.AzwaPaper.tidy($('na-body-ar').value, 20000),
      game: $('na-game').value
    };
    if (!post.title) { err.textContent = 'Give the post a title.'; err.hidden = false; $('na-title').focus(); return; }
    if (!post.body) { err.textContent = 'Write the text of the post.'; err.hidden = false; $('na-body').focus(); return; }
    if (!!post.titleAr !== !!post.bodyAr) { err.textContent = 'Fill in both the Arabic title and the Arabic text, or leave both empty.'; err.hidden = false; return; }
    const btn = $('na-submit'); btn.disabled = true; btn.textContent = 'Posting…';
    try {
      await store.addNews(post);
      ['na-title', 'na-body', 'na-title-ar', 'na-body-ar'].forEach((id) => { $(id).value = ''; });
      preview(); await loadNews();
    } catch (ex) { err.textContent = post.body.length > 5000 || post.bodyAr.length > 5000 ? 'The post is over 5,000 characters, and your database doesn\'t allow that yet. Publish the newest firestore.rules in Firebase, then press Post again.' : 'The post could not be saved. If this keeps happening, check that the new Firestore rules are published.'; err.hidden = false; }
    finally { btn.disabled = false; btn.textContent = 'Post'; }
  });

  /* ---------- LIKES ---------- */
  const VOTE_GAMES = ['halaba','terrune','sorrow-tomorrow','fyrd','behind-you','blackleg','down-the-drain','ghost-of-the-past'];
  async function loadVotes() {
    $('votes-list').textContent = 'Loading likes…';
    try { votes = await store.listVotes(); }
    catch (e) { $('votes-list').textContent = 'Likes could not be loaded.'; return; }
    renderVotes();
  }
  function renderVotes() {
    const list = $('votes-list'); list.textContent = '';
    const ids = VOTE_GAMES.concat(votes.map((v) => v.id).filter((id) => VOTE_GAMES.indexOf(id) === -1));
    ids.forEach((id) => {
      const v = votes.find((x) => x.id === id) || { up: 0, down: 0 };
      const total = v.up + v.down;
      const pct = total ? Math.round(v.up / total * 100) + '% liked' : 'No votes yet';
      list.appendChild(h('article', { class: 'card' }, [
        h('div', { class: 'card-head' }, [
          h('div', null, [
            h('h3', { text: GAME_NAMES[id] || id }),
            h('p', { class: 'muted small', text: v.up + (v.up === 1 ? ' like · ' : ' likes · ') + v.down + (v.down === 1 ? ' dislike · ' : ' dislikes · ') + pct })
          ])
        ]),
        total ? h('div', { class: 'card-actions' }, [deleteButton('Reset', async () => { await store.resetVotes(id); votes = votes.filter((x) => x.id !== id); renderVotes(); })]) : null
      ]));
    });
  }
  $('votes-refresh').addEventListener('click', loadVotes);

  /* ---------- sign in / out ---------- */
  function view(name) {
    $('admin-loading').hidden = true;
    $('login').hidden = name !== 'login';
    $('not-admin').hidden = name !== 'not-admin';
    $('dash').hidden = name !== 'dash';
  }

  async function openDashboard() {
    view('dash');
    resetIdle();
    await loadColors();       // first, so orders can show colour chips
    await Promise.all([loadOrders(), loadFeedback(), loadNews(), loadVotes()]);
    if (window.AzwaExp) window.AzwaExp.open({ store, h, resetIdle });
    if (window.AzwaAdminAI) window.AzwaAdminAI.open({
      store, h, fmtDate, resetIdle, data: () => ({ orders, feedback, news, votes }),
      draftNews(p) { Object.keys(p).forEach((k) => { $(k).value = p[k]; }); preview(); showTab('news'); $('na-title').focus(); }
    });
  }

  $('login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('l-error'); err.hidden = true;
    const btn = $('l-submit'); btn.disabled = true; btn.textContent = 'Signing in…';
    try { await store.signIn($('l-email').value.trim(), $('l-pass').value); $('l-pass').value = ''; }
    catch (ex) {
      const code = ex && ex.code;
      err.textContent = code === 'auth/too-many-requests'
        ? 'Too many attempts. Sign-in is paused for a while; try again later.'
        : code === 'auth/network-request-failed'
          ? 'No connection. Check your internet and try again.'
          : 'Wrong username or password.';
      err.hidden = false;
    }
    finally { btn.disabled = false; btn.textContent = 'Sign in'; }
  });

  $('sign-out').addEventListener('click', () => store.signOut());

  /* ---------- sign out automatically after 20 minutes of no activity ---------- */
  const IDLE_MS = 20 * 60 * 1000;
  let idleTimer = null;
  function resetIdle() {
    clearTimeout(idleTimer);
    if (!store || store.mode === 'demo' || $('dash').hidden) return;
    idleTimer = setTimeout(() => {
      store.signOut();
      const err = $('l-error');
      err.textContent = 'You were signed out after 20 minutes without activity.';
      err.hidden = false;
    }, IDLE_MS);
  }
  ['pointerdown', 'keydown', 'scroll'].forEach((ev) => window.addEventListener(ev, resetIdle, { passive: true }));

  S.get().then((s) => {
    store = s;
    if (store.mode === 'demo') $('admin-demo').hidden = false;
    store.onAuth((user) => {
      if (!user && window.AzwaAdminAI) window.AzwaAdminAI.close();
      if (!user && window.AzwaExp) window.AzwaExp.close();
      if (!user) { $('admin-user').hidden = true; view('login'); return; }
      $('admin-email').textContent = (user.email || '').replace(/@admin\.azwa$/, '');
      $('admin-user').hidden = store.mode === 'demo';
      if (!store.isAdmin(user)) { view('not-admin'); $('admin-user').hidden = false; return; }
      openDashboard();
    });
  }).catch(() => {
    $('admin-loading').textContent = 'The admin panel could not connect to the database. Check the Firebase settings in js/config.js.';
  });
})();
