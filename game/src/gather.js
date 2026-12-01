// Gathering: hold E beside a pine, a shale outcrop, a cloudberry bush, a woundwort
// patch or a fishing spot, and the resource comes into the bag. The stone axe halves
// the time. A depleted node rests until dawn.

import { GATHER, GATHER_RANGE } from './config.js';
import { addItem } from './inventory.js';
import { nearestNode } from './world.js';

/** Begin gathering the nearest node (E). Returns a status line for the HUD. */
export function startGather(state) {
  if (state.gather) return null;
  const node = nearestNode(state, GATHER_RANGE);
  if (!node) return 'Nothing to gather here. Walk up to a pine, a rock, a berry bush or the shore.';
  const time = GATHER[node.kind].time * (state.player.axe ? 0.5 : 1);
  state.gather = { node, t: 0, time };
  return `${GATHER[node.kind].label}…`;
}

/** Advance an in-progress gather by dt; returns the yield line when it finishes. */
export function stepGather(state, dt) {
  const g = state.gather;
  if (!g) return null;
  g.t += dt;
  // Walking away or the node running out cancels the gather.
  const p = state.player;
  if (Math.hypot(g.node.x - p.x, g.node.y - p.y) > GATHER_RANGE + 24 || g.node.amount <= 0) {
    state.gather = null;
    return null;
  }
  if (g.t < g.time) return null;
  state.gather = null;
  const kind = g.node.kind;
  g.node.amount -= 1;
  const yieldMap = GATHER[kind].yield;
  const parts = [];
  for (const [item, n] of Object.entries(yieldMap)) {
    addItem(state.inv, item, n);
    parts.push(`+${n} ${item}`);
    state.stats.gathered += n;
  }
  spawnGatherParticles(state, g.node);
  return `${parts.join(', ')} — ${kind === 'tree' ? 'pine' : kind === 'rock' ? 'shale' : kind}.`;
}

/** A puff of leaves, chips or spray where the gather happened. */
function spawnGatherParticles(state, node) {
  for (let i = 0; i < 8; i += 1) {
    const a = Math.random() * Math.PI * 2;
    state.particles.push({
      x: node.x, y: node.y,
      vx: Math.cos(a) * 40, vy: Math.sin(a) * 40 - 20,
      life: 0.6, max: 0.6,
      color: node.kind === 'tree' ? '#6d8a4f' : node.kind === 'rock' ? '#8d8d94' : node.kind === 'fishspot' ? '#7fb8d4' : '#c94f6d',
      size: 3,
    });
  }
}

/** Cancel the current gather (used when the player swings or opens a menu). */
export function cancelGather(state) {
  state.gather = null;
}
