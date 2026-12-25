// Studio logo intro, shown when the page opens.
const css = `@font-face { font-family: "Oswald"; font-weight: 700 900; src: url(data:font/woff2;base64,d09GMgABAAAAAAXIABAAAAAACxQAAAVtAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGhwbgmgccgZgP1NUQVQqAGwRCAqIHIY9ATYCJANACyIABCAFg2oHIAwHG/sIKJ4FORnaK7GYYomByKnvjZwSD/B5Uu8nKdOB6M7SutKn9RXOD3n6rwLGpJNdON2ndDNP4A1i/wP0wn7jBCYfjBYbcPybXnQZbvmH+5ku2v4G0thiw0ieSMVbtz0dReNAJzig6Luz8eG1JmiFHeG5ncrYsONHmNl/aQEVQCQSFAVlNQUBZe3FwI+fWFYH7O1rMA+wJZB9AWHbhoAHqAgIEpGioCjyiQS/hqKSVK4rW8bJlLbM6ZO1dBaTOCbnZDVVJmQDw1W0g9zzrCOxICBWEKRqygsSqURepAgIcgpdoGbi6AalYyrl6VAqyx225nQtTCnZnNyYpfla0I+rqasS07JbuPOz69g1pRGXYrl9V6+LF4AwLQTJyUn4InoJckQX4BcD08gUYaWY0GqpCWe2c8MIDDYaL5Tc/+9bcj3CKCBANDbuCrRGECyC+stpDn9o0xCGw0IQIe8CaYEYDxG6nZ5oMVAXF0FkvGKV6vWx8wploqDXkoI/wT3vKY+7061ucn1BrhKELKsWTm1Pbw3UA2E4CJcBNb8EBA8CgWgAj3R+qFSSunWjqeJ6HGJCd0fKRERGIb3w9sei6q2Pygud1mMbcPHp9UfpZSXm11xw5xM2c/dTzcLCC/e4uJt+wc618vi6XRl/4aJNh3Y1HcCdvjNy4ck7NWc7/LjF/PWb9Q/aC9XXhyy4kaoffZTmyqGGcjI85tKkuqlzYs8Wxob4Fqj8oQ/fu86RV7rEjHw53Hd50YU7JPHy7UNhVF21i6FfXxlSxN7F7niWSCNcgwunV+dWgihWf0EYXXfCJu3gnswY6TTrC+av3o+2QfXl5BG7Xj5kOgetx+WQToLKUXVX66rE0reaWTef8KU8ZZWtjkk53HdrKZdkeNcbWw/EIb4WcysSwOLtijHKsMQF7dcY9/TrrID0rke6MqStWzKjRtRG1UWF7BmtbY4MYgts7D87wpHZOl655lij6Y2PrlE2XXO08fRG2+ZA3bRsQ3ysD7/kOnHM+aVhc5KoL5I3OX/4nZFriwdHuezZFRHWAvbM+Hp+3LdcIrOLonb2HJtSVuSvS45t64iHaXePPnvHtFF3Q4e0fXNaGFaPHJraxH9A2WLDmiYlh5EF4dhgGhwojZ7Q3PQeW1SdiGy9cn/lzvA7e9x/U9gm6qZn3Fc1lhv2l9P5x7kQN3ZLzp1b/Hf5pYazfCiNXBqG1mY+GlW2hf4MjmIj95mT5uRyPeJPDXdyc/9481Ge5MKT0vT1uZoyD/rtoab1ELakw/krPuk/OQFBC6stSFFnuaDAgdTU34faOo7gwZVnTv3/U4e+toIqAzzPjZlgkhfFpSQ5kw7efbBmW0247ELDGjXViWcOWFlqF43reOHOJ0Tf10tHv2N3jL0j/tfxbaDswtX57YSoIxoKarkYrYFhwDdxRzgkTVeOKbL8XFVr+G/FOP4RPv75tg2A77754Z5szv+/xP8k/eDkRSDwb0STZojNsxkTBPn82tEamBtNlRaipJPDbRFe13AC0mi6hPBd10DTL0ilZr/vsU5hJ9QPndjhTz1AxgXU1opkGuIk7bGAkr20JynhATxJUPGAJFL0jCTW3UlJoqFXkpyFgTivYWiQClTCdsgPdtPjePmMEmA3aAhGKwbKJoFWnSH9tCoFjdDNpY9WlQAvh369nTBbCIajV0AwBqt1HMYnKAUCMciOYUiP6K4FL7fK77WePsil3wAvD0wQMmWoQDkeZpFynORr40SzQcVK5dFvBEwqHo7yRi2mttCgf+lgn2xcO6zNJA+AF8egVihAJIvGWNH6TByWJAJ+LagYyfrZJBvQvoxKo/6jThDk1jKqr8bnQnb2iBcDAA==) format("woff2"); }
#azwa-intro { position: fixed; inset: 0; z-index: 50; background: #000; display: grid; place-items: center; overflow: hidden; cursor: pointer; }
#azwa-intro .prompt { position: absolute; left: 0; right: 0; bottom: 9vh; text-align: center; color: #fff; font: 500 16px/1.4 system-ui, sans-serif; opacity: .7; transition: opacity .25s; }
#azwa-intro.started .prompt { opacity: 0; }
/* The logo and the word share one centred row, so the logo eases left as the word opens. */
#azwa-intro .group { display: flex; align-items: center; justify-content: center; transition: opacity .8s ease; }
#azwa-intro .logo { display: block; flex: none; position: relative; z-index: 1; width: min(30vh, 30vw); height: min(30vh, 30vw); border-radius: 6px; opacity: 0; transform: scale(.9); will-change: opacity, transform; transition: opacity .9s cubic-bezier(.2,.8,.2,1), transform 1.2s cubic-bezier(.2,.8,.2,1); }
#azwa-intro .word { overflow: hidden; max-width: 0; margin-left: 0; will-change: max-width; transition: max-width 1s cubic-bezier(.2,.8,.2,1), margin-left .9s cubic-bezier(.2,.8,.2,1); }
#azwa-intro .word span { display: block; white-space: nowrap; text-transform: uppercase; color: #fff; font: 800 min(9vh, 8vw)/1.15 "Oswald", Impact, sans-serif; letter-spacing: .14em; margin-right: -.14em; padding-right: .14em; opacity: 0; transform: translateX(-110%); will-change: transform, opacity; transition: transform 1s cubic-bezier(.2,.8,.2,1), opacity .6s ease; }
#azwa-intro.show-logo .logo { opacity: 1; transform: none; }
#azwa-intro.show-word .word { max-width: 70vw; margin-left: 2.2vh; }
#azwa-intro.show-word .word span { opacity: 1; transform: none; }
#azwa-intro.fade .group { opacity: 0; }
#azwa-intro.skip .group { opacity: 0; transition: none; }`;
const html = `<div id="azwa-intro">
  <div class="group"><img class="logo" alt="AZWA" src="data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDAwIDEwMDAiPjxkZWZzPjxnIGlkPSJMIj48cG9seWxpbmUgcG9pbnRzPSI4MCw5NDAgODAsNjEgMzUwLDkzNiIvPjxwb2x5bGluZSBwb2ludHM9IjgwLDU4NiAzOTAsNDkwIi8+PHBvbHlsaW5lIHBvaW50cz0iMTgwLDcwIDUzMCw3MCAyNzAsMzcwIDQ0OSwzNjAiLz48cG9seWxpbmUgcG9pbnRzPSI2MjAsNjEgNDE5LDc4MCA1ODAsNTcxIDU1OSw5MTggODMwLDcwIi8+PHBvbHlsaW5lIHBvaW50cz0iNjYwLDk0MCA5MzAsNTAgOTIwLDk0MCIvPjxwb2x5bGluZSBwb2ludHM9Ijc3OSw1ODIgOTIwLDYwMCIvPjwvZz48L2RlZnM+PHJlY3Qgd2lkdGg9IjEwMDAiIGhlaWdodD0iMTAwMCIgZmlsbD0iI0ZGNTc1NyIvPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iI0I4MkUzQSIgc3Ryb2tlLXdpZHRoPSI1NiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIj48dXNlIGhyZWY9IiNMIiB4PSIxOCIgeT0iMTgiLz48dXNlIGhyZWY9IiNMIiB4PSIxNyIgeT0iMTciLz48dXNlIGhyZWY9IiNMIiB4PSIxNiIgeT0iMTYiLz48dXNlIGhyZWY9IiNMIiB4PSIxNSIgeT0iMTUiLz48dXNlIGhyZWY9IiNMIiB4PSIxNCIgeT0iMTQiLz48dXNlIGhyZWY9IiNMIiB4PSIxMyIgeT0iMTMiLz48dXNlIGhyZWY9IiNMIiB4PSIxMiIgeT0iMTIiLz48dXNlIGhyZWY9IiNMIiB4PSIxMSIgeT0iMTEiLz48dXNlIGhyZWY9IiNMIiB4PSIxMCIgeT0iMTAiLz48dXNlIGhyZWY9IiNMIiB4PSI5IiB5PSI5Ii8+PHVzZSBocmVmPSIjTCIgeD0iOCIgeT0iOCIvPjx1c2UgaHJlZj0iI0wiIHg9IjciIHk9IjciLz48dXNlIGhyZWY9IiNMIiB4PSI2IiB5PSI2Ii8+PHVzZSBocmVmPSIjTCIgeD0iNSIgeT0iNSIvPjx1c2UgaHJlZj0iI0wiIHg9IjQiIHk9IjQiLz48dXNlIGhyZWY9IiNMIiB4PSIzIiB5PSIzIi8+PHVzZSBocmVmPSIjTCIgeD0iMiIgeT0iMiIvPjx1c2UgaHJlZj0iI0wiIHg9IjEiIHk9IjEiLz48L2c+PGcgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjRkZGRkZGIiBzdHJva2Utd2lkdGg9IjU2IiBzdHJva2UtbGluZWNhcD0icm91bmQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiPjx1c2UgaHJlZj0iI0wiLz48L2c+PC9zdmc+"><div class="word"><span>Studios</span></div></div>
  <div class="prompt">Press any key</div>
</div>`;
export let introOn = false;
export function playIntro(onStart, onDone) {
  introOn = true; const style = document.createElement('style'); style.textContent = css; document.head.append(style); document.body.insertAdjacentHTML('beforeend', html);
  const intro = document.getElementById('azwa-intro');
  let state = 'waiting', timers = [], audio = null, skipped = false;

  // Soft, low whoosh: filtered noise sweeping down over a quiet sine wave.
  function whoosh() {
    if (!audio) return;
    const now = audio.currentTime, length = 2.6;
    const buffer = audio.createBuffer(1, audio.sampleRate * length, audio.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = audio.createBufferSource(), filter = audio.createBiquadFilter(), noiseGain = audio.createGain();
    noise.buffer = buffer;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(150, now + length);
    noiseGain.gain.setValueAtTime(.0001, now);
    noiseGain.gain.exponentialRampToValueAtTime(.34, now + .35);
    noiseGain.gain.exponentialRampToValueAtTime(.0001, now + length);
    noise.connect(filter).connect(noiseGain).connect(audio.destination);
    const sine = audio.createOscillator(), sineGain = audio.createGain();
    sine.frequency.setValueAtTime(170, now);
    sine.frequency.exponentialRampToValueAtTime(80, now + length);
    sineGain.gain.setValueAtTime(.0001, now);
    sineGain.gain.exponentialRampToValueAtTime(.09, now + .4);
    sineGain.gain.exponentialRampToValueAtTime(.0001, now + length);
    sine.connect(sineGain).connect(audio.destination);
    noise.start(now); sine.start(now);
    noise.stop(now + length); sine.stop(now + length);
  }

  const at = (seconds, action) => timers.push(setTimeout(action, seconds * 1000));

  function start() {
    state = 'playing'; onStart();
    try { audio = new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (error) { audio = null; }
    intro.classList.add('started');
    at(.3, () => intro.classList.add('show-logo'));
    at(1.3, () => { intro.classList.add('show-word'); whoosh(); });
    at(3.6, () => intro.classList.add('fade'));
    at(4.4, finish);
  }

  function finish() {
    if (state === 'done') return;
    state = 'done';
    timers.forEach(clearTimeout);
    intro.style.cursor = 'default';
    if (audio) setTimeout(() => audio.close(), skipped ? 0 : 300);
    removeEventListener('keydown', input, true); introOn = false; onDone();
    intro.style.transition = 'opacity .7s'; intro.style.pointerEvents = 'none'; requestAnimationFrame(() => { intro.style.opacity = 0; }); setTimeout(() => intro.remove(), 750);
  }

  function input(event) {
    event.stopPropagation(); if (event.type === 'keydown') event.preventDefault();
    if (event.repeat || state === 'done') return;
    if (state === 'waiting') return start();
    skipped = true;
    intro.classList.add('skip');
    finish();
  }
  addEventListener('keydown', input, true);
  intro.addEventListener('pointerdown', input);
}
