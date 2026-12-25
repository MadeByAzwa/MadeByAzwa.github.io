// Who you can fight one against one, besides your friends
export const DUELISTS = {
  stranger: { type: 'fighter', name: 'A stranger', text: 'Someone new every time. They get better as you win', f: { hp: 270, dmg: 17 } },
  nimr: { type: 'rival', name: 'Nimr', text: 'Your rival, without the crowd', f: { hp: 460, dmg: 16, spd: 6.6, cd: .7, heavy: .4 } },
  yusuf: { type: 'a_sword', name: 'Yusuf', text: 'Fast swords, flips over you', f: { hp: 320, dmg: 16, spd: 8.4, cd: .5, atk: 'combo', heavy: .75 }, moves: ['pounce', 'sky'] },
  layla: { type: 'a_bow', name: 'Layla', text: 'Keeps her distance. Close in', f: { hp: 200, dmg: 14, spd: 8.2, cd: .75, wind: .5, heavy: .85 }, moves: ['volley'] },
  hamza: { type: 'a_guard', name: 'Hamza', text: 'Slow, heavy, and hard to push', f: { hp: 470, dmg: 22, spd: 6.4, cd: .8, heavy: .4 }, moves: ['charge', 'wave'] },
  zaid: { type: 'a_spear', name: 'Zaid', text: 'His spear reaches further than you think', f: { hp: 310, dmg: 19, spd: 7.8, cd: .7, heavy: .75 }, moves: ['pounce', 'burrow'] },
  maryam: { type: 'a_heal', name: 'Maryam', text: 'Heals herself. Don’t give her time', f: { hp: 270, dmg: 14, spd: 8.8, cd: .5, atk: 'combo', heavy: .85 }, moves: ['sky', 'volley'], heals: 26 }
};
export const STRANGERS = ['Fahad', 'Salem', 'Nasser', 'Turki', 'Majed', 'Bandar', 'Rakan', 'Faisal'];
