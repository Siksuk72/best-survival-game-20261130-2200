// EMBERFALL — every tuning number, colour and content table in one place.
// The game is a top-down survival game in a fixed 1280x720 logical viewport;
// the renderer scales it to the window, so no rule depends on the screen size.

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Logical viewport the HUD and camera are laid out in. */
export const VIEW = { width: 1280, height: 720 };

/** The island around Gullcry Lighthouse, in world units. */
export const WORLD = { width: 2600, height: 1800, shoreY: 1560, pond: { x: 2150, y: 380, r: 170 } };

/** One full day: 75 s of daylight, 45 s of night. Survive 7 nights to relight the lighthouse. */
export const DAY_LENGTH = 75;
export const NIGHT_LENGTH = 45;
export const NIGHTS_TO_WIN = 7;

export const PLAYER = {
  radius: 16,
  speed: 235,
  swimSlow: 0.55,
  hp: 100,
  hunger: 100,
  warmth: 100,
  swingRange: 52,
  swingArc: 1.9,
  swingDamage: 34,
  swingTime: 0.32,
  swingCooldown: 0.45,
  hurtCooldown: 1.0,
};

/** Hunger drains 100 -> 0 in ~200 s of play; warmth drains at night unless near fire. */
export const VITALS = {
  hungerPerSecond: 0.5,
  hungerDamagePerSecond: 2.5,
  warmthNightDrain: 3.2,
  warmthDayDrain: 0,
  warmthFireGain: 26,
  warmthTorchGain: 10,
  coldDamagePerSecond: 2.0,
  starveThreshold: 0,
  coldThreshold: 0,
};

/** Gather times (seconds) and yields per node kind. */
export const GATHER = {
  tree: { time: 1.0, yield: { wood: 3 }, label: 'Chop pine' },
  rock: { time: 1.1, yield: { stone: 3 }, label: 'Break shale' },
  bush: { time: 0.7, yield: { berry: 2 }, label: 'Pick cloudberries' },
  herb: { time: 0.7, yield: { herb: 2 }, label: 'Cut woundwort' },
  fishspot: { time: 2.0, yield: { fish: 2 }, label: 'Fish the shallows' },
};
export const GATHER_RANGE = 56;

/** What can be built (B menu). Costs are in inventory units; every build is a real structure. */
export const BUILDS = [
  { id: 'campfire', key: '1', name: 'Campfire', cost: { wood: 5, stone: 3 }, desc: 'Warmth, light, cooks fish. Wolves keep their distance.' },
  { id: 'wall', key: '2', name: 'Palisade wall', cost: { wood: 8 }, desc: 'Blocks ash-wolves. They chew through it, slowly.' },
  { id: 'snare', key: '3', name: 'Tide snare', cost: { wood: 3, herb: 2 }, desc: 'Set near the shore: +2 fish at every dawn.' },
  { id: 'workbench', key: '4', name: 'Workbench', cost: { wood: 6, stone: 4 }, desc: 'Unlocks the stone axe and better torches.' },
  { id: 'torchpost', key: '5', name: 'Ember post', cost: { wood: 2, ember: 1 }, desc: 'A standing light that frightens wolves.' },
  { id: 'shelter', key: '6', name: 'Lean-to shelter', cost: { wood: 10, stone: 2 }, desc: 'Sleep through the cold: warmth drains half as fast nearby.' },
];

/** What can be crafted (C menu). */
export const RECIPES = [
  { id: 'cooked', key: '1', name: 'Roast fish', cost: { fish: 1 }, needsFire: true, desc: '+35 hunger, +5 health. Needs a lit campfire nearby.' },
  { id: 'bandage', key: '2', name: 'Woundwort bandage', cost: { herb: 2 }, desc: '+25 health when used (press 3).' },
  { id: 'torch', key: '3', name: 'Pine torch', cost: { wood: 2, ember: 1 }, desc: 'Carried light and +warmth. Also hurts wolves more.' },
  { id: 'axe', key: '4', name: 'Stone axe', cost: { stone: 4, wood: 2 }, needsBench: true, once: true, desc: 'Gather twice as fast, swings hit twice as hard.' },
  { id: 'ember', key: '5', name: 'Banked ember', cost: { wood: 2 }, needsFire: true, desc: 'Bank fire into an ember you can carry. Needs a campfire.' },
  { id: 'stew', key: '6', name: 'Berry stew', cost: { berry: 3, herb: 1 }, needsFire: true, desc: '+30 hunger and restores warmth. Needs a campfire.' },
];

/** Eating / using items (keys 1-3 while playing). */
export const CONSUMABLES = [
  { key: '1', item: 'berry', name: 'Cloudberry', hunger: 12, hp: 0, desc: 'Eat a cloudberry (+12 hunger)' },
  { key: '2', item: 'cooked', name: 'Roast fish', hunger: 35, hp: 5, desc: 'Eat roast fish (+35 hunger, +5 health)' },
  { key: '3', item: 'bandage', name: 'Bandage', hunger: 0, hp: 25, desc: 'Use a bandage (+25 health)' },
];

