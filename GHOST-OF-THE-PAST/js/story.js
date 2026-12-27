/* The words, the clickable spots and the rules of each room.
   r is [x, y, width, height] on the 1600 x 900 drawing. */
const NAMES = { noor: 'Noor', mum: 'Mum', dad: 'Dad', sami: 'Sami' };
const mum = t => ['Mum', t], noor = t => ['Noor, younger', t], sami = t => ['Sami', t], dad = t => ['Dad', t];
const RECIPE = ['water', 'onion', 'lentils', 'spice', 'lemon'];

const INTRO = [
  'Last night, someone came into our house.',
  'Mum is gone. Dad is gone. Sami is gone.',
  "I'm still here. I don't know why I was the one left.",
  'I just want to walk through it once more, before they lock the door.'
];

const Story = G => { // G is the game: S, say, give, take, has, open, go, set, end
  const n = (k, lines) => { const c = G.S.n[k] = (G.S.n[k] || 0) + 1; G.say(lines[Math.min(c, lines.length) - 1]); };
  const F = () => G.S.f;
  const potTry = () => {
    const miss = RECIPE.filter(i => !G.has(i));
    if (miss.length === 5) return n('pot', [["Mum's soup pot. Clean, and stone cold.", 'There was always something in it by now.'], ["I know what goes in it. It's all in the recipe."]]);
    if (miss.length) return G.say([`Not yet. I still need ${miss.map(i => ({ water: 'water', onion: 'an onion', lentils: 'the lentils', lemon: 'a lemon', spice: 'the secret pinch' })[i]).join(', ').replace(/, ([^,]*)$/, ' and $1')}.`]);
    if (!G.has('spoon')) return G.say(['I need something to stir it with.']);
    G.say(['Water, onion, lentils, lemon. And the blue jar with the star.', "It's strange. I can already smell it."], () => { RECIPE.concat('spoon', 'mended').forEach(G.take); G.S.pot2 = []; G.go('cook', () => G.say([mum('There you are. Wash your hands, star.'), mum('Now, you tell me. What goes in first?')])); });
  };

  const hall = [
    { id: 'officer', label: 'The front door', r: [88, 182, 246, 522], look: () => n('officer', [["There's a policeman on the step.", ['Noor', 'Excuse me? Can you tell me what happens now?'], ['His radio', 'Is there anyone still in the house?'], ['Policeman', 'No. Nobody.'], "I'm standing right here.", 'Maybe he\'s being kind. Maybe that\'s what you say, so they let a person stay.'], ["He counts the shoes under the coats, and writes down a four."], ["The door's wide open. I could walk straight out past him.", "I keep thinking I will."]]) },
    { id: 'pane', label: 'Broken window', r: [384, 214, 104, 316], look: () => F().supper ? G.say(['Somebody has nailed boards over it. Neatly. It must have taken them a while.', "I didn't hear any hammering."]) : n('pane', [["One of the panes is gone. There's glass on the mat.", 'I heard it break. I thought it was the rain.'], ["I don't want to look at it."]]) },
    { id: 'coats', label: 'Coats', r: [500, 236, 236, 300], look: () => { if (!F().scribble && !F().windkey) { F().scribble = 1; G.say(["Dad's big coat, Mum's green one, Sami's dinosaur raincoat.", "I don't want to put my hand in Dad's pocket. That's how it all started. But there's something in there."], () => { G.give('scribble'); G.open('scribble'); }); } else n('coats', [["Peppermints. That's all I was looking for, that night. I found the letter instead."], ['Sami wore that raincoat indoors for most of last winter.']]); } },
    { id: 'shoes', label: 'Shoes', r: [518, 596, 218, 120], look: () => G.say(['Four pairs of shoes, all in a row.', "Sami's are on the wrong feet, even without his feet in them."]) },
    { id: 'mirror', label: 'Mirror', r: [772, 214, 168, 232], look: () => F().supper ? G.say(['Plenty of light now. The coats, the lamp, the kitchen door.', "I can't find the right angle."]) : n('mirror', [['The coats. The kitchen door. The lamp.'], ['Somebody should give it a wipe. I can hardly see a thing in it.']]) },
    { id: 'lamp', label: 'Lamp', r: [872, 426, 80, 92], look: () => G.say(F().supper ? ["It's broad daylight, and the lamp's still on.", "“So nobody comes home to the dark.” That bulb ought to have gone by now."] : ["Mum never let anyone turn this one off. “So nobody comes home to the dark.”"]) },
    { id: 'photo', label: 'Torn photo', r: [806, 736, 132, 80], if: () => !F().photo, look: () => { F().photo = 1; G.say(['Our photo, in pieces. The frame must have been knocked off the table.', "But they didn't tear it. I did.", 'Two nights ago. Right here.'], () => { G.give('photo'); G.go('quarrel', quarrel); }); } },
    { id: 'tdrawer', label: 'Table drawer', r: [768, 534, 178, 56], look: () => F().drawer1 ? G.say(['Old keys, rubber bands and a menu for a restaurant that shut down.']) : G.open('lock') },
    { id: 'chart', label: 'Height marks', r: [1217, 262, 42, 440], look: () => G.open('chart') },
    { id: 'rules', label: 'House rules', r: [966, 290, 104, 132], look: () => G.open('rules') },
    { id: 'clock', label: "Dad's clock", r: [1078, 170, 146, 540], look: () => {
        if (F().supper) return G.say(["It has stopped again. Thirteen minutes to three.", "But I wound it. Seven turns. Seven turns lasts more than a week.", "I must have counted wrong."]);
        if (F().clock && !F().kkey) { F().kkey = 1; return G.say(["The kitchen key. That's where he hid it, all this time."], () => { G.give('kitchenkey'); setTimeout(() => { Sound.fx('knock'); G.cue('Two soft knocks, inside the wall'); G.say(['…', 'Two knocks, somewhere in the wall.', 'The pipes. They always do that in the cold.']); }, 900); }); }
        if (F().clock) return G.say(["It's ticking again. The house sounds more like itself."]);
        if (F().wound) return G.open('clock');
        n('clock', [["Dad's clock. It has stopped at thirteen minutes to three.", 'It needs winding. Dad kept the key somewhere safe.'], ["There's a small door at the bottom. Dad fixed it to spring open at dinner time. He thought that was very funny.", 'It needs winding first.']]); },
      use: { windkey: () => { F().wound = 1; Sound.fx('wind'); G.take('windkey'); G.say(["Seven turns. Never eight. He was very serious about that."], () => G.open('clock')); } } },
    { id: 'kdoor', label: 'Kitchen', r: [1262, 246, 180, 460], look: () => F().kitchen ? G.go('kitchen') : n('kdoor', [["Locked. Dad started locking the kitchen at night when the biscuits began to vanish.", 'He hid the key, and Sami never found out where.'], ['Locked. Dad hid the key somewhere in this hall.']]),
      use: { kitchenkey: () => { F().kitchen = 1; Sound.fx('unlock'); G.take('kitchenkey'); G.say(['It turns.'], () => G.go('kitchen', () => G.say(["It's so cold in here.", "Mum would have had something on the stove by now."]))); } } },
    { id: 'stairs', label: 'Stairs', r: [1456, 136, 144, 566], look: () => F().samidoor ? G.go('sami', P2.samiIn) : F().living ? n('sdoor', [["Sami's door is the first one at the top. There's a sign on it.", '“NO ENTRY. ONLEY WITH REX.”', "There's a hook under it, just the size of a dinosaur."], ['“ONLEY WITH REX.” He means it, too.']]) : n('stairs', [["My room is at the top. They've put tape across the door."], ["I'll leave that one for last."]]), use: { rex: () => { if (!F().living) return; F().samidoor = 1; G.take('rex'); Sound.fx('unlock'); G.say(['I hang Rex on his hook, facing out.', 'At ease, soldier.'], () => G.go('sami', P2.samiIn)); } } },
    { id: 'fdoor', label: 'Front door', r: [88, 182, 246, 500], day: 1, look: () => n('fdoor', [["Shut, and locked. The policeman has gone.", "He didn't say goodbye. He never said hello."], ["I told Dad I couldn't wait to get out of this house.", "I put my hand on the latch. Then I'm just standing here again."]]) },
    { id: 'post', label: 'Post on the mat', r: [120, 712, 190, 78], day: 1, look: () => n('post', [["A whole heap of post. Cards, mostly. Nobody has opened them.", "“Thinking of you all.” All of us. That's nice.", "So many, though. In one night?"], ["One of the envelopes says “To the family of”, and then the rain has got to it."]]) },
    { id: 'flowers', label: 'Flowers', r: [736, 430, 94, 90], day: 1, look: () => G.say(["Mum's flowers have died.", "They were fine when I went into the kitchen."]) },
    { id: 'wall', label: 'Knock on the wall', r: [384, 548, 116, 146], day: 1, look: () => F().answered ? G.say(["Whoever it is, they're in the living room now."]) : G.say(["The knocking came from about here.", "Two knocks. That's ours, mine and Sami's. It means “I'm scared.”", "And two back means “I'm coming.”"], () => {
        Sound.fx('knock'); G.cue('Noor knocks twice'); F().answered = 1; setTimeout(() => { Sound.fx('knockfar'); G.cue('Two knocks answer, further away'); G.set(); G.say(['…', ['Noor', 'Sami?'], 'That came from the living room.']); }, 2600); }) }
  ].map(h => { const out = ['officer', 'photo'].includes(h.id), old = h.if; return { ...h, if: () => (!old || old()) && (h.day ? !!F().supper : out ? !F().supper : true) }; });

  // two nights before: whatever you choose, it goes the same way
  const quarrel = () => {
    const sorry = 'Say sorry';
    G.say([['Noor', "It was in your coat. It came three weeks ago, Dad."], dad('I was going to tell you.')], () => G.ask([
      ['“When? After they gave my place away?”', () => second()], ['“You hid it. You actually hid it from me.”', () => second()], [sorry, null]]));
    const second = () => G.say([dad("It's a music school, Noor, I know what it is. I know how good you are."), dad("It's such a long way. I only wanted a few more weeks of you.")], () => G.ask([
      ["“You can't keep me here for ever.”", () => third(["You can't keep me here for ever."])], ['“You just want everything to stay the same.”', () => third(['You just want everything to stay the same.'])], [sorry, null]]));
    const third = l => { G.say([['Noor', l[0]], ['Noor', "I can't wait to get out of this house."]], () => { Sound.fx('tear'); G.cue('Glass breaks. Paper tears.'); setTimeout(() => G.say(['I took the photo off the table, and I tore it. All four of us.', "He didn't shout. He got down on the floor and started picking up the pieces.", dad("Mind your feet. There's glass.")], () => G.go('hall', () => G.say(["That was the last real thing I said to him.", "We were very polite, the day after. That's worse."]))), 1100); }); };
  };

  const P2 = Part2(G, n);
  const kitchen = [
    { id: 'back', label: 'Hallway', r: [16, 218, 178, 490], look: () => G.go('hall') },
    { id: 'note', label: 'Note on the fridge', r: [230, 288, 68, 62], look: () => G.say(["“Milk. Sami, dentist. Ring the school. Say sorry to N first. She won't.”", "That's Dad's writing.", "He was right. I didn't."]) },
    { id: 'drawing', label: "Sami's drawing", r: [230, 410, 124, 124], look: () => G.say(F().supper ? ["That isn't the drawing that was here before.", "Three of them, sitting at the table. And one yellow chair with nobody on it."] : ["Sami's drawing of us. Dad, Mum, me, and Sami at the end.", "He's holding my hand. In every drawing he ever did, he's holding my hand."]) },
    { id: 'rack', label: 'Spice jars', r: [410, 184, 182, 212], look: () => { if (F().spice) return G.say(["Everything in its place. She'd be so pleased."]); if (F().rack) { F().spice = 1; G.give('spice'); return G.say(['Blue lid, white star.', 'I open it and there she is. Just for a second.']); } G.open('rack'); }, use: { mended: () => G.open('rack') } },
    { id: 'recipe', label: 'Recipe', r: [432, 394, 90, 82], look: () => G.open('recipe') },
    { id: 'jug', label: 'Jug', r: [536, 390, 92, 86], if: () => !F().jug, look: () => { F().jug = 1; G.give('jug'); G.say(["The big jug, with the little one sitting inside it."]); } },
    { id: 'window', label: 'Window', r: [600, 138, 262, 250], look: () => F().day ? G.say(["Daylight. The garden's full of leaves.", "They were all still on the trees last night."]) : n('window', [["Someone's in the garden with a torch.", 'The light comes through the glass and over the sink. It goes right across me, and carries on.'], ['The lamp. The table. The chairs. All of it floating out there in the black glass.']]) },
    { id: 'tap', label: 'Tap', r: [640, 404, 182, 88], look: () => G.say([G.has('jug') ? 'I could fill the jug here.' : 'Still works. The water sounds very loud.']), use: { jug: () => { G.open('jugs'); } } },
    { id: 'lentils', label: 'Red lentils', r: [896, 244, 68, 88], if: () => !F().lentils, look: () => { F().lentils = 1; G.give('lentils'); G.say(["Red lentils. I used to need the stool to reach them."]); } },
    { id: 'pot', label: 'Soup pot', r: [880, 370, 172, 104], if: () => !F().supper, look: potTry, use: { water: potTry, onion: potTry, lemon: potTry, lentils: potTry, spice: potTry, spoon: potTry } },
    { id: 'spoon', label: 'Wooden spoon', r: [1054, 372, 54, 102], if: () => !F().spoon, look: () => { F().spoon = 1; G.give('spoon'); G.say(["Mum's spoon. Flat on one side from years of the same pot."]); } },
    { id: 'drawer', label: "Dad's drawer", r: [424, 504, 104, 60], look: () => G.say([F().drawer ? 'String, dead batteries, a bicycle bell. Dad never threw anything out.' : "Dad's mending drawer. It always sticks. You need something to lever it with."]), use: { spoon: () => { if (F().drawer) return G.say(["It's open already."]); F().drawer = 1; Sound.fx('unlock'); G.say(['It gives, all at once.', 'Sticky tape. And next to it, laid out flat, the last piece of the photo.', "He'd been looking for it. He was going to mend it."], () => { G.give('piece'); G.give('tape'); }); } } },
    { id: 'onion', label: 'Onions', r: [952, 78, 116, 92], if: () => !F().onion, look: () => { F().onion = 1; G.give('onion'); G.say(['One onion.']); } },
    { id: 'calendar', label: 'Calendar', r: [1262, 262, 112, 138], look: () => G.say(["Mum crossed off every day, just before bed.", 'She stopped at yesterday. Tomorrow has a circle round it. “Film night!”']) },
    { id: 'bowl', label: 'Lemons', r: [1110, 680, 122, 76], if: () => !F().lemon, look: () => { F().lemon = 1; G.give('lemon'); G.say(['A lemon. Sami would lick one for money.']); } },
    { id: 'table', label: 'Table', r: [930, 700, 480, 100], back: 1, look: () => F().supper ? G.say(['Dad always counted us before we ate. “One, two, three.” And whoever was last had to shout.', "Dad's plate. Mum's. Sami's. One, two, three.", "I don't say the last one."]) : G.say(["Four chairs. The table's bare.", "I've never seen it bare at this time."]) },
    { id: 'ldoor', label: 'Living room', r: [1430, 236, 146, 440], look: () => F().answered ? G.go('living', P2.livingIn) : F().supper ? G.say(["There's a light underneath it. The handle still won't turn.", 'The knocking was out in the hall.']) : n('ldoor', [["The living room. The handle won't turn.", "Mum used to say you should never walk out of a cold kitchen."], ["It won't open. Not while it's this cold in here."]]) }
  ];

  const names = { water: 'Water', onion: 'Onion', lentils: 'Red lentils', lemon: 'Lemon', spice: 'The star jar' };
  const xs = { water: 280, onion: 530, lentils: 800, lemon: 1070, spice: 1320 };
  const nudge = { water: "Start with the easy one. What's in the jug?", onion: 'Now the one that makes Sami put his goggles on.', lentils: 'Lentils next, love. Before anything clever.', spice: "Now our secret. Don't tell your father.", lemon: 'And last of all, something sharp.' };
  const praise = { water: [mum('Water. Perfect.')], onion: [mum('And no crying.'), noor("I'm not crying. It's the onion.")], lentils: [mum('Listen to that. Like rain on the window.')], spice: [mum('Just a pinch. Your grandmother gave me that jar.'), noor("What's in it?"), mum("I'll tell you when you're older.")], lemon: [mum('There. Now it only needs someone patient.'), mum('Round and round, slowly. Go on.')] };
  const cook = [
    ...RECIPE.map(k => ({ id: k, label: names[k], r: [xs[k] - 70, 718, 140, 150], if: () => !G.S.pot2.includes(k), look: () => { const want = RECIPE[G.S.pot2.length]; if (k !== want) { Sound.fx('no'); return G.say([mum(nudge[want])]); } G.S.pot2.push(k); Sound.fx('plop'); G.draw(); G.say(praise[k], k === 'lemon' ? () => { G.S.stir = 0; G.go('stir', () => G.say(['Drag round the pot to stir.'])); } : null); } })),
    { id: 'mum', label: 'Mum', r: [290, 230, 220, 420], look: () => G.say([mum(nudge[RECIPE[G.S.pot2.length]])]) },
    { id: 'rulesign', label: 'Sign', r: [120, 180, 190, 150], look: () => G.say([mum("Seven o'clock. That's the only rule I really mean.")]) }
  ];
  const stir = [{ id: 'mum', label: 'Mum', r: [290, 230, 220, 330], look: () => G.say([mum("You're doing it just right.")]) }];

  const want = { n: 'pDad', e: 'pMum', s: 'pSami', w: 'pNoor' }, lab = { n: 'Seat by the window', e: 'Seat by the stove', s: 'Seat by the door', w: 'Seat by the plant' };
  const clue = () => G.say([mum('Dad likes the window. He watches the road like a cat.'), mum("I go by the stove, or everything burns. And you sit opposite me, where I can see you."), mum('Keep Sami away from that plant. He feeds it his peas.')]);
  const seat = k => ({ id: 'seat' + k, label: lab[k], r: [Rooms.SEATS[k][0] - 82, Rooms.SEATS[k][1] - 74, 164, 148], look: () => { const p = G.S.seats[k]; if (p) { delete G.S.seats[k]; G.S.inv.push(p); Sound.fx('plate'); G.set(); } else G.say(['Pick a plate below, then a place at the table.']); }, any: item => {
      const old = G.S.seats[k]; G.S.seats[k] = item; G.S.inv = G.S.inv.filter(i => i !== item); if (old) G.S.inv.push(old); Sound.fx('plate'); G.set();
      if (Object.keys(G.S.seats).length < 4) return;
      const bad = Object.keys(want).find(q => G.S.seats[q] !== want[q]);
      if (bad) return G.say([mum({ n: "Who's by the window? Your dad will only sulk.", e: "That's my place, by the stove. Somebody has to save the soup.", s: "Sami by the door, please. Think of the plant.", w: 'You go opposite me, star. Where I can see you.' }[bad])]);
      Sound.fx('good');
      G.say([sami('Is it ready? Is it ready? Is it READY?'), dad('It smells like home in here.'), mum("Seven o'clock. Everybody sit."), dad('Is everybody here? One. Two. Three…'), noor('FOUR!'), noor('Can we do this again tomorrow?'), mum('We can do this every day.')], G.wake);
    } });
  const table = [...Object.keys(want).map(seat), { id: 'pot', label: 'Soup', r: [690, 340, 220, 220], look: clue }, { id: 'plant', label: 'Plant', r: [10, 330, 230, 240], look: () => G.say([mum("That poor plant. It's mostly peas by now.")]) }];

  const hint = () => { // three steps: a nudge, a push, the answer
    const f = F(), v = G.S.view, H = (...a) => a, later = P2.hint(); if (later) return later;
    if (v === 'cook') return H(nudge[RECIPE[G.S.pot2.length]]);
    if (v === 'stir') return H('Slow circles, all the way round the pot.');
    if (v === 'table') return H('Mum told me who sits where. I can ask her again by touching the soup.', 'Dad: window. Mum: stove. Me: opposite Mum. Sami: as far from the plant as he can get.');
    if (f.answered) return H(v === 'hall' ? 'The knocking came from the living room. The door is in the kitchen.' : "The living room door is open. There's a light on in there.");
    if (f.supper) return H(v === 'hall' ? 'The knocks came from the wall by the window. I know that knock. I could knock back.' : 'Somebody knocked, out in the hallway.');
    if (!f.scribble && !f.windkey) return H("Dad's coat is still on its hook. He kept everything in those pockets.");
    if (!f.windkey) return H('The wrapper says the winding key is in the table drawer. Smallest first.', 'We were all measured, on the frame by the kitchen door. Only this year counts.', 'Sami, then Mum, then me, then Dad. I passed Mum this summer.');
    if (!f.wound) return H('The clock has stopped, and I have the key that winds it.');
    if (!f.clock) return H('The little door in the clock opens at dinner time.', 'The house rules say when homework ends, and how long everything takes after that.', 'Half past five, then three quarters of an hour, then three quarters of an hour. Seven.');
    if (!f.kkey) return H('Something is glinting inside the clock.');
    if (!f.kitchen) return H('The kitchen is locked, and I have the key now.');
    if (!f.photo) return H('Our photo is still on the hallway floor. I should pick it up.');
    if (v === 'hall') return H('The kitchen is open.');
    if (!f.spoon) return H("Dad's drawer sticks. I need something strong to lever it.", "Mum's wooden spoon, by the stove.");
    if (!f.drawer) return H("I could lever Dad's drawer open with the spoon.");
    if (!f.mended) return H('I have every piece of the photo now. I can put it back together.');
    if (!f.rack) return H("Mum's jars are in the wrong places. How did they use to stand?", "The spice rack is in our photo, on the wall behind us. It's in my notebook.", 'Top: purple, empty, yellow. Bottom: red, white, green.');
    if (!f.spice) return H('The little door in the spice rack is open.');
    if (!f.jug) return H('The jugs are on the counter, by the sink.');
    if (G.has('jug')) return H("Mum's soup needs four cups. I have a jug for five and a jug for three. The tap works.", 'Pour the big one into the little one, and look at what is left behind.', 'Fill big, pour into little, empty little, pour again. Then fill big and pour once more.');
    if (!f.onion) return H('Mum kept the onions in the hanging basket.');
    if (!f.lentils) return H('The lentils are on the shelf over the stove.');
    if (!f.lemon) return H('There are lemons in the bowl on the table.');
    return H('I have everything in the recipe. Time to use the pot.');
  };
  return { quarrel, ...P2, rooms: { ...P2.rooms, hall, quarrel: [], kitchen, cook, stir, table }, hint, clue };
};
