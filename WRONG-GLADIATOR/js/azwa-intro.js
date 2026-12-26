/*!
 * Azwa Studios logo intro
 * Drop-in: include this file, then call
 *   playIntro(onStart, onDone)
 * onStart(audioContext) runs on the player's first key press or click (sound is unlocked then).
 * onDone() runs when the intro ends and starts fading away, so the title screen is revealed under it.
 * Returns a Promise that resolves once the intro has fully gone.
 */
(function (global) {
  'use strict';

  var EASE = 'cubic-bezier(.2,.8,.2,1)';
  var T = { logoIn: 300, slide: 1300, fadeOut: 3600, end: 4400 }; // ms after the first press
  var ID = 'azwa-intro';

  // The official "Pop 3D" logo. Only the internal id is renamed ("L" -> "azwa-L")
  // so it can't clash with an id already on your page; the drawing is unchanged.
  var LOGO_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" aria-hidden="true"><defs><g id="azwa-L"><polyline points="80,940 80,61 350,936"/><polyline points="80,586 390,490"/><polyline points="180,70 530,70 270,370 449,360"/><polyline points="620,61 419,780 580,571 559,918 830,70"/><polyline points="660,940 930,50 920,940"/><polyline points="779,582 920,600"/></g></defs><rect width="1000" height="1000" fill="#FF5757"/><g fill="none" stroke="#B82E3A" stroke-width="56" stroke-linecap="round" stroke-linejoin="round">' +
    (function () { var s = ''; for (var i = 18; i >= 1; i--) s += '<use href="#azwa-L" x="' + i + '" y="' + i + '"/>'; return s; })() +
    '</g><g fill="none" stroke="#FFFFFF" stroke-width="56" stroke-linecap="round" stroke-linejoin="round"><use href="#azwa-L"/></g></svg>';

  var CSS =
    '#' + ID + '{position:fixed;inset:0;z-index:2147483000;background:#000;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:pointer;transition:opacity .5s ' + EASE + ';-webkit-user-select:none;user-select:none}' +
    '#' + ID + '.az-gone{opacity:0;pointer-events:none}' +
    '#' + ID + ' .az-stage{transition:opacity .8s ' + EASE + '}' +
    '#' + ID + '.az-out .az-stage{opacity:0}' +
    '#' + ID + ' .az-by{text-align:center;color:#fff;font:400 clamp(15px,2.8vh,28px)/1 Oswald,Impact,sans-serif;letter-spacing:.06em;margin-bottom:4vh;opacity:0;transition:opacity .9s ' + EASE + '}#' + ID + '.az-logo-in .az-by{opacity:.85}' +
    '#' + ID + ' .az-row{display:flex;align-items:center;transform:translateX(var(--az-shift,0px))}' +
    '#' + ID + '.az-slid .az-row{transform:translateX(0);transition:transform 1.1s ' + EASE + '}' +
    '#' + ID + ' .az-logo{position:relative;z-index:2;width:30vmin;height:30vmin;flex:none;border-radius:7%;overflow:hidden;opacity:0;transform:scale(.9);transition:opacity .9s ' + EASE + ',transform .9s ' + EASE + '}' +
    '#' + ID + ' .az-logo svg{display:block;width:100%;height:100%}' +
    '#' + ID + '.az-logo-in .az-logo{opacity:1;transform:scale(1)}' +
    '#' + ID + ' .az-clip{position:relative;z-index:1;overflow:hidden;padding-left:4vmin}' +
    '#' + ID + ' .az-word{display:block;color:#fff;font-family:Oswald,Impact,"Arial Narrow Bold","Arial Narrow",sans-serif;font-weight:700;text-transform:uppercase;font-size:9vh;line-height:1;letter-spacing:.14em;margin-right:-.14em;white-space:nowrap;transform:translateX(calc(-100% - 4vmin - 2px));opacity:0}' +
    '#' + ID + '.az-slid .az-word{transform:translateX(0);opacity:1;transition:transform 1.1s ' + EASE + ',opacity .5s ' + EASE + '}' +
    '#' + ID + ' .az-prompt{position:absolute;left:0;right:0;bottom:8vh;text-align:center;color:#8a8a8a;font:500 clamp(12px,1.8vh,16px)/1.4 system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.08em;transition:opacity .4s ' + EASE + ';animation:az-pulse 2.4s ease-in-out infinite}' +
    '#' + ID + '.az-started .az-prompt{opacity:0;animation:none}' +
    '@keyframes az-pulse{0%,100%{opacity:.55}50%{opacity:1}}' +
    // Reduced motion: no scaling, sliding or pulsing, keep the fades
    '@media (prefers-reduced-motion:reduce){' +
      '#' + ID + ' .az-row{transform:none!important;transition:none!important}' +
      '#' + ID + ' .az-logo{transform:none!important}' +
      '#' + ID + ' .az-word{transform:none!important}' +
      '#' + ID + ' .az-prompt{animation:none;opacity:.8}' +
    '}';

  function ensureFont() {
    if (document.querySelector('link[data-azwa-font]')) return;
    try {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Oswald:wght@700&display=swap';
      l.setAttribute('data-azwa-font', '');
      document.head.appendChild(l);
    } catch (e) { /* Impact fallback is fine */ }
  }

  function ensureStyle() {
    if (document.getElementById(ID + '-style')) return;
    var s = document.createElement('style');
    s.id = ID + '-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  /* ---------- sound: soft low whoosh, ~2.6 s, made in code ---------- */
  function whoosh(ctx, when, out) {
    var dur = 2.6, attack = 0.35;
    // white noise
    var len = Math.ceil(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var noise = ctx.createBufferSource(); noise.buffer = buf;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(520, when);
    lp.frequency.exponentialRampToValueAtTime(150, when + dur);
    var ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, when);
    ng.gain.linearRampToValueAtTime(0.5, when + attack);
    ng.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    noise.connect(lp); lp.connect(ng); ng.connect(out);
    // quiet sine underneath
    var osc = ctx.createOscillator(); osc.type = 'sine';
    osc.frequency.setValueAtTime(170, when);
    osc.frequency.exponentialRampToValueAtTime(80, when + dur);
    var og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, when);
    og.gain.linearRampToValueAtTime(0.12, when + attack);
    og.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(og); og.connect(out);
    noise.start(when); noise.stop(when + dur + 0.05);
    osc.start(when); osc.stop(when + dur + 0.05);
  }

  var active = null;

  function playIntro(onStart, onDone, opts) {
    opts = opts || {};
    if (active) return active.promise;
    ensureStyle(); ensureFont();

    var resolveDone;
    var promise = new Promise(function (r) { resolveDone = r; });

    var root = document.createElement('div');
    root.id = ID;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', 'Azwa Studios intro. Press any key to start.');
    root.innerHTML =
      '<div class="az-stage">' + (opts.by ? '<div class="az-by">' + opts.by + '</div>' : '') + '<div class="az-row">' +
        '<div class="az-logo">' + LOGO_SVG + '</div>' +
        '<div class="az-clip"><span class="az-word">Studios</span></div>' +
      '</div></div>' +
      '<div class="az-prompt">' + (opts.prompt || 'Press any key') + '</div>';
    document.body.appendChild(root);

    var row = root.querySelector('.az-row');
    var clip = root.querySelector('.az-clip');
    // keep the logo centred before the slide: shift the row right by half the word's width
    function measure() { row.style.setProperty('--az-shift', (clip.offsetWidth / 2) + 'px'); }
    measure();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (!root.classList.contains('az-slid')) measure(); });
    addEventListener('resize', measure);

    var started = false, finished = false, timers = [], ctx = null, master = null;
    var startTime = 0;

    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }

    function finish(fast) {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout); timers = [];
      if (master && ctx) {
        try { var n = ctx.currentTime; master.gain.cancelScheduledValues(n); master.gain.setValueAtTime(master.gain.value, n); master.gain.linearRampToValueAtTime(0.0001, n + (fast ? 0.25 : 0.4)); } catch (e) {}
      }
      root.classList.add('az-out', 'az-gone');
      if (fast) root.style.transitionDuration = '.3s';
      try { if (typeof onDone === 'function') onDone(); } catch (e) { setTimeout(function () { throw e; }); }
      setTimeout(cleanup, fast ? 320 : 520);
    }

    function cleanup() {
      removeEventListener('keydown', onPress, true);
      removeEventListener('pointerdown', onPress, true);
      removeEventListener('resize', measure);
      if (root.parentNode) root.parentNode.removeChild(root);
      active = null;
      resolveDone();
    }

    function start() {
      started = true;
      startTime = performance.now();
      root.classList.add('az-started');
      try {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (AC && opts.sound !== false) {
          ctx = opts.audioContext || new AC();
          if (ctx.resume) ctx.resume();
          master = ctx.createGain(); master.gain.value = opts.volume == null ? 1 : opts.volume; master.connect(ctx.destination);
          whoosh(ctx, ctx.currentTime + T.slide / 1000, master);
        }
      } catch (e) { ctx = null; }
      try { if (typeof onStart === 'function') onStart(ctx); } catch (e) { setTimeout(function () { throw e; }); }

      at(T.logoIn, function () { root.classList.add('az-logo-in'); });
      at(T.slide, function () { measure(); void row.offsetWidth; root.classList.add('az-slid'); });
      at(T.fadeOut, function () { root.classList.add('az-out'); });
      at(T.end, function () { finish(false); });
    }

    function onPress(e) {
      if (finished) return;
      // keep the intro's key presses and clicks away from the game underneath
      e.stopImmediatePropagation();
      if (e.type === 'keydown' && e.repeat) return;
      if (e.cancelable && (e.type === 'pointerdown' || e.key === ' ' || e.key === 'Enter')) e.preventDefault();
      if (!started) start(); else finish(true);
    }

    addEventListener('keydown', onPress, true);
    addEventListener('pointerdown', onPress, true);
    root.tabIndex = -1;
    try { root.focus({ preventScroll: true }); } catch (e) {}

    active = { promise: promise, skip: function () { if (!started) start(); finish(true); } };
    return promise;
  }

  global.playIntro = playIntro;
  global.AzwaIntro = { playIntro: playIntro, skip: function () { if (active) active.skip(); } };
})(window);

