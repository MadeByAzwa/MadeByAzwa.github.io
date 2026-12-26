/* =========================================================
   AZWA — like / dislike buttons for the game pages
   Markup: <div class="votes" data-votes="halaba" hidden>…</div>
   Each browser remembers its own vote, so a click again
   takes the vote back and the other button switches it.
   ========================================================= */
(function () {
  'use strict';
  const boxes = document.querySelectorAll('[data-votes]');
  if (!boxes.length || !window.AzwaStore) return;

  const KEY = (g) => 'azwa-vote-' + g;
  const mine = (g) => { try { const v = localStorage.getItem(KEY(g)); return v === 'up' || v === 'down' ? v : null; } catch (e) { return null; } };
  const remember = (g, v) => { try { if (v) localStorage.setItem(KEY(g), v); else localStorage.removeItem(KEY(g)); } catch (e) {} };

  window.AzwaStore.get().then((store) => {
    boxes.forEach((box) => {
      const game = box.getAttribute('data-votes');
      const btn = { up: box.querySelector('[data-v="up"]'), down: box.querySelector('[data-v="down"]') };
      const num = { up: btn.up.querySelector('.vote-n'), down: btn.down.querySelector('.vote-n') };
      const msg = box.querySelector('.votes-msg');
      let counts = { up: 0, down: 0 };
      let busy = false;

      function paint() {
        const v = mine(game);
        ['up', 'down'].forEach((k) => {
          num[k].textContent = String(Math.max(0, counts[k]));
          btn[k].setAttribute('aria-pressed', String(v === k));
        });
      }

      store.getVotes(game).then((c) => { counts = c; paint(); box.hidden = false; }).catch(() => {});

      ['up', 'down'].forEach((k) => {
        btn[k].addEventListener('click', async () => {
          if (busy) return;
          busy = true;
          const from = mine(game);
          const to = from === k ? null : k;
          const before = Object.assign({}, counts);
          if (from) counts[from] -= 1;
          if (to) counts[to] += 1;
          remember(game, to); paint();
          msg.textContent = '';
          try {
            await store.vote(game, from, to);
            if (to) msg.textContent = 'Thanks for voting.';
          } catch (e) {
            counts = before; remember(game, from); paint();
            msg.textContent = 'Your vote could not be saved. Please try again.';
          }
          busy = false;
        });
      });
    });
  }).catch(() => {});
})();
