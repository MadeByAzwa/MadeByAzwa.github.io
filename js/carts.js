/* The cartridge shelf on the Azwa Studios page.
   Arrows and the keyboard move the chosen cartridge; choosing it again loads the game.
   With no JavaScript every cartridge is still a plain link to its page. */
(function () {
  var stage = document.querySelector('[data-shelf]');
  if (!stage) return;

  var carts = [].slice.call(stage.querySelectorAll('.cart'));
  if (!carts.length) return;

  var bar = document.querySelector('[data-shelf-bar]');
  var readName = bar && bar.querySelector('[data-shelf-name]');
  var readState = bar && bar.querySelector('[data-shelf-state]');
  var prev = bar && bar.querySelector('[data-shelf-prev]');
  var next = bar && bar.querySelector('[data-shelf-next]');
  var still = matchMedia('(prefers-reduced-motion: reduce)');
  var at = 0, going = false;

  carts.forEach(function (c, i) {
    c.style.setProperty('--bob', (i * 0.42).toFixed(2) + 's');
  });

  function show(i, scroll) {
    at = (i + carts.length) % carts.length;
    carts.forEach(function (c, n) {
      var on = n === at;
      c.classList.toggle('is-on', on);
      c.setAttribute('aria-current', on ? 'true' : 'false');
      c.tabIndex = on ? 0 : -1;
    });
    var c = carts[at];
    if (readName) readName.textContent = c.dataset.name || '';
    if (readState) readState.textContent = c.dataset.state || '';
    if (scroll !== false) {
      try {
        c.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
      } catch (e) { c.scrollIntoView(); }
    }
  }

  /* Load the game: the cartridge is pulled out, pushed in, and the screen goes with it. */
  function launch(c) {
    if (going) return;
    going = true;
    var flash = document.createElement('div');
    flash.className = 'shelf-flash';
    flash.style.setProperty('--c', getComputedStyle(c).getPropertyValue('--c') || '#fff');
    document.body.appendChild(flash);
    c.classList.add('is-go');
    requestAnimationFrame(function () { flash.classList.add('on'); });
    var href = c.getAttribute('href');
    setTimeout(function () { location.href = href; }, still.matches ? 170 : 600);
  }

  carts.forEach(function (c, i) {
    c.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return; /* let people open it in a new tab */
      e.preventDefault();
      if (i === at) launch(c); else show(i);
    });
    c.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (i === at) launch(c); else show(i); }
    });
  });

  function step(d) { show(at + d); carts[at].focus({ preventScroll: true }); }
  if (prev) prev.addEventListener('click', function () { step(-1); });
  if (next) next.addEventListener('click', function () { step(1); });

  stage.addEventListener('keydown', function (e) {
    var back = document.dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft';
    var fwd = document.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === back) { e.preventDefault(); step(-1); }
    else if (e.key === fwd) { e.preventDefault(); step(1); }
    else if (e.key === 'Home') { e.preventDefault(); show(0); carts[0].focus({ preventScroll: true }); }
    else if (e.key === 'End') { e.preventDefault(); show(carts.length - 1); carts[at].focus({ preventScroll: true }); }
  });

  /* Opening the page on a game you were just looking at starts you on that one. */
  var from = '';
  try { from = sessionStorage.getItem('azwa-cart') || ''; } catch (e) {}
  var start = carts.findIndex(function (c) { return c.getAttribute('href') === from; });
  show(start > 0 ? start : 0, false);
  carts.forEach(function (c) {
    c.addEventListener('click', function () {
      try { sessionStorage.setItem('azwa-cart', c.getAttribute('href')); } catch (e) {}
    });
  });
})();
