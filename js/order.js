/* =========================================================
   Azwa3D page: colour list and the order form
   ========================================================= */
(function () {
  'use strict';
  const S = window.AzwaStore;
  const $ = (id) => document.getElementById(id);
  const HEX = /^#[0-9a-f]{6}$/i;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  /* ---------- colours ---------- */
  function renderSwatches(colors) {
    const ul = $('swatches');
    ul.textContent = '';
    if (!colors.length) {
      ul.appendChild(el('li', 'swatch-msg', 'Colours will be listed here soon.'));
      return;
    }
    colors.forEach((c) => {
      const li = el('li', 'swatch' + (c.available ? '' : ' is-out'));
      const chip = el('span', 'swatch-chip');
      chip.style.background = HEX.test(c.hex) ? c.hex : '#888';
      li.appendChild(chip);
      const txt = el('span', 'swatch-text');
      txt.appendChild(el('span', 'swatch-name', c.name));
      txt.appendChild(el('span', 'swatch-state', c.available ? 'Available' : 'Out of stock'));
      li.appendChild(txt);
      ul.appendChild(li);
    });
  }

  function renderChoices(colors) {
    const box = $('o-colors');
    box.textContent = '';
    const avail = colors.filter((c) => c.available);
    if (!avail.length) {
      box.appendChild(el('p', 'hint', 'No colours are listed right now. Write the colour you want in the notes.'));
      return;
    }
    avail.forEach((c, i) => {
      const id = 'o-color-' + i;
      const label = el('label', 'color-choice');
      label.htmlFor = id;
      const input = el('input');
      input.type = 'radio'; input.name = 'color'; input.id = id; input.value = c.name;
      const chip = el('span', 'swatch-chip');
      chip.style.background = HEX.test(c.hex) ? c.hex : '#888';
      label.appendChild(input);
      label.appendChild(chip);
      label.appendChild(el('span', null, c.name));
      box.appendChild(label);
    });
  }

  /* ---------- form ---------- */
  const LICENCES = {
    own: 'own design or permission', cc0: 'CC0', by: 'CC BY', 'by-sa': 'CC BY-SA', 'by-nd': 'CC BY-ND',
    commercial: 'commercial use allowed', unsure: 'not sure, check before printing'
  };
  // Models whose licence doesn't allow printing them for others
  function blocked(field) {
    const e = $('o-error');
    e.textContent = '';
    e.appendChild(document.createTextNode('Sorry, we don\'t have the licence to print this model. Try another print, or check our '));
    const a = el('a', null, 'Azwa3D library');
    a.href = '#products';
    e.appendChild(a);
    e.appendChild(document.createTextNode('.'));
    e.hidden = false;
    if (field) field.focus();
  }
  function showError(msg, field) {
    const e = $('o-error');
    e.textContent = msg;
    e.hidden = false;
    if (field) field.focus();
  }

  async function start() {
    let store;
    try { store = await S.get(); }
    catch (err) {
      $('swatches').textContent = '';
      $('swatches').appendChild(el('li', 'swatch-msg', 'Colours could not be loaded right now.'));
      showError('Requests are unavailable right now. Please try again later.');
      $('o-submit').disabled = true;
      return;
    }
    if (store.mode === 'demo') $('order-demo').hidden = false;

    let colors = [];
    try { colors = await store.listColors(); } catch (e) { colors = []; }
    renderSwatches(colors);
    renderChoices(colors);

    const form = $('order-form');
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      $('o-error').hidden = true;
      const f = form.elements;
      const name = S.clean(f.name.value, 100);
      const email = S.clean(f.email.value, 200);
      const link = S.clean(f.modelLink.value, 500);
      const qty = Number(f.quantity.value);
      const picked = form.querySelector('input[name="color"]:checked');
      const needColor = !!form.querySelector('input[name="color"]');

      if (!name) return showError('Please enter your name.', f.name);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showError('Please enter a valid email address.', f.email);
      if (!/^https?:\/\/\S+$/i.test(link)) return showError('Please paste a link to your model, starting with https://', f.modelLink);
      if (!Number.isInteger(qty) || qty < 1 || qty > 500) return showError('Quantity must be a whole number from 1 to 500.', f.quantity);
      const lic = f.licence ? f.licence.value : 'unsure';
      if (!lic) return showError('Please choose the model\'s licence.', f.licence);
      if (lic === 'standard' || lic === 'nc') return blocked(f.licence);
      if (needColor && !picked) return showError('Please choose a colour.', form.querySelector('input[name="color"]'));
      if (!f.consent.checked) return showError('Please tick the box to confirm you\'re family or a friend and agree to the privacy note.', f.consent);

      const order = {
        name, email,
        phone: S.clean(f.phone.value, 40),
        modelLink: link,
        quantity: qty,
        color: picked ? S.clean(picked.value, 60) : '',
        size: S.clean(f.size.value, 120),
        neededBy: S.clean(f.neededBy.value, 20),
        notes: S.clean('[Licence: ' + (LICENCES[lic] || lic) + '] ' + f.notes.value, 2000),
        status: 'new'
      };

      const btn = $('o-submit');
      btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const id = await store.addOrder(order);
        const num = S.shortId(id);
        $('order-number').textContent = num;
        S.notify('New Azwa3D print request ' + num + ' from ' + order.name, {
          'Request number': num,
          'Name': order.name,
          'Email': order.email,
          'Phone': order.phone || '—',
          'Model link': order.modelLink,
          'Licence': LICENCES[lic] || lic,
          'Quantity': String(order.quantity),
          'Colour': order.color || '—',
          'Size or scale': order.size || '—',
          'Needed by': order.neededBy || '—',
          'Notes': order.notes || '—'
        }, order.email);
        form.hidden = true;
        $('order-done').hidden = false;
        $('order-done').focus();
        form.reset();
      } catch (err) {
        showError('Your request could not be sent. Please check your details and try again.');
      } finally {
        btn.disabled = false; btn.textContent = 'Send order';
      }
    });

    $('order-again').addEventListener('click', () => {
      $('order-done').hidden = true;
      form.hidden = false;
      form.elements.name.focus();
    });
  }

  // "Request this print" on a library card fills in the model link
  document.addEventListener('click', function (ev) {
    const a = ev.target.closest && ev.target.closest('.use-model');
    const form = $('order-form');
    if (!a) return;
    const card = a.closest('.project'), cost = card && card.getAttribute('data-cost');
    const pick = { link: new URL(a.getAttribute('data-model'), location.href).href, name: a.getAttribute('data-name'), cost: cost || '' };
    if (!form || document.documentElement.classList.contains('lib-page')) { // on the library page: carry the pick over to the order form
      ev.preventDefault();
      try { sessionStorage.setItem('azwa-pick', JSON.stringify(pick)); } catch (e) {}
      location.href = 'azwa3d.html#order';
      return;
    }
    fillPick(form, pick);
  });
  function fillPick(form, pick) {
    form.elements.modelLink.value = pick.link;
    if (form.elements.licence) form.elements.licence.value = 'own';
    if (form.elements.notes && !form.elements.notes.value) form.elements.notes.value = 'Model: ' + pick.name + (pick.cost ? ' (print cost ' + pick.cost + ' SAR)' : '');
  }
  (function () { // a pick made on the library page
    const form = $('order-form'); let raw = null;
    try { raw = sessionStorage.getItem('azwa-pick'); sessionStorage.removeItem('azwa-pick'); } catch (e) {}
    if (!form || !raw) return;
    try { fillPick(form, JSON.parse(raw)); } catch (e) {}
  })();

  // Print cost on every library card: (0.09 x grams + hours) x 3, rounded up to the next whole number.
  // To change a price, edit data-grams or data-hours on the card in azwa3d.html.
  (function () {
    Array.prototype.forEach.call(document.querySelectorAll('.project[data-grams]'), function (card) {
      const cost = Math.ceil((0.09 * parseFloat(card.getAttribute('data-grams')) + parseFloat(card.getAttribute('data-hours'))) * 3);
      card.setAttribute('data-cost', cost);
      const actions = card.querySelector('.card-actions');
      if (!actions) return;
      const p = document.createElement('p');
      p.className = 'price';
      p.innerHTML = '<span>Print cost</span> <strong>' + cost + '</strong> <span>SAR</span>';
      actions.parentNode.insertBefore(p, actions);
    });
  })();

  // Library search and filter chips
  (function () {
    const grid = $('lib-grid'), box = $('lib-search'), chips = $('lib-filters');
    if (!grid || !box || !chips) return;
    let cards = Array.prototype.slice.call(grid.querySelectorAll('.project'));
    const count = $('lib-count'), empty = $('lib-empty');
    const SHOW = 10;
    const more = $('lib-more');
    const own = cards.slice(), start = new URLSearchParams(location.search);
    let cat = 'all', expanded = false, made = [];
    function run() {
      const q = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
      let n = 0, shown = 0;
      const browsing = !q.length && cat === 'all' && !expanded;
      cards.forEach(function (c) {
        const text = c.textContent.toLowerCase() + ' ' + (c.getAttribute('data-cat') || '');
        const ok = (cat === 'all' || (cat === 'azwai' ? c.classList.contains('by-azwai') : c.getAttribute('data-cat') === cat)) && q.every(function (w) { return text.indexOf(w) !== -1; });
        if (ok) n++;
        const show = ok && (!browsing || shown < SHOW);
        c.hidden = !show;
        if (show) { shown++; c.classList.add('is-in'); }
      });
      if (more) more.hidden = !(browsing && n > SHOW);
      if (empty) empty.hidden = n !== 0;
      if (count) count.textContent = (browsing && n > SHOW ? 'Showing ' + shown + ' of ' + n : n) + (n === 1 ? ' model' : ' models');
    }
    if (start.has('library')) {
      expanded = true; document.documentElement.classList.add('lib-page'); document.title = 'Azwa3D library | AZWA';
      if (!location.hash) window.scrollTo(0, 0);
    }
    box.addEventListener('input', run);
    chips.addEventListener('click', function (ev) {
      const b = ev.target.closest('.filter');
      if (!b) return;
      cat = b.getAttribute('data-filter');
      Array.prototype.forEach.call(chips.querySelectorAll('.filter'), function (x) { x.classList.toggle('is-active', x === b); });
      run();
    });
    run();

    /* ---------- models AzwAI made: his daily one, and the ones posted from the admin panel ---------- */
    const TAGS = { figures: ['Figure', 'مجسم'], useful: ['Useful', 'عملي'], games: ['Game', 'لعبة'], desk: ['Desk', 'للمكتب'], home: ['Home', 'للمنزل'], toys: ['Toy', 'دمية'] };
    const ar = function () { return !!(window.AZWA_LANG && window.AZWA_LANG.get() === 'ar'); };
    function card(m) {
      const A = ar(), useAr = A && m.nameAr && m.textAr, name = useAr ? m.nameAr : m.name, T = TAGS[m.cat] || TAGS.useful;
      const c = el('article', 'project is-in by-azwai'); c.setAttribute('data-cat', m.cat); c.setAttribute('data-no-tr', ''); c.id = 'model-' + m.id;
      if (useAr) c.lang = 'ar'; else if (A) { c.lang = 'en'; c.dir = 'ltr'; }
      const img = el('img', 'project-img'); img.src = m.img; img.loading = 'lazy'; img.alt = name + (useAr ? '، مجسم ثلاثي الأبعاد' : ', a 3D model'); c.appendChild(img);
      const b = el('div', 'project-body'); b.appendChild(el('p', 'tag', useAr ? T[1] + ' · من تصميم AzwAI' : T[0] + ' · Designed by AzwAI'));
      b.appendChild(el('h3', null, name)); b.appendChild(el('p', null, useAr ? m.textAr : m.text));
      b.appendChild(el('p', 'by-note', (m.size ? m.size + '. ' : '') + (useAr ? 'لم يُطبع للتجربة بعد.' : 'Not test-printed yet.')));
      if (m.grams && m.hours) { const cost = Math.ceil((0.09 * m.grams + m.hours) * 3), p = el('p', 'price'); c.setAttribute('data-cost', cost); p.appendChild(el('span', null, useAr ? 'تكلفة الطباعة' : 'Print cost')); p.appendChild(document.createTextNode(' ')); p.appendChild(el('strong', null, String(cost))); p.appendChild(document.createTextNode(' ')); p.appendChild(el('span', null, useAr ? 'ر.س' : 'SAR')); b.appendChild(p); }
      const acts = el('div', 'card-actions'), ask = el('a', 'btn btn-primary use-model', useAr ? 'اطلب هذه الطباعة' : 'Request this print');
      ask.href = '#order'; ask.setAttribute('data-name', m.name); ask.setAttribute('data-model', m.stl || 'azwa3d.html?model=' + encodeURIComponent(m.id));
      acts.appendChild(ask); b.appendChild(acts); c.appendChild(b); return c;
    }
    function lay() { // the newest one opens the library, the rest come after our own designs
      grid.querySelectorAll('.by-azwai').forEach(function (c) { c.remove(); }); const N = made.map(card); if (N[0]) grid.insertBefore(N[0], grid.firstChild); N.slice(1).forEach(function (c) { grid.appendChild(c); });
      cards = N.slice(0, 1).concat(own, N.slice(1)); chips.querySelector('[data-filter=azwai]').hidden = !made.length; run();
    }
    Promise.all([
      fetch('data/azwai-models.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).catch(function () { return []; }),
      S.get().then(function (s) { return s.listModels(); }).catch(function () { return []; })
    ]).then(function (L) {
      const off = L[1].filter(function (m) { return m.hidden; }).map(function (m) { return m.id; }), ok = function (m) { return m.name && m.text && (m.stl ? /^downloads\/azwa3d\/[\w./-]+\.stl$/.test(m.stl) && /^assets\/azwa3d\/[\w./-]+\.jpg$/.test(m.img) : /^data:image\/jpeg;base64,/.test(m.img)); };
      made = L[0].filter(function (m) { return off.indexOf(m.id) === -1; }).concat(L[1].filter(function (m) { return !m.hidden; }).map(function (m) { return Object.assign({ at: m.createdAt }, m, { stl: null }); })).filter(ok).sort(function (a, b) { return b.at - a.at; });
      if (!made.length) return; lay(); window.addEventListener('azwa:lang', lay);
      if (start.get('by') === 'azwai') chips.querySelector('[data-filter=azwai]').click();
      const one = start.get('model') && $('model-' + start.get('model')); if (one) { expanded = true; run(); one.scrollIntoView({ block: 'center' }); }
    });
  })();

  start();
})();
