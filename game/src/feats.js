// Feat unlocks: one toast, one chime, one log line. Safe to call twice — the second
// call is a no-op. Kept in its own module so the world, craft and staging code can
// all unlock feats without importing the HUD.

import { FEATS } from './config.js';
import { sfx } from './audio.js';

/** Unlock a feat by id; returns true when it was newly unlocked. */
export function unlockFeat(state, id) {
  if (state.feats.includes(id)) return false;
  const feat = FEATS.find((f) => f.id === id);
  if (!feat) return false;
  state.feats.push(id);
  state.toasts.push({ text: `FEAT — ${feat.name}: ${feat.desc}`, life: 4 });
  state.log.push(`Feat unlocked: ${feat.name}.`);
  sfx.feat();
  return true;
}
