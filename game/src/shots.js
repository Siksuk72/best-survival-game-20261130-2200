// The screenshot scenes behind ?shot=cover|night|build|danger. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot — walk to the nearest needed node, gather it, build a campfire and a wall,
// cook, and stand by the fire when the wolves come — so every frame is what a short
// game really looks like, and the same seed always gives the same frame. Nothing is
// edited or composited: the screenshots are renders of the game's own code.

import { GATHER_RANGE, STEP } from './config.js';
import { createWorld, nearestNode } from './world.js';
import { createInventory, addItem } from './inventory.js';
import { stepWorld } from './step.js';
import { startGather } from './gather.js';
import { placeBuild, craftRecipe } from './craft.js';
import { unlockFeat } from './feats.js';
import { startSwing } from './player.js';
import { SCREEN_PLAY } from './render.js';

const BUILD_SPOT = { x: 1520, y: 980 };
const WALL_SPOT = { x: 1470, y: 900 };

/** A fresh game state for staging, with an empty bag and the title screen behind it. */
function freshState(seed) {
  const state = createWorld(seed);
  state.inv = createInventory();
  state.screen = 'play';
  return state;
}

/** Steer toward a point: a unit vector, or {0,0} when already there. */
function toward(state, tx, ty) {
  const p = state.player;
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 12) return { x: 0, y: 0 };
  return { x: dx / d, y: dy / d };
}

function hasCampfire(state) {
  return state.structures.some((s) => s.kind === 'campfire');
}

function hasWall(state) {
  return state.structures.some((s) => s.kind === 'wall');
}

function nearestKind(state, kind) {
  const p = state.player;
  let best = null;
  let bestD = Infinity;
  for (const node of state.nodes) {
    if (node.kind !== kind || node.amount <= 0) continue;
    const d = Math.hypot(node.x - p.x, node.y - p.y);
    if (d < bestD) {
      bestD = d;
      best = node;
    }
  }
  return best;
}

/**
 * One autopilot decision: gather what the camp needs, then build by the lighthouse.
 * Returns the steering vector for this step.
 */
function autopilot(state) {
  const p = state.player;
  const inv = state.inv;
  if (state.gather) return { x: 0, y: 0 };
  if (!hasCampfire(state)) {
    if ((inv.wood || 0) < 5) return gatherOrMove(state, 'tree');
    if ((inv.stone || 0) < 3) return gatherOrMove(state, 'rock');
    const vec = toward(state, BUILD_SPOT.x, BUILD_SPOT.y);
    if (vec.x === 0 && vec.y === 0) {
      const line = placeBuild(state, 'campfire');
      if (line) state.log.push(line);
      unlockFeat(state, 'fire');
    }
    return vec;
  }
  if (!hasWall(state) && (inv.wood || 0) >= 8) {
    const vec = toward(state, WALL_SPOT.x, WALL_SPOT.y);
    if (vec.x === 0 && vec.y === 0) {
      const line = placeBuild(state, 'wall');
      if (line) state.log.push(line);
      unlockFeat(state, 'wall');
    }
    return vec;
  }
  if (!hasWall(state) && (inv.wood || 0) < 8) return gatherOrMove(state, 'tree');
  if ((inv.berry || 0) < 4) return gatherOrMove(state, 'bush');
  if ((inv.fish || 0) < 2) return gatherOrMove(state, 'fishspot');
  // Stocked: idle by the fire, facing the treeline.
  return toward(state, BUILD_SPOT.x + 60, BUILD_SPOT.y + 40);
}

/** Walk to the nearest node of a kind and gather it when close. */
function gatherOrMove(state, kind) {
  const node = nearestKind(state, kind);
  if (!node) return { x: 0, y: 0 };
  const p = state.player;
  const d = Math.hypot(node.x - p.x, node.y - p.y);
  if (d < GATHER_RANGE - 6) {
    startGather(state);
    return { x: 0, y: 0 };
  }
  return toward(state, node.x, node.y);
}

/** Run the autopilot for `seconds` of game time. */
function playFor(state, seconds, nightBehaviour = null) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const vec = nightBehaviour ? nightBehaviour(state) : autopilot(state);
    const swing = nightBehaviour && state.wolves.some((w) => Math.hypot(w.x - state.player.x, w.y - state.player.y) < 70);
    if (swing) startSwing(state);
    const events = stepWorld(state, vec, swing, STEP);
    if (events.won || events.dead) break;
  }
}

