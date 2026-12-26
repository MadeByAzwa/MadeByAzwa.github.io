/* =========================================================
   AZWA — easter eggs
   - Tap the big AZWA logo on the home page 5 times,
     or type the Konami code (↑ ↑ ↓ ↓ ← → ← → B A),
     to play AZWA Run.
   - Type "azwa" anywhere and the logo does a spin.
   - Open the browser console for a hello.
   ========================================================= */
(function () {
  'use strict';

  /* ---------- console hello ---------- */
  try {
    console.log('%cAZWA', 'font: 900 40px Archivo, Arial; color: #fff; background: #ff5757; padding: 6px 16px; border-radius: 8px; text-shadow: 4px 4px 0 #b82e3a');
    console.log('%cSmall company, big ideas.\nLooking around? Try tapping the big logo on the home page five times.', 'font: 14px Inter, Arial; color: #ff5757');
  } catch (e) {}

  const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

  /* ---------- logo spin when you type "azwa" ---------- */
  function spin() {
    document.querySelectorAll('.brand img, .hero-mark').forEach((el) => {
      el.classList.remove('egg-spin'); void el.offsetWidth; el.classList.add('egg-spin');
    });
  }

  /* ---------- key sequences ---------- */
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let keys = [];
  let word = '';
  document.addEventListener('keydown', (e) => {
    if (typing(e.target) || document.getElementById('azwa-run')) return;
    const k = (e.key || '').toLowerCase();
    keys = keys.concat(k).slice(-KONAMI.length);
    if (keys.join() === KONAMI.join()) { keys = []; openGame(); return; }
    if (k.length === 1) {
      word = (word + k).slice(-4);
      if (word === 'azwa') { word = ''; spin(); }
    }
  });

  /* ---------- 5 taps on the home page logo ---------- */
  const mark = document.querySelector('.hero-mark');
  if (mark) {
    let taps = 0, timer = null;
    mark.addEventListener('click', () => {
      taps += 1;
      clearTimeout(timer);
      timer = setTimeout(() => { taps = 0; }, 1500);
      mark.classList.remove('egg-tap'); void mark.offsetWidth; mark.classList.add('egg-tap');
      if (taps >= 5) { taps = 0; openGame(); }
    });
  }

  /* =========================================================
     AZWA Run — jump the AZWA block over the obstacles.
     Space, ↑, W, a click or a tap jumps; you can jump again
     once in the air. Esc closes.
     ========================================================= */
  function openGame() {
    if (document.getElementById('azwa-run')) return;
    const last = document.activeElement;
    let best = 0;
    try { best = parseInt(localStorage.getItem('azwa-run-best'), 10) || 0; } catch (e) {}

    const wrap = document.createElement('div');
    wrap.id = 'azwa-run';
    wrap.className = 'egg-overlay';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 'egg-title');
    wrap.innerHTML =
      '<div class="egg-panel">' +
        '<div class="egg-head"><h2 id="egg-title">AZWA Run</h2>' +
        '<button type="button" class="egg-close" aria-label="Close">×</button></div>' +
        '<canvas class="egg-canvas" aria-label="AZWA Run game"></canvas>' +
        '<div class="egg-foot"><p class="egg-help">Tap, click or press Space to jump. Jump again in the air.</p>' +
        '<p class="egg-score"><span>Score</span> <b class="egg-s">0</b> · <span>Best</span> <b class="egg-b">0</b></p></div>' +
      '</div>';
    document.body.appendChild(wrap);
    document.documentElement.classList.add('egg-open');

    const cv = wrap.querySelector('canvas');
    const ctx = cv.getContext('2d');
    const sEl = wrap.querySelector('.egg-s');
    const bEl = wrap.querySelector('.egg-b');
    const close = wrap.querySelector('.egg-close');
    bEl.textContent = String(best);
    close.focus();

    const W = 720, H = 300, GROUND = 250;
    let dpr = 1;
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();

    const P = { x: 90, y: GROUND - 40, s: 40, vy: 0, jumps: 0, rot: 0 };
    let things = [], dust = [], speed, score, dist, spawnIn, state, t, raf = 0, prev = 0, flash = 0;

    function reset() {
      things = []; dust = []; speed = 300; score = 0; dist = 0; spawnIn = 1; t = 0; flash = 0;
      P.y = GROUND - P.s; P.vy = 0; P.jumps = 0; P.rot = 0;
      state = 'ready';
    }
    reset();

    function jump() {
      if (state === 'over') { if (t > 0.5) { reset(); state = 'run'; } return; }
      if (state === 'ready') state = 'run';
      if (P.jumps < 2) {
        P.vy = P.jumps ? -620 : -700; P.jumps += 1;
        for (let i = 0; i < 6; i++) dust.push({ x: P.x + P.s / 2, y: P.y + P.s, vx: (Math.random() - .5) * 160, vy: -Math.random() * 120, life: .4 });
      }
    }

    function spawn() {
      const r = Math.random();
      if (r < 0.55) {
        const h = 26 + Math.random() * 30;
        things.push({ type: 'block', x: W + 20, y: GROUND - h, w: 22 + Math.random() * 18, h });
      } else if (r < 0.8) {
        const n = 1 + (Math.random() * 3 | 0);
        things.push({ type: 'spikes', x: W + 20, y: GROUND - 22, w: n * 22, h: 22 });
      } else {
        things.push({ type: 'bird', x: W + 20, y: GROUND - 95 - Math.random() * 40, w: 34, h: 18, ph: 0 });
      }
      if (Math.random() < 0.6) things.push({ type: 'gem', x: W + 120 + Math.random() * 80, y: GROUND - 120 - Math.random() * 50, w: 16, h: 16, got: false });
      spawnIn = Math.max(0.55, 1.4 - speed / 900) + Math.random() * 0.6;
    }

    function hit(a, b, pad) {
      return a.x + pad < b.x + b.w && a.x + a.s - pad > b.x && a.y + pad < b.y + b.h && a.y + a.s - pad > b.y;
    }

    function update(dt) {
      t += dt;
      if (flash > 0) flash -= dt;
      dust.forEach((d) => { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 600 * dt; d.life -= dt; });
      dust = dust.filter((d) => d.life > 0);
      if (state !== 'run') return;
      speed += 9 * dt;
      dist += speed * dt;
      score = Math.floor(dist / 40);
      P.vy += 2000 * dt;
      P.y += P.vy * dt;
      if (P.y >= GROUND - P.s) { P.y = GROUND - P.s; P.vy = 0; P.jumps = 0; P.rot = Math.round(P.rot / (Math.PI / 2)) * (Math.PI / 2); }
      else P.rot += 7 * dt;
      spawnIn -= dt;
      if (spawnIn <= 0) spawn();
      things.forEach((o) => { o.x -= speed * dt; if (o.type === 'bird') { o.ph += dt * 10; o.x -= 40 * dt; } });
      things = things.filter((o) => o.x + o.w > -40);
      for (const o of things) {
        if (o.type === 'gem') {
          if (!o.got && hit(P, o, 0)) { o.got = true; dist += 400; flash = 0.15; }
          continue;
        }
        if (hit(P, o, 6)) {
          state = 'over'; t = 0;
          if (score > best) { best = score; try { localStorage.setItem('azwa-run-best', String(best)); } catch (e) {} }
          bEl.textContent = String(best);
          for (let i = 0; i < 16; i++) dust.push({ x: P.x + P.s / 2, y: P.y + P.s / 2, vx: (Math.random() - .5) * 400, vy: (Math.random() - .8) * 400, life: .7 });
          break;
        }
      }
      sEl.textContent = String(score);
    }

    function block(x, y, s, rot) {
      ctx.save();
      ctx.translate(x + s / 2, y + s / 2); ctx.rotate(rot);
      ctx.fillStyle = '#b82e3a'; roundRect(-s / 2 + 4, -s / 2 + 4, s, s, 7); ctx.fill();
      ctx.fillStyle = '#ff5757'; roundRect(-s / 2, -s / 2, s, s, 7); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const k = s / 40;
      ctx.beginPath(); ctx.moveTo(-12 * k, 13 * k); ctx.lineTo(-12 * k, -13 * k); ctx.lineTo(-4 * k, 13 * k);
      ctx.moveTo(-12 * k, 3 * k); ctx.lineTo(-3 * k, 0);
      ctx.moveTo(2 * k, 13 * k); ctx.lineTo(9 * k, -13 * k); ctx.lineTo(13 * k, 13 * k); ctx.stroke();
      ctx.restore();
    }
    function roundRect(x, y, w, h, r) {
      ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function draw() {
      ctx.fillStyle = flash > 0 ? '#2a1517' : '#141416'; ctx.fillRect(0, 0, W, H);
      // far dunes
      ctx.fillStyle = '#1d1d21';
      for (let i = 0; i < 6; i++) {
        const x = ((i * 180 - dist * 0.2) % 1080 + 1080) % 1080 - 180;
        ctx.beginPath(); ctx.moveTo(x, GROUND); ctx.quadraticCurveTo(x + 90, GROUND - 70, x + 180, GROUND); ctx.fill();
      }
      // ground
      ctx.fillStyle = '#2b2b31'; ctx.fillRect(0, GROUND, W, H - GROUND);
      ctx.fillStyle = '#ff5757'; ctx.fillRect(0, GROUND, W, 3);
      ctx.fillStyle = '#3a3a42';
      for (let i = 0; i < 24; i++) { const x = ((i * 40 - dist) % 960 + 960) % 960 - 40; ctx.fillRect(x, GROUND + 14 + (i % 3) * 10, 14, 3); }
      // things
      for (const o of things) {
        if (o.type === 'block') { ctx.fillStyle = '#e8e8ec'; roundRect(o.x, o.y, o.w, o.h, 4); ctx.fill(); ctx.fillStyle = '#b9b9c2'; ctx.fillRect(o.x, o.y + o.h - 6, o.w, 6); }
        else if (o.type === 'spikes') {
          ctx.fillStyle = '#e8e8ec';
          for (let i = 0; i < o.w / 22; i++) { ctx.beginPath(); ctx.moveTo(o.x + i * 22, GROUND); ctx.lineTo(o.x + i * 22 + 11, o.y); ctx.lineTo(o.x + i * 22 + 22, GROUND); ctx.fill(); }
        } else if (o.type === 'bird') {
          ctx.strokeStyle = '#e8e8ec'; ctx.lineWidth = 4; ctx.lineCap = 'round';
          const f = Math.sin(o.ph) * 8;
          ctx.beginPath(); ctx.moveTo(o.x, o.y + 8 - f); ctx.lineTo(o.x + 17, o.y + 10); ctx.lineTo(o.x + 34, o.y + 8 - f); ctx.stroke();
        } else if (o.type === 'gem' && !o.got) {
          ctx.save(); ctx.translate(o.x + 8, o.y + 8 + Math.sin(t * 5 + o.x) * 3); ctx.rotate(Math.PI / 4);
          ctx.fillStyle = '#ff5757'; ctx.fillRect(-6, -6, 12, 12); ctx.restore();
        }
      }
      // player
      block(P.x, P.y, P.s, P.rot);
      // dust
      ctx.fillStyle = '#ff8a8a';
      dust.forEach((d) => { ctx.globalAlpha = Math.max(0, d.life / .7); ctx.fillRect(d.x, d.y, 4, 4); });
      ctx.globalAlpha = 1;
      // big score
      ctx.fillStyle = '#ffffff'; ctx.font = '800 28px Archivo, Arial, sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(String(score).padStart(5, '0'), W - 20, 44);
      if (state !== 'run') {
        ctx.fillStyle = 'rgba(20,20,22,.6)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
        ctx.font = '900 44px Archivo, Arial, sans-serif';
        ctx.fillText(state === 'over' ? String(score) : 'AZWA', W / 2, 130);
        ctx.font = '600 18px Inter, Arial, sans-serif'; ctx.fillStyle = '#ff5757';
        ctx.fillText(state === 'over' ? '↻' : '▶', W / 2, 170);
      }
    }

    function frame(now) {
      const dt = Math.min(0.033, (now - prev) / 1000 || 0);
      prev = now;
      update(dt); draw();
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame((n) => { prev = n; frame(n); });

    function onKey(e) {
      const k = e.key;
      if (k === 'Escape') { e.preventDefault(); shut(); return; }
      if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') {
        if (e.target === close && k === ' ') return;
        e.preventDefault(); jump();
      }
      if (k === 'Tab') { e.preventDefault(); close.focus(); }
    }
    function onVis() { if (document.hidden && state === 'run') { state = 'ready'; } }
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
    wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) shut(); });
    close.addEventListener('click', shut);
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('resize', size);

    function shut() {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', size);
      wrap.remove();
      document.documentElement.classList.remove('egg-open');
      if (last && last.focus) last.focus();
    }
  }

  window.AZWA_EGG = { play: openGame, spin };
})();
