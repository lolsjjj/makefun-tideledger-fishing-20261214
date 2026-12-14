// Tideledger data: 6 waters, 36 fish, 14 lures, 9 quests, 4 upgrade tracks.
// Every number the title advertises is a real, playable entry below.

export const WATERS = [
  { id: 'pier', name: 'Dawn Pier', tag: 'gentle salt water', unlock: 0,
    sky: ['#ffd9a0', '#ff9e7d', '#7ec8e3'], water: ['#2e8fb8', '#14506e'], sun: '#fff3c4',
    shore: '#8a5a3b', accent: '#ffb347', depth: 1, bite: 1.0, desc: 'Gulls, planks, honest fish.' },
  { id: 'marsh', name: 'Reed Marsh', tag: 'still green shallows', unlock: 0,
    sky: ['#d8f3c5', '#a8ddb5', '#6fb98f'], water: ['#4d9e7a', '#1d5c46'], sun: '#fffbe0',
    shore: '#5c7a3a', accent: '#cde86b', depth: 1, bite: 1.1, desc: 'Frogs keep the beat here.' },
  { id: 'coral', name: 'Coral Shallows', tag: 'bright reef lagoon', unlock: 180,
    sky: ['#b8f1ff', '#7fd8f7', '#4aa8e0'], water: ['#2fc4c9', '#0e6e8c'], sun: '#ffffff',
    shore: '#e8c39e', accent: '#ff7d9c', depth: 2, bite: 0.95, desc: 'Every shadow wears colour.' },
  { id: 'mist', name: 'Misty Lake', tag: 'cold mountain mirror', unlock: 420,
    sky: ['#cfd8e6', '#9fb4cc', '#6d87a8'], water: ['#5d84a6', '#2c4a66'], sun: '#eef4ff',
    shore: '#4a5d4f', accent: '#bcd6f7', depth: 2, bite: 0.9, desc: 'The lake keeps its secrets low.' },
  { id: 'ember', name: 'Ember Springs', tag: 'volcanic hot pools', unlock: 900,
    sky: ['#ffd2a1', '#ff8c69', '#8c4a5e'], water: ['#c96f4a', '#5e2b3e'], sun: '#ffe9b0',
    shore: '#3e2b33', accent: '#ffb347', depth: 3, bite: 0.85, desc: 'Steam, sulfur, stubborn fish.' },
  { id: 'abyss', name: 'Midnight Abyss', tag: 'deep glow trench', unlock: 1600,
    sky: ['#1b2340', '#141b33', '#0a0f22'], water: ['#1d3a5f', '#081426'], sun: '#dfe9ff',
    shore: '#232a3d', accent: '#6bf2d8', depth: 3, bite: 0.8, desc: 'Lanterns answer lanterns.' },
];

// rarity: 0 common, 1 uncommon, 2 rare, 3 epic, 4 legendary
export const RARITY = [
  { name: 'Common', color: '#cfd8dc', mult: 1 },
  { name: 'Uncommon', color: '#7ee08a', mult: 1.8 },
  { name: 'Rare', color: '#5ec8ff', mult: 3.4 },
  { name: 'Epic', color: '#c792ff', mult: 6.5 },
  { name: 'Legendary', color: '#ffd54f', mult: 14 },
];

