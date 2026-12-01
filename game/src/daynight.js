// The day/night clock: the urgent threat the whole game turns on. One full day is
// DAY_LENGTH seconds of daylight and NIGHT_LENGTH seconds of night; the seventh dawn
// relights the lighthouse and wins the game. Day and night change what is safe:
// wolves only hunt at night, warmth only drains at night, snares only pay at dawn.

import { DAY_LENGTH, NIGHT_LENGTH, NIGHTS_TO_WIN } from './config.js';

export const CYCLE = DAY_LENGTH + NIGHT_LENGTH;

/** Seconds into the current day (0 = dawn). */
export function timeOfDay(state) {
  return state.clock % CYCLE;
}

/** True while the sun is up. */
export function isDay(state) {
  return timeOfDay(state) < DAY_LENGTH;
}

/** 1 at noon, 0 at midnight: how much daylight is left in the sky. */
export function daylight(state) {
  const t = timeOfDay(state);
  if (t < DAY_LENGTH) return 0.35 + 0.65 * Math.sin((Math.PI * t) / DAY_LENGTH);
  const n = (t - DAY_LENGTH) / NIGHT_LENGTH;
  return 0.35 * (1 - Math.sin(Math.PI * Math.min(n, 1)));
}

/** Human clock for the HUD: "DAY 3 — 14:20" style, 06:00 at dawn, 24:00 at midnight. */
export function clockLabel(state) {
  const t = timeOfDay(state);
  const hours = 6 + (t / CYCLE) * 24;
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return `DAY ${state.day} — ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Advance the clock by dt seconds; returns 'dawn' | 'dusk' | null on a phase change. */
export function advanceDayNight(state, dt) {
  const before = isDay(state);
  state.clock += dt;
  const after = isDay(state);
  if (before && !after) return 'dusk';
  if (!before && after) {
    state.day += 1;
    return 'dawn';
  }
  return null;
}

/** True once the seventh night has been survived and the eighth dawn breaks. */
export function hasWon(state) {
  return state.day > NIGHTS_TO_WIN;
}
