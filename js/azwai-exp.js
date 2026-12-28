/* =========================================================
   AZWA admin — Experiments tab
   Runs private files that you add yourself. They're kept in your
   private database (studio/…), never on the website.
   ========================================================= */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id), PART = 280000, items = {}; let ctx = null, now = null, ready = false;
  const get = async (id) => { let v = null; try { v = await ctx.store.getStudio(id); } catch (e) { /* use this browser */ } if (v == null) { try { v = JSON.parse(localStorage.getItem('azwa-studio-' + id) || 'null'); } catch (e) { /* nothing saved */ } } return v; };
  const put = async (id, v) => { try { await ctx.store.setStudio(id, v); return 'all'; } catch (e) { try { localStorage.setItem('azwa-studio-' + id, JSON.stringify(v)); return 'here'; } catch (x) { return 'no'; } } };
  const say = (t) => { $('ex-msg').textContent = t; };
  function run(code) { return new Promise((ok, no) => { const u = URL.createObjectURL(new Blob([code], { type: 'text/javascript' })), s = document.createElement('script'); s.src = u; s.onload = () => { URL.revokeObjectURL(u); s.remove(); ok(); }; s.onerror = () => { s.remove(); no(new Error('That file couldn\'t be opened.')); }; document.head.appendChild(s); }); }
  async function load(id) { const a = await get('exp-code-' + id + '-0'); if (!a) return false; let t = a.d; for (let i = 1; i < a.n; i++) { const p = await get('exp-code-' + id + '-' + i); if (!p) return false; t += p.d; } await run(t); return true; }
  async function save(id, code) { const n = Math.ceil(code.length / PART); let all = true; for (let i = 0; i < n; i++) if (await put('exp-code-' + id + '-' + i, { n, d: code.slice(i * PART, (i + 1) * PART) }) !== 'all') all = false; const L = (await get('exp-list')) || []; if (!L.includes(id)) L.push(id); await put('exp-list', L); return all; }
  function show(id) { if (now) now.close(); const box = $('ex-stage'); box.textContent = ''; now = items[id].open(box, { h: ctx.h, connect: window.AzwaAdminAI.connect, get, put, resetIdle: ctx.resetIdle, models: { light: window.AzwaMaker.M.light, strong: window.AzwaMaker.M.good } }); paint(id); }
  function paint(cur) { const b = $('ex-names'); b.textContent = ''; Object.keys(items).forEach((id) => b.appendChild(ctx.h('button', { type: 'button', class: 'ai-chip', 'aria-pressed': String(id === cur), text: items[id].name, onclick: () => { if (id !== cur && !(now && now.busy())) show(id); } }))); }
  async function open(c) {
    ctx = c; if (!ready) {
      ready = true; $('ex-file').addEventListener('change', async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (now && now.busy()) return say('Finish the run first.'); say('Opening…'); try { const code = await f.text(); let id = null; const was = window.AzwaExp.add; window.AzwaExp.add = (x) => { id = x.id; was(x); }; try { await run(code); } finally { window.AzwaExp.add = was; } if (!id) throw new Error('That isn\'t an experiment file.'); show(id); say('Saving…'); say(await save(id, code) ? 'Saved privately to your account. It opens by itself next time.' : 'Open. Saved in this browser only, because your database didn\'t accept it. Publish the newest firestore.rules in Firebase to fix that.'); } catch (x) { say(x.message); } });
      $('tab-exp').addEventListener('click', async () => { if (Object.keys(items).length) return; say('Loading…'); let any = false; for (const id of (await get('exp-list')) || []) { try { any = await load(id) || any; } catch (e) { /* skip it */ } } const k = Object.keys(items)[0]; if (k) show(k); say(k ? '' : 'Nothing here yet. Add an experiment file.'); });
    }
  }
  function close() { if (now) now.close(); now = null; if (!ready) return; for (const k in items) delete items[k]; $('ex-stage').textContent = ''; $('ex-names').textContent = ''; }
  window.AzwaExp = { add(x) { items[x.id] = x; }, open, close };
})();