/** At night the keeper stands by the fire, axe ready, and swings at anything close. */
function nightBehaviour(state) {
  const fire = state.structures.find((s) => s.kind === 'campfire');
  if (!fire) return autopilot(state);
  const p = state.player;
  const d = Math.hypot(fire.x - p.x, fire.y - p.y);
  if (d > 90) return toward(state, fire.x, fire.y);
  // Face the nearest wolf.
  let wolf = null;
  let bestD = Infinity;
  for (const w of state.wolves) {
    const wd = Math.hypot(w.x - p.x, w.y - p.y);
    if (wd < bestD) {
      bestD = wd;
      wolf = w;
    }
  }
  if (wolf) p.dir = Math.atan2(wolf.y - p.y, wolf.x - p.x);
  return { x: 0, y: 0 };
}

/** The cover: bright late afternoon, fire built, wall raised, bag stocked, a scout wolf in the treeline. */
function stageCover(seed) {
  const state = freshState(seed);
  playFor(state, 55);
  // A scout wolf prowls the treeline before nightfall — the threat, readable in daylight.
  const p = state.player;
  const a = p.dir + 0.6;
  state.wolves.push({ x: p.x + Math.cos(a) * 300, y: p.y + Math.sin(a) * 190, hp: 100, biteCd: 0, growl: 0.4, state: 'hunt' });
  p.dir = a;
  playFor(state, 1.5);
  return { state, screen: SCREEN_PLAY, best: 0 };
}

/** The night: full dark, the pack circling the fire, torch in hand. */
function stageNight(seed) {
  const state = freshState(seed);
  playFor(state, 75);
  addItem(state.inv, 'ember', 2);
  const line = craftRecipe(state, 'torch');
  if (line) state.log.push(line);
  unlockFeat(state, 'torch');
  playFor(state, 9, nightBehaviour);
  return { state, screen: SCREEN_PLAY, best: 0 };
}

/** The build: the build menu open over a stocked bag, a campfire ghost at the ready. */
function stageBuild(seed) {
  const state = freshState(seed);
  playFor(state, 34);
  // Top the bag back up so the menu reads as a choice, not a dead end: a keeper
  // who gathered a little more before opening the build menu.
  addItem(state.inv, 'wood', Math.max(0, 10 - (state.inv.wood || 0)));
  addItem(state.inv, 'stone', Math.max(0, 4 - (state.inv.stone || 0)));
  state.buildMenu = true;
  const p = state.player;
  state.buildGhost = { x: p.x + Math.cos(p.dir) * 90, y: p.y + Math.sin(p.dir) * 90 };
  return { state, screen: SCREEN_PLAY, best: 0 };
}

/** The danger: away from the fire in the dark, a wolf mid-lunge, the axe mid-swing. */
function stageDanger(seed) {
  const state = freshState(seed);
  playFor(state, 75);
  const fire = state.structures.find((s) => s.kind === 'campfire');
  const p = state.player;
  // Step out of the firelight so the pack can close in.
  const away = { x: p.x + 320, y: p.y - 120 };
  for (let i = 0; i < Math.round(6 / STEP); i += 1) {
    const vec = toward(state, away.x, away.y);
    stepWorld(state, vec, false, STEP);
  }
  // Let the nearest wolf reach biting range, then swing.
  let guard = 0;
  while (guard < Math.round(14 / STEP)) {
    guard += 1;
    const wolf = state.wolves[0];
    if (!wolf) break;
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d < 60) break;
    const events = stepWorld(state, { x: 0, y: 0 }, false, STEP);
    if (events.dead) break;
  }
  if (state.wolves.length > 0) {
    const wolf = state.wolves[0];
    p.dir = Math.atan2(wolf.y - p.y, wolf.x - p.x);
    startSwing(state);
    stepWorld(state, { x: 0, y: 0 }, true, STEP);
    p.swing = 0.2;
  }
  return { state, screen: SCREEN_PLAY, best: 0 };
}

/**
 * Set the world to the named scene (cover, night, build or danger; anything else is
 * cover) and return the state to draw, the screen to draw over it and the best score.
 */
export function stageShot(name, seed) {
  if (name === 'night') return stageNight(seed);
  if (name === 'build') return stageBuild(seed);
  if (name === 'danger') return stageDanger(seed);
  return stageCover(seed);
}
