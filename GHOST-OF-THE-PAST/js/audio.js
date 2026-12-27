/* All sound is made live: a soft felt piano, rain, the clock and small house noises. */
const Sound = (() => {
  let ac, music, fx, verb, rain, tune = null, timer, next = 0, step = 0, clockOn = false, tick = 0, creakAt = 0;
  const vol = { music: .7, sound: .7 };
  const noise = s => { const b = ac.createBuffer(1, ac.sampleRate * s, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
  function start() {
    if (ac) { ac.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    ac = new C(); const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    music = ac.createGain(); fx = ac.createGain(); music.connect(out); fx.connect(out);
    verb = ac.createConvolver(); const b = ac.createBuffer(2, ac.sampleRate * 2.8, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
    verb.buffer = b; const vg = ac.createGain(); vg.gain.value = .32; verb.connect(vg); vg.connect(music);
    const n = ac.createBufferSource(); n.buffer = noise(4); n.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220;
    rain = ac.createGain(); rain.gain.value = 0; n.connect(lp); lp.connect(hp); hp.connect(rain); rain.connect(fx); n.start();
    setVol(); creakAt = ac.currentTime + 14; timer = setInterval(run, 60);
    document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
  }
  const setVol = (k, v) => { if (k) vol[k] = v; if (ac) { music.gain.setTargetAtTime(vol.music, ac.currentTime, .05); fx.gain.setTargetAtTime(vol.sound, ac.currentTime, .05); } };
  function piano(m, t, v = .3, len = 3) {
    if (!ac) return; const f = 440 * Math.pow(2, (m - 69) / 12), o = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 + v * 3200;
    [[1, 1], [2.001, .42], [3.004, .16], [4.01, .07], [5.02, .03]].forEach(([h, a]) => { const s = ac.createOscillator(), g = ac.createGain(); s.frequency.value = f * h; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len / Math.sqrt(h)); s.connect(g); g.connect(lp); s.start(t); s.stop(t + len); });
    o.gain.value = v * .34; lp.connect(o); o.connect(music); o.connect(verb);
  }
  // [beat, note, loudness], 32 beats a loop
  const lh = (chords, v) => chords.flatMap((c, i) => c.map((n, j) => [i * 4 + j * (j > 1 ? 1 : 1), n, v]));
  const TUNES = {
    cold: { bpm: 58, notes: [...lh([[38, 45, 53], [34, 41, 50], [41, 48, 57], [36, 43, 52], [38, 45, 53], [31, 43, 50], [33, 45, 49], [38, 45, 50]], .2),
      [1.5, 69, .34], [3, 65, .3], [3.5, 64, .26], [4, 62, .34], [8.5, 69, .3], [10, 72, .34], [11, 69, .28], [12, 67, .34], [16.5, 65, .32], [18, 69, .32], [19, 74, .36], [20, 70, .34], [22, 67, .28], [24, 64, .32], [26, 61, .28], [28, 62, .34]] },
    colder: { bpm: 50, notes: [...lh([[38, 45], [34, 41], [31, 38], [33, 40], [38, 45], [34, 46], [31, 43], [33, 45]], .18), [2, 77, .24], [4, 74, .24], [9, 70, .22], [12, 69, .26], [18, 77, .22], [20, 76, .24], [25, 74, .22], [28, 69, .26], [30, 73, .18]] },
    warm: { bpm: 72, notes: [...lh([[41, 48, 57, 60], [34, 46, 53, 58], [41, 48, 57, 60], [36, 48, 55, 58], [38, 50, 57, 62], [34, 46, 53, 58], [36, 48, 55, 60], [41, 48, 53, 57]], .22),
      [0, 72, .4], [1.5, 69, .34], [2, 72, .36], [4, 74, .4], [6, 70, .34], [8, 72, .4], [9.5, 69, .34], [10, 65, .34], [12, 67, .4], [16, 69, .4], [17.5, 74, .4], [18, 77, .42], [20, 74, .38], [22, 70, .34], [24, 72, .4], [25, 70, .34], [26, 67, .34], [28, 65, .42]] }
  };
  function run() {
    if (!ac || ac.state !== 'running') return; const now = ac.currentTime;
    if (tune) { const T = TUNES[tune], b = 60 / T.bpm; if (next < now) next = now + .1; while (next < now + .3) { T.notes.forEach(n => { if (n[0] >= step && n[0] < step + .5) piano(n[1], next + (n[0] - step) * b + Math.random() * .015, n[2], n[1] < 55 ? 4.5 : 3.4); }); next += b / 2; step = (step + .5) % 32; } }
    if (clockOn && now > tick) { tap(tick = now + .02, 1900, .035); tap(tick + 1, 1500, .03); tick += 2; }
    if (creakAt && now > creakAt) { creakAt = now + 24 + Math.random() * 30; if (tune !== 'warm') { creak(); api.oncue && api.oncue('A floorboard creaks'); } }
  }
  function tap(t, f, v) { const s = ac.createBufferSource(); s.buffer = noise(.03); const q = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = 6; const g = ac.createGain(); g.gain.setValueAtTime(v * 12, t); g.gain.exponentialRampToValueAtTime(.001, t + .03); s.connect(q); q.connect(g); g.connect(fx); s.start(t); }
  function creak() { const t = ac.currentTime, o = ac.createOscillator(), q = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(112, t + .5); o.frequency.linearRampToValueAtTime(84, t + .9); q.type = 'bandpass'; q.frequency.value = 640; q.Q.value = 5; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .15); g.gain.linearRampToValueAtTime(.03, t + .5); g.gain.linearRampToValueAtTime(0, t + .95); o.connect(q); q.connect(g); g.connect(fx); o.start(t); o.stop(t + 1); }
  function knock(v) { [0, .34].forEach(d => { const t = ac.currentTime + d, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(82, t + .09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g); g.connect(fx); o.start(t); o.stop(t + .18); tap(t, 520, v * .3); }); }
  function swish(f, v, d) { const t = ac.currentTime, s = ac.createBufferSource(); s.buffer = noise(d); const q = ac.createBiquadFilter(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .8; const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d); s.connect(q); q.connect(g); g.connect(fx); s.start(t); }
  const FX = {
    take: () => { swish(2600, .08, .14); piano(81, ac.currentTime, .16, 1.2); }, paper: () => swish(3800, .12, .22), look: () => tap(ac.currentTime, 900, .03), no: () => { tap(ac.currentTime, 300, .12); tap(ac.currentTime + .12, 260, .1); },
    unlock: () => { tap(ac.currentTime, 2200, .1); tap(ac.currentTime + .14, 1200, .14); setTimeout(creak, 260); }, wind: () => { for (let i = 0; i < 7; i++) tap(ac.currentTime + i * .13, 1700, .07); }, water: () => swish(1500, .16, 1.4), plop: () => { swish(700, .16, .25); tap(ac.currentTime, 420, .1); }, plate: () => { piano(88, ac.currentTime, .14, .5); tap(ac.currentTime, 3000, .08); },
    chime: () => { for (let i = 0; i < 7; i++) { piano(57, ac.currentTime + i * .75, .5, 3); piano(64, ac.currentTime + i * .75, .18, 2); } }, stir: () => swish(900, .05, .3), knock: () => knock(.5), knockfar: () => knock(.2), tear: () => { [0, .05, .09, .16, .24].forEach(d => tap(ac.currentTime + d, 3200 + d * 9000, .12)); setTimeout(() => swish(3400, .3, .5), 420); }, thunk: () => tap(ac.currentTime, 240, .3), badleft: () => [[0, 41], [.5, 46], [1, 48], [1.5, 47], [2.1, 44], [2.7, 41]].forEach(q => piano(q[1], ac.currentTime + q[0], .4, 2.6)), note: () => piano(65, ac.currentTime, .6, 6), good: () => [65, 69, 72, 77].forEach((n, i) => piano(n, ac.currentTime + i * .16, .34, 3))
  };
  const api = {
    key(m) { if (ac && ac.state === 'running') piano(m, ac.currentTime, .5, 3.2); },
    start, setVol, vol, oncue: null,
    fx(n) { if (ac && ac.state === 'running') FX[n](); },
    scene(v, dry) { if (!ac) return; const T = { title: 'cold', hall: 'cold', kitchen: 'colder', cook: 'warm', stir: 'warm', table: 'warm', quarrel: 'colder', living: 'cold', sami: 'colder', fort: 'warm' }[v]; if (T !== tune) { tune = T; step = 0; next = ac.currentTime + 1.2; } rain.gain.setTargetAtTime(dry ? 0 : { title: .1, hall: .085, kitchen: .05 }[v] || 0, ac.currentTime, .8); },
    clock(b) { clockOn = b; }, silence() { tune = null; }
  };
  return api;
})();
