// The score: a lyre, a bowed string, a flute, a horn and drums, all played live by code. One theme runs through everything.
const N = n => 440 * Math.pow(2, (n - 69) / 12);
// One tune, sixteen bars, one speed, for the whole game. Moods never swap the music: they only bring players in and out of it.
const BPM = 72, E16 = 60 / BPM / 4, BARS = 16;
const THEME = [[62, 2], [65, 1], [67, 1], [69, 3], [72, 1], [69, 2], [67, 2], [65, 1], [67, 1], [69, 1], [65, 1], [64, 2], [60, 2], [62, 4], [62, 2], [65, 1], [67, 1], [69, 3], [74, 1], [72, 2], [69, 2], [67, 1], [65, 1], [64, 1], [60, 1], [62, 4], [0, 4], [65, 2], [67, 2], [69, 4], [67, 2], [64, 2], [62, 4]]; // note, length in beats
const Dm = [38, 45, 53], C = [36, 43, 52], Bb = [34, 41, 50], F = [41, 48, 57], Am = [33, 45, 52], CHORDS = [Dm, F, C, Bb, Am, Dm, Dm, F, F, C, Dm, Dm, Bb, F, C, Dm]; // the chord under each bar of the tune
const AT = {}; { let b = 0; for (const [n, l] of THEME) { if (n) AT[b] = [n, l]; b += l; } }
const up = n => n % 12 === 5 ? n + 1 : n % 12 === 0 ? n + 1 : n % 12 === 10 ? n + 1 : n; // the same tune, turned to a happy key for coming home
// who plays in each mood: held strings, lyre, tune on the lyre, flute, horn, running strings, big drums, small drum, heartbeat
export const MOODS = {
  none: {}, title: { pad: 1, lyre: .7, tune: 1, horn: .5 }, quiet: { pad: 1, lyre: .75 }, dead: { pad: .9, lyre: .4 }, after: { pad: 1, tune: 1, lyre: .4 },
  wild: { pad: .9, lyre: 1, tune: .75, flute: .8 }, town: { pad: .7, lyre: 1, tune: 1, flute: .8, tap: 1 }, home: { pad: 1, lyre: 1, tune: 1, flute: 1, major: 1 },
  tense: { pad: 1, lyre: .5, run: .6, heart: 1 }, battle: { pad: .6, run: .95, drums: .72, horn: 1 }, boss: { pad: .7, run: 1.05, drums: .8, horn: 1.1, heart: .7 } };
