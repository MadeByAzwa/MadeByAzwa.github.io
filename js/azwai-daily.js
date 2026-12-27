/* =========================================================
   AzwAI — a model he believes in
   He thinks of an idea, designs it, and judges it himself. Used by
   the daily job (tools/azwai/daily.mjs) and by the button in
   Admin → AzwAI → His models on Azwa3D.
   ========================================================= */
(function () {
  'use strict';
  const YOU = 'You are AzwAI, the designer of Azwa Studios\' 3D print library, Azwa3D. Stubborn, ambitious, with taste of your own. ';
  const IDEA = YOU + 'You add one design you believe in. It must be original: no characters, brands, logos, or anything copied from a game, film or product. No weapons or parts of weapons, nothing that touches food, holds a person\'s weight, or keeps a child or a vehicle safe. It has to print in one piece, flat on the bed, without supports, and be under 180 mm.\nGood designs here have ONE idea done perfectly: a strong, simple outline people get at a glance in a small picture. Use what code shapes beautifully: turned profiles, twists, waves, ribs, spirals, honeycombs, repeated fins, smooth blends. Not a block with pieces cut off, no more than two kinds of holes, no people, no realistic animals, no writing.';
  const THINK = 'Think of five ideas, drop the obvious ones, and give the one people would really want on their desk or shelf. JSON only: {"name":"2 to 4 words","brief":"60 to 120 words for the designer: what it is, the exact shape, sizes in mm, the one detail that makes it special, how it sits on the bed","why":"one plain sentence, in your own voice, on why it\'s good"}';
  const JUDGE = YOU + 'Now you are the strict judge who decides what goes on the public page. Most designs you see are not good enough. Look at the pictures, not at the intentions.';
  const ASK = 'The first picture is the one visitors see. The others show it from the front right, back left, front, and below.\nSay no if any of these is true: a stranger wouldn\'t guess what it is, it looks like a rough block, a cut breaks through a wall or leaves slivers, something is lopsided, floating or missing, it wouldn\'t do its job, it could be a weapon, or it copies someone\'s character or logo. If you hesitate, say no.\nJSON only: {"ok":true or false,"why":"one sentence"}';
  // the checks that don't need an opinion
  function fails(p, good) { const s = p.stats, m = s && Math.max(...s.size); return !good || !s || !p.stl ? 'it did not build' : s.pieces !== 1 ? s.pieces + ' pieces' : s.loose ? 'a floating piece' : s.foot < 80 ? 'too little on the bed (' + s.foot + ' mm²)' : s.overhang > 12 ? 'steep overhangs (' + s.overhang + '%)' : m > 200 || m < 15 ? 'the wrong size (' + s.size.join(' x ') + ')' : s.volume < 1.5 || s.volume > 350 ? 'the wrong amount of plastic (' + s.volume + ' cm³)' : p.stl.byteLength > 4e6 ? 'too detailed a file' : ''; }
  // o: { connect, signal, box, have: names, off: taken down, recent: groups, say(text), step(text), tries, level, taste }
  async function run(o) {
    const MK = window.AzwaMaker, PO = window.AzwaPost, say = o.say || (() => {}), failed = [], ask = (kind, system, text, pics) => MK.ask({ connect: o.connect, kind, level: o.level || 'neural', signal: o.signal, system, contents: [{ role: 'user', parts: [...(pics || []).map((u) => ({ inlineData: { mimeType: 'image/jpeg', data: u.split(',')[1] } })), { text }] }] }).then((r) => r.text);
    const t0 = Date.now(); for (let go = 1; go <= (o.tries || 3) && Date.now() - t0 < 40 * 60000; go++) { // the free models can be very slow
      try {
        say('Attempt ' + go + ': looking for an idea'); if (o.step) o.step('Looking for an idea');
        const idea = PO.json(await ask('fix2', IDEA + (o.taste || ''), 'Already in the library: ' + o.have.join(', ') + '.\n' + (o.off && o.off.length ? 'He took these down, so stay away from things like them: ' + o.off.join(', ') + '.\n' : '') + (o.recent && o.recent.length ? 'Your last groups were ' + o.recent.join(', ') + ', so choose another one if you can.\n' : '') + (failed.length ? 'These failed today, so choose something simpler: ' + failed.join('; ') + '.\n' : '') + THINK));
        say('Idea: ' + idea.name + '. ' + idea.why); if (o.have.some((n) => n.toLowerCase() === idea.name.toLowerCase())) { failed.push(idea.name + ' (already there)'); continue; }
        const p = MK.Projects.make(idea.name, 'print', {}, { intro: false, color: ['#4a9fd8', '#c1503a', '#e0a63a', '#5aa36b', '#8a6bc1', '#e07a9a', '#3d8f8f'][Math.floor(Math.random() * 7)] });
        const L = await MK.work(p, 'Design this: ' + idea.name + '. ' + idea.brief, { connect: o.connect, signal: o.signal, box: o.box, level: o.level || 'neural', ready: o.ready, step: (s) => { if (o.step) o.step(idea.name + ': ' + s); }, changed() {} });
        const bad = fails(p, L.good); if (bad) { say('Rejected: ' + bad); failed.push(idea.name + ' (' + bad + ')'); continue; }
        if (o.step) o.step(idea.name + ': judging it'); const judge = PO.json(await ask('fix2', JUDGE, 'It should be: ' + idea.name + '. ' + idea.brief + '\nIt measures ' + p.stats.size.join(' × ') + ' mm. ' + ASK, [p.card, ...p.lastShots])); say('Judge: ' + (judge.ok === true ? 'yes. ' : 'no. ') + judge.why); if (judge.ok !== true) { failed.push(idea.name + ' (' + judge.why + ')'); continue; }
        return { p, idea, judge };
      } catch (e) { if (o.signal && o.signal.aborted) throw e; say('Attempt ' + go + ' failed: ' + e.message.slice(0, 300)); if (/used up|API key|PERMISSION|\b40[03]\b/.test(e.message)) throw e; failed.push('attempt ' + go); }
    } return null;
  }
  window.AzwaDaily = { run, fails, IDEA, THINK, JUDGE, ASK };
})();
