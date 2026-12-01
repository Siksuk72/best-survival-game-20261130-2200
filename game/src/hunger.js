// Hunger and eating: the second clock after day/night. Hunger drains steadily; at zero,
// health drains instead. Berries snack, roast fish feasts, bandages mend — each meal is
// a choice between eating now and saving food for the night.

import { CONSUMABLES, VITALS } from './config.js';
import { addItem } from './inventory.js';

/** Drain hunger (and health, when starving) for dt seconds of play. */
export function drainHunger(state, dt) {
  const p = state.player;
  p.hunger = Math.max(0, p.hunger - VITALS.hungerPerSecond * dt);
  if (p.hunger <= VITALS.starveThreshold) {
    p.hp = Math.max(0, p.hp - VITALS.hungerDamagePerSecond * dt);
  }
}

/** Eat or use the consumable bound to `key` ('1', '2' or '3'); returns a log line or null. */
export function useConsumable(state, key) {
  const entry = CONSUMABLES.find((c) => c.key === key);
  if (!entry) return null;
  if ((state.inv[entry.item] || 0) < 1) return `No ${entry.name.toLowerCase()} left.`;
  addItem(state.inv, entry.item, -1);
  const p = state.player;
  p.hunger = Math.min(100, p.hunger + entry.hunger);
  p.hp = Math.min(100, p.hp + entry.hp);
  if (entry.item === 'berry') return 'You eat a cloudberry. Sweet, sharp, gone too fast.';
  if (entry.item === 'cooked') return 'Roast fish, still warm from the fire. Strength returns.';
  return 'You bind the wound. The bleeding slows.';
}

/** Cook at a campfire: shared by the craft menu and the snare's dawn catch. */
export function cookFish(state) {
  if ((state.inv.fish || 0) < 1) return 'No raw fish to roast.';
  if (!nearFire(state, 200)) return 'You need a lit campfire nearby to roast fish.';
  addItem(state.inv, 'fish', -1);
  addItem(state.inv, 'cooked', 1);
  state.stats.cooked += 1;
  return 'Fish roasts over the embers. It smells like survival.';
}

/** True when a lit campfire stands within `range` of the player. */
export function nearFire(state, range = 200) {
  const p = state.player;
  return state.structures.some(
    (s) => s.kind === 'campfire' && s.lit && Math.hypot(s.x - p.x, s.y - p.y) < range,
  );
}
