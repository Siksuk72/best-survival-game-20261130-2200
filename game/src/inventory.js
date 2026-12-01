// The small inventory: one bag, nine slots, counts that the HUD draws. Every gather,
// craft, build and meal in the game goes through add/remove/canAfford, so the numbers
// the player sees are the numbers the rules use.

export const ITEMS = ['wood', 'stone', 'berry', 'fish', 'ember', 'herb', 'cooked', 'bandage', 'torch'];

export const ITEM_LABEL = {
  wood: 'Pine wood',
  stone: 'Shale stone',
  berry: 'Cloudberry',
  fish: 'Raw fish',
  ember: 'Banked ember',
  herb: 'Woundwort',
  cooked: 'Roast fish',
  bandage: 'Bandage',
  torch: 'Pine torch',
};

export function createInventory() {
  const inv = {};
  for (const item of ITEMS) inv[item] = 0;
  return inv;
}

/** Add n of an item; returns the new count. */
export function addItem(inv, item, n) {
  inv[item] = Math.max(0, (inv[item] || 0) + n);
  return inv[item];
}

/** True when the inventory holds at least the cost's worth of every item. */
export function canAfford(inv, cost) {
  for (const [item, n] of Object.entries(cost)) {
    if ((inv[item] || 0) < n) return false;
  }
  return true;
}

/** Pay a cost (call only after canAfford returned true). */
export function payCost(inv, cost) {
  for (const [item, n] of Object.entries(cost)) addItem(inv, item, -n);
}

/** One-line summary for the HUD ("3 wood · 2 stone · 1 berry"). */
export function inventorySummary(inv) {
  return ITEMS.filter((item) => inv[item] > 0)
    .map((item) => `${inv[item]} ${item}`)
    .join(' · ');
}
