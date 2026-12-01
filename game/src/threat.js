// The threat: ash-wolves. They only hunt at night, slipping in from the treeline in
// greater numbers each night. They fear lit fire, chew through palisades, and bite
// hard — but a swung axe drives them off, and a slain wolf leaves banked embers.

import { PLAYER, WOLF } from './config.js';
import { isDay } from './daynight.js';
import { addItem } from './inventory.js';

/** Spawn tonight's pack at the treeline, up to the night's count and the alive cap. */
export function spawnWolves(state) {
  if (isDay(state)) return;
  const want = Math.min(WOLF.spawnPerNight + state.day - 1, WOLF.maxAlive);
  const p = state.player;
  let guard = 0;
  while (state.wolves.length < want && guard < 40) {
    guard += 1;
    const angle = Math.random() * Math.PI * 2;
    const dist = 620 + Math.random() * 260;
    const x = p.x + Math.cos(angle) * dist;
    const y = p.y + Math.sin(angle) * dist;
    if (x < 60 || x > 2540 || y < 60 || y > 1740) continue;
    state.wolves.push({ x, y, hp: WOLF.hp, biteCd: 0, growl: 0, state: 'hunt' });
  }
}

/** Advance every wolf by dt: hunt the player, fear fire, chew walls, bite when close. */
export function stepWolves(state, dt) {
  const p = state.player;
  const speed = WOLF.speed + WOLF.speedPerNight * (state.day - 1);
  for (const wolf of state.wolves) {
    if (wolf.biteCd > 0) wolf.biteCd -= dt;
    if (wolf.growl > 0) wolf.growl -= dt;
    const d = Math.hypot(p.x - wolf.x, p.y - wolf.y);
    const nearFire = state.structures.some(
      (s) => (s.kind === 'campfire' && s.lit) || s.kind === 'torchpost',
    );
    const fireDist = nearFire
      ? Math.min(...state.structures.filter((s) => (s.kind === 'campfire' && s.lit) || s.kind === 'torchpost').map((s) => Math.hypot(s.x - wolf.x, s.y - wolf.y)))
      : Infinity;
    const torchFear = p.torch > 0 && d < WOLF.fearTorchRadius;
    if ((fireDist < WOLF.fearFireRadius || torchFear) && wolf.hp > 40) {
      // Circle the fire at a wary distance instead of charging through it.
      const a = Math.atan2(wolf.y - p.y, wolf.x - p.x) + dt * 0.6;
      const r = WOLF.fearFireRadius + 30;
      wolf.x = p.x + Math.cos(a) * r;
      wolf.y = p.y + Math.sin(a) * r;
      continue;
    }
    // Chew a wall that stands between wolf and prey.
    const wall = state.structures.find(
      (s) => s.kind === 'wall' && Math.hypot(s.x - wolf.x, s.y - wolf.y) < 44,
    );
    if (wall && d > 60) {
      wall.hp -= 26 * dt;
      if (wall.hp <= 0) {
        state.structures.splice(state.structures.indexOf(wall), 1);
        state.log.push('A palisade splinters under wolf teeth!');
      }
      continue;
    }
    if (d > 30) {
      const nx = (p.x - wolf.x) / d;
      const ny = (p.y - wolf.y) / d;
      wolf.angle = Math.atan2(ny, nx);
      wolf.x += nx * speed * dt;
      wolf.y += ny * speed * dt;
    } else if (wolf.biteCd <= 0) {
      wolf.biteCd = WOLF.biteCooldown;
      const hurt = p.hurtCd <= 0;
      p.hp = Math.max(0, p.hp - WOLF.bite);
      p.hurtCd = PLAYER.hurtCooldown;
      wolf.growl = 0.5;
      if (hurt) state.log.push('An ash-wolf bites! (-8 health)');
    }
  }
}

/** Resolve the player's swing against wolves in range and arc. Returns kills. */
export function resolveSwing(state) {
  const p = state.player;
  if (p.swing <= 0) return 0;
  let kills = 0;
  const damage = PLAYER.swingDamage * (p.axe ? 2 : 1) * (p.torch > 0 ? 1.25 : 1);
  const range = PLAYER.swingRange + (p.axe ? 8 : 0);
  for (const wolf of [...state.wolves]) {
    const d = Math.hypot(wolf.x - p.x, wolf.y - p.y);
    if (d > range + WOLF.radius) continue;
    const angle = Math.atan2(wolf.y - p.y, wolf.x - p.x);
    let diff = Math.abs(angle - p.dir);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > PLAYER.swingArc) continue;
    wolf.hp -= damage;
    wolf.x += Math.cos(angle) * 26;
    wolf.y += Math.sin(angle) * 26;
    spawnHitParticles(state, wolf);
    if (wolf.hp <= 0) {
      state.wolves.splice(state.wolves.indexOf(wolf), 1);
      state.stats.wolvesSlain += 1;
      for (const [item, n] of Object.entries(WOLF.drop)) addItem(state.inv, item, n);
      state.log.push('Wolf driven off — it leaves banked embers behind (+2 ember).');
      kills += 1;
    }
  }
  return kills;
}

function spawnHitParticles(state, wolf) {
  for (let i = 0; i < 6; i += 1) {
    const a = Math.random() * Math.PI * 2;
    state.particles.push({
      x: wolf.x, y: wolf.y,
      vx: Math.cos(a) * 90, vy: Math.sin(a) * 90,
      life: 0.4, max: 0.4, color: '#ff9a3c', size: 3,
    });
  }
}
