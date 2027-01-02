/* Flair: the AZWA mark leans toward the cursor and catches the light.
   Everything here is decoration — the page is complete without it. */
(function () {
  var still = matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.mark-side').forEach(function (g) { g.classList.add('shown'); });

  document.querySelectorAll('[data-tilt]').forEach(function (box) {
    if (still.matches) return;
    var frame = 0;
    function move(e) {
      var p = e.touches ? e.touches[0] : e;
      if (frame) return;
      frame = requestAnimationFrame(function () {
        frame = 0;
        var r = box.getBoundingClientRect();
        var x = (p.clientX - r.left) / r.width, y = (p.clientY - r.top) / r.height;
        box.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        box.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        box.style.setProperty('--ry', ((x - .5) * 26).toFixed(2) + 'deg');
        box.style.setProperty('--rx', ((.5 - y) * 20).toFixed(2) + 'deg');
      });
    }
    box.addEventListener('pointerenter', function () { box.classList.add('is-lit'); });
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerleave', function () {
      box.classList.remove('is-lit');
      box.style.setProperty('--ry', '0deg');
      box.style.setProperty('--rx', '0deg');
    });
  });
})();