// [name, waterIndex, rarity, basePrice, minKg, maxKg, bodyColor, finColor, strength]
const F = [
  ['Sunny Perch', 0, 0, 8, 0.2, 0.9, '#f2c14e', '#e07b39', 1],
  ['Harbor Sprat', 0, 0, 6, 0.1, 0.5, '#b8c9d4', '#7d97a8', 1],
  ['Plank Cod', 0, 0, 12, 0.6, 2.2, '#9a8a70', '#6e604a', 2],
  ['Gullwing Mackerel', 0, 1, 22, 0.4, 1.4, '#5e9bb8', '#2e5f7a', 3],
  ['Copper Bream', 0, 1, 28, 0.8, 2.8, '#d08a4e', '#9c5a2e', 3],
  ['Dawn Koi', 0, 2, 85, 1.0, 3.5, '#ffb3a0', '#ff7d5e', 4],
  ['Reed Minnow', 1, 0, 5, 0.1, 0.4, '#a8c686', '#6f9a4e', 1],
  ['Mudskipper', 1, 0, 9, 0.2, 0.8, '#8a7a5c', '#5e5240', 1],
  ['Marsh Catfish', 1, 0, 16, 1.2, 4.5, '#6b7a6e', '#43534a', 3],
  ['Dragonfly Pike', 1, 1, 34, 0.9, 3.2, '#5fae7a', '#2e7a4e', 4],
  ['Frogmouth Bass', 1, 1, 30, 0.7, 2.6, '#7a9a4e', '#4e6e2e', 3],
  ['Golden Tench', 1, 2, 95, 0.8, 3.0, '#e8c95e', '#b8942e', 4],
  ['Coral Damsel', 2, 0, 14, 0.1, 0.6, '#ff8fab', '#e05e84', 1],
  ['Lagoon Tang', 2, 0, 18, 0.3, 1.1, '#4e9ae8', '#2e5eb8', 2],
  ['Parrot Wrasse', 2, 1, 42, 0.5, 1.8, '#3ec9a7', '#e86aa8', 3],
  ['Reef Snapper', 2, 1, 48, 1.0, 3.8, '#e86a5e', '#b83e34', 4],
  ['Jewel Grouper', 2, 2, 140, 2.0, 7.0, '#8a6ae8', '#5e3eb8', 5],
  ['Prism Angelfish', 2, 3, 320, 0.6, 2.0, '#ffd54f', '#ff7d9c', 5],
  ['Mist Trout', 3, 0, 20, 0.4, 1.6, '#a8b8c4', '#e88a9a', 2],
  ['Stone Loach', 3, 0, 11, 0.2, 0.9, '#8d99a6', '#5d6a76', 1],
  ['Mirror Carp', 3, 1, 55, 1.5, 6.0, '#c4a86b', '#94763e', 4],
  ['Fog Eel', 3, 1, 60, 0.8, 3.4, '#7a8aa0', '#4a5a70', 4],
  ['Glacier Char', 3, 2, 160, 1.0, 4.2, '#bfe3f2', '#ff9a7a', 5],
  ['Moonlit Sturgeon', 3, 3, 480, 4.0, 14.0, '#6d7f96', '#3e4f66', 7],
  ['Ash Guppy', 4, 0, 24, 0.1, 0.5, '#c47a5e', '#8c4a34', 1],
  ['Sulfur Tetra', 4, 0, 27, 0.2, 0.7, '#e8d44e', '#b8a02e', 2],
  ['Ember Barb', 4, 1, 75, 0.5, 1.9, '#ff8c42', '#c2541e', 4],
  ['Obsidian Catfish', 4, 1, 88, 1.8, 6.5, '#3d3542', '#ff7d42', 5],
  ['Magma Koi', 4, 2, 240, 1.2, 4.0, '#ff6b4a', '#ffd54f', 6],
  ['Phoenix Arowana', 4, 4, 1400, 2.5, 8.0, '#ffb347', '#ff4e42', 8],
  ['Lantern Fry', 5, 0, 36, 0.1, 0.6, '#8ad8e8', '#3e9ab8', 2],
  ['Abyss Goby', 5, 0, 40, 0.3, 1.2, '#5e7a9a', '#33475e', 2],
  ['Glowfin Squidfish', 5, 1, 120, 0.7, 2.8, '#9a7ae8', '#6bf2d8', 5],
  ['Void Ray Pup', 5, 2, 340, 2.0, 8.5, '#4a4e7a', '#9a8aff', 6],
  ['Star-Eater Angler', 5, 3, 820, 3.0, 11.0, '#2e3a5e', '#ffe97a', 8],
  ['Tideledger Leviathan', 5, 4, 3200, 9.0, 26.0, '#2e8f86', '#ffd54f', 10],
];

