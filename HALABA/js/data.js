// Everything you would want to tune lives in this file.
// What the crowd's points are worth in dirhams. The first few thousand count in full, a huge score still pays more, but never a fortune
export const purse = s => Math.round(Math.max(0, Math.min(s * .9, 76 * Math.sqrt(Math.max(0, s)))));
export const RANKS = [[0, 1, 'Dull'], [3, 2, 'Bold'], [6, 3, 'Brutal'], [10, 5, 'Legendary'], [16, 8, 'GLORIOUS!']];
export const REPEAT = [1, .5, .25, .1]; // value of a move done 0, 1, 2, 3+ times in the last five

export const WEAPONS = {
  scimitar: { name: 'Scimitar', cost: 0, dmg: 14, range: 2.5, time: .34, knock: 4, text: 'Balanced and quick.' },
  daggers: { name: 'Twin daggers', cost: 16000, dmg: 10, range: 2.1, time: .21, knock: 2, text: 'Very fast. Builds combos.' },
  spear: { name: 'Lancer spear', cost: 36000, dmg: 17, range: 3.7, time: .38, knock: 5, text: 'Long reach keeps lions away.' },
  hammer: { name: 'Golem breaker', cost: 80000, dmg: 34, range: 2.8, time: .56, knock: 11, breaks: true, text: 'Slow. Cracks through armor.' },
  bow: { name: 'Acrobat’s bow', cost: 60000, dmg: 24, range: 2, time: .3, knock: 4, bow: 1, ammo: 6, text: 'Hold to draw, let go to shoot. Weak on the ground, deadly in the air. Takes both hands, so no sword or shield.' },
  sun: { name: 'Sunblade', cost: 180000, dmg: 27, range: 3.1, time: .32, knock: 6, burn: 12, text: 'Burning edge from the Sultan’s vault.' },
  fists: { name: 'Bare hands', gift: 1, cost: 1e9, dmg: 8, range: 1.9, time: .27, knock: 3, bare: 1, text: 'All the mist left you.' },
  rusty: { name: 'Rusted sword', base: 'scimitar', gift: 1, cost: 1e9, dmg: 13, range: 2.4, time: .35, knock: 4, text: 'It has been down here a long time.' },
  widow: { name: 'Widow’s fangs', base: 'daggers', gift: 1, cost: 1e9, dmg: 11, range: 2.2, time: .19, knock: 2, venom: 1, text: 'Every cut poisons.' },
  gravepick: { name: 'Gravedigger’s pick', base: 'hammer', gift: 1, cost: 1e9, dmg: 36, range: 2.9, time: .54, knock: 12, breaks: true, text: 'Slow. Cracks through anything.' },
  lampblade: { name: 'Lamplighter’s blade', base: 'sun', gift: 1, cost: 1e9, dmg: 24, range: 3, time: .32, knock: 5, burn: 9, text: 'It burns, and the dark keeps away from it.' },
  star: { name: 'Desert star', base: 'scimitar', cost: 28000, dmg: 21, range: 2.5, time: .43, knock: 7, chill: 3, text: 'A spiked mace. Every third hit stuns.' },
  fangs: { name: 'Viper fangs', base: 'daggers', cost: 52000, dmg: 10, range: 2.1, time: .2, knock: 2, venom: 1, text: 'Two hooked knives. Every cut poisons.' },
  crescent: { name: 'Crescent axe', base: 'hammer', cost: 68000, dmg: 27, range: 3.2, time: .46, knock: 8, cleave: 1, text: 'Two hands. Every swing hits all around you.' },
  trident: { name: 'Pearl diver’s trident', base: 'spear', cost: 96000, dmg: 21, range: 3.9, time: .38, knock: 6, heals: 1.5, text: 'Long reach. Every hit gives back 1.5 health.' },
  longbow: { name: 'Falcon longbow', base: 'bow', cost: 130000, dmg: 34, range: 2, time: .3, knock: 5, bow: 1, ammo: 5, pierce: 3, text: 'Every arrow goes through three enemies. Takes both hands.' },
  fallen: { name: 'The Fallen Star', base: 'sun', cost: 0, gift: 1, dmg: 27, range: 3.1, time: .3, knock: 7, night: 1.25, breaks: 1, text: 'Star iron from the empty desert. It goes through armor, and it is stronger at night.' },
  glass: { name: 'Glass blade', base: 'sun', cost: 44000, dmg: 17, range: 2.8, time: .3, knock: 4, glass: 1.75, text: '75% stronger until somebody hits you. It mends itself every wave.' },
  sickle: { name: 'Palm sickle', base: 'scimitar', cost: 58000, dmg: 15, range: 2.6, time: .31, knock: 4, crescent: 1, text: 'Every third swing sends a cut flying across the sand.' },
  drum: { name: 'War drum hammer', base: 'hammer', gift: 1, cost: 1e9, dmg: 29, range: 2.8, time: .52, knock: 9, breaks: true, drum: 4, text: 'Every fourth hit is a drum beat: it stuns everyone around and wakes the crowd.' },
  anchor: { name: 'The sand anchor', base: 'hammer', gift: 1, cost: 1e9, dmg: 24, range: 4.3, time: .5, knock: 5, pull: 13, cleave: 1, text: 'Long and heavy. It drags everyone towards you.' },
  moon: { name: 'Moonblade', base: 'sun', cost: 150000, dmg: 25, range: 3.1, time: .3, knock: 6, night: 1.35, chill: 5, text: 'Cold steel. 35% stronger at night, and every fifth hit stuns.' }
};
export const ARMOR = {
  cloth: { name: 'Pit cloth', cost: 0, red: 0, hp: 0, spd: 1, col: ['#a3212e', '#efe0bd', '#8c6a43'], text: 'What you walked in with.' },
  leather: { name: 'Lion hide', cost: 12000, red: .12, hp: 15, spd: 1.03, col: ['#b9772f', '#5b2f18', '#c79a56'], text: '12% less damage, a little faster.' },
  bronze: { name: 'Bronze scale', cost: 48000, red: .24, hp: 30, spd: 1, col: ['#0f6d75', '#efe0bd', '#c9803a'], text: '24% less damage, +30 health.' },
  gold: { name: 'Champion’s gold', cost: 128000, red: .36, hp: 55, spd: 1, col: ['#7c1530', '#fff1cf', '#ffc848'], text: '36% less damage, +55 health.' },
  robe: { name: 'Nomad’s robe', cost: 20000, red: .05, hp: 10, spd: 1.14, col: ['#e9dcc0', '#2d4a6d', '#8c6a43'], text: 'Very light. 14% faster, 5% less damage.' },
  chain: { name: 'Chain mail', cost: 32000, red: .18, hp: 25, spd: 1, col: ['#5d6670', '#c9ced3', '#aeb6bd'], text: '18% less damage, +25 health.' },
  thorn: { name: 'Scorpion plate', cost: 78000, red: .24, hp: 30, spd: 1, thorns: 14, col: ['#3f5a24', '#1f2a14', '#a8d84a'], text: '24% less damage. Whoever hits you gets stung.' },
  feather: { name: 'Falcon cloak', cost: 92000, red: .15, hp: 20, spd: 1.06, flips: 1, col: ['#2d6f9a', '#eaf6ff', '#8fd8ff'], text: 'One more flip in the air, 6% faster, 15% less damage.' },
  bells: { name: 'Coat of bells', cost: 36000, red: .1, hp: 10, spd: 1.04, bells: 1.25, col: ['#b5521f', '#f6ecd2', '#ffcf4a'], text: 'Everybody hears you coming. The crowd pays 25% more for every kill.' },
  wolf: { name: 'Wolf pelt', cost: 64000, red: .16, hp: -10, spd: 1.08, feast: 4, col: ['#4a4640', '#c9beae', '#8a7a68'], text: 'Every kill gives back 4 health. 8% faster, but 10 less health.' },
  starmail: { name: 'Star mail', gift: 1, cost: 1e9, red: .3, hp: 35, spd: 1.02, nova: 34, col: ['#1c2436', '#cfe2ff', '#9fc4ff'], text: '30% less damage. A perfect parry throws everyone back with light.' },
  rags: { name: 'Rags', gift: 1, cost: 1e9, red: 0, hp: -20, spd: 1, col: ['#6b6257', '#4a433b', '#5b5348'], text: 'All the mist left you.' },
  shroud: { name: 'Burial shroud', gift: 1, cost: 1e9, red: .14, hp: 10, spd: 1.12, col: ['#cfc4a6', '#a89a78', '#8a7a4a'], text: '14% less damage, 12% faster.' },
  boneplate: { name: 'Bone plate', gift: 1, cost: 1e9, red: .28, hp: 35, spd: 1, thorns: 10, col: ['#5b5348', '#e6dfc8', '#e6dfc8'], text: '28% less damage. Whoever hits you gets cut.' },
  tombgold: { name: 'Tomb king’s gold', gift: 1, cost: 1e9, red: .4, hp: 60, spd: .98, col: ['#241a30', '#e6dfc8', '#ffc848'], text: '40% less damage, +60 health.' },
  shilla: { name: 'Armor of the شلّة', gift: 1, cost: 1e6, red: .3, hp: 60, spd: 1.05, flips: 1, col: ['#0f6d75', '#f6ecd2', '#ffc848'], text: 'Made by Hadi, as thanks. Light, strong, and one more flip.' },
  dune: { name: 'Robe of the dunes', gift: 1, cost: 1e9, red: .12, hp: 20, spd: 1.18, col: ['#e6c07e', '#a9713a', '#ffe2a8'], text: '18% faster, 12% less damage.' },
  mirage: { name: 'Cloak of the mirage', gift: 1, cost: 1e9, red: .2, hp: 30, spd: 1.08, flips: 1, col: ['#bfeef0', '#fff4dc', '#f0c860'], text: '20% less damage, 8% faster, and one more flip in the air.' },
  dragon: { name: 'Dragon scale armor', gift: 1, cost: 1e9, red: .44, hp: 75, spd: 1.04, fire: 1, col: ['#3a1216', '#17151c', '#c8323c'], text: '44% less damage, +75 health. Lava does not burn you.' },
  unbroken: { name: 'The Unbroken', gift: 1, cost: 1e6, red: .5, hp: 90, spd: 1.08, flips: 1, col: ['#17151c', '#2a2630', '#ffcf5a'], text: 'For the only one who beat Impossible. Nothing else is stronger.' },
  royal: { name: 'Sultan’s guard', cost: 220000, red: .42, hp: 75, spd: .97, col: ['#241a30', '#f0b542', '#ffd257'], text: '42% less damage, +75 health, a little slower.' }
};
export const SHIELDS = { // guard: how much damage it soaks before it breaks. bash: damage when you attack while blocking.
  buckler: { name: 'Wooden buckler', cost: 6000, guard: 60, bash: 6, col: ['#8a5a2e', '#5b3418'], text: 'Hold right click to block.' },
  bronze: { name: 'Bronze round', cost: 14000, guard: 95, bash: 10, col: ['#c9803a', '#0f6d75'], text: 'Soaks far more before it breaks.' },
  lionface: { name: 'Lion face', cost: 48000, guard: 130, bash: 22, col: ['#ffc848', '#7c1530'], text: 'Heavy bash that sends enemies flying.' },
  mirror: { name: 'Sun mirror', cost: 110000, guard: 160, bash: 16, blast: 1, col: ['#ffe9a8', '#ff9a1f'], text: 'It answers perfect timing with light.' },
  spiked: { name: 'Thorn shield', cost: 30000, guard: 105, bash: 32, col: ['#4f5a30', '#a8d84a'], text: 'Covered in spikes. The strongest bash of all.' },
  tower: { name: 'Tower shield', cost: 72000, guard: 240, bash: 9, col: ['#6a7078', '#a3212e'], text: 'Almost never breaks.' },
  moondisc: { name: 'Moon disc', cost: 125000, guard: 150, bash: 14, freeze: 1, col: ['#cfe2ff', '#2d4a8a'], text: 'A perfect parry freezes everyone near you.' }
};
export const STYLES = { // each style changes how you play and has three moves on the style button
  prisoner: { name: 'Prisoner', cost: 0, text: 'No style. Just you and the crowd.' },
  scorpion: { name: 'Scorpion', cost: 25000, col: '#a8d84a', text: 'Every hit poisons. Strikes low, from below and from behind.' },
  falcon: { name: 'Falcon', cost: 25000, col: '#8fd8ff', text: 'One more flip, 25% more damage in the air, and hold Space to glide.' },
  scarab: { name: 'Scarab', cost: 25000, col: '#ffb02e', text: 'Take 20% less damage. Let them come to you.' }
};
export const DUMMY = { rate: 45, cap: 1500, grow: 1.7, price: 8000, max: 6 }; // dirhams a minute, how much it holds, growth per level
export const POTION = { heal: 50, strong: 90, carry: 3, big: 5, time: .8 }; // health back, how many you can carry, seconds to drink
export const POTIONS = {
  potion: { name: 'Health potion', cost: 2500, text: 'Drink it in a fight with H. Getting hit stops you drinking, but you keep the potion.' },
  flask: { name: 'Bigger satchel', cost: 25000, text: 'Carry 5 potions instead of 3.' },
  brew: { name: 'Stronger brew', cost: 40000, text: 'Every potion heals 90 health instead of 50.' }
};
export const SKILLS = {
  storm: { name: 'Sandstorm', cost: 10000, act: 1, text: 'F: pull enemies in, then blast them up.' },
  falcons: { name: 'Falcon strike', cost: 32000, act: 1, text: 'F: five falcons hunt the nearest enemies.' },
  sunburst: { name: 'Sunburst', cost: 56000, act: 1, text: 'F: heal 35 and throw everyone back.' },
  vital: { name: 'Lion heart', cost: 20000, text: '+25 health, always on.' },
  runner: { name: 'Wall runner', cost: 24000, text: 'Wall runs last 60% longer.' },
  flips: { name: 'Second flip', cost: 28000, text: 'One extra flip in the air.' },
  showman: { name: 'Showman', cost: 40000, text: 'Combos last 2 seconds longer.' },
  quake: { name: 'Earth breaker', cost: 42000, act: 1, text: 'F: split the ground in front of you and throw up everyone on the line.' },
  mirage: { name: 'Mirage', cost: 64000, act: 1, text: 'F: nothing can hurt you for 3 seconds, and you move faster.' },
  oath: { name: 'Blood oath', cost: 36000, text: 'Every kill gives back 2 health.' },
  merchant: { name: 'Merchant’s eye', cost: 60000, text: 'Every move pays 15% more dirhams.' }
};
export const UPGRADES = [
  ['Sharp steel', '+20% weapon damage', m => m.dmg *= 1.2], ['Quick hands', 'Attack 15% faster', m => m.as *= 1.15], ['Desert wind', 'Move 10% faster', m => m.spd *= 1.1],
  ['Wall dancer', 'Wall runs last 50% longer', m => m.wall *= 1.5], ['Sky born', 'One more flip in the air', m => m.flips++], ['Meteor', 'Slam is 50% wider and stronger', m => m.slam *= 1.5],
  ['Sweeper', 'Slides launch enemies and hurt more', m => m.slide += 18], ['Off the wall', 'First hit after a wall jump does double damage', m => m.wj = 1], ['Blood price', 'Trap kills heal 12', m => m.trapHeal += 12],
  ['Unshaken', 'Your first hit each wave does not drop the combo', m => m.keep = 1], ['Beloved', 'The crowd throws gifts twice as often', m => m.gift *= 2], ['Iron skin', 'Take 15% less damage', m => m.red *= .85],
  ['Thirst', 'Each kill heals 3', m => m.life += 3], ['Heavy boot', 'Kicks send enemies 40% further', m => m.kick *= 1.4], ['Restless', 'Skill recharges 30% faster', m => m.cd *= .7],
  ['Thunder step', 'Wall jumps and wall kicks release a shockwave', m => m.wave = 1], ['Comet', 'Corkscrews and flying kicks set enemies on fire', m => m.comet = 1], ['Bowling', 'Kicked enemies knock down whoever they hit', m => m.bowl = 1],
  ['Air eater', 'Air kills heal 10', m => m.airHeal += 10], ['Encore', 'Reaching a new style rank gives 4 seconds of fury', m => m.encore = 1], ['Long chain', 'Your chain reaches 50% further and yanks harder', m => m.chain *= 1.5], ['Twin throw', 'Thrown blades fly out twice before they return', m => m.twin = 1], ['Executioner', 'Finishers work earlier and heal 15', m => m.exec = 1],
  ['Deep quiver', 'Carry 4 more arrows and draw 20% faster', m => { m.quiver += 4; m.pull *= 1.2; }], ['Split arrow', 'Trick shots split into 3', m => m.split = 1], ['Fire arrows', 'Arrows set enemies on fire', m => m.fireA = 1],
  ['Riposte', 'After a parry, your next hit does triple damage', m => m.rip = 1]
];
export const DECREES = [
  { name: 'The floor is lava', text: 'Stand on the ground too long and you burn', id: 'lava' }, { name: 'Glass fighters', text: 'Everyone hits twice as hard', id: 'glass' }, { name: 'No mercy', text: 'No healing this round', id: 'noheal' },
  { name: 'Let the traps feast', text: 'Trap kills are worth triple', id: 'traps' }, { name: 'Haste', text: 'Everyone moves faster', id: 'haste' }, { name: 'Moon leap', text: 'Everyone jumps higher and falls slower', id: 'moon' }, { name: 'No hiding', text: 'Shields do not work this round', id: 'noblock' }, { name: 'Feet off the sand', text: 'Air kills are worth triple', id: 'air' },
  { name: 'Sandstorm', text: 'You can barely see. Every kill pays half as much again', id: 'dust' }
];
// atk: melee, pounce, shoot, slam. cost: how much of the wave budget one uses.
export const MODS = [ // the random rules in Modifier and Endless
  ...DECREES.filter(d => d.id !== 'noblock' && d.id !== 'dust'), { name: 'Giants', text: 'Enemies are huge and tough', id: 'giants' }, { name: 'Tiny terrors', text: 'Enemies are small and fast', id: 'tiny' }, { name: 'Ice floor', text: 'You slide everywhere', id: 'ice' }, { name: 'Last breath', text: 'Enemies explode when they die', id: 'boom' },
  { name: 'Hunger', text: 'You lose health, but every hit heals you', id: 'vampire' }, { name: 'Double trouble', text: 'Twice the enemies, half the health', id: 'double' }, { name: 'Heavy hands', text: 'Everything you hit goes flying', id: 'push' }, { name: 'Dark hour', text: 'The torches are out', id: 'dark' }, DECREES[DECREES.length - 1]
];
export const FOES = {
  soldier: { name: 'Soldier', hp: 42, spd: 3.7, dmg: 11, range: 2.1, wind: .55, cd: 1.3, r: .45, h: 1.8, pts: 100, cost: 1, atk: 'melee', from: 1, till: 6 },
  lion: { name: 'Lion', hp: 34, spd: 7.2, dmg: 13, range: 6.5, wind: .55, cd: 1.9, r: .6, h: 1.4, pts: 130, cost: 1.4, atk: 'pounce', from: 2 },
  archer: { name: 'Archer', hp: 26, spd: 3.4, dmg: 9, range: 17, wind: .9, cd: 2.2, r: .42, h: 1.8, pts: 120, cost: 1.3, atk: 'shoot', from: 3 },
  golem: { name: 'Golem', hp: 120, spd: 2.3, dmg: 22, range: 2.9, wind: .95, cd: 2, r: .9, h: 2.6, pts: 300, cost: 3, atk: 'slam', armor: 1, heavy: .35, from: 4 },
  guard: { name: 'Shield soldier', hp: 50, spd: 3.2, dmg: 12, range: 2.1, wind: .6, cd: 1.4, r: .5, h: 1.8, pts: 190, cost: 1.8, atk: 'melee', from: 4, armor: 1, shield: 1 },
  scorpion: { name: 'Giant scorpion', hp: 64, spd: 4.4, dmg: 15, range: 3, wind: .6, cd: 1.6, r: .8, h: 1.2, pts: 200, cost: 2, atk: 'melee', from: 6 },
  skeleton: { name: 'Bone guard', hp: 34, spd: 4, dmg: 11, range: 2.1, wind: .5, cd: 1.2, r: .42, h: 1.8, pts: 110, cost: 1, atk: 'melee', from: 1, rise: 1, place: 'dungeon' },
  spider: { name: 'Cave spider', hp: 24, spd: 6.6, dmg: 9, range: 5.5, wind: .4, cd: 1.6, r: .6, h: 1, pts: 120, cost: 1, atk: 'pounce', from: 1, place: 'dungeon' },
  wraith: { name: 'Wraith', hp: 38, spd: 3.2, dmg: 12, range: 14, wind: .8, cd: 2.3, r: .5, h: 1.9, pts: 170, cost: 1.7, atk: 'orb', from: 3, place: 'dungeon' },
  tomb: { name: 'Tomb guard', hp: 46, spd: 3.4, dmg: 12, range: 2.1, wind: .55, cd: 1.3, r: .5, h: 1.8, pts: 200, cost: 1.8, atk: 'melee', from: 2, armor: 1, shield: 1, place: 'dungeon' },
  crystal: { name: 'Crystal golem', hp: 130, spd: 2.4, dmg: 24, range: 2.9, wind: .9, cd: 1.9, r: .9, h: 2.6, pts: 320, cost: 3, atk: 'slam', armor: 1, heavy: .35, from: 4, place: 'dungeon' },
  mane: { name: 'The Mane of the Desert', hp: 480, spd: 6.6, dmg: 18, range: 7, wind: .6, cd: 1.3, r: 1.2, h: 2.6, pts: 2500, boss: 1, heavy: .12, atk: 'pounce', moves: ['charge', 'summon'], adds: 'lion' },
  colossus: { name: 'The Sandstone Colossus', hp: 780, spd: 2.8, dmg: 28, range: 4.4, wind: .9, cd: 1.4, r: 1.7, h: 4.6, pts: 4000, boss: 1, heavy: .05, atk: 'slam', armor: 1, moves: ['wave', 'charge'], adds: 'soldier' },
  champion: { name: 'The Sultan’s Champion', hp: 1000, spd: 5, dmg: 22, range: 3.4, wind: .42, cd: .9, r: .8, h: 3, pts: 7000, boss: 1, heavy: .1, atk: 'melee', moves: ['wave', 'volley', 'charge', 'summon'], adds: 'archer' },
  warden: { name: 'The Bone Warden', hp: 440, spd: 4, dmg: 18, range: 3.4, wind: .55, cd: 1.1, r: .8, h: 3, pts: 2500, boss: 1, heavy: .12, atk: 'melee', moves: ['summon', 'wave'], adds: 'skeleton' },
  brood: { name: 'The Broodmother', hp: 700, spd: 5.4, dmg: 20, range: 8, wind: .6, cd: 1.3, r: 1.5, h: 2.2, pts: 4000, boss: 1, heavy: .1, atk: 'pounce', moves: ['summon', 'volley'], adds: 'spider' },
  dummy: { name: 'Training dummy', hp: 1e6, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .5, h: 1.9, pts: 0, heavy: .01, from: 99, place: 'hub', dummy: 1 },
  ifrit: { name: 'The Ifrit Below', hp: 950, spd: 4.8, dmg: 24, range: 3.8, wind: .5, cd: 1, r: 1, h: 3.4, pts: 7000, boss: 1, heavy: .08, atk: 'melee', moves: ['volley', 'wave', 'charge'], adds: 'wraith' },
  // Each of these asks for a different trick
  rider: { name: 'Camel rider', hp: 58, spd: 6.8, dmg: 15, range: 15, wind: .85, cd: 2.4, r: .8, h: 2.9, pts: 280, cost: 2.6, atk: 'charge', heavy: .5, turn: 6, from: 4, rider: 1 },
  lancer: { name: 'Lancer', hp: 46, spd: 3.6, dmg: 13, range: 4.1, wind: .6, cd: 1.5, r: .45, h: 1.8, pts: 210, cost: 1.5, atk: 'melee', from: 2, arc: .34, brace: 1 },
  phalanx: { name: 'Shield wall', hp: 62, spd: 2.9, dmg: 14, range: 2.4, wind: .65, cd: 1.5, r: .55, h: 1.9, pts: 280, cost: 2, atk: 'melee', from: 3, wall: 1, turn: 1.7, heavy: .7 },
  marksman: { name: 'Marksman', hp: 30, spd: 3.4, dmg: 13, range: 90, wind: 1.15, cd: 2.4, r: .4, h: 1.8, pts: 260, cost: 1.7, atk: 'shoot', from: 4, perch: 1 },
  hunter: { name: 'Hunter', hp: 95, spd: 5, dmg: 15, range: 2.4, wind: .45, cd: 1, r: .45, h: 1.85, pts: 360, cost: 2.5, atk: 'melee', from: 5, learn: 1 },
  rival: { name: 'Nimr', hp: 520, spd: 6, dmg: 13, range: 2.8, wind: .4, cd: 1, r: .5, h: 2, pts: 5000, boss: 1, heavy: .22, atk: 'combo', moves: ['pounce'], rival: 1, agile: 1 },
  sultan: { name: 'The Sultan', hp: 1500, spd: 5.6, dmg: 24, range: 3.4, wind: .4, cd: .8, r: .75, h: 2.8, pts: 20000, boss: 1, heavy: .08, atk: 'combo', moves: ['wave', 'sky', 'volley', 'charge', 'burrow', 'summon'], adds: 'hunter', agile: 1 },
  // Freed prisoners fight on your side
  a_sword: { name: 'Yusuf', hp: 150, spd: 6, dmg: 10, range: 2.2, wind: .42, cd: .9, r: .42, h: 1.8, pts: 0, atk: 'melee', ally: 1, place: 'ally' },
  a_bow: { name: 'Layla', hp: 110, spd: 5.2, dmg: 11, range: 18, wind: .7, cd: 1.3, r: .4, h: 1.8, pts: 0, atk: 'shoot', ally: 1, place: 'ally' },
  a_guard: { name: 'Hamza', hp: 290, spd: 5, dmg: 9, range: 2.2, wind: .5, cd: 1.1, r: .5, h: 1.9, pts: 0, atk: 'melee', ally: 1, place: 'ally', heavy: .5 },
  a_spear: { name: 'Zaid', hp: 140, spd: 5.8, dmg: 13, range: 3.9, wind: .45, cd: 1.1, r: .42, h: 1.8, pts: 0, atk: 'melee', arc: .5, ally: 1, place: 'ally' },
  a_heal: { name: 'Maryam', hp: 130, spd: 5.8, dmg: 6, range: 2.1, wind: .45, cd: 1, r: .4, h: 1.75, pts: 0, atk: 'melee', ally: 1, place: 'ally', healer: 1 },
  // Computer fighters for the versus modes
  fighter: { name: 'Fighter', hp: 150, spd: 9, dmg: 15, range: 2.8, wind: .28, cd: .45, r: .45, h: 1.85, pts: 300, atk: 'combo', moves: ['pounce', 'sky', 'pounce', 'volley'], agile: 1, place: 'versus', heavy: .8 },
  cat: { name: 'Hunter', hp: 100, spd: 9.8, dmg: 0, range: 5, wind: .3, cd: 2.2, r: .45, h: 1.85, pts: 0, atk: 'pounce', place: 'versus' },
  mouse: { name: 'Runner', hp: 100, spd: 9.4, dmg: 0, range: 0, wind: 1, cd: 9, r: .42, h: 1.8, pts: 0, atk: 'melee', agile: 1, place: 'versus' },
  // Rivals who get away
  r_barq: { name: 'Barq', hp: 250, spd: 8.4, dmg: 12, range: 2.6, wind: .3, cd: .8, r: .45, h: 1.9, pts: 1500, atk: 'combo', moves: ['pounce', 'sky'], agile: 1, heavy: .5, champ: 1, place: 'champ', from: 99 },
  r_sakhr: { name: 'Sakhr', hp: 420, spd: 4.6, dmg: 20, range: 3, wind: .6, cd: 1.1, r: .65, h: 2.3, pts: 1500, atk: 'slam', moves: ['charge', 'wave'], agile: 1, heavy: .2, champ: 1, place: 'champ', from: 99 },
  r_dhib: { name: 'Dhib', hp: 280, spd: 7.4, dmg: 13, range: 2.4, wind: .35, cd: .8, r: .45, h: 1.9, pts: 1500, atk: 'combo', moves: ['burrow', 'pounce'], agile: 1, heavy: .5, champ: 1, place: 'champ', from: 99 },
  r_saqr: { name: 'Saqr', hp: 260, spd: 6.8, dmg: 12, range: 3.6, wind: .4, cd: .9, r: .45, h: 1.9, pts: 1500, atk: 'melee', moves: ['volley', 'sky'], agile: 1, heavy: .5, champ: 1, place: 'champ', from: 99 },
  // People in the story
  m_hadi: { name: 'A strange fighter', hp: 90, spd: 2.4, dmg: 3, range: 2.1, wind: 1.1, cd: 1.6, r: .55, h: 1.9, pts: 0, atk: 'melee', arc: .4, place: 'story', spare: 1, heavy: .5, from: 99 },
  m_zafir: { name: 'Zafir', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_salma: { name: 'Salma', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_idris: { name: 'Idris', hp: 1e5, spd: 6.4, dmg: 0, range: 0, wind: 1, cd: 99, r: .45, h: 1.8, pts: 0, atk: 'melee', agile: 1, place: 'story', heavy: .6, from: 99 },
  m_rashid: { name: 'Mubarak', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_camel: { name: 'Camel', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .9, h: 2.4, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_azm: { name: 'Abu Azm', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  headsman: { name: 'Headsman', hp: 190, spd: 2.5, dmg: 26, range: 2.9, wind: .9, cd: 1.8, r: .7, h: 2.3, pts: 600, atk: 'slam', heavy: .3, place: 'story', from: 99 },
  // Late rounds of the Colosseum
  naffat: { name: 'Fire thrower', hp: 44, spd: 3.6, dmg: 12, range: 16, wind: .95, cd: 2.8, r: .45, h: 1.8, pts: 260, cost: 1.8, atk: 'pot', from: 9 },
  drummer: { name: 'War drummer', hp: 60, spd: 3.8, dmg: 0, range: 26, wind: .8, cd: 5, r: .5, h: 1.85, pts: 340, cost: 2, atk: 'drum', from: 12 },
  palace: { name: 'Palace guard', hp: 105, spd: 5.2, dmg: 17, range: 2.8, wind: .42, cd: 1, r: .5, h: 1.95, pts: 420, cost: 2.7, atk: 'combo', moves: ['pounce', 'sky'], agile: 1, heavy: .6, from: 15 },
  drowned: { name: 'The Drowned', hp: 62, spd: 2.9, dmg: 14, range: 2.2, wind: .6, cd: 1.4, r: .48, h: 1.8, pts: 190, cost: 1.5, atk: 'melee', from: 10, rise: 1, place: 'dungeon' },
  chained: { name: 'Chain breaker', hp: 110, spd: 3.1, dmg: 18, range: 4.3, wind: .85, cd: 1.8, r: .65, h: 2.2, pts: 330, cost: 2.6, atk: 'spin', heavy: .4, from: 8, place: 'dungeon' },
  // New bosses
  twin: { name: 'The Twins', hp: 400, spd: 6, dmg: 15, range: 3, wind: .45, cd: 1, r: .55, h: 2.3, pts: 2600, boss: 1, heavy: .2, atk: 'combo', moves: ['pounce', 'sky', 'charge'], agile: 1, pair: 1 },
  rukh: { name: 'The Rukh', hp: 900, spd: 7, dmg: 24, range: 4, wind: .6, cd: 1.2, r: 1.7, h: 3.2, pts: 6000, boss: 1, heavy: 0, atk: 'peck' },
  elephant: { name: 'The War Elephant', hp: 1150, spd: 3.4, dmg: 28, range: 4.6, wind: .8, cd: 1.6, r: 2.1, h: 3.5, pts: 6500, boss: 1, heavy: 0, atk: 'tusk', moves: ['charge', 'wave'], turn: 3 },
  jailer: { name: 'The Blind Jailer', hp: 720, spd: 6.4, dmg: 26, range: 3.8, wind: .5, cd: .9, r: .9, h: 3, pts: 5000, boss: 1, heavy: .08, atk: 'melee', moves: ['spin', 'charge'], arc: 1.3 },
  drownking: { name: 'The Drowned King', hp: 860, spd: 4.6, dmg: 22, range: 4, wind: .55, cd: 1.1, r: 1, h: 3.4, pts: 6000, boss: 1, heavy: .08, atk: 'melee', moves: ['volley', 'summon', 'wave'], adds: 'drowned', arc: 1.2 },
  // The people of the Dungeon
  m_layan: { name: 'Layan', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_dabbous: { name: 'Dabbous', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .5, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_noura: { name: 'Noura', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_harith: { name: 'Old Harith', hp: 420, spd: 4.4, dmg: 16, range: 3, wind: .6, cd: 1, r: .6, h: 2, pts: 0, atk: 'melee', arc: 1, place: 'story', spare: 1, heavy: .3, from: 99 },
  m_jabir: { name: 'Jabir', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_trader: { name: 'The Stranger', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_rider1: { name: 'Saud', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  m_rider2: { name: 'Hessa', hp: 100, spd: 0, dmg: 0, range: 0, wind: 1, cd: 99, r: .4, h: 1.8, pts: 0, atk: 'melee', place: 'story', from: 99 },
  // The Crypt
  wrapped: { name: 'The Wrapped', hp: 46, spd: 3.3, dmg: 12, range: 2.1, wind: .55, cd: 1.3, r: .45, h: 1.8, pts: 120, cost: 1, atk: 'melee', from: 1, rise: 1, place: 'crypt' },
  webbed: { name: 'Webbed dead', hp: 40, spd: 4.8, dmg: 12, range: 2.2, wind: .4, cd: 1.1, r: .42, h: 1.8, pts: 140, cost: 1.1, atk: 'melee', from: 2, place: 'crypt' },
  hands: { name: 'Grave hands', hp: 16, spd: 0, dmg: 5, range: 1.5, wind: .5, cd: 1.2, r: .5, h: .9, pts: 70, cost: .6, atk: 'grab', from: 3, heavy: 0, place: 'crypt' },
  lampeater: { name: 'Lamp eater', hp: 44, spd: 5.4, dmg: 9, range: 1.9, wind: .35, cd: 1.6, r: .5, h: 1.6, pts: 190, cost: 1.6, atk: 'eat', from: 4, place: 'crypt' },
  mourner: { name: 'The Mourner', hp: 95, spd: 3.4, dmg: 16, range: 2.4, wind: .5, cd: 1.1, r: .45, h: 1.9, pts: 260, cost: 1.6, atk: 'melee', from: 6, place: 'crypt' },
  collector: { name: 'Bone collector', hp: 90, spd: 3, dmg: 16, range: 2.8, wind: .7, cd: 1.6, r: .7, h: 2, pts: 320, cost: 2.4, atk: 'slam', heavy: .4, from: 7, place: 'crypt' },
  hollow: { name: 'The Hollow', hp: 70, spd: 6, dmg: 20, range: 2, wind: .3, cd: 1.4, r: .45, h: 1.85, pts: 340, cost: 2.2, atk: 'melee', from: 9, place: 'crypt' },
  weaver: { name: 'The Weaver', hp: 520, spd: 5.2, dmg: 19, range: 7.5, wind: .55, cd: 1.2, r: 1.5, h: 2.4, pts: 4000, boss: 1, heavy: .1, atk: 'pounce', moves: ['webs', 'summon', 'volley'], adds: 'webbed', place: 'crypt' },
  buried: { name: 'The Buried King', hp: 620, spd: 4.4, dmg: 22, range: 3.6, wind: .5, cd: 1, r: .85, h: 3.1, pts: 4500, boss: 1, heavy: .1, atk: 'melee', moves: ['burrow', 'summon', 'wave'], adds: 'wrapped', place: 'crypt' },
  hunger: { name: 'The Hunger', hp: 600, spd: 5.4, dmg: 20, range: 13, wind: .6, cd: 1.5, r: .9, h: 3.2, pts: 4800, boss: 1, heavy: .1, atk: 'orb', moves: ['eatall', 'volley', 'summon'], adds: 'lampeater', place: 'crypt' },
  shade: { name: 'Your own shadow', hp: 560, spd: 8, dmg: 17, range: 2.8, wind: .32, cd: .6, r: .5, h: 1.9, pts: 5000, boss: 1, heavy: .3, atk: 'combo', moves: ['pounce', 'sky', 'burrow'], agile: 1, place: 'crypt' },
  // The rooftops
  thief: { name: 'Thief', hp: 30, spd: 9, dmg: 0, range: 0, wind: 1, cd: 99, r: .42, h: 1.7, pts: 0, atk: 'melee', place: 'roof', roof: 1, leap: .86 },
  watch: { name: 'City guard', hp: 45, spd: 8.2, dmg: 9, range: 2.1, wind: .42, cd: 1, r: .45, h: 1.8, pts: 50, atk: 'melee', place: 'roof', roof: 1 }
};
// What the Dungeon's monsters leave behind, and what Abu Azm gives you for it. His powers last until the run ends
export const BITS = { rib: { name: 'ribs', one: 'rib', from: 'skeleton', n: 1, col: '#e6dfc8' }, leg: { name: 'spider legs', one: 'spider leg', from: 'spider', n: 2, col: '#7fae3a' }, plate: { name: 'shield pieces', one: 'shield piece', from: 'tomb', n: 1, col: '#55d6a4' }, cloth: { name: 'torn cloths', one: 'torn cloth', from: 'wraith', n: 1, col: '#5dffc0' }, shard: { name: 'shards', one: 'shard', from: 'crystal', n: 3, col: '#6fd3ff' } };
export const POWERS = {
  venom: { name: 'Venom', text: 'Every hit poisons', cost: { leg: 8 }, col: '#a8d84a', say: '“Don’t ask what I do with the legs.”' },
  bone: { name: 'Bone armor', text: 'Blocks the first hit in every room', cost: { rib: 4, cloth: 1 }, col: '#e6dfc8', say: '“Finally. I was missing two ribs. You can wear the rest.”' },
  fire: { name: 'Fire', text: 'Your hits burn, and slides leave a trail of flames', cost: { rib: 4, plate: 2 }, col: '#ff7a2a', say: '“Careful. I used to have a beard.”' },
  sand: { name: 'Sand copy', text: 'Backflips and side dashes leave a copy that enemies attack', cost: { cloth: 3 }, col: '#e8c48c', say: '“Now there are two of you. One was already loud.”' },
  frost: { name: 'Frost', text: 'Every fourth hit freezes. Kick a frozen enemy to shatter it', cost: { shard: 6 }, col: '#bfeaff', say: '“Cold? I wouldn’t know. No skin.”' }
};
export const PRISONERS = { // where you find them: one cage in room 4, one in room 8 of every Dungeon run
  yusuf: { name: 'Yusuf', type: 'a_sword', text: 'Swordsman' }, layla: { name: 'Layla', type: 'a_bow', text: 'Archer' }, hamza: { name: 'Hamza', type: 'a_guard', text: 'Shield bearer' }, zaid: { name: 'Zaid', type: 'a_spear', text: 'Lancer' }, maryam: { name: 'Maryam', type: 'a_heal', text: 'Healer, 10 health every 8 seconds' }
};
export const CREW = 2; // how many can come with you
export const MODES = {
  classic: { name: 'Classic', text: 'Twenty rounds, seven bosses. The normal game.' },
  teams: { name: 'Teams', text: '1 against 1 or 2 against 2. First to 5 knockouts wins.' },
  flag: { name: 'Capture the flag', text: 'Steal their flag and bring it home. First to 3.' },
  tag: { name: 'Cat and mouse', text: 'One runs, the others chase. Last the longest to win.' },
  mod: { name: 'Modifier', text: 'Two random rules every wave.' },
  endless: { name: 'Endless', text: 'The waves never stop. A new rule every 3 waves, and the Sultan at wave 30.' },
  boss: { name: 'Boss fight', text: 'Straight to any boss you have met. No waves first.' },
  duel: { name: 'One on one', text: 'You against a stranger, a friend, or someone from your شلّة. First to 3 rounds.' },
  oil: { name: 'Oil dig', text: 'Out in the desert. Follow the needle, dig, and strike oil before time runs out.' }
};
export const FORGE = {
  cost: 15000,
  blade: { curved: { name: 'Curved blade', base: 'scimitar', dmg: 17, range: 2.6, time: .33, knock: 4, text: 'Balanced' }, twin: { name: 'Twin blades', base: 'daggers', dmg: 11.5, range: 2.1, time: .2, knock: 2, text: 'Very fast' }, spear: { name: 'Spear', base: 'spear', dmg: 19, range: 3.8, time: .37, knock: 5, text: 'Long reach' }, maul: { name: 'Maul', base: 'hammer', dmg: 35, range: 2.8, time: .55, knock: 11, breaks: true, text: 'Slow, cracks armor' }, great: { name: 'Great blade', base: 'sun', dmg: 26, range: 3.2, time: .4, knock: 7, text: 'Big swings' } },
  grip: { balanced: { name: 'Balanced', text: '8% more damage', f: w => w.dmg *= 1.08 }, light: { name: 'Light', text: '15% faster', f: w => w.time *= .85 }, long: { name: 'Long', text: 'Reaches further', f: w => w.range += .5 }, heavy: { name: 'Weighted', text: '60% more knockback', f: w => w.knock *= 1.6 } },
  power: { plain: { name: 'Plain steel', text: 'No power', col: '#dfe4e6' }, mane: { name: 'Lion’s heart', text: 'Every hit heals 1.5', col: '#ffb84a', heals: 1.5 }, colossus: { name: 'Stone weight', text: 'Cracks armor and hits 15% harder', col: '#d8a869', breaks: true, more: 1.15 }, rival: { name: 'Leopard’s speed', text: 'Attacks 20% faster', col: '#ffc848', quick: .8 }, champion: { name: 'Royal flame', text: 'Hits burn', col: '#ff7a1f', burn: 12 }, warden: { name: 'Grave chill', text: 'Every 4th hit stuns', col: '#3dffa8', chill: 4 }, brood: { name: 'Venom', text: 'Hits poison', col: '#a8d84a', venom: 1 }, ifrit: { name: 'Ember burst', text: 'Enemies you kill explode', col: '#ff3a1f', burst: 1 }, twin: { name: 'Two hearts', text: 'Attacks 12% faster and hits 10% harder', col: '#ff7fae', quick: .88, more: 1.1 }, rukh: { name: 'Storm', text: 'Attacks 25% faster', col: '#8fd8ff', quick: .75 }, elephant: { name: 'War bell', text: 'Cracks armor, and every 5th hit stuns', col: '#e0a93e', breaks: true, chill: 5 }, jailer: { name: 'Silence', text: 'Hits 25% harder', col: '#b9b4a8', more: 1.25 }, drownking: { name: 'Deep water', text: 'Every hit heals 2.5', col: '#4fc3d8', heals: 2.5 } }
};
export const PARTS = { mane: 'Lion’s heart', colossus: 'Colossus stone', rival: 'Leopard claw', twin: 'Broken bracelet', rukh: 'Storm feather', elephant: 'Bronze war bell', jailer: 'Jailer’s key', drownking: 'Drowned crown', champion: 'Champion’s steel', warden: 'Grave bone', brood: 'Brood fang', ifrit: 'Ifrit ember' };
export function forged(q) { const b = FORGE.blade[q?.[0]] || FORGE.blade.curved, g = FORGE.grip[q?.[1]] || FORGE.grip.balanced, w = FORGE.power[q?.[2]] || FORGE.power.plain, o = { ...b, name: (w.col === '#dfe4e6' ? '' : w.name + ' ') + b.name.toLowerCase(), cost: 0, col: w.col, forged: 1 }; o.name = o.name[0].toUpperCase() + o.name.slice(1); g.f(o); for (const k of ['heals', 'burn', 'chill', 'venom', 'burst']) if (w[k]) o[k] = w[k]; if (w.breaks) o.breaks = true; if (w.more) o.dmg *= w.more; if (w.quick) o.time *= w.quick; o.text = b.text + ', ' + g.text.toLowerCase() + ', ' + w.text.toLowerCase() + '.'; return o; }
// Nimr comes back with a new style each time you beat him
export const NIMR = [
  { style: 'Scorpion', col: '#a8d84a', moves: ['burrow', 'pounce', 'sky'] }, { style: 'Falcon', col: '#8fd8ff', moves: ['volley', 'sky', 'pounce'] }, { style: 'Scarab', col: '#ffb02e', moves: ['charge', 'pounce', 'wave'] }
];
export const LESSON = [ // only the basics; the rest is for players to find
  ['Sprint', 'Tap W twice and hold it', 'sprint'], ['Wall run', 'Jump at a wall from an angle and keep holding W', 'wall'], ['Wall jump', 'While you run along a wall, press Space', 'wj'],
  ['Backflip', 'Press Q. You can’t be hurt while you flip', 'flip'], ['Air slam', 'Stop sprinting, jump, then right click in the air', 'slam']
];
// What to suggest when somebody leans on one move
export const HINTS = ['Viper lash', 'Iron whirl', 'Pendulum cut', 'Rising kick', 'Chase cut', 'Running knee', 'Stepping stones', 'Axe kick', 'Moon cut', 'Windmill', 'Passing cut', 'Hawk plunge', 'Follow the blade', 'Reel cut', 'Return to sender', 'Shield charge', 'Wall cyclone', 'Rebound', 'Corkscrew', 'Head hop', 'Chain swing', 'Piledriver', 'Rushing blade', 'Leg sweep', 'Chain zip'];
export const FIND = 300; // dirhams for finding a move
// Three moves in a row, done within a few seconds, become one of these
export const COMBOS = [
  ['Desert wind', ['Wall run', 'Wall jump', 'Corkscrew'], 'wave'],
  ['Falling star', ['Front flip', 'Axe kick', 'Rushing blade'], 'blades'],
  ['Lion’s leap', ['Running knee', 'Drop kick', 'Chase cut'], 'fury'],
  ['Blade dancer', ['Follow the blade', 'Spin slash', 'Rushing blade'], 'blades'],
  ['Earthquake', ['Front flip', 'Air slam', 'Rebound'], 'sky'],
  ['Fisherman', ['Chain yank', 'Reel cut', 'Boot'], 'wave'],
  ['Roof cat', ['Wall climb', 'Wall kick', 'Flying kick'], 'wave'],
  ['Skyfall', ['Launcher', 'Air combo', 'Piledriver'], 'sky'],
  ['Untouchable', ['Perfect dodge', 'Backflip', 'Rushing blade'], 'heal'],
  ['Iron gate', ['Perfect parry', 'Shield bash', 'Shield charge'], 'stun'],
  ['Whirlpool', ['Windmill', 'Moon cut', 'Spin slash'], 'wave'],
  ['Swallow', ['Chain swing', 'Drop kick', 'Stepping stones'], 'fury'],
  ['Long way down', ['Wall run', 'Front flip', 'Hawk plunge'], 'rain'],
  ['Well of chains', ['Chain yank', 'Reel cut', 'Iron whirl'], 'well'],
  ['Eight vipers', ['Viper lash', 'Iron whirl', 'Rushing blade'], 'vipers'],
  ['Black moon', ['Pendulum cut', 'Falling anchor', 'Chain swing'], 'moon'],
  ['Tent of iron', ['Iron whirl', 'Chain yank', 'Return to sender'], 'tent'],
  ['Giant’s leash', ['Chain zip', 'Spin slash', 'Viper lash'], 'leash'],
  ['Grand finale', ['Rising slash', 'Air combo', 'Air slam'], 'rain']
];
// How hard the Colosseum and the Dungeon hit back. Normal is the game as it was made
export const DIFF = [
  { name: 'Easy', text: 'Slower, softer enemies. Pays less.', hp: .8, dmg: .6, spd: .95, cd: 1.3, wind: 1.2, tok: -1, count: .85, pay: .7, heal: .35, inv: .9, dodge: 0, dw: 99, rally: 0, rw: 99, crowd: 0 },
  { name: 'Normal', text: 'A real fight. They surround you, and later they dodge.', hp: 1, dmg: 1, spd: 1, cd: 1, wind: 1, tok: 0, count: 1, pay: 1, heal: .2, inv: .75, dodge: .25, dw: 5, rally: 9, rw: 3, pack: 3, crowd: 1 },
  { name: 'Hard', text: 'They hit harder, dodge, and rush you together. Pays more.', hp: 1.6, dmg: 2.7, spd: 1.15, cd: .55, wind: .8, tok: 4, count: 1.5, pay: 1.6, heal: .1, inv: .55, dodge: .55, dw: 3, rally: 5.5, rw: 2, pack: 4, crowd: 4 },
  { name: 'Impossible', text: 'Bosses bring bosses. The dead stand up. Nothing heals you between waves. Every wave has a cruel rule.', hp: 2.2, dmg: 5.5, spd: 1.3, cd: .35, wind: .6, tok: 8, count: 1.9, pay: 3, heal: 0, inv: .3, dodge: .9, dw: 1, rally: 3.2, rw: 1, pack: 6, crowd: 7, rise: .4, imp: 1 }
];
export const MOVES = { // the Move book: name -> how, shown only once found
  'Chase cut': 'Kick an enemy away, then attack before you land', 'Stepping stones': 'Shift again after a drop kick hits, to jump to the next enemy', 'Axe kick': 'Right click in the middle of a flip', 'Hawk plunge': 'Look down and attack from high in the air', 'Rising kick': 'Slide, then press E', 'Windmill': 'Slide, then press Q', 'Running knee': 'Press E while sprinting', 'Moon cut': 'Hold S and attack', 'Passing cut': 'Double-tap A or D, then attack', 'Shield charge': 'Press E while blocking', 'Reel cut': 'Yank an enemy with the chain, then attack', 'Return to sender': 'Yank an enemy with the chain, then press E', 'Follow the blade': 'Throw your blade, then press X again',
  'Wall run': 'Jump at a wall at an angle and keep holding W', 'Wall climb': 'Jump straight at a wall and hold W', 'Ledge grab': 'Climb past the top of a low wall', 'Wall jump': 'Space during a wall run', 'Wall kick': 'Space during a wall climb', 'Wall backflip': 'Q on a wall', 'Wall cyclone': 'Attack during a wall run or climb',
  'Front flip': 'Space again in the air', 'Backflip': 'Q', 'Air backflip': 'Hold S and press Space in the air', 'Side flip': 'A or D with Q', 'Corkscrew': 'Sprint, Space, Space', 'Drill hit': 'Corkscrew into an enemy', 'Flying kick': 'Sprint, jump, right click', 'Drop kick': 'Shift in the air', 'Air slam': 'Jump, then right click without sprinting', 'Rebound': 'Space as your slam lands', 'Piledriver': 'Kick an airborne enemy while you are in the air', 'Head hop': 'Space above an enemy',
  'Launcher': 'Third hit of a combo', 'Air combo': 'Attack an enemy in the air', 'Spin slash': 'Attack during a flip', 'Rushing blade': 'Attack while sprinting', 'Slide tackle': 'Slide into an enemy', 'Leg sweep': 'Attack while sliding', 'Slide leap': 'Jump out of a slide', 'Blade throw': 'X or middle click', 'Chain swing': 'Aim at a wall and hold C', 'Chain yank': 'Tap C on a small enemy', 'Chain zip': 'Tap C on a huge enemy',
  'Flip shot': 'Bow: shoot during a flip', 'Corkscrew volley': 'Bow: shoot during a corkscrew', 'Ricochet': 'Bow: shoot during a wall run and it bounces between enemies', 'Slide shot': 'Bow: shoot while sliding and it goes through everyone', 'Swing shot': 'Bow: shoot while swinging on the chain', 'Meteor arrow': 'Bow: flip, aim straight down and shoot', 'Arrow storm': 'Bow: shoot straight up at the sky',
  'Arrow jump': 'Bow: jump, aim at your feet and shoot', 'Arrow ring': 'Bow: X or middle click in the air', 'Wall pin': 'Bow: a full trick shot that nails an enemy to a wall', 'Headshot': 'Bow: hit an enemy in the head', 'Triple threat': 'Bow: hit three enemies before you land',
  'Scorpion sting': 'Scorpion: V on the ground', 'Burrow': 'Scorpion: V while sprinting', 'Scorpion tail': 'Scorpion: V in the air', 'Take off': 'Falcon: V on the ground', 'Feather storm': 'Falcon: V while sprinting', 'Talon strike': 'Falcon: V in the air, up to three times', 'Shell counter': 'Scarab: V just before you get hit', 'Scarab roll': 'Scarab: V while sprinting', 'Sun drop': 'Scarab: V in the air',
  'Leopard step': 'Nimr’s own move: Q in the middle of an attack', 'Perfect dodge': 'Q just as an enemy strikes', 'Ghost step': 'Double-tap A or D as an enemy strikes', 'Perfect parry': 'Raise your shield as the hit lands', 'Shield bash': 'Attack while blocking', 'Shield breaker': 'Kick, slide or slam a shield soldier', 'Finisher': 'Kick an enemy that glows gold', 'Rain of swords': 'R at GLORIOUS! in the Colosseum',
  'Viper lash': 'Hold C, then attack: the blade shoots out on the chain and drags them back', 'Iron whirl': 'Hold C, then press X: the blade circles you on the chain', 'Pendulum cut': 'Attack while swinging on the chain', 'Falling anchor': 'X while swinging on the chain', 'Rising slash': 'Attack the moment you leave the ground', 'Wall cannon': 'Shift during a wall run or climb', 'Blade fan': 'X in the middle of a flip', 'Blade wheel': 'Hold S and press X', 'Flying shield': 'X while blocking',
  'Desert wind': 'Combo: Wall run, Wall jump, Corkscrew', 'Falling star': 'Combo: Front flip, Axe kick, Rushing blade', 'Lion’s leap': 'Combo: Running knee, Drop kick, Chase cut', 'Blade dancer': 'Combo: Follow the blade, Spin slash, Rushing blade', 'Earthquake': 'Combo: Front flip, Air slam, Rebound', 'Fisherman': 'Combo: Chain yank, Reel cut, Boot', 'Roof cat': 'Combo: Wall climb, Wall kick, Flying kick', 'Skyfall': 'Combo: Launcher, Air combo, Piledriver', 'Untouchable': 'Combo: Perfect dodge, Backflip, Rushing blade', 'Iron gate': 'Combo: Perfect parry, Shield bash, Shield charge', 'Whirlpool': 'Combo: Windmill, Moon cut, Spin slash', 'Swallow': 'Combo: Chain swing, Drop kick, Stepping stones', 'Long way down': 'Combo: Wall run, Front flip, Hawk plunge', 'Well of chains': 'Combo: Chain yank, Reel cut, Iron whirl', 'Eight vipers': 'Combo: Viper lash, Iron whirl, Rushing blade', 'Black moon': 'Combo: Pendulum cut, Falling anchor, Chain swing', 'Tent of iron': 'Combo: Iron whirl, Chain yank, Return to sender', 'Giant’s leash': 'Combo: Chain zip, Spin slash, Viper lash', 'Grand finale': 'Combo: Rising slash, Air combo, Air slam'
};
export const RUNS = { arena: { waves: 20, bosses: { 4: 'mane', 6: 'rival', 8: 'colossus', 11: 'twin', 14: 'rukh', 17: 'elephant', 20: 'champion' }, title: 'The Colosseum' }, dungeon: { waves: 15, bosses: { 3: 'warden', 6: 'brood', 9: 'jailer', 12: 'drownking', 15: 'ifrit' }, title: 'The Dungeon', rooms: 1 }, crypt: { waves: 1e9, bosses: {}, title: 'The Crypt', rooms: 1 }, desert: { waves: 1, bosses: {}, title: 'Oil dig' } };
// The bosses, in the order you usually meet them, and the wave each one belongs to
export const BOSSES = { mane: 4, rival: 6, colossus: 8, twin: 11, rukh: 14, elephant: 17, champion: 20, warden: 3, brood: 6, jailer: 9, drownking: 12, ifrit: 15, sultan: 21 };

export const DAILY = { waves: 8, bosses: { 4: 'mane', 8: 'rival' }, title: 'Today’s Challenge', bonus: 3200 }; // same fight for everyone, new one each day
