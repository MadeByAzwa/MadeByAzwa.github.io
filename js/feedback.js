/* =========================================================
   Studio page: feedback form (read in the admin panel)
   ========================================================= */
(function () {
  'use strict';
  const S = window.AzwaStore;
  const $ = (id) => document.getElementById(id);
  const form = $('feedback-form');
  if (!form) return;

  function showError(msg, field) {
    const e = $('f-error');
    e.textContent = msg;
    e.hidden = false;
    if (field) field.focus();
  }

  S.get().then((store) => {
    if (store.mode === 'demo') $('feedback-demo').hidden = false;

    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      $('f-error').hidden = true;
      const f = form.elements;
      const message = S.clean(f.message.value, 2000);
      if (!message) return showError('Please write your feedback.', f.message);
      if (!f.consent.checked) return showError('Please tick the box to agree to the privacy note.', f.consent);
      const rated = form.querySelector('input[name="rating"]:checked');

      const btn = $('f-submit');
      btn.disabled = true; btn.textContent = 'Sending…';
      try {
        const fb = {
          name: S.clean(f.name.value, 100),
          game: S.clean(f.game.value, 60),
          rating: rated ? Number(rated.value) : 0,
          message,
          read: false
        };
        await store.addFeedback(fb);
        S.notify('New feedback about ' + fb.game, {
          'About': fb.game,
          'From': fb.name || 'Anonymous',
          'Rating': fb.rating ? fb.rating + ' / 5' : 'No rating',
          'Message': fb.message
        });
        form.hidden = true;
        $('feedback-done').hidden = false;
        $('feedback-done').focus();
        form.reset();
      } catch (err) {
        showError('Your feedback could not be sent. Please try again.');
      } finally {
        btn.disabled = false; btn.textContent = 'Send feedback';
      }
    });

    $('feedback-again').addEventListener('click', () => {
      $('feedback-done').hidden = true;
      form.hidden = false;
      form.elements.message.focus();
    });
  }).catch(() => {
    showError('Feedback is unavailable right now. Please try again later.');
    $('f-submit').disabled = true;
  });
})();
