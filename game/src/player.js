// The player: Wren, the lighthouse keeper's apprentice. Walks the island, swings the
// axe, and carries the three vitals — health, hunger and warmth — that decide whether
// the next dawn is survived. Movement collides with water, walls, huts and the tower.

import { PLAYER, VITALS, WORLD } from './config.js';
import { collide, isSolid, isWater } from './world.js';
import { isDay } from './daynight.js';

/** Move the player by a steering vector for dt seconds; returns distance walked. */
export function movePlayer(state, vx, vy, dt) {
  const p = state.player;
  const len = Math.hypot(vx, vy);
  if (len < 0.01) return 0;
  const nx = vx / len;
  const ny = vy / len;
  p.dir = Math.atan2(ny, nx);
  let speed = PLAYER.speed;
  if (isWater(p.x, p.y + 4)) speed *= PLAYER.swimSlow;
  const dx = nx * speed * dt;
  const dy = ny * speed * dt;
  const next = collide(state, p.x + dx, p.y + dy, PLAYER.radius);
  if (!isSolid(state, next.x, next.y)) {
    p.x = next.x;
    p.y = next.y;
  } else {
    // Try sliding along one axis when the other is blocked.
    const sx = collide(state, p.x + dx, p.y, PLAYER.radius);
    if (!isSolid(state, sx.x, sx.y)) p.x = sx.x;
    const sy = collide(state, p.x, p.y + dy, PLAYER.radius);
    if (!isSolid(state, sy.x, sy.y)) p.y = sy.y;
  }
  return Math.hypot(p.x - (p.x - dx), p.y - (p.y - dy));
}

/** Warmth: drains on cold nights, returns near fire, torchlight and shelter. */
export function drainWarmth(state, dt) {
  const p = state.player;
  const night = !isDay(state);
  const nearFire = state.structures.some(
    (s) => s.kind === 'campfire' && s.lit && Math.hypot(s.x - p.x, s.y - p.y) < 190,
  );
  const nearShelter = state.structures.some(
    (s) => s.kind === 'shelter' && Math.hypot(s.x - p.x, s.y - p.y) < 170,
  );
  const nearTorchPost = state.structures.some(
    (s) => s.kind === 'torchpost' && Math.hypot(s.x - p.x, s.y - p.y) < 120,
  );
  if (night && !nearFire) {
    const drain = VITALS.warmthNightDrain * (nearShelter ? 0.5 : 1) * (p.torch > 0 ? 0.6 : 1);
    p.warmth = Math.max(0, p.warmth - drain * dt);
  } else if (nearFire) {
    p.warmth = Math.min(100, p.warmth + VITALS.warmthFireGain * dt);
  } else if (nearTorchPost || p.torch > 0) {
    p.warmth = Math.min(100, p.warmth + VITALS.warmthTorchGain * dt);
  } else if (!night) {
    p.warmth = Math.min(100, p.warmth + 4 * dt);
  }
  if (p.warmth <= VITALS.coldThreshold && night) {
    p.hp = Math.max(0, p.hp - VITALS.coldDamagePerSecond * dt);
  }
}

/** Start a swing (Space / click). Returns true when a swing actually begins. */
export function startSwing(state) {
  const p = state.player;
  if (p.swingCd > 0 || p.swing > 0) return false;
  p.swing = PLAYER.swingTime;
  p.swingCd = PLAYER.swingCooldown;
  p.swingHit = false;
  return true;
}

/** Tick swing and hurt cooldowns down by dt. */
export function tickPlayerTimers(state, dt) {
  const p = state.player;
  if (p.swing > 0) p.swing -= dt;
  if (p.swingCd > 0) p.swingCd -= dt;
  if (p.hurtCd > 0) p.hurtCd -= dt;
}

/** Hurt the player (a wolf bite); returns false while invulnerable. */
export function hurtPlayer(state, damage) {
  const p = state.player;
  if (p.hurtCd > 0) return false;
  p.hp = Math.max(0, p.hp - damage);
  p.hurtCd = PLAYER.hurtCooldown;
  return true;
}

/** True when the player has died. */
export function isDead(state) {
  return state.player.hp <= 0;
}
