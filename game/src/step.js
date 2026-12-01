// One step of the living world, shared by the live loop and the screenshot staging:
// the clock turns, hunger and warmth drain, wolves hunt, gathers finish, particles
// fade. Every rule the player feels lives here, so a staged screenshot plays by the
// same rules as a real game.

import { STEP } from './config.js';
import { advanceDayNight, hasWon, isDay } from './daynight.js';
import { drainHunger } from './hunger.js';
import { drainWarmth, isDead, movePlayer, tickPlayerTimers } from './player.js';
import { stepGather } from './gather.js';
import { resolveSwing } from './threat.js';
import { regrowAtDawn } from './world.js';
import { spawnWolves, stepWolves } from './threat.js';
import { unlockFeat } from './feats.js';
import { sfx } from './audio.js';

/**
 * Advance the world by one fixed step.
 * `vec` is the steering vector {x, y}; `swing` starts an axe swing when true.
 * Returns event flags: { dusk, dawn, won, dead }.
 */
export function stepWorld(state, vec, swing, dt = STEP) {
  const events = { dusk: false, dawn: false, won: false, dead: false };
  const phase = advanceDayNight(state, dt);
  if (phase === 'dusk') {
    events.dusk = true;
    state.log.push(`Night ${state.day} falls. The ash-wolves are coming — stay near fire.`);
    sfx.dusk();
    spawnWolves(state);
  } else if (phase === 'dawn') {
    events.dawn = true;
    state.wolves.length = 0; // the pack melts back into the treeline at dawn
    const survived = state.day - 1;
    state.stats.nightsSurvived = survived;
    if (survived >= 1 && survived <= 7) unlockFeat(state, `night${survived}`);
    regrowAtDawn(state);
    state.log.push(`Dawn of day ${state.day}. The wolves are gone; the island grows back.`);
    sfx.dawn();
    if (hasWon(state)) {
      unlockFeat(state, 'lit');
      events.won = true;
    }
  }
  movePlayer(state, vec.x, vec.y, dt);
  drainHunger(state, dt);
  drainWarmth(state, dt);
  tickPlayerTimers(state, dt);
  const gatherLine = stepGather(state, dt);
  if (gatherLine) {
    state.log.push(gatherLine);
    if (state.inv.wood > 0) unlockFeat(state, 'wood');
    if (state.inv.stone > 0) unlockFeat(state, 'stone');
    if (state.inv.berry > 0) unlockFeat(state, 'berry');
    if (state.inv.fish > 0) unlockFeat(state, 'fish');
    sfx.gather();
  }
  if (swing && state.player.swing > 0 && !state.player.swingHit) {
    state.player.swingHit = true;
    const kills = resolveSwing(state);
    if (kills > 0) unlockFeat(state, 'wolf');
  }
  stepWolves(state, dt);
  // Particles.
  for (const pt of [...state.particles]) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    if (pt.life <= 0) state.particles.splice(state.particles.indexOf(pt), 1);
  }
  // Toasts fade.
  for (const toast of [...state.toasts]) {
    toast.life -= dt;
    if (toast.life <= 0) state.toasts.splice(state.toasts.indexOf(toast), 1);
  }
  if (isDead(state)) events.dead = true;
  return events;
}

/** True while the game is in its playable phase (not title, over or win). */
export function isPlaying(state) {
  return state.screen === 'play' || state.screen === 'paused';
}
