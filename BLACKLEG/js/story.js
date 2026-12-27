// The story, the quests and everything people write on the page. {F} is your best friend, {Y} is you
export const FAME = [[0, 'Nobody'], [15, 'A nuisance'], [40, 'Known'], [80, 'Feared'], [140, 'A legend']];
export const FEEL = v => v > 85 ? 'would die for you' : v > 68 ? 'trusts you' : v > 48 ? 'is with you' : v > 30 ? 'is watching you' : v > 14 ? 'dislikes you' : 'hates you';
export const PEOPLE = { a: { n: 'Finch', about: 'Quick hands, quicker excuses' }, b: { n: 'Marlowe', about: 'Counts everything twice' }, e: { n: 'Osei', about: 'Says little, sees all of it' }, f: { n: 'Ren', about: 'Has never lost an argument' } };
export const SHIPS = { small: { n: 'Small boat', cost: 0, d: 'Fast, even with no wind. Room for two. The roaring tides will tear it apart.' }, medium: { n: 'Medium ship', cost: 400, d: 'Slower, but it can take the roaring tides. Room for four, with four cannons and a cage.' }, large: { n: 'Large ship', cost: 1100, d: 'Only the wind moves it. Room for six, and big enough to fight the Kraken itself.' } };
export const PAINT = { red: ['Ox red', '#7d2a22'], blue: ['Storm blue', '#2b4a60'], green: ['Bottle green', '#2f5140'], black: ['Pitch black', '#1d1c1e'], cream: ['Bone', '#c9b993'] };
export const QUESTS = {
  first: ['The torn map', 'Sail west and a little south to a low, flat island. Go ashore and look for a red flag on a heap of fresh earth. Hold F to dig.'],
  tam: ['An old man who knows', 'Show the King’s map to Old Tam. He’ll be in the tavern at Gullrest.'],
  bigger: ['A bigger boat', 'Earn 400 doubloons and have the shipwright at Gullrest build you a medium ship.'],
  cargo: ['No questions', 'Leave Gorse’s crate at the foot of the Needle. It’s far to the north-east.'],
  castaway: ['Smoke on Two Teeth', 'Somebody has lit a fire on Two Teeth, north-west of Gullrest.'],
  wreck: ['The Patient Margaret', 'She sank in the shallows on the west side of Hollow. Dive for whatever is left.'],
  cross: ['The roaring tides', 'Sail north through the roaring tides to Crowngate.'],
  raid: ['The tax ship', 'The Merry Widow carries tax gold around the Anvil, in the north-west. Take it.'],
  half: ['The other half', 'The other half of the King’s map is buried on Widow’s Lamp, north of Crowngate and a little east.'],
  thief: ['Someone is stealing', 'Gold is missing from the chest. Find out who took it.'],
  large: ['Something bigger', 'The map leads to the Maw, and the Kraken lives there. Earn 1100 doubloons for a large ship.'],
  maw: ['The Maw', 'Sail as far north as there is sea. Kill whatever is guarding it.'],
  share: ['The King’s Share', 'Dig in the middle of the Maw.'],
  home: ['Home', 'Sail south, away from the Maw.']
};
export const FRIEND = { // things your friend says while you sail, in order of how the story is going
  start: ['Remember when we stole that bread and you gave me the bigger half?', 'I’ll row if the wind drops. You just steer.', 'Everything in half. You said it, I heard it.', 'My mother said you’d get me killed. She liked you, though.', 'One day this’ll be a proper ship and we’ll miss this one.'],
  middle: ['It was quieter when there were two of us.', 'You talk to them more than you talk to me.', 'Do you still have that bread story in you? Tell it to the others.', 'Captain. Funny word. I never called you that before.', 'I counted the chest last night. Just to help.'],
  late: ['Half. That was the word, wasn’t it?', 'If we find it, will you count it, or will I?', 'I dream about the small boat.', 'You’d tell me if you were going to leave me behind.'],
  roar: ['The tides! Turn back, she’ll break in half!'], calm: ['No wind. Give me the oars.'], rock: ['Rocks! Rocks!'], night: ['You sleep. I’ll watch.', 'Same stars as home.'], storm: ['Hold on to something.']
};
export const CREWTALK = { a: ['If something goes missing, it wasn’t me. I’m saying it early.', 'I once stole a door. While it was open.', 'Your friend sits by that chest a lot.'], b: ['We have eaten forty-one biscuits. We had forty.', 'I count the gold every night. It keeps getting easier.', 'Your numbers and mine do not agree.'], e: ['Someone walks at night. Light steps.', 'He never looks at the chest when you are looking.', 'The sea is telling us to go home.'], f: ['I’d have turned a minute ago.', 'You’re not the worst captain I’ve had. He drowned.', 'Ask him where he was. Go on, ask him.'] };
export const TAM = { again: ['You’re back. I was here first, as usual.', 'I only just got here. Same as yesterday, in the other port.', 'No, I don’t have a boat. Why do you ask?'] };
export const LAST = { // how he speaks at the end depends on how you shared
  fair: [['{F}', 'You always gave me half. Every single time. Do you know how hard that made this?'], ['{F}', 'The King’s letter says it only works with one share. I read it before you woke up.'], ['{F}', 'I’m sorry. I’m so sorry. Pick up your sword.']],
  greedy: [['{F}', 'Half, you said. I counted, {Y}. It was never half.'], ['{F}', 'I took what you owed me, a little every night, and you caged somebody else for it.', 'I took what you owed me, a little every night. You never even noticed.'], ['{F}', 'There’s one share left. I’m not asking for half this time.']],
  half: { fair: 'Stop letting me hit you! Fight back!', greedy: 'Look at me when you do it. You never look at me.' }, beat: { fair: 'It was a good boat, wasn’t it? The small one.', greedy: 'Go on, then. Count it.' }
};
export const ENDS = {
  sword: ['The sword', 'You did it quickly. The rain washed the deck before morning. When the crew asked where he was, you told them the truth, and nobody spoke until port.', 'You have the King’s Share. All of it.'],
  rope: ['The rope', 'You tied the rope yourself, the way he taught you. It went under the ship and came up the other side, cut clean through. You never found out if he drowned or if he let go.', 'You have the King’s Share. Some nights you hear knocking under the hull.'],
  cage: ['The cage', 'He sat in the cage all the way home and never asked for the key. At Gullrest you opened the door. He walked down the pier without turning round.', 'You have the King’s Share, and a chair nobody sits in.'],
  boat: ['The small boat', 'You lowered the old boat into the water, the one with your names cut into the bench. He took the oars and rowed into the rain. You held the lantern up until you couldn’t see him any more.', 'In the morning the chest was half empty. Exactly half.'],
  lost: ['Only one share', 'The last thing you saw was him standing over you in the rain, saying your name as if it could change something.', 'He sails your ship now. People say he lays two places at the table.']
};

