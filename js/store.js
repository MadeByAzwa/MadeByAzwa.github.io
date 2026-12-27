/* =========================================================
   AZWA — data store
   One small API used by the order form, the feedback form
   and the admin panel. It talks to Firebase (Firestore +
   Auth) when js/config.js has Firebase settings, and to the
   browser's own storage otherwise (demo mode).
   ========================================================= */
(function () {
  'use strict';

  const CFG = window.AZWA_CONFIG || {};
  const FB_VERSION = '10.12.2';
  const FB = 'https://www.gstatic.com/firebasejs/' + FB_VERSION + '/';

  const ORDER_STATUSES = ['new', 'in progress', 'printing', 'ready', 'completed', 'cancelled'];

  /* ---------------- helpers ---------------- */
  const shortId = (id) => 'AZ3D-' + String(id).replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase();
  const clean = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  const toMillis = (t) => (t && typeof t.toMillis === 'function') ? t.toMillis() : (typeof t === 'number' ? t : 0);

  /* ---------------- demo backend (this browser only) ---------------- */
  function demoBackend() {
    const KEYS = { orders: 'azwa-demo-orders', colors: 'azwa-demo-colors', feedback: 'azwa-demo-feedback', news: 'azwa-demo-news', votes: 'azwa-demo-votes', models: 'azwa-demo-models' };
    const read = (k) => { try { return JSON.parse(localStorage.getItem(KEYS[k]) || 'null'); } catch (e) { return null; } };
    const write = (k, v) => { try { localStorage.setItem(KEYS[k], JSON.stringify(v)); } catch (e) {} };
    const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

    // Example colours so the demo isn't empty. Change them in the admin panel.
    if (!read('colors')) {
      write('colors', [
        { id: newId(), name: 'Black', hex: '#1a1a1a', available: true, order: 1 },
        { id: newId(), name: 'White', hex: '#f5f5f5', available: true, order: 2 },
        { id: newId(), name: 'AZWA Red', hex: '#ff5757', available: true, order: 3 }
      ]);
    }
    const list = (k) => (read(k) || []).slice();
    const save = (k, arr) => write(k, arr);
    const user = { email: 'demo mode' };

    return {
      mode: 'demo',
      async addOrder(o) { const id = newId(); save('orders', list('orders').concat([Object.assign({ id }, o, { createdAt: Date.now() })])); return id; },
      async listOrders() { return list('orders').sort((a, b) => b.createdAt - a.createdAt); },
      async updateOrder(id, patch) { save('orders', list('orders').map((o) => o.id === id ? Object.assign({}, o, patch) : o)); },
      async deleteOrder(id) { save('orders', list('orders').filter((o) => o.id !== id)); },

      async listColors() { return list('colors').sort((a, b) => (a.order || 0) - (b.order || 0)); },
      async addColor(c) { const arr = list('colors'); const id = newId(); arr.push(Object.assign({ id, order: Date.now() }, c)); save('colors', arr); return id; },
      async updateColor(id, patch) { save('colors', list('colors').map((c) => c.id === id ? Object.assign({}, c, patch) : c)); },
      async deleteColor(id) { save('colors', list('colors').filter((c) => c.id !== id)); },

      async addFeedback(f) { const id = newId(); save('feedback', list('feedback').concat([Object.assign({ id }, f, { createdAt: Date.now() })])); return id; },
      async listFeedback() { return list('feedback').sort((a, b) => b.createdAt - a.createdAt); },
      async updateFeedback(id, patch) { save('feedback', list('feedback').map((f) => f.id === id ? Object.assign({}, f, patch) : f)); },
      async deleteFeedback(id) { save('feedback', list('feedback').filter((f) => f.id !== id)); },

      async listNews() { return list('news').sort((a, b) => b.createdAt - a.createdAt); },
      async addNews(n) { const id = newId(); save('news', list('news').concat([Object.assign({ id }, n, { createdAt: Date.now() })])); return id; },
      async deleteNews(id) { save('news', list('news').filter((n) => n.id !== id)); },

      async getVotes(game) { const v = read('votes') || {}; return v[game] || { up: 0, down: 0 }; },
      async listVotes() { const v = read('votes') || {}; return Object.keys(v).map((k) => Object.assign({ id: k }, v[k])); },
      async vote(game, from, to) {
        const v = read('votes') || {}; const c = v[game] || { up: 0, down: 0 };
        if (from) c[from] = Math.max(0, c[from] - 1);
        if (to) c[to] += 1;
        v[game] = c; write('votes', v); return c;
      },
      async resetVotes(game) { const v = read('votes') || {}; delete v[game]; write('votes', v); },

      // prints posted to the Azwa3D library from the admin panel
      async listModels() { return list('models').sort((a, b) => b.createdAt - a.createdAt); },
      async addModel(m, parts) { const id = newId(); save('models', list('models').concat([Object.assign({ id, data: parts }, m, { createdAt: Date.now() })])); return id; },
      async modelFile(id) { return ((list('models').find((m) => m.id === id) || {}).data || []).join(''); },
      async hideModel(id, name) { save('models', list('models').filter((m) => m.id !== id).concat([{ id, name, hidden: true, createdAt: Date.now() }])); },
      async deleteModel(id) { save('models', list('models').filter((m) => m.id !== id)); },

      // AzwAI's private things: studio notes, test results, what the player bot learned
      async getStudio(id) { try { return JSON.parse(localStorage.getItem('azwa-studio-' + id) || 'null'); } catch (e) { return null; } },
      async setStudio(id, data) { localStorage.setItem('azwa-studio-' + id, JSON.stringify(data)); },

      onAuth(cb) { cb(user); return () => {}; },
      async signIn() { return user; },
      async signOut() {},
      isAdmin() { return true; }
    };
  }

  /* ---------------- Firebase backend ---------------- */
  async function firebaseBackend() {
    const [appMod, fs, authMod] = await Promise.all([
      import(FB + 'firebase-app.js'),
      import(FB + 'firebase-firestore.js'),
      import(FB + 'firebase-auth.js')
    ]);
    const app = appMod.initializeApp(CFG.firebase);
    const db = fs.getFirestore(app);
    const auth = authMod.getAuth(app);
    const admins = (CFG.adminEmails || []).map((e) => e.toLowerCase());

    const all = async (name, field, dir) => {
      const snap = await fs.getDocs(fs.query(fs.collection(db, name), fs.orderBy(field, dir)));
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data(), { createdAt: toMillis(d.data().createdAt) }));
    };

    return {
      mode: 'firebase',
      async addOrder(o) { const ref = await fs.addDoc(fs.collection(db, 'orders'), Object.assign({}, o, { createdAt: fs.serverTimestamp() })); return ref.id; },
      listOrders() { return all('orders', 'createdAt', 'desc'); },
      updateOrder(id, patch) { return fs.updateDoc(fs.doc(db, 'orders', id), patch); },
      deleteOrder(id) { return fs.deleteDoc(fs.doc(db, 'orders', id)); },

      listColors() { return all('colors', 'order', 'asc'); },
      async addColor(c) { const ref = await fs.addDoc(fs.collection(db, 'colors'), Object.assign({ order: Date.now() }, c)); return ref.id; },
      updateColor(id, patch) { return fs.updateDoc(fs.doc(db, 'colors', id), patch); },
      deleteColor(id) { return fs.deleteDoc(fs.doc(db, 'colors', id)); },

      async addFeedback(f) { const ref = await fs.addDoc(fs.collection(db, 'feedback'), Object.assign({}, f, { createdAt: fs.serverTimestamp() })); return ref.id; },
      listFeedback() { return all('feedback', 'createdAt', 'desc'); },
      updateFeedback(id, patch) { return fs.updateDoc(fs.doc(db, 'feedback', id), patch); },
      deleteFeedback(id) { return fs.deleteDoc(fs.doc(db, 'feedback', id)); },

      listNews() { return all('news', 'createdAt', 'desc'); },
      async addNews(n) { const ref = await fs.addDoc(fs.collection(db, 'news'), Object.assign({}, n, { createdAt: fs.serverTimestamp() })); return ref.id; },
      deleteNews(id) { return fs.deleteDoc(fs.doc(db, 'news', id)); },

      async getVotes(game) {
        const d = await fs.getDoc(fs.doc(db, 'votes', game));
        const v = d.exists() ? d.data() : {};
        return { up: v.up || 0, down: v.down || 0 };
      },
      async listVotes() {
        const snap = await fs.getDocs(fs.collection(db, 'votes'));
        return snap.docs.map((d) => Object.assign({ id: d.id, up: 0, down: 0 }, d.data()));
      },
      // from / to: 'up', 'down' or null. Changes the counts by one at most each.
      async vote(game, from, to) {
        const ref = fs.doc(db, 'votes', game);
        const patch = {};
        if (from) patch[from] = fs.increment(-1);
        if (to) patch[to] = fs.increment(1);
        // The first vote for a game creates its counts; later votes change them.
        const snap = await fs.getDoc(ref);
        if (!snap.exists()) {
          if (!to || from) return;
          await fs.setDoc(ref, { up: to === 'up' ? 1 : 0, down: to === 'down' ? 1 : 0 });
          return;
        }
        await fs.updateDoc(ref, patch);
      },
      resetVotes(game) { return fs.deleteDoc(fs.doc(db, 'votes', game)); },

      // prints posted to the Azwa3D library from the admin panel. The file is kept in parts,
      // apart from the card, so the library page loads fast
      listModels() { return all('models', 'createdAt', 'desc'); },
      async addModel(m, parts) {
        const ref = fs.doc(fs.collection(db, 'models'));
        for (let i = 0; i < parts.length; i++) await fs.setDoc(fs.doc(db, 'modelparts', ref.id + '-' + i), { d: parts[i] });
        await fs.setDoc(ref, Object.assign({}, m, { createdAt: fs.serverTimestamp() })); return ref.id;
      },
      async modelFile(id, n) { const L = await Promise.all(Array.from({ length: n }, (_, i) => fs.getDoc(fs.doc(db, 'modelparts', id + '-' + i)))); if (L.some((d) => !d.exists())) throw new Error('file missing'); return L.map((d) => d.data().d).join(''); },
      hideModel(id, name) { return fs.setDoc(fs.doc(db, 'models', id), { name: name, hidden: true, createdAt: fs.serverTimestamp() }); },
      async deleteModel(id, n) { await fs.deleteDoc(fs.doc(db, 'models', id)); for (let i = 0; i < (n || 0); i++) await fs.deleteDoc(fs.doc(db, 'modelparts', id + '-' + i)); },

      // AzwAI's private things: studio notes, test results, what the player bot learned (admin only)
      async getStudio(id) { const d = await fs.getDoc(fs.doc(db, 'studio', id)); return d.exists() ? JSON.parse(d.data().json) : null; },
      setStudio(id, data) { return fs.setDoc(fs.doc(db, 'studio', id), { json: JSON.stringify(data), at: fs.serverTimestamp() }); },

      onAuth(cb) { return authMod.onAuthStateChanged(auth, cb); },
      async signIn(login, password) {
        // Accept a plain username ("abdulaziz") as well as a full email
        const id = login.indexOf('@') === -1 ? login.toLowerCase() + '@' + (CFG.usernameDomain || 'admin.azwa') : login;
        // Stay signed in only until the browser or tab is closed
        await authMod.setPersistence(auth, authMod.browserSessionPersistence);
        const r = await authMod.signInWithEmailAndPassword(auth, id, password); return r.user;
      },
      signOut() { return authMod.signOut(auth); },
      isAdmin(u) { return !!(u && u.email && admins.indexOf(u.email.toLowerCase()) !== -1); }
    };
  }

  /* ---------------- email alert (Web3Forms) ----------------
     Sends you a copy of each new order / feedback by email.
     It never blocks the form: if the alert fails, the order is
     still saved and the customer still sees "Order received". */
  function notify(subject, fields, replyTo) {
    // WhatsApp (CallMeBot). Fire-and-forget: the bot's reply can't be read
    // from a website, so we don't wait for it.
    if (CFG.whatsappKey && CFG.whatsappPhone) {
      const lines = ['*' + subject + '*'].concat(Object.keys(fields).map((k) => k + ': ' + fields[k]));
      const text = lines.join('\n').slice(0, 1500);
      const url = 'https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(CFG.whatsappPhone) +
        '&text=' + encodeURIComponent(text) + '&apikey=' + encodeURIComponent(CFG.whatsappKey);
      try { fetch(url, { mode: 'no-cors' }).catch(() => {}); } catch (e) {}
    }
    if (!CFG.notifyKey) return Promise.resolve(false);
    const body = Object.assign({
      access_key: CFG.notifyKey,
      subject: subject,
      from_name: 'AZWA website'
    }, fields);
    if (replyTo) body.replyto = replyTo;
    return fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body)
    }).then((r) => r.ok).catch(() => false);
  }

  let ready = null;
  function get() {
    if (!ready) ready = (CFG.firebase ? firebaseBackend() : Promise.resolve(demoBackend()));
    return ready;
  }

  window.AzwaStore = { get, shortId, clean, notify, ORDER_STATUSES };
})();
