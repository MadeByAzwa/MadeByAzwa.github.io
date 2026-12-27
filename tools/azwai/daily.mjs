/* AzwAI's model of the day.
   Runs once a day on GitHub (.github/workflows/azwai-daily.yml). He picks an idea, designs it with the
   same code as the admin panel, and it only goes on the Azwa3D page if it passes every check below.
   Needs GEMINI_KEY. Try it without saving:  GEMINI_KEY=... node tools/azwai/daily.mjs --dry */
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), KEY = process.env.GEMINI_KEY, DRY = process.argv.includes('--dry'), TODAY = new Date().toISOString().slice(0, 10), LIST = path.join(ROOT, 'data/azwai-models.json');
const say = (t) => { console.log(t); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, t + '\n\n'); };
if (!KEY && !process.env.FAKE) { say('No GEMINI_KEY yet, so AzwAI has nothing to think with. Add it under Settings → Secrets and variables → Actions.'); process.exit(0); }
const done = JSON.parse(fs.readFileSync(LIST, 'utf8')); if (done.some((m) => m.day === TODAY) && !DRY) { say('Today\'s model is already up.'); process.exit(0); }
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const TYPES = { html: 'text/html', js: 'text/javascript', wasm: 'application/wasm', json: 'application/json' }, PAGE = '<!doctype html><div id="box" style="width:960px;height:540px"></div><script src="/js/azwai-runner.js"></script><script src="/js/azwai-maker.js"></script><script src="/js/azwai-post.js"></script><script src="/js/azwai-daily.js"></script>';
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/__daily') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end(PAGE); } const f = path.join(ROOT, path.normalize(u)); fs.readFile(f, (e, d) => { if (e || !f.startsWith(ROOT)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream', 'access-control-allow-origin': '*' }); r.end(d); }); }).listen(0); const port = server.address().port;

// what's already there, and what he took down (a sign of what he doesn't like)
const names = [...fs.readFileSync(path.join(ROOT, 'azwa3d.html'), 'utf8').matchAll(/data-name="([^"]+)"/g)].map((m) => m[1]); let off = [], posted = [];
try { const c = fs.readFileSync(path.join(ROOT, 'js/config.js'), 'utf8'), id = c.match(/projectId:\s*"([^"]+)"/)[1], k = c.match(/apiKey:\s*"([^"]+)"/)[1], r = await fetch(`https://firestore.googleapis.com/v1/projects/${id}/databases/(default)/documents/models?pageSize=300&mask.fieldPaths=name&mask.fieldPaths=hidden&key=${k}`); for (const d of (await r.json()).documents || []) (d.fields.hidden && d.fields.hidden.booleanValue ? off : posted).push(d.fields.name.stringValue); } catch (e) { /* not reachable: carry on without it */ }
const facts = { have: [...names, ...posted, ...done.map((m) => m.name)], off, recent: done.slice(0, 3).map((m) => m.cat) };

