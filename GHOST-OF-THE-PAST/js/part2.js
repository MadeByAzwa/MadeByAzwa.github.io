/* Part two: the living room, Sami's room, the blanket fort and the piano lesson. */
const Part2 = (G, n) => {
  const F = () => G.S.f, noor = t => ['Noor, younger', t], sami_ = t => ['Sami', t], dad = t => ['Dad', t];

  const livingIn = () => { if (F().living) return; F().living = 1; G.set(); Sound.key(65); G.say(["One note, still hanging in the air. There's nobody at the piano.", 'The trees are bare out there. They were only just turning.', "There's my phone. And there's a sheet over the television, as if we'd gone away for the summer."]); };
  const samiIn = () => { if (F().samiseen) return; F().samiseen = 1; G.set(); G.say(["It's pitch dark. The curtains are open, and it's snowing.", 'Snowing. In October?', "I can't see a thing in here."]); };

  const living = [
    { id: 'back', label: 'Kitchen', r: [16, 218, 158, 490], look: () => G.go('kitchen') },
    { id: 'piano', label: 'Piano', r: [204, 344, 392, 320], look: () => F().duet ? G.say(["I don't need to play it again. I can still hear it."]) : G.open('piano') },
    { id: 'pics', label: 'Family pictures', r: [246, 126, 360, 160], look: () => n('pics', [['Mum on her wedding day, laughing at something Dad had just said.', 'Me, with my first recital medal and no front teeth.', 'Sami, dressed as a bin. He won.'], ["There's dust on the glass. I blow on it, and it stays where it is."]]) },
    { id: 'gdoor', label: 'Garden door', r: [652, 176, 196, 530], look: () => F().duet ? G.end() : n('gdoor', [['The garden. Everything has gone brown and lain down.', "It's locked, and the key isn't on its nail."], ["There's nothing out there for me yet."]]) },
    { id: 'phone', label: 'My phone', r: [872, 526, 116, 60], look: () => G.open('phone') },
    { id: 'sofa', label: 'Sofa', r: [1034, 450, 470, 220], back: 1, look: () => F().duet ? G.say(["Dad's place. Mum's. Sami's.", "And they've left me mine."]) : n('sofa', [['Three dents, where people always sat. And one smooth cushion.', "That one's mine. It must have sprung back."], ['Whoever gets up last has to turn off the telly. Those are the rules.']]) },
    { id: 'remote', label: 'Remote', r: [986, 452, 56, 84], if: () => !F().remote, look: () => { F().remote = 1; G.give('remote'); G.say(['The remote. Down the side of the sofa, where it lives.']); } },
    { id: 'dust', label: 'Dust sheet', r: [1084, 160, 416, 266], if: () => !F().sheet, look: () => { F().sheet = 1; Sound.fx('paper'); G.set(); G.say(['Who puts sheets over things?', "People who aren't coming back for a while, Mum said once."]); } },
    { id: 'tv', label: 'Television', r: [1110, 188, 180, 138], if: () => F().sheet, look: () => G.say(F().duet ? ["It's the film we never got to. It's right at the beginning."] : ['Off. It should have been film night.', 'It was going to be my turn to choose.']) },
    { id: 'films', label: 'Film boxes', r: [1110, 332, 196, 82], if: () => F().sheet, look: () => F().films ? G.say(['Four heads on a sofa. He drew me the right size, and everybody else enormous.']) : G.open('films') },
    { id: 'cup', label: 'Little cupboard', r: [1296, 184, 188, 146], if: () => F().sheet, look: () => {
      if (F().torch) return G.say(['Empty, apart from a very old biscuit.']);
      if (F().films) { F().torch = 1; G.give('torch'); return G.say(["Sami's torch. So that's where Dad put it.", 'It rattles. No batteries.']); }
      G.say(["No handle, no keyhole. That means it's one of Dad's.", "They're always worked by something nearby."]); } }
  ];

  const lit = () => !!F().light;
  const sami = [
    { id: 'back', label: 'Down to the hall', r: [16, 218, 158, 490], look: () => G.go('hall') },
    { id: 'dark', label: 'The dark', r: [230, 180, 1330, 640], back: 1, if: () => !lit(), look: () => G.say(["Too dark. I'd only tread on something. In here it's always something.", 'Sami had a torch. He never went to bed without it.']),
      use: { torchlit: () => { F().light = 1; G.take('torchlit'); G.set(); G.say(['There.', "His bed's made. He never once made his bed."]); }, torch: () => G.say(['It just rattles. It needs batteries.']) } },
    { id: 'stars', label: 'Stars on the ceiling', r: [670, 8, 240, 136], if: lit, look: () => F().house ? G.say(['Eight lines. Still glowing.']) : G.open('stars') },
    { id: 'window', label: 'Window', r: [690, 200, 222, 250], if: lit, look: () => n('window2', [['Snow on the garden, up to the second bar of the fence.', 'There are no footprints. Not even mine.'], ['It looked like this the winter he got the sledge.']]) },
    { id: 'olddraw', label: 'Drawings', r: [256, 220, 290, 130], if: lit, look: () => G.say(['A pig, a house and a fire engine.', 'He charged us ten pence each to look.']) },
    { id: 'bed', label: 'Bed', r: [214, 500, 406, 180], if: lit, look: () => G.say(F().fort ? ['His side of the wall. Mine is on the other side.', 'Two knocks, and I could hear it even in my sleep.'] : ['All tucked in, corners and everything. Someone has been very careful with it.']) },
    { id: 'bear', label: 'Bear', r: [1148, 206, 86, 94], if: lit, look: () => G.say(["Mister Tuesday. Nobody knows why he's called that. Sami said it was private."]) },
    { id: 'desk', label: 'Crayons', r: [1300, 520, 270, 60], if: lit, look: () => G.say(F().fort ? ["The yellow's hardly been used. It's the longest one in the box."] : ['Six crayons, sharpened at both ends.']) },
    { id: 'newdraw', label: 'A new drawing', r: [1336, 322, 188, 156], if: () => lit() && F().fort, look: () => G.say(["This wasn't here before.", 'All four of us, having dinner. Dad, Mum and Sami, all coloured in.', "And me. I'm only an outline.", 'He must have run out of yellow.']) },
    { id: 'rug', label: 'Road rug', r: [500, 756, 580, 116], if: lit, look: () => F().garage ? G.say(['All clear. Drive safely.']) : F().fort ? G.open('cars') : G.say(['His cars, all jammed up. Nobody else was allowed to touch them.', 'It feels rude, somehow. Not until he says so.']) },
    { id: 'garage', label: 'Toy garage', r: [1090, 652, 184, 160], if: lit, look: () => {
      if (F().garage && !F().page) { F().page = 1; G.give('page'); return G.say(["It's my music! The other half of it.", "He's drawn a caterpillar on the back, with stickers all down it."], () => G.open('page')); }
      G.say([F().page ? 'Empty now. Open for business.' : 'Shut tight. A sign says “FIYR ENJIN ONLEY”.']); } }
  ];

  /* the blanket fort: turn the shadows, then make the promise */
  const fortIn = () => { G.S.pup = { n: 0, r: [2, 5, 3] }; G.go('fort', () => G.say([sami_('Is it a good fort?'), noor("It's the best fort in the world. It's even got a roof."), sami_('Do me a rabbit.'), 'Tap the shadows to turn them until they fit the outline.'])); };
  const promise = () => G.say([sami_("It's looking at me."), noor("He's friendly. He's a vegetarian."), sami_("What if there's a monster, and I can't shout?"), noor("Then knock on the wall. Two knocks. That means you're scared."), sami_('And what do you do?')], () => G.ask([['Knock back, twice', () => {
    Sound.fx('knock'); G.cue('Two knocks'); G.S.pup = { n: 2, r: [] }; G.set();
    G.say([noor("I knock back. Two knocks means I'm coming."), sami_("Even if you're asleep?"), noor("Even if I'm asleep."), sami_("What if YOU'RE scared?"), noor("I'm never scared."), sami_('But what if.'), noor("Then I'll knock. And you'll come.")], () => { F().fort = 1; G.go('sami', () => G.say(["He never did let me sleep through it. Not once.", "There's a new drawing over his desk."])); });
  }]]));
  const turn = i => { const p = G.S.pup; if (!Rooms.PUP[p.n] || !p.r.some(Boolean)) return; p.r[i] = (p.r[i] + 1) % 8; Sound.fx('look'); G.draw(); if (p.r.some(Boolean)) return;
    Sound.fx('good'); if (p.n === 1) return promise();
    G.say([sami_("That's a RABBIT."), sami_('Now a dinosaur. A real one.')], () => { G.S.pup = { n: 1, r: [3, 6, 2, 5] }; G.set(); }); };
  const pin = i => (Rooms.PUP[G.S.pup.n] || { p: [] }).p[i];
  const fort = [0, 1, 2, 3].map(i => ({ id: 'pup' + i, label: 'Turn this shadow', get r() { const q = pin(i) || [0, 0]; return [750 + q[0] * 1.5, 290 + q[1] * 1.5, 100, 100]; }, if: () => !!pin(i), look: () => turn(i) }));

  /* the piano lesson: Dad plays, then you play it back */
  const ROUNDS = [[2, 4, 5], [2, 4, 5, 4, 3], [5, 4, 3, 2, 1, 0]]; let heard = [], mine = false;
  const phrase = () => { mine = false; heard = []; const q = ROUNDS[G.S.lesson]; if (!q) return; q.forEach((k, i) => setTimeout(() => { if (G.S.view === 'duet') { G.lit(k); Sound.key(NOTE[k]); } }, 500 + i * 620)); setTimeout(() => { mine = true; }, 400 + q.length * 620); };
  const lesson = () => { if (!ROUNDS[G.S.lesson]) G.S.lesson = 0; G.go('duet', () => G.say([dad('Right. I play it, and then you play it. Ears, not eyes.'), 'Listen, then play it back.'], phrase)); };
  const press = k => {
    if (!mine) return; G.lit(k); Sound.key(NOTE[k]); const q = ROUNDS[G.S.lesson]; heard.push(k);
    if (q[heard.length - 1] !== k) { mine = false; setTimeout(() => G.say([dad(['Nearly. Listen again.', 'Ooh, jazz. Once more.', "That's a better tune, but it isn't this one."][Math.random() * 3 | 0])], phrase), 500); return; }
    if (heard.length < q.length) return;
    mine = false; const r = ++G.S.lesson; G.save();
    setTimeout(() => {
      if (r === 1) G.say([dad("That's it! You've got your mother's ears, thank goodness."), dad('A bit longer.')], phrase);
      else if (r === 2) G.say([dad("One day you'll play this in a room with a proper stage."), noor("Don't you want me to stay here?"), dad("Of course I do. That's got nothing to do with it."), dad('Last bit. Take us home.')], phrase);
      else { Sound.fx('good'); G.say([dad('And I come in underneath, like this.'), noor("Dad! Those aren't the right notes!"), dad("They're the left notes.")], after); }
    }, 700);
  };
  const after = () => { G.S.lesson = 0; F().duet = 1; G.go('living', () => { Sound.fx('badleft'); G.cue('Low piano notes, all slightly wrong'); setTimeout(() => G.say(["I've stopped playing.", 'And somebody is still going, down at the low end. All the wrong notes, exactly where he always puts them.', ['Noor', 'Dad?'], "The television's on. There's a light in the garden.", "The table. The knocking. The drawings. It's them. It's been them all along.", "They're here. They never left.", "I'm not on my own in this house."]), 2600); }); };
  const duet = [...Array(8)].map((_, k) => ({ id: 'dk' + k, label: ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'High C'][k], r: [240 + k * 140, 610, 136, 270], look: () => press(k) })).concat({ id: 'dad', label: 'Hear it again', r: [420, 180, 200, 370], look: () => { if (mine) phrase(); } });

  /* three-step hints: a nudge, a push, the answer */
  const hint = () => {
    const f = F(), v = G.S.view, H = (...a) => a;
    if (v === 'fort') return H('Every shadow turns when I touch it. The faint outline shows how it should look.', 'Start with the biggest piece. Then turn the small ones until nothing sticks out.');
    if (v === 'duet') return H('Dad will play it again if I touch him. Watch which keys light up.');
    if (!f.living) return null;
    if (f.duet) return H("There's a light in the garden. The garden door is in the living room.");
    if (f.page) return H('I have both halves of my music now.', 'The first half is letters, counted up from the scratched key: that one is C. The second half is stickers.', 'E, G, A, G. Then green square, yellow star, orange triangle, red ring.');
    if (f.garage) return H("There's something folded in Sami's toy garage.");
    if (f.fort) return H("Sami's cars. I think he'd let me, now.", "Don't start with the fire engine. Look at what is stopping it, then at what is stopping that.");
    if (f.light) return H('The stars on his ceiling used to make a picture.', 'Count the lines at each star. Start at one with an odd number of lines.', 'Start bottom left. Then bottom right, middle right, bottom left, middle left, top, middle right, middle left, bottom right.');
    if (f.samidoor) return G.has('torchlit') ? H("It's dark in Sami's room, and the torch works now.") : G.has('torch') ? H('The torch needs batteries. Something else in the living room runs on them.', 'Tap the remote twice to open it, then put the batteries in the torch.') : H('Sami had a torch. Dad kept taking it off him and hiding it.', "One of Dad's trick cupboards is by the television. The film boxes work it.", 'Put the film boxes in order, so that the drawing across them joins up.');
    if (G.has('rex')) return H("Rex guards Sami's bedroom door. It's up the stairs in the hall.");
    return H('My music is on the piano. I should try to play it.', "One of the piano keys doesn't work. Something's stuck inside.", 'Lift the lid of the piano.');
  };
  return { rooms: { living, sami, fort, duet }, livingIn, samiIn, fortIn, lesson, after, hint };
};
