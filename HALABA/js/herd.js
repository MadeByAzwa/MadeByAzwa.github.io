// The camels you can own, their saddles and colours, and the riders who race you on the long roads
export const EVEN = { run: 1, trot: 1, drain: 1, jump: 1, turn: 1 };
export const CAMELS = {
  ghaym: { name: 'Ghaym', cost: 0, coat: '#d9a868', text: 'Steady. Good at everything', q: {} }, tamra: { name: 'Tamra', cost: 24000, coat: '#8a5a34', text: 'Never seems to get tired', q: { drain: .76, run: .985 } }, thalj: { name: 'Thalj', cost: 38000, coat: '#f3ead8', text: 'Jumps higher and turns quicker', q: { jump: 1.12, turn: 1.25 } }, reeh: { name: 'Reeh', cost: 65000, coat: '#b9824a', text: 'The fastest gallop, but tires early', q: { run: 1.06, drain: 1.18 } }, layl: { name: 'Layl', cost: 140000, coat: '#3a2c26', text: 'Fast and strong. Only one like her', q: { run: 1.045, trot: 1.03, drain: .86, jump: 1.05, turn: 1.1 } }
};
export const SADDLES = { plain: { name: 'Plain saddle', cost: 0, text: 'What Mubarak gives everyone', q: {} }, light: { name: 'Light saddle', cost: 18000, text: 'Your camel tires 12% slower', q: { drain: .88 } }, racing: { name: 'Racing saddle', cost: 52000, text: '3% faster at a gallop', q: { run: 1.03 } }, long: { name: 'Traveller’s saddle', cost: 40000, text: '4% faster at a walk, tires 8% slower', q: { trot: 1.04, drain: .92 } } };
export const COLOURS = [['Crimson and gold', '#a3212e', '#f0b542'], ['Sea and sand', '#0f7a80', '#f6ecd2'], ['Violet and gold', '#5b2d5e', '#f0b542'], ['Saffron', '#d08a2e', '#7c1530'], ['Night blue', '#1f2f6b', '#cfe2ff'], ['Palm green', '#2f7a3f', '#f6ecd2'], ['Black and gold', '#1c1820', '#ffc848'], ['Rose', '#c9597c', '#fff1c9']];
export const own = s => s.camels ||= { own: { ghaym: 1, plain: 1 }, on: 'ghaym', saddle: 'plain', cloth: 0 };
export const stats = s => { const o = own(s), a = CAMELS[o.on]?.q || {}, b = SADDLES[o.saddle]?.q || {}, r = {}; for (const k in EVEN) r[k] = (a[k] || 1) * (b[k] || 1); return r; };
export const look = s => { const o = own(s), c = COLOURS[o.cloth] || COLOURS[0]; return [(CAMELS[o.on] || CAMELS.ghaym).coat, [c[1], c[2]]]; };
// Everyone rides to a plan of their own. f: how much faster or slower than usual, by how much of the race is gone. miss: how often they get a jump wrong
// cut: how much they like shortcuts. push: seconds between shoves. bend: how they take a turn. block: whether they close the door on you
export const PLANS = {
  steady: { f: u => u > .82 ? .035 : 0, miss: .05, cut: .35, push: 9, bend: 1, block: .5 }, hare: { f: u => u < .3 ? .075 : u < .55 ? .02 : -.045, miss: .11, cut: .3, push: 12, bend: 1, block: .2 }, late: { f: u => u < .5 ? -.035 : u < .72 ? .01 : .07, miss: .05, cut: .4, push: 12, bend: 1.05, block: .2 },
  bully: { f: () => -.004, miss: .1, cut: .1, push: 3.4, bend: .95, block: 1 }, fox: { f: u => Math.sin(u * 19) * .025, miss: .07, cut: 1, push: 14, bend: 1.05, block: .1 }, bends: { f: () => -.012, miss: .06, cut: .3, push: 11, bend: 1.3, block: .3 }, calm: { f: () => 0, miss: .015, cut: .2, push: 99, bend: 1, block: 0 }
};
export const RIVALS = [
  ['Saud', { plan: 'hare', look: ['#f0ddb4', ['#1f2f6b', '#cfe2ff']], rig: { turban: 1, beard: 1, cloth: '#1f2f6b', cloth2: '#f6ecd2', metal: '#cfe2ff', armor: false } }], ['Hessa', { plan: 'late', look: ['#8a5a34', ['#c9597c', '#fff1c9']], rig: { hood: 1, bulk: .9, cloth: '#c9597c', cloth2: '#fff1c9', metal: '#f0b542', armor: false } }],
  ['Dhari', { plan: 'bully', look: ['#5b3a28', ['#1c1820', '#a3212e']], rig: { hood: 1, beard: 1, bulk: 1.25, cloth: '#1c1820', cloth2: '#a3212e', metal: '#8a8f98', armor: false } }], ['Majid', { plan: 'fox', look: ['#e0b070', ['#d08a2e', '#7c1530']], rig: { turban: 1, bulk: .95, cloth: '#d08a2e', cloth2: '#7c1530', metal: '#f0b542', armor: false } }],
  ['Dana', { plan: 'bends', look: ['#f3ead8', ['#5b2d5e', '#f0b542']], rig: { hood: 1, bulk: .88, cloth: '#5b2d5e', cloth2: '#f0b542', metal: '#f0b542', armor: false } }], ['Old Nasser', { plan: 'calm', look: ['#b9824a', ['#2f7a3f', '#f6ecd2']], rig: { turban: 1, beard: 1, cloth: '#2f7a3f', cloth2: '#f6ecd2', metal: '#d9c8a0', armor: false } }]
];
