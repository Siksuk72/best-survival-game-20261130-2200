// Building and crafting: the gather -> make -> survive loop. Builds (B) place real
// structures on the island — fire, walls, snares, a workbench, ember posts, shelter —
// and crafts (C) turn raw food and herbs into meals, bandages, torches and the axe.

import { BUILDS, RECIPES } from './config.js';
import { canAfford, payCost, addItem } from './inventory.js';
import { nearFire } from './hunger.js';

/** Place the selected build at the player's feet. Returns a log line. */
export function placeBuild(state, buildId) {
  const build = BUILDS.find((b) => b.id === buildId);
  if (!build) return null;
  if (!canAfford(state.inv, build.cost)) {
    return `Not enough for a ${build.name.toLowerCase()}: needs ${costText(build.cost)}.`;
  }
  const p = state.player;
  // Never stack two structures on the same spot.
  if (state.structures.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 46)) {
    return 'Too close to another structure. Step aside and try again.';
  }
  payCost(state.inv, build.cost);
  const placed = {
    kind: build.id,
    x: p.x + Math.cos(p.dir) * 44,
    y: p.y + Math.sin(p.dir) * 44,
    lit: build.id === 'campfire' || build.id === 'torchpost',
    hp: build.id === 'wall' ? 120 : 0,
  };
  state.structures.push(placed);
  state.stats.built += 1;
  if (build.id === 'campfire') return 'A campfire catches. Warmth, light, and somewhere to cook.';
  if (build.id === 'wall') return 'Palisade raised. The wolves will have to chew through it.';
  if (build.id === 'snare') return 'Tide snare set. It will fish for you while you sleep.';
  if (build.id === 'workbench') return 'Workbench built. The stone axe and better torches are yours now.';
  if (build.id === 'torchpost') return 'An ember post stands burning. Wolves will think twice.';
  return 'A lean-to rises against the wind. Cold nights just got kinder.';
}

/** Craft the selected recipe. Returns a log line. */
export function craftRecipe(state, recipeId) {
  const recipe = RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return null;
  if (recipe.once && state.player.axe && recipe.id === 'axe') return 'You already carry the stone axe.';
  if (recipe.needsBench && !state.structures.some((s) => s.kind === 'workbench')) {
    return 'You need a workbench first (B menu, 6 wood + 4 stone).';
  }
  if (recipe.needsFire && !nearFire(state, 220)) {
    return 'You need a lit campfire nearby for that.';
  }
  if (!canAfford(state.inv, recipe.cost)) {
    return `Not enough: ${recipe.name.toLowerCase()} needs ${costText(recipe.cost)}.`;
  }
  payCost(state.inv, recipe.cost);
  switch (recipe.id) {
    case 'cooked':
      addItem(state.inv, 'cooked', 1);
      state.stats.cooked += 1;
      return 'Fish roasts over the embers. It smells like survival.';
    case 'bandage':
      addItem(state.inv, 'bandage', 1);
      return 'Woundwort bandage folded and ready. Press 3 to use it.';
    case 'torch':
      addItem(state.inv, 'torch', 1);
      state.player.torch = Math.max(state.player.torch, 1);
      return 'A pine torch, tarred and lit. The dark steps back.';
    case 'axe':
      state.player.axe = true;
      return 'The stone axe! Gathering is twice as fast, and your swing hits twice as hard.';
    case 'ember':
      addItem(state.inv, 'ember', 1);
      return 'You bank a coal into a clay pot: a carried ember.';
    case 'stew':
      state.player.hunger = Math.min(100, state.player.hunger + 30);
      state.player.warmth = Math.min(100, state.player.warmth + 25);
      return 'Berry stew, eaten from the pot. Warmth spreads to your fingers.';
    default:
      return null;
  }
}

/** "5 wood · 3 stone" for cost lines. */
export function costText(cost) {
  return Object.entries(cost).map(([item, n]) => `${n} ${item}`).join(' · ');
}
