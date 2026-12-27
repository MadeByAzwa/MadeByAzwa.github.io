// Azwa Studios intro. playIntro(onStart, onDone): onStart runs on the first press, when sound is allowed.
function playIntro(onStart, onDone) {
  const lines = '<polyline points="80,940 80,61 350,936"/><polyline points="80,586 390,490"/><polyline points="180,70 530,70 270,370 449,360"/><polyline points="620,61 419,780 580,571 559,918 830,70"/><polyline points="660,940 930,50 920,940"/><polyline points="779,582 920,600"/>';
  const shadow = Array.from({ length: 18 }, (_, i) => `<use href="#azwa-L" x="${18 - i}" y="${18 - i}"/>`).join(''), g = c => `<g fill="none" stroke="${c}" stroke-width="56" stroke-linecap="round" stroke-linejoin="round">`;
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches, el = document.createElement('div'); el.id = 'azwa';
  el.innerHTML = `<style>#azwa{position:fixed;inset:0;z-index:50;background:#000;display:flex;align-items:center;justify-content:center;cursor:pointer;--e:cubic-bezier(.2,.8,.2,1);user-select:none}
#azwa .r{display:flex;align-items:center;transition:opacity .8s}#azwa svg{display:block;width:30vmin;height:30vmin;border-radius:2vmin;opacity:0;transform:scale(.9);transition:opacity .9s var(--e),transform .9s var(--e);position:relative;z-index:1}
#azwa .w{overflow:hidden;width:0;transition:width 1.4s var(--e)}#azwa .w span{display:block;padding-left:4vmin;font:700 min(9vh,8.4vw)/1.2 Oswald,Impact,sans-serif;letter-spacing:.14em;color:#fff;white-space:nowrap;width:max-content;transform:translateX(-100%);transition:transform 1.4s var(--e)}
#azwa p{position:absolute;left:0;right:0;bottom:8vh;text-align:center;max-width:none;color:#8a8a8a;font:400 16px Barlow,sans-serif;transition:opacity .3s}
#azwa.a svg{opacity:1;transform:none}#azwa.b .w span{transform:none}#azwa.c .r{opacity:0}#azwa.a p,#azwa.s p{opacity:0}</style>
<div class="r"><svg viewBox="0 0 1000 1000" role="img" aria-label="AZWA"><defs><g id="azwa-L">${lines}</g></defs><rect width="1000" height="1000" fill="#FF5757"/>${g('#B82E3A')}${shadow}</g>${g('#FFFFFF')}<use href="#azwa-L"/></g></svg><div class="w"><span>STUDIOS</span></div></div><p>${matchMedia('(pointer:coarse)').matches ? 'Tap to start' : 'Press any key'}</p>`;
  document.body.append(el); if (still) el.querySelector('svg').style.transform = 'none';
  let on = false, over = false; const T = [], at = (s, f) => T.push(setTimeout(f, s * 1000)); let vol;
  const end = () => { if (over) return; over = true; T.forEach(clearTimeout); if (vol) vol.stop(); removeEventListener('keydown', press, true); el.style.transition = 'opacity .7s'; el.style.opacity = 0; el.style.pointerEvents = 'none'; setTimeout(() => el.remove(), 750); onDone(); };
  const press = e => {
    if (e.type === 'keydown' && (e.repeat || /^(Shift|Control|Alt|Meta|Tab)/.test(e.key))) return; e.preventDefault(); e.stopPropagation(); if (on) return end(); on = true; const ac = onStart(); el.classList.add('s');
    at(.3, () => el.classList.add('a')); at(1.3, () => { const w = el.querySelector('.w'), s = w.firstChild; if (still) { w.style.transition = s.style.transition = 'none'; } w.style.width = s.offsetWidth + 'px'; el.classList.add('b'); vol = whoosh(ac); }); at(3.6, () => el.classList.add('c')); at(4.4, end);
  };
  function whoosh(ac) {
    if (!ac) return; const t = ac.currentTime, o = ac.createGain(), b = ac.createBuffer(1, ac.sampleRate * 2.7, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), s = ac.createOscillator(), sg = ac.createGain(); n.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(520, t); f.frequency.exponentialRampToValueAtTime(150, t + 2.6); s.frequency.setValueAtTime(170, t); s.frequency.exponentialRampToValueAtTime(80, t + 2.6); sg.gain.value = .22;
    o.gain.setValueAtTime(.0001, t); o.gain.linearRampToValueAtTime(.5, t + .35); o.gain.exponentialRampToValueAtTime(.0008, t + 2.6); n.connect(f); f.connect(o); s.connect(sg); sg.connect(o); o.connect(ac.destination); n.start(t); s.start(t); n.stop(t + 2.7); s.stop(t + 2.7);
    return { stop() { o.gain.cancelScheduledValues(ac.currentTime); o.gain.setTargetAtTime(0, ac.currentTime, .06); } };
  }
  el.addEventListener('pointerdown', press); addEventListener('keydown', press, true);
}
