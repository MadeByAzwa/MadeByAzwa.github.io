/* =========================================================
   AZWA — "What should we make next?" poll
   The options live in the page's HTML (one button per
   option, with data-option="poll-id"). Each option is
   counted in the same "votes" store as the game likes,
   using only its "up" count. A browser has one vote and
   can move it to another option or take it back.
   ========================================================= */
(function () {
  'use strict';
  const box = document.querySelector('[data-poll]');
  if (!box || !window.AzwaStore) return;

  const POLL = box.getAttribute('data-poll');
  const KEY = 'azwa-poll-' + POLL;
  const opts = Array.from(box.querySelectorAll('[data-option]'));
  const msg = box.querySelector('.poll-msg');
  const mine = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const remember = (v) => { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) {} };
  let counts = {};
  let busy = false;

  function paint() {
    const v = mine();
    const total = opts.reduce((n, o) => n + Math.max(0, counts[o.dataset.option] || 0), 0);
    opts.forEach((o) => {
      const id = o.dataset.option;
      const n = Math.max(0, counts[id] || 0);
      const pct = total ? Math.round(n / total * 100) : 0;
      o.setAttribute('aria-pressed', String(v === id));
      o.querySelector('.poll-bar i').style.width = pct + '%';
      o.querySelector('.poll-pct').textContent = pct + '%';
    });
    box.querySelector('.poll-total').textContent = String(total);
    box.classList.toggle('has-voted', !!v);
  }

  window.AzwaStore.get().then((store) => {
    Promise.all(opts.map((o) => store.getVotes(o.dataset.option)))
      .then((list) => {
        list.forEach((c, i) => { counts[opts[i].dataset.option] = c.up; });
        paint(); box.hidden = false;
      })
      .catch(() => {});

    opts.forEach((o) => {
      o.addEventListener('click', async () => {
        if (busy) return;
        busy = true;
        const id = o.dataset.option;
        const from = mine();
        const to = from === id ? null : id;
        const before = Object.assign({}, counts);
        if (from) counts[from] = (counts[from] || 0) - 1;
        if (to) counts[to] = (counts[to] || 0) + 1;
        remember(to); paint();
        msg.textContent = '';
        try {
          if (from) await store.vote(from, 'up', null);
          if (to) await store.vote(to, null, 'up');
          msg.textContent = to ? 'Thanks for voting.' : 'Your vote was taken back.';
        } catch (e) {
          counts = before; remember(from); paint();
          msg.textContent = 'Your vote could not be saved. Please try again.';
        }
        busy = false;
      });
    });
  }).catch(() => {});
})();