export const FISH = F.map((f, i) => ({
  id: i, name: f[0], water: f[1], rarity: f[2], price: f[3],
  minKg: f[4], maxKg: f[5], body: f[6], fin: f[7], strength: f[8],
}));

// [name, price, rarityBonus, biteBonus, blurb]
const L = [
  ['Bread Crumb', 0, 0.00, 0.00, 'Humble. Honest.'],
  ['Garden Worm', 15, 0.02, 0.10, 'A classic for a reason.'],
  ['Cricket Song', 30, 0.04, 0.16, 'Marsh fish hear it first.'],
  ['Shrimp Curl', 55, 0.06, 0.12, 'Salt water cannot resist.'],
  ['Copper Spoon', 90, 0.08, 0.08, 'Flashes like a lost coin.'],
  ['Feather Fly', 130, 0.10, 0.18, 'Lands like a rumour.'],
  ['Glow Grub', 190, 0.13, 0.14, 'It glows. They come.'],
  ['Pearl Jig', 280, 0.16, 0.10, 'Dressed for the reef.'],
  ['Ember Midge', 400, 0.19, 0.16, 'Warm to the touch.'],
  ['Moon Moth', 560, 0.22, 0.20, 'Only flies at dusk.'],
  ['Crystal Minnow', 760, 0.26, 0.12, 'A fish made of window.'],
  ['Siren Spinner', 1000, 0.30, 0.22, 'It hums a low note.'],
  ['Dragon Scale', 1400, 0.35, 0.18, 'Shed, not taken. Probably.'],
  ['Tide Pearl', 2000, 0.42, 0.26, 'The market remembers this one.'],
];
export const LURES = L.map((l, i) => ({
  id: i, name: l[0], price: l[1], rarityBonus: l[2], biteBonus: l[3], blurb: l[4],
}));

// Quests read live stats: caught, rarePlus, earned, watersFished, legendaries,
// totalKg, bestKg, sold, days. Each pays coins once, the moment it completes.
export const QUESTS = [
  { id: 'first-five', name: 'First Five', desc: 'Catch 5 fish', goal: 5, reward: 60, stat: 'caught' },
  { id: 'shiny', name: 'Something Shiny', desc: 'Catch 3 Rare-or-better fish', goal: 3, reward: 220, stat: 'rarePlus' },
  { id: 'market-day', name: 'Market Day', desc: 'Earn 800 coins selling catch', goal: 800, reward: 250, stat: 'earned' },
  { id: 'wanderer', name: 'Wanderer', desc: 'Catch fish in 4 different waters', goal: 4, reward: 300, stat: 'watersFished' },
  { id: 'heavy', name: 'Heavy Cooler', desc: 'Land 40 kg of fish in total', goal: 40, reward: 350, stat: 'totalKg' },
  { id: 'big-one', name: 'The Big One', desc: 'Land a single fish of 8 kg or more', goal: 8, reward: 500, stat: 'bestKg' },
  { id: 'regular', name: 'Market Regular', desc: 'Sell 25 fish at the market', goal: 25, reward: 400, stat: 'sold' },
  { id: 'three-days', name: 'Three Dawns', desc: 'Fish through 3 full days', goal: 3, reward: 450, stat: 'days' },
  { id: 'legend', name: 'Living Legend', desc: 'Catch a Legendary fish', goal: 1, reward: 1500, stat: 'legendaries' },
];

export const UPGRADES = [
  { id: 'rod', name: 'Rod', desc: '+reel power each level', base: 120, max: 5 },
  { id: 'line', name: 'Line', desc: '+tension limit each level', base: 100, max: 5 },
  { id: 'cooler', name: 'Cooler', desc: '+6 catch slots each level', base: 90, max: 5 },
  { id: 'boots', name: 'Waders', desc: 'faster bites, longer hook window', base: 110, max: 5 },
];

export const DAY = { startHour: 6, endHour: 20, minutesPerCast: 35 };
