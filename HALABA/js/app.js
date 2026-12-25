// The website as an app: it can be installed, it starts without the internet, and it takes a new version when there is one
(() => {
  const FILE = location.protocol === 'file:', $ = id => document.getElementById(id); let ask = null, fresh = null; window.HALABA_FILE = FILE;
  const lang = () => document.documentElement.lang === 'ar', say = (en, ar) => lang() ? ar : en, standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  const paint = () => { const b = $('install'); if (!b) return; b.hidden = !(fresh || (ask && !standalone())); b.textContent = fresh ? say('Update HALABA', 'حدّث حلبة') : say('Install HALABA', 'ثبّت حلبة'); };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; paint(); }); addEventListener('appinstalled', () => { ask = null; paint(); });
  addEventListener('DOMContentLoaded', () => {
    const row = $('play')?.parentElement; if (!row) return; const b = document.createElement('button'); b.id = 'install'; b.className = 'alt'; b.hidden = true; b.setAttribute('data-raw', ''); row.insertBefore(b, $('online').nextSibling); paint(); new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    b.onclick = async () => { if (fresh) { fresh.postMessage('go'); return; } const q = ask; ask = null; if (!q) return; q.prompt(); const r = await q.userChoice.catch(() => 0); if (r?.outcome !== 'accepted') ask = null; paint(); };
  });
  try { navigator.storage?.persist?.(); } catch (e) { } if (FILE || !('serviceWorker' in navigator)) return;
  let had = !!navigator.serviceWorker.controller, once = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had) { had = true; return; } if (!once) { once = true; location.reload(); } });
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(r => { const see = w => w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) { fresh = w; paint(); } }); if (r.waiting && navigator.serviceWorker.controller) { fresh = r.waiting; paint(); } r.addEventListener('updatefound', () => see(r.installing)); setInterval(() => r.update().catch(() => { }), 36e5); }).catch(e => console.warn(e)));
})();
