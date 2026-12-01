// The island of Gullcry: one seeded world — pine woods, shale outcrops, cloudberry
// thickets, woundwort patches, the shallows where Bram fishes, the pond, the three
// neighbours' huts, and the lighthouse itself at the island's heart. Nodes deplete
// when gathered and grow back at dawn, so the map is a pantry that must be managed.

import { GATHER, WORLD } from './config.js';
import { createRandom } from './random.js';

const LIGHTHOUSE = { x: 1300, y: 820 };

function scatter(rng, count, area, avoid) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard < count * 40) {
    guard += 1;
    const x = area.x0 + rng() * (area.x1 - area.x0);
    const y = area.y0 + rng() * (area.y1 - area.y0);
    if (y > WORLD.shoreY - 40) continue;
    if (Math.hypot(x - WORLD.pond.x, y - WORLD.pond.y) < WORLD.pond.r + 40) continue;
    if (Math.hypot(x - LIGHTHOUSE.x, y - LIGHTHOUSE.y) < 130) continue;
    if (avoid.some((a) => Math.hypot(x - a.x, y - a.y) < a.r)) continue;
    out.push({ x, y });
  }
  return out;
}

/** Build the whole world for a seed: nodes, huts, the lighthouse, the player start. */
export function createWorld(seed) {
  const rng = createRandom(seed);
  const huts = [
    { name: 'Maren', x: 1150, y: 700 },
    { name: 'Bram', x: 1420, y: 1420 },
    { name: 'Tilda', x: 980, y: 1180 },
    { name: 'Fen', x: 1680, y: 900 },
    { name: 'Ivo', x: 1330, y: 620 },
    { name: 'Sable', x: 760, y: 900 },
  ];
  const area = { x0: 120, y0: 120, x1: WORLD.width - 120, y1: WORLD.shoreY - 60 };
  const avoid = huts.map((h) => ({ x: h.x, y: h.y, r: 90 }));
  const nodes = [];
  for (const p of scatter(rng, 42, area, avoid)) nodes.push({ kind: 'tree', x: p.x, y: p.y, amount: 3, max: 3 });
  for (const p of scatter(rng, 20, area, avoid)) nodes.push({ kind: 'rock', x: p.x, y: p.y, amount: 3, max: 3 });
  for (const p of scatter(rng, 14, area, avoid)) nodes.push({ kind: 'bush', x: p.x, y: p.y, amount: 2, max: 2 });
  for (const p of scatter(rng, 10, area, avoid)) nodes.push({ kind: 'herb', x: p.x, y: p.y, amount: 2, max: 2 });
  // Fish live in the shallows, just above the shore line.
  for (let i = 0; i < 6; i += 1) {
    nodes.push({ kind: 'fishspot', x: 300 + i * 380 + rng() * 120, y: WORLD.shoreY - 90 - rng() * 40, amount: 2, max: 2 });
  }
  return {
    seed,
    clock: 0,
    day: 1,
    player: {
      x: LIGHTHOUSE.x + 60, y: LIGHTHOUSE.y + 90, dir: 0,
      hp: 100, hunger: 100, warmth: 100,
      swing: 0, swingCd: 0, hurtCd: 0, axe: false, torch: 0,
    },
    inv: null, // set by createGameState in main.js (inventory.js owns the shape)
    nodes,
    structures: [],
    wolves: [],
    huts,
    lighthouse: LIGHTHOUSE,
    feats: [],
    toasts: [],
    log: ['You wake at Gullcry Lighthouse. The lamp is dark. Seven nights stand between you and the Last Storm.'],
    stats: { gathered: 0, built: 0, wolvesSlain: 0, cooked: 0, nightsSurvived: 0 },
    particles: [],
    gather: null,
    buildMenu: false,
    craftMenu: false,
    journal: false,
    buildGhost: null,
    screen: 'title',
    message: '',
    beamAngle: 0,
  };
}

/** True when (x, y) is deep water the player cannot walk through. */
export function isWater(x, y) {
  if (y > WORLD.shoreY + 30) return true;
  return Math.hypot(x - WORLD.pond.x, y - WORLD.pond.y) < WORLD.pond.r - 10;
}

/** True when (x, y) is inside a wall, hut or the lighthouse (solid). */
export function isSolid(state, x, y) {
  if (Math.hypot(x - state.lighthouse.x, y - state.lighthouse.y) < 46) return true;
  for (const h of state.huts) {
    if (Math.abs(x - h.x) < 34 && Math.abs(y - h.y) < 30) return true;
  }
  for (const s of state.structures) {
    if (s.kind === 'wall' && Math.abs(x - s.x) < 30 && Math.abs(y - s.y) < 12) return true;
  }
  return false;
}

/** Clamp a position inside the island and out of water and solid objects. */
export function collide(state, x, y, radius) {
  x = Math.max(30 + radius, Math.min(WORLD.width - 30 - radius, x));
  y = Math.max(30 + radius, Math.min(WORLD.height - 30 - radius, y));
  if (isWater(x, y)) {
    // Slide back toward the shore instead of sinking.
    y = Math.min(y, WORLD.shoreY + 30 - radius);
    if (Math.hypot(x - WORLD.pond.x, y - WORLD.pond.y) < WORLD.pond.r) {
      const a = Math.atan2(y - WORLD.pond.y, x - WORLD.pond.x);
      x = WORLD.pond.x + Math.cos(a) * (WORLD.pond.r + radius);
      y = WORLD.pond.y + Math.sin(a) * (WORLD.pond.r + radius);
    }
  }
  return { x, y };
}

/** At dawn every depleted node grows back and snares pay their catch. */
export function regrowAtDawn(state) {
  for (const node of state.nodes) node.amount = node.max;
  for (const s of state.structures) {
    if (s.kind === 'snare') {
      state.inv.fish = (state.inv.fish || 0) + 2;
      state.log.push('Your tide snare caught 2 fish overnight.');
    }
  }
}

/** The nearest gatherable node within range of the player, or null. */
export function nearestNode(state, range) {
  const p = state.player;
  let best = null;
  let bestD = range;
  for (const node of state.nodes) {
    if (node.amount <= 0) continue;
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

/** A short label for a node kind, used by the HUD prompt. */
export function nodeLabel(kind) {
  return GATHER[kind].label;
}