const browser = await chromium.launch({ channel: process.env.CHROME ? undefined : 'chrome', executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
page.on('console', (m) => { if (/^AZ /.test(m.text())) console.log(m.text().slice(3)); }); page.on('pageerror', (e) => console.log('page error:', e.message));
await page.route('https://generativelanguage.googleapis.com/**', (r) => r.continue({ headers: { ...r.request().headers(), 'x-goog-api-key': KEY || '' } })); // the key never enters the page
await page.goto(`http://localhost:${port}/__daily`); if (process.env.FAKE) await page.addScriptTag({ path: process.env.FAKE });

const out = await page.evaluate(async (facts) => {
  const MK = window.AzwaMaker, say = (t) => console.log('AZ ' + t);
  // the same shape as the admin panel's connection, but straight to Google
  const G = { getGenerativeModel: (_, o) => ({ async generateContentStream({ contents }, x) {
    if (window.fake) return window.fake(o, contents);
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + o.model + ':streamGenerateContent?alt=sse', { method: 'POST', headers: { 'content-type': 'application/json' }, signal: x && x.signal, body: JSON.stringify({ contents, systemInstruction: { parts: [{ text: o.systemInstruction }] }, generationConfig: o.generationConfig }) });
    if (!r.ok) throw new Error(r.status + ' ' + (await r.text()).slice(0, 700)); let why = '', end; const response = new Promise((ok) => { end = ok; });
    async function* read() { const R = r.body.pipeThrough(new TextDecoderStream()).getReader(); let b = ''; for (;;) { const { value, done } = await R.read(); if (value) b += value; let i; while ((i = b.search(/\r?\n\r?\n/)) >= 0) { const l = b.slice(0, i); b = b.slice(i).replace(/^\r?\n\r?\n/, ''); const d = l.replace(/^data:\s*/, ''); if (!d) continue; const c = (JSON.parse(d).candidates || [])[0] || {}, P = (c.content && c.content.parts) || []; if (c.finishReason) why = c.finishReason; yield { text: () => P.filter((p) => !p.thought).map((p) => p.text || '').join(''), thoughtSummary: () => P.filter((p) => p.thought).map((p) => p.text || '').join('') }; } if (done) break; } end({ candidates: [{ finishReason: why }] }); }
    return { stream: read(), response };
  } }) };
  const connect = async () => ({ G, ai: null });
  const R = await window.AzwaDaily.run({ connect, signal: new AbortController().signal, box: document.getElementById('box'), have: facts.have, off: facts.off, recent: facts.recent, say, step: (t) => { if (t !== window.lastStep) { window.lastStep = t; say('  ' + t); } } }).catch((e) => { say('Stopped: ' + e.message.slice(0, 300)); return null; }); if (!R) return null;
  const { p, idea } = R, s = p.stats, w = window.AzwaPost.json(await MK.ask({ connect, kind: 'pick', system: window.AzwaPost.TEXT, contents: [{ role: 'user', parts: [...p.lastShots.slice(0, 2).map((u) => ({ inlineData: { mimeType: 'image/jpeg', data: u.split(',')[1] } })), { text: 'Its name: ' + idea.name + '\nWhat it is: ' + idea.brief + '\nSize in mm: ' + s.size.join(' × ') }] }] }).then((r) => r.text)); let b = ''; const u = new Uint8Array(p.stl); for (let i = 0; i < u.length; i += 32768) b += String.fromCharCode(...u.subarray(i, i + 32768));
  return { name: String(w.name || idea.name).slice(0, 60), text: String(w.text || '').slice(0, 200), nameAr: String(w.nameAr || '').slice(0, 60), textAr: String(w.textAr || '').slice(0, 200), cat: window.AzwaPost.CATS[w.cat] ? w.cat : 'useful', size: s.size.join(' × ') + ' mm', grams: s.grams, hours: s.hours, why: String(idea.why || '').slice(0, 200), card: p.card, stl: btoa(b), stats: s };
}, facts);
await browser.close(); server.close();
if (!out) { say('Nothing was good enough today, so nothing was posted.'); process.exit(0); }
if (DRY) { const d = process.env.OUT || '.'; fs.writeFileSync(path.join(d, 'daily.jpg'), Buffer.from(out.card.split(',')[1], 'base64')); fs.writeFileSync(path.join(d, 'daily.stl'), Buffer.from(out.stl, 'base64')); say('Dry run: ' + out.name + ' ' + JSON.stringify(out.stats) + '\n' + out.text + '\n' + out.nameAr + '\n' + out.textAr); process.exit(0); }
const slug = TODAY + '-' + (out.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'model'), stl = 'downloads/azwa3d/daily/' + slug + '.stl', img = 'assets/azwa3d/daily/' + slug + '.jpg'; for (const f of [stl, img]) fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true });
fs.writeFileSync(path.join(ROOT, stl), Buffer.from(out.stl, 'base64')); fs.writeFileSync(path.join(ROOT, img), Buffer.from(out.card.split(',')[1], 'base64'));
done.unshift({ id: 'day-' + slug, day: TODAY, at: Date.now(), name: out.name, text: out.text, nameAr: out.nameAr, textAr: out.textAr, cat: out.cat, size: out.size, grams: out.grams, hours: out.hours, why: out.why, img, stl }); fs.writeFileSync(LIST, JSON.stringify(done, null, 1) + '\n'); say('Posted: ' + out.name + '. ' + out.why);