// what he remembers about you: [what it says in your log, what he says during the last fight]
export const MEM = {
  oath: ['You swore to always split it in half.', 'You SWORE. Half. Always.'], nooath: ['You wouldn’t swear to split it in half.', 'You never swore. I noticed. On the first day, I noticed.'],
  saved: ['He pulled you out of the water on the first day.', 'I pulled you out of the water! I should have let go!'], fished: ['You turned round and pulled him out of the water.', 'You came back for me. Why did you have to come back for me?'], late: ['He was in the water for an hour before you found him.', 'An hour! I was in that water for an hour!'],
  wave: ['You both screamed at the big wave, and then laughed.', 'We went over that wave together!'], dark: ['You hid from the lamp, in the dark, without breathing.', 'We sat in the dark and held our breath, you and me.'],
  stood: ['You burned the grey man’s sails for him.', 'You burned a ship for me. And I’m still doing this.'], silent: ['The grey man asked if he was worth it. You said nothing.', 'He asked if I was worth it. SAY IT NOW!'], paid: ['You paid the grey man to leave him alone.', 'You paid for me once. I kept count.'], freed: ['You paid his whole debt, all 400.', 'You paid all of it. I don’t deserve to win this.'],
  half: ['You gave him a fair share of the first chest.', 'The first chest. You gave me half. You were so proud.'], less: ['You gave him less than half of the first chest.', 'The first chest! The very first one, and you were already cheating me!'], lie: ['You lied to him about how much gold there was.', 'I counted it. I always counted it after you.'],
  doubt: ['He dug for hours, and you asked if he was lying.', '“Only?” You said “only?” to me!'], gave: ['You let him keep most of what he dug up.', 'You told me to keep most of it. Remember?'], feast: ['You sang until the sun came up.', 'Sing it! Sing it now, like you did on the boat!'], cage: ['You put him in the cage.', 'You put me in a CAGE!']
};
