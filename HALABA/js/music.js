// The music: an oud, a ney and hand drums, played live by the game and following what happens in it. All original
import { Sound, rng } from './util.js';

const D3 = 50, HIJAZ = [0, 1, 4, 5, 7, 8, 10]; // D hijaz: D Eb F# G A Bb C
const note = d => D3 + Math.floor(d / 7) * 12 + HIJAZ[((d % 7) + 7) % 7], hz = m => 440 * 2 ** ((m - 69) / 12);
// Phrases are written in sixteenths over two bars: [step, scale degree, length]
const P = {
  calm: [
    [[0, 7, 4], [4, 8, 2], [6, 9, 4], [10, 8, 2], [12, 7, 6], [20, 6, 2], [22, 5, 2], [24, 4, 6]],
    [[0, 4, 3], [3, 5, 1], [4, 6, 4], [8, 7, 6], [16, 8, 2], [18, 7, 2], [20, 6, 2], [22, 5, 2], [24, 4, 8]],
    [[0, 2, 3], [3, 3, 1], [4, 4, 4], [10, 3, 2], [12, 2, 2], [14, 1, 2], [16, 0, 8], [26, 1, 2], [28, 2, 4]],
    [[2, 9, 2], [4, 10, 4], [8, 9, 2], [10, 8, 2], [12, 9, 4], [18, 8, 1], [19, 7, 1], [20, 8, 4], [24, 7, 8]],
    [[0, 4, 2], [2, 3, 2], [4, 2, 4], [8, 3, 1], [9, 2, 1], [10, 1, 2], [12, 0, 8], [22, -1, 2], [24, 0, 8]]],
  fight: [
    [[0, 0, 2], [2, 0, 1], [3, 1, 1], [4, 2, 2], [6, 1, 2], [8, 0, 2], [10, 0, 1], [11, 1, 1], [12, 2, 2], [14, 3, 2], [16, 4, 3], [19, 3, 1], [20, 2, 2], [22, 1, 2], [24, 0, 4], [28, -1, 2], [30, 0, 2]],
    [[0, 4, 2], [2, 4, 1], [3, 5, 1], [4, 4, 2], [6, 3, 2], [8, 2, 2], [10, 3, 2], [12, 4, 4], [16, 5, 2], [18, 4, 1], [19, 3, 1], [20, 2, 2], [22, 1, 2], [24, 0, 6]],
    [[0, 7, 3], [3, 8, 1], [4, 7, 2], [6, 6, 2], [8, 5, 2], [10, 4, 2], [12, 5, 4], [16, 4, 1], [17, 5, 1], [18, 4, 2], [20, 3, 2], [22, 2, 2], [24, 1, 2], [26, 2, 2], [28, 0, 4]]],
  dark: [[[0, 0, 8], [12, 1, 4], [16, 0, 12]], [[4, 4, 6], [12, 3, 2], [14, 2, 2], [16, 1, 10]], [[0, -3, 8], [10, -2, 2], [12, -1, 4], [18, 0, 10]], [[8, 5, 4], [12, 4, 8], [24, 1, 6]]]
};
// Drum patterns over one bar of 16: D low, T high, k soft, z shaker
const R = { maqsum: 'D.zT.zT.D.zzT.zk', soft: 'D..k..T.D..kT...', saidi: 'D.TkT.D.D.zkT.kk', malfuf: 'D.zT.zT.D.zT.zTk', war: 'D.DkT.DkD.DkTkTk', deep: 'D.........k.....', daf: 'D..zk.z.D.z.k.zz' };
const MOOD = {
  feast: { bpm: 112, drum: ['soft', 'maqsum'], tune: 'calm', oud: 1, ney: .9, drone: .5, drums: 1 }, title: { bpm: 84, drum: ['soft'], tune: 'calm', oud: 1, ney: .5, drone: 1, drums: .55 }, town: { bpm: 92, drum: ['soft', 'maqsum'], tune: 'calm', oud: .9, ney: .75, drone: .8, drums: .6 }, road: { bpm: 104, drum: ['maqsum', 'saidi'], tune: 'calm', oud: 1, ney: .4, drone: .7, drums: 1 },
  fight: { bpm: 122, drum: ['saidi', 'maqsum', 'malfuf'], tune: 'fight', oud: .85, ney: 0, drone: .6, drums: 1.1, bass: 1 }, boss: { bpm: 134, drum: ['war', 'saidi'], tune: 'fight', oud: .95, ney: .5, drone: 1.1, drums: 1.3, bass: 1.3, low: 1 },
  deep: { bpm: 72, drum: ['deep', 'daf'], tune: 'dark', oud: .8, ney: .55, drone: 1.3, drums: .7 }, deepfight: { bpm: 114, drum: ['daf', 'war'], tune: 'dark', oud: .9, ney: 0, drone: 1.1, drums: 1.15, bass: 1 }, chase: { bpm: 146, drum: ['malfuf'], tune: 'fight', oud: 1, ney: 0, drone: .5, drums: 1.15, bass: .8 },
  build: { bpm: 80, drum: ['deep'], tune: 'calm', oud: .7, ney: 0, drone: .5, drums: .3 }, rest: { bpm: 80, drum: ['soft'], tune: 'calm', oud: .7, ney: .35, drone: .8, drums: .45 }, end: { bpm: 66, drum: ['deep'], tune: 'calm', oud: .9, ney: 1, drone: 1, drums: .4 }
};
export const music = {
  vol: .6, drumsOnly: false, mood: '', want: 'title', next: 0, step: 0, heat: 0, bufs: {}, r: rng(Date.now() & 65535),
  setup() {
    const c = this.c = Sound.ctx; if (!c) return false; const out = this.out = c.createGain(); out.gain.value = 0; const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 4; out.connect(lim); lim.connect(c.destination); this.duck = c.createGain(); this.duck.connect(out);
    const n = c.sampleRate * 1.7 | 0, ir = c.createBuffer(2, n, c.sampleRate); for (let h = 0; h < 2; h++) { const d = ir.getChannelData(h); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y += (Math.random() * 2 - 1 - y) * (.75 - k * .6); d[i] = y * (1 - k) ** 2.6; } } const v = c.createConvolver(); v.buffer = ir; this.wet = c.createGain(); this.wet.gain.value = .3; this.wet.connect(v); v.connect(this.duck);
    this.tuned = c.createGain(); this.tuned.connect(this.duck); this.tuned.connect(this.wet); this.skin = c.createGain(); this.skin.connect(this.duck); const sw = c.createGain(); sw.gain.value = .35; this.skin.connect(sw); sw.connect(this.wet);
    this.drone = c.createGain(); this.drone.gain.value = 0; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 340; this.drone.connect(this.tuned); f.connect(this.drone); for (const [m, g, t] of [[38, .11, 'sawtooth'], [38.06, .09, 'sawtooth'], [45, .06, 'triangle'], [26, .1, 'sine']]) { const o = c.createOscillator(), a = c.createGain(); o.type = t; o.frequency.value = hz(m); a.gain.value = g; o.connect(a); a.connect(f); o.start(); } const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = .11; lg.gain.value = 120; l.connect(lg); lg.connect(f.frequency); l.start();
    this.drums(); this.next = c.currentTime + .15; return true;
  },
  make(sec, fn) { const c = this.c, n = c.sampleRate * sec | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); fn(d, n, c.sampleRate); let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i])); if (m) for (let i = 0; i < n; i++) d[i] *= .9 / m; return b; },
  drums() {
    const T = Math.PI * 2, N = () => Math.random() * 2 - 1, B = this.bufs; B.D = this.make(.55, (d, n, sr) => { let ph = 0, y = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += T * (62 + 70 * Math.exp(-t * 32)) / sr; y += (N() - y) * .08; d[i] = Math.sin(ph) * Math.exp(-t * 7.5) + y * Math.exp(-t * 60) * 1.6; } });
    B.T = this.make(.22, (d, n, sr) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = N(); y += (w - y) * .55; d[i] = (Math.sin(T * 415 * t) * .7 + Math.sin(T * 688 * t) * .5 + Math.sin(T * 1120 * t) * .3) * Math.exp(-t * 34) + (w - y) * Math.exp(-t * 55) * .9; } }); B.k = this.make(.12, (d, n, sr) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = N(); y += (w - y) * .5; d[i] = Math.sin(T * 520 * t) * Math.exp(-t * 60) * .6 + (w - y) * Math.exp(-t * 80); } });
    B.z = this.make(.16, (d, n, sr) => { let y = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = N(); y += (w - y) * .8; d[i] = (w - y) * (Math.exp(-t * 38) + .35 * Math.sin(t * 900) * Math.exp(-t * 22)); } });
  },
  // A plucked string: noise circling in a short loop. The oud has pairs of strings, so each note is two of them
  pluck(m) { const k = 'o' + m; return this.bufs[k] ||= this.make(m < 50 ? 1.7 : 1.35, (d, n, sr) => { for (const [cent, amp, at] of [[-4, 1, 0], [5, .8, 260]]) { const per = sr / (hz(m) * 2 ** (cent / 1200)) - .61, L = Math.floor(per), fr = per - L, q = new Float32Array(L + 1); let lp = 0; for (let i = 0; i <= L; i++) { lp += (Math.random() * 2 - 1 - lp) * .5; q[i] = lp * (i % 7 < 4 ? 1 : .55); } let j = 0, y = 0; const keep = .9955 - Math.max(0, m - 50) * .00012; for (let i = 0; i < n - at; i++) { const a = q[j], b = q[(j + 1) % (L + 1)], x = a + (b - a) * (1 - fr); y += (x - y) * .62; q[j] = y * keep; d[i + at] += a * amp; j = (j + 1) % (L + 1); } } const f = Math.min(n, sr * .25 | 0); for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f; }); },
  hit(b, at, g, to, pan = 0, rate = 1) { const c = this.c, s = c.createBufferSource(), a = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = rate; a.gain.value = g; p.pan.value = pan; s.connect(a); a.connect(p); p.connect(to); s.start(at); },
  ney(m, at, len, g) { const c = this.c, o = c.createOscillator(), h = c.createOscillator(), a = c.createGain(), ha = c.createGain(), v = c.createOscillator(), vg = c.createGain(), b = c.createBufferSource(), bf = c.createBiquadFilter(), bg = c.createGain(), f = hz(m); o.type = 'sine'; h.type = 'triangle'; o.frequency.setValueAtTime(f * .965, at); o.frequency.exponentialRampToValueAtTime(f, at + .09); h.frequency.value = f * 2; ha.gain.value = .13; v.frequency.value = 5.1; vg.gain.setValueAtTime(0, at); vg.gain.linearRampToValueAtTime(f * .011, at + Math.min(len, .7)); v.connect(vg); vg.connect(o.frequency); b.buffer = Sound.noise; b.loop = true; bf.type = 'bandpass'; bf.frequency.value = f * 2; bf.Q.value = 2; bg.gain.value = .22; a.gain.setValueAtTime(0, at); a.gain.linearRampToValueAtTime(g, at + .07); a.gain.setValueAtTime(g, at + Math.max(.08, len - .12)); a.gain.linearRampToValueAtTime(0, at + len + .1); o.connect(a); h.connect(ha); ha.connect(a); b.connect(bf); bf.connect(bg); bg.connect(a); a.connect(this.tuned); for (const q of [o, h, v, b]) { q.start(at); q.stop(at + len + .15); } },
  choose(l) { let q; do q = l[this.r() * l.length | 0]; while (l.length > 1 && q === this.was); return this.was = q; },
  // Called every frame. level: how loud right now, heat 0-1: how wild the crowd is
  update(dt, want, heat = 0, quiet = false) {
    if (!this.out && !(Sound.ctx && this.setup())) return; const c = this.c; this.want = MOOD[want] ? want : 'town'; this.heat = heat; const v = this.vol * (quiet ? .45 : 1) * 1.1; this.out.gain.setTargetAtTime(v, c.currentTime, .25); if (this.vol <= 0) { this.next = Math.max(this.next, c.currentTime + .1); return; } if (this.next < c.currentTime - .4) this.next = c.currentTime + .06;
    this.tuned.gain.setTargetAtTime(this.drumsOnly ? 0 : 1, c.currentTime, .1); while (this.next < c.currentTime + .28) this.play();
  },
  play() {
    const i = this.step % 32, at = this.next; if (i % 16 === 0 && this.mood !== this.want) { this.mood = this.want; this.step = 0; this.bars = 0; this.phrase = null; this.next = at; this.drone.gain.setTargetAtTime(MOOD[this.mood].drone * (this.drumsOnly ? 0 : .5), at, .8); return this.play1(0, at); } this.play1(i, at);
  },
  play1(i, at) {
    const M = MOOD[this.mood], six = 60 / M.bpm / 4, swing = i % 2 ? six * .06 : 0, t = at + swing, hot = this.heat; if (i === 0) { this.bars++; this.pat = R[M.drum[Math.floor((this.bars - 1) / 4) % M.drum.length]]; this.phrase = this.bars % 4 === 0 && M.tune !== 'fight' ? null : this.choose(P[M.tune]); this.lead = M.ney && this.r() < M.ney * .6; this.drone.gain.setTargetAtTime(M.drone * (this.drumsOnly ? 0 : .5), at, .8); }
    const k = this.pat[i % 16], g = M.drums * (.85 + this.r() * .2); if (k === 'D') this.hit(this.bufs.D, t, .62 * g, this.skin, 0, M.low ? .82 : 1); if (k === 'T') this.hit(this.bufs.T, t, .34 * g, this.skin, .15, .97 + this.r() * .06); if (k === 'k') this.hit(this.bufs.k, t, .2 * g, this.skin, -.15); if (k === 'z' || (hot > .55 && i % 2 === 0)) this.hit(this.bufs.z, t, .1 * g, this.skin, -.35); if (hot > .75 && k === '.' && this.r() < .5) this.hit(this.bufs.k, t, .13 * g, this.skin, .3); if (this.bars % 4 === 0 && i >= 28 && M.drums > .9) this.hit(i % 2 ? this.bufs.k : this.bufs.T, t, .28 * g, this.skin, .1, 1 + (i - 28) * .04);
    if (!this.drumsOnly) {
      if (M.bass && (i % 8 === 0 || i % 8 === 3 || i % 8 === 6)) this.hit(this.pluck(M.low && i >= 24 ? 39 : 38), t, .36 * M.bass, this.tuned); if (this.phrase) for (const [s, d, l] of this.phrase) if (s === i) { const m = note(d); if (this.lead) this.ney(m + 24, t, l * six * .95, .085); if (!this.lead || i % 8 === 0) { const w = .4 * M.oud * (.82 + this.r() * .3) * (this.lead ? .5 : 1); this.hit(this.pluck(m), t, w, this.tuned, -.12); if (l >= 6 && this.r() < .55 && M.tune !== 'dark') for (let z = 1; z < l; z++) this.hit(this.pluck(m), t + z * six, w * .42 * (1 - z / l * .5), this.tuned, -.12); if (l >= 4 && this.r() < .3) this.hit(this.pluck(m - 12), t + .012, w * .7, this.tuned, -.12); } if (hot > .6 && M.tune === 'fight') this.hit(this.pluck(m + 12), t, .16, this.tuned, .25); }
    }
    this.step = (this.step + 1) % 32; this.next = at + six;
  }
};
// No sound from a tab nobody is looking at
document.addEventListener('visibilitychange', () => { const c = Sound.ctx; if (c) document.hidden ? c.suspend() : c.resume(); });