/** The six neighbours of Gullcry — named NPCs with a story and a tip each (J opens the journal). */
export const NEIGHBOURS = [
  { name: 'Old Maren', role: 'Keeper of the light', story: 'Kept the lamp for forty winters; lost her voice to the storm that took the last keeper.', tip: '“A fire is worth more than a wall. Wolves fear flame, not timber.”' },
  { name: 'Bram', role: 'Fisher of the shallows', story: 'Rows out before dawn and counts the gulls; if they fly inland, a storm is coming.', tip: '“Fish the shallows at dusk. The cold water keeps them slow.”' },
  { name: 'Tilda', role: 'Herbalist', story: 'Grows woundwort behind her hut and trades poultices for stories she has already heard.', tip: '“Two woundwort and a steady hand make a bandage. Do not wait until you bleed.”' },
  { name: 'Fen', role: 'Carpenter', story: 'Built every hut on the island twice — once before the ash-winter, once after.', tip: '“A workbench first, then the axe. Haste builds nothing but firewood.”' },
  { name: 'Ivo', role: 'Lamp-boy', story: 'Twelve years old and already climbs the lighthouse faster than any adult dares.', tip: '“The beam turns all night. If you are lost, walk toward the light.”' },
  { name: 'Sable', role: 'Tide-keeper', story: 'Reads the tide in a bowl of seawater and swears the Last Storm has a name.', tip: '“The seventh night is the worst. Sleep near fire, and keep an ember banked.”' },
];

/** 20 feats — the campaign's counted achievements (shown in the HUD and the win screen). */
export const FEATS = [
  { id: 'wood', name: 'First Pine', desc: 'Gather your first wood' },
  { id: 'stone', name: 'First Shale', desc: 'Gather your first stone' },
  { id: 'berry', name: 'First Berry', desc: 'Pick your first cloudberry' },
  { id: 'fish', name: 'First Catch', desc: 'Catch your first fish' },
  { id: 'fire', name: 'First Fire', desc: 'Build your first campfire' },
  { id: 'wall', name: 'First Wall', desc: 'Raise your first palisade' },
  { id: 'snare', name: 'First Snare', desc: 'Set your first tide snare' },
  { id: 'torch', name: 'First Torch', desc: 'Craft your first pine torch' },
  { id: 'cook', name: 'First Roast', desc: 'Cook your first fish' },
  { id: 'bandage', name: 'First Bandage', desc: 'Craft your first bandage' },
  { id: 'wolf', name: 'First Wolf', desc: 'Drive off your first ash-wolf' },
  { id: 'axe', name: 'Stone Axe', desc: 'Forge the stone axe' },
  { id: 'night1', name: 'Night One', desc: 'Survive your first night' },
  { id: 'night2', name: 'Night Two', desc: 'Survive the second night' },
  { id: 'night3', name: 'Night Three', desc: 'Survive the third night' },
  { id: 'night4', name: 'Night Four', desc: 'Survive the fourth night' },
  { id: 'night5', name: 'Night Five', desc: 'Survive the fifth night' },
  { id: 'night6', name: 'Night Six', desc: 'Survive the sixth night' },
  { id: 'night7', name: 'Night Seven', desc: 'Survive the seventh night' },
  { id: 'lit', name: 'The Light Returns', desc: 'Relight Gullcry Lighthouse' },
];

/** Ash-wolves: the night threat. */
export const WOLF = {
  radius: 15,
  speed: 150,
  speedPerNight: 9,
  hp: 100,
  bite: 8,
  biteCooldown: 1.1,
  fearFireRadius: 170,
  fearTorchRadius: 90,
  spawnPerNight: 2,
  maxAlive: 7,
  drop: { ember: 2 },
};

/** Inked-watercolour dusk: the game's one art direction, shared by world and HUD. */
export const PALETTE = {
  grass: '#67824a',
  grassDark: '#56703e',
  grassLight: '#7a9455',
  dirt: '#8a6f4d',
  water: '#2e5f7a',
  waterDeep: '#234a61',
  sand: '#c2a878',
  pine: '#2e5233',
  pineDark: '#24402a',
  rock: '#8d8d94',
  rockDark: '#6e6e75',
  berry: '#c94f6d',
  herb: '#7fae5a',
  wood: '#7a5230',
  fire: '#ff9a3c',
  fireCore: '#ffd23c',
  ember: '#ff6b35',
  wolf: '#5a5a66',
  wolfEye: '#ffb03c',
  player: '#e8b34b',
  cloak: '#7a4a2e',
  night: '#0d1b2e',
  dusk: '#b85c38',
  dawn: '#e8a34c',
  panel: 'rgba(16, 22, 32, 0.88)',
  panelEdge: '#e8b34b',
  text: '#f2ead8',
  muted: '#b8a98c',
  hp: '#d94f3d',
  hunger: '#e8a34c',
  warmth: '#ff9a3c',
  nightBlue: '#16283f',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best run is kept between visits (this browser only). */
export const BEST_KEY = 'emberfall.best';