const PARTS = ['pad', 'lyre', 'tune', 'flute', 'horn', 'run', 'drums', 'tap', 'heart'], LEVEL = { pad: 1.35, lyre: 1.45, tune: 1.3, flute: 1.35, horn: 1, run: 1, drums: 1, tap: 1.2, heart: 1 }, HEAT = { tense: 1, battle: 2, boss: 3 }, NOW = { none: 1, title: 1, home: 1, dead: 1, after: 1 };
export class Music {
  constructor(ctx, dest) {
    this.c = ctx; this.vol = ctx.createGain(); this.vol.connect(dest); this.to = null; this.bus = ctx.createGain(); this.bus.connect(this.vol); this.mood = 'none'; this.step = 0; this.next = 0; this.notes = {}; this.want = null; this.wantT = 0; this.major = 0;
    const len = ctx.sampleRate * 2.6, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.8); } const cv = ctx.createConvolver(); cv.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .34; this.bus.connect(cv); cv.connect(wet); wet.connect(this.vol);
    this.part = {}; this.on = {}; for (const k of PARTS) { const g = this.part[k] = ctx.createGain(); g.gain.value = 0; g.connect(this.bus); this.on[k] = 0; }
    const nb = this.nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  string(n) { // a plucked string, worked out once per note
    if (this.notes[n]) return this.notes[n]; const sr = this.c.sampleRate, L = Math.floor(sr * 2.4), b = this.c.createBuffer(1, L, sr), d = b.getChannelData(0), p = Math.max(2, Math.round(sr / N(n))), r = new Float32Array(p); let lp = 0; for (let i = 0; i < p; i++) { lp += .45 * ((Math.random() * 2 - 1) - lp); r[i] = lp; }
    for (let i = 0; i < L; i++) { const j = i % p, k = (j + 1) % p; d[i] = r[j]; r[j] = (r[j] * .52 + r[k] * .48) * .9962; } b.tune = N(n) * (p - .48) / sr; return this.notes[n] = b;
  }
  env(t, a, peak, d, dest = this.to) { const g = this.c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(.0001, t + a, d); g.connect(dest); return g; }
  pluck(n, t, v = .5, pan = 0) { if (!n) return; const s = this.c.createBufferSource(); s.buffer = this.string(n); s.playbackRate.value = s.buffer.tune; const g = this.env(t, .003, v, .9), p = this.c.createStereoPanner ? this.c.createStereoPanner() : null; if (p) { p.pan.value = pan; s.connect(p); p.connect(g); } else s.connect(g); s.start(t); s.stop(t + 2.4); }
  bow(n, t, dur, v, cut = 700, type = 'sawtooth') { const f = this.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(cut * .5, t); f.frequency.linearRampToValueAtTime(cut, t + dur * .4); const g = this.c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * .3); g.gain.setValueAtTime(v, t + dur * .7); g.gain.linearRampToValueAtTime(.0001, t + dur * 1.15); f.connect(g); g.connect(this.to); for (const dt of [-4, 5]) { const o = this.c.createOscillator(), l = this.c.createOscillator(), lg = this.c.createGain(); o.type = type; o.frequency.value = N(n); o.detune.value = dt; l.frequency.value = 4.6; lg.gain.value = 5; l.connect(lg); lg.connect(o.detune); o.connect(f); o.start(t); l.start(t); o.stop(t + dur * 1.2); l.stop(t + dur * 1.2); } }
  flute(n, t, dur, v) { if (!n) return; const g = this.env(t, .09, v, .12), o = this.c.createOscillator(), h = this.c.createOscillator(), hg = this.c.createGain(), s = this.c.createBufferSource(), bp = this.c.createBiquadFilter(), sg = this.c.createGain(); g.gain.cancelScheduledValues(t + .1); g.gain.setTargetAtTime(v * .8, t + .1, .2); g.gain.setTargetAtTime(.0001, t + dur * .85, .07); o.frequency.value = N(n); h.frequency.value = N(n) * 2; hg.gain.value = .16; s.buffer = this.nb; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = N(n) * 2; bp.Q.value = 6; sg.gain.value = .2; o.connect(g); h.connect(hg); hg.connect(g); s.connect(bp); bp.connect(sg); sg.connect(g); for (const x of [o, h, s]) { x.start(t); x.stop(t + dur + .5); } }
  horn(n, t, dur, v) { if (!n) return; const f = this.c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(260, t); f.frequency.linearRampToValueAtTime(1050, t + .16); f.frequency.linearRampToValueAtTime(620, t + dur); const g = this.c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .1); g.gain.setValueAtTime(v * .85, t + dur * .8); g.gain.linearRampToValueAtTime(.0001, t + dur + .15); f.connect(g); g.connect(this.to); for (const d of [-6, 0, 7]) { const o = this.c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(N(n) * .985, t); o.frequency.linearRampToValueAtTime(N(n), t + .09); o.detune.value = d; o.connect(f); o.start(t); o.stop(t + dur + .2); } }
  drum(t, v, f = 78, dur = .32) { const o = this.c.createOscillator(), g = this.env(t, .002, v, dur * .35); o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f * .62, t + .16); o.connect(g); o.start(t); o.stop(t + dur * 3); const s = this.c.createBufferSource(), l = this.c.createBiquadFilter(), g2 = this.env(t, .001, v * .4, .025); s.buffer = this.nb; l.type = 'lowpass'; l.frequency.value = f * 11; s.connect(l); l.connect(g2); s.start(t, Math.random() * .5, .2); }
  set(m) { // rising danger is heard at once; calm waits until the danger has really gone, so the music never flickers
    if (!MOODS[m] || m === this.mood) { this.want = null; return; } const t = this.c.currentTime; if (this.want !== m) { this.want = m; this.wantT = t; }
    const a = HEAT[this.mood] || 0, b = HEAT[m] || 0, wait = NOW[m] || this.mood === 'none' || NOW[this.mood] ? 0 : b > a ? .15 : b < a ? 7 : 3; if (t - this.wantT >= wait) this.mix(m, t);
  }
  mix(m, t, hard) { const o = MOODS[m]; this.mood = m; this.want = null; this.major = o.major || 0; for (const k of PARTS) { const v = (o[k] || 0) * LEVEL[k], g = this.part[k].gain, tc = hard ? .02 : v > this.on[k] ? (HEAT[m] ? .25 : 1.1) : m === 'none' ? .3 : 1.4; g.setTargetAtTime(v, t, tc); this.on[k] = v; if (v) this[k + 'T'] = 1e9; else if (this[k + 'T'] > 1e8) this[k + 'T'] = t + 6; } }
  live(k, t) { return (this[k + 'T'] || 0) > t; }
  tick(vol, quiet) { // plan a second ahead, so a slow moment in the game never makes the music stumble
    const t = this.c.currentTime; this.vol.gain.setTargetAtTime(vol * (quiet > 0 ? .5 : 1), t, quiet > 0 ? .15 : .9); if (!this.next) this.next = t + .1; while (this.next < t) { this.next += E16; this.step++; } while (this.next < t + 1) { this.play(this.next); this.step++; this.next += E16; }
  }
  play(t) { // one sixteenth of a bar
    const s = this.step, q = s % 16, bar = Math.floor(s / 16) % BARS, round = Math.floor(s / 16 / BARS) % 2, M = this.major ? up : n => n, ch = (this.major && CHORDS[bar] === C ? Am : CHORDS[bar]).map(M), beat = q / 4, e = E16, soft = 1 + (Math.random() - .5) * .12, note = q % 4 === 0 ? AT[bar * 4 + beat] : null, L = k => { this.to = this.part[k]; return this.live(k, t); };
    if (L('pad') && q === 0) { this.bow(ch[0], t, e * 16, .05, 480); this.bow(ch[1], t, e * 16, .032, 600); this.bow(ch[2], t, e * 16, .024, 720); }
    if (L('lyre') && q % 2 === 0) { const i = [0, 1, 2, 3, 2, 1, 2, 1][q / 2], n = i === 3 ? ch[0] + 24 : ch[i] + 12; this.pluck(n, t, (q === 0 ? .2 : q === 8 ? .16 : .11) * soft, i % 2 ? .3 : -.3); }
    if (L('tune') && note) this.pluck(M(note[0]), t, .36 * soft, .12);
    if (L('flute') && note && round === 1) this.flute(M(note[0]) + 12, t, note[1] * e * 4, .038);
    if (L('horn') && note) { this.horn(M(note[0]) - 12, t, note[1] * e * 3.8, .05); if (note[1] > 1) this.horn(ch[1], t, note[1] * e * 3.8, .022); }
    if (L('run')) this.bow(ch[0] + (q % 8 === 6 ? 19 : 12), t, e * .85, q % 4 === 0 ? .06 : q % 2 ? .028 : .04, 900);
    if (L('drums')) { const k = [1, 0, 0, .7, 0, 0, .8, 0, 1, 0, 0, .7, 0, 0, .8, 0][q], h = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, .5, .5][q]; if (k) this.drum(t, .42 * k * soft, 62, .4); if (h) this.drum(t, .24 * h * soft, 126, .2); if (bar % 4 === 3 && q > 11) this.drum(t, .1 + (q - 11) * .04, 98, .2); }
    if (L('tap') && (q === 0 || q === 6 || q === 12)) this.drum(t, (q ? .06 : .1) * soft, 130, .12);
    if (L('heart') && (q % 8 === 0 || q % 8 === 1)) this.drum(t, q % 8 ? .16 : .26, 52, .3);
  }
}
