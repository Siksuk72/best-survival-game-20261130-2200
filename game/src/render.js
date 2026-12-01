// The renderer: one canvas, one inked-watercolour world. It paints the island — grass
// and shore, pines and shale, the lighthouse with its turning beam, huts, fires and
// wolves — then a night-lighting pass, then the HUD. Everything on screen is drawn
// from the game state, so a screenshot is always a true render of the game itself.

import { PALETTE, VIEW, WORLD } from './config.js';
import { daylight, isDay } from './daynight.js';
import { drawHud } from './hud.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/** Camera top-left in world units, following the player, clamped to the island. */
export function cameraFor(state) {
  const p = state.player;
  return {
    x: Math.max(0, Math.min(WORLD.width - VIEW.width, p.x - VIEW.width / 2)),
    y: Math.max(0, Math.min(WORLD.height - VIEW.height, p.y - VIEW.height / 2)),
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const lightCanvas = document.createElement('canvas');
  lightCanvas.width = VIEW.width;
  lightCanvas.height = VIEW.height;
  const lightCtx = lightCanvas.getContext('2d');

  // Deterministic ground texture: grass tufts and dirt patches, seeded once.
  let patches = null;
  function groundPatches(seed) {
    if (patches) return patches;
    const rng = createRandom(seed ^ 0x5eed);
    patches = [];
    for (let i = 0; i < 260; i += 1) {
      patches.push({
        x: rng() * WORLD.width,
        y: rng() * WORLD.height,
        r: 14 + rng() * 42,
        light: rng() > 0.5,
      });
    }
    return patches;
  }

  function fitCanvas() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }

  function drawGround(state, cam) {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const patch of groundPatches(state.seed)) {
      const x = patch.x - cam.x;
      const y = patch.y - cam.y;
      if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) continue;
      ctx.fillStyle = patch.light ? PALETTE.grassLight : PALETTE.grassDark;
      ctx.globalAlpha = 0.32;
      ctx.beginPath();
      ctx.ellipse(x, y, patch.r, patch.r * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Dirt path from the lighthouse to the shore.
    ctx.strokeStyle = PALETTE.dirt;
    ctx.lineWidth = 26;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(state.lighthouse.x - cam.x, state.lighthouse.y - cam.y);
    ctx.quadraticCurveTo(state.lighthouse.x + 120 - cam.x, 1200 - cam.y, 1300 - cam.x, WORLD.shoreY - cam.y);
    ctx.stroke();
    ctx.globalAlpha = 1;
    // Shore and sea.
    ctx.fillStyle = PALETTE.sand;
    ctx.fillRect(0, WORLD.shoreY - cam.y, VIEW.width, 46);
    ctx.fillStyle = PALETTE.water;
    ctx.fillRect(0, WORLD.shoreY + 16 - cam.y, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.waterDeep;
    for (let i = 0; i < 5; i += 1) {
      const wy = WORLD.shoreY + 60 + i * 34 - cam.y;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      for (let x = 0; x <= VIEW.width; x += 16) {
        const y = wy + Math.sin(x / 60 + state.clock * 1.4 + i * 2) * 4;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = '#9fc6d8';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // The pond.
    ctx.fillStyle = PALETTE.water;
    ctx.beginPath();
    ctx.arc(WORLD.pond.x - cam.x, WORLD.pond.y - cam.y, WORLD.pond.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.sand;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(WORLD.pond.x - cam.x, WORLD.pond.y - cam.y, WORLD.pond.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawNode(state, node, cam) {
    const x = node.x - cam.x;
    const y = node.y - cam.y;
    if (x < -80 || x > VIEW.width + 80 || y < -80 || y > VIEW.height + 80) return;
    const depleted = node.amount <= 0;
    ctx.globalAlpha = depleted ? 0.45 : 1;
    if (node.kind === 'tree') {
      ctx.fillStyle = '#5a3d24';
      ctx.fillRect(x - 4, y - 6, 8, 26);
      ctx.fillStyle = PALETTE.pine;
      ctx.beginPath();
      ctx.arc(x, y - 22, 22, 0, Math.PI * 2);
      ctx.arc(x - 14, y - 8, 15, 0, Math.PI * 2);
      ctx.arc(x + 14, y - 8, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.pineDark;
      ctx.beginPath();
      ctx.arc(x - 6, y - 26, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'rock') {
      ctx.fillStyle = PALETTE.rockDark;
      ctx.beginPath();
      ctx.moveTo(x - 20, y + 8);
      ctx.lineTo(x - 12, y - 14);
      ctx.lineTo(x + 8, y - 18);
      ctx.lineTo(x + 20, y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.rock;
      ctx.beginPath();
      ctx.moveTo(x - 14, y + 6);
      ctx.lineTo(x - 8, y - 10);
      ctx.lineTo(x + 6, y - 12);
      ctx.lineTo(x + 14, y + 6);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'bush') {
      ctx.fillStyle = '#3f6b34';
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.arc(x - 14, y + 6, 13, 0, Math.PI * 2);
      ctx.arc(x + 14, y + 6, 13, 0, Math.PI * 2);
      ctx.fill();
      if (!depleted) {
        ctx.fillStyle = PALETTE.berry;
        for (let i = 0; i < 6; i += 1) {
          ctx.beginPath();
          ctx.arc(x - 12 + i * 5, y - 6 + ((i * 7) % 12), 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (node.kind === 'herb') {
      ctx.strokeStyle = PALETTE.herb;
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(x + i * 8, y + 8);
        ctx.quadraticCurveTo(x + i * 8 + 4, y - 6, x + i * 8 + 8, y - 14);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8f0d8';
      ctx.beginPath();
      ctx.arc(x, y - 12, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'fishspot') {
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      const pulse = (state.clock * 1.2 + x) % 1;
      ctx.beginPath();
      ctx.arc(x, y, 8 + pulse * 22, 0, Math.PI * 2);
      ctx.globalAlpha = (1 - pulse) * 0.7;
      ctx.stroke();
      ctx.globalAlpha = depleted ? 0.45 : 1;
      ctx.fillStyle = '#d8e8f0';
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 4, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawLighthouse(state, cam) {
    const x = state.lighthouse.x - cam.x;
    const y = state.lighthouse.y - cam.y;
    ctx.fillStyle = '#e8ddc4';
    ctx.fillRect(x - 22, y - 120, 44, 120);
    ctx.fillStyle = '#b8452e';
    ctx.fillRect(x - 22, y - 96, 44, 14);
    ctx.fillRect(x - 22, y - 58, 44, 14);
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(x - 16, y - 142, 32, 24);
    const lit = state.day > 7;
    ctx.fillStyle = lit || !isDay(state) ? PALETTE.fireCore : '#5a5a66';
    ctx.beginPath();
    ctx.arc(x, y - 130, 9, 0, Math.PI * 2);
    ctx.fill();
    // The turning beam sweeps the dark; at night it is the island's compass.
    if (!isDay(state) || lit) {
      state.beamAngle += 0.008;
      const bx = x;
      const by = y - 130;
      const a = state.beamAngle;
      const grad = ctx.createLinearGradient(bx, by, bx + Math.cos(a) * 420, by + Math.sin(a) * 420);
      grad.addColorStop(0, 'rgba(255, 220, 120, 0.30)');
      grad.addColorStop(1, 'rgba(255, 220, 120, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - 0.09) * 420, by + Math.sin(a - 0.09) * 420);
      ctx.lineTo(bx + Math.cos(a + 0.09) * 420, by + Math.sin(a + 0.09) * 420);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('GULLCRY LIGHTHOUSE', x, y + 22);
  }

  function drawHut(state, hut, cam) {
    const x = hut.x - cam.x;
    const y = hut.y - cam.y;
    ctx.fillStyle = '#6b4a2f';
    ctx.fillRect(x - 30, y - 22, 60, 44);
    ctx.fillStyle = '#4a3220';
    ctx.beginPath();
    ctx.moveTo(x - 36, y - 20);
    ctx.lineTo(x, y - 48);
    ctx.lineTo(x + 36, y - 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2e1f14';
    ctx.fillRect(x - 7, y - 2, 14, 24);
    ctx.fillStyle = '#ffd23c';
    ctx.fillRect(x + 12, y - 12, 10, 10);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(hut.name, x, y + 38);
  }

  function drawStructure(state, s, cam) {
    const x = s.x - cam.x;
    const y = s.y - cam.y;
    if (x < -90 || x > VIEW.width + 90 || y < -90 || y > VIEW.height + 90) return;
    if (s.kind === 'campfire') {
      ctx.fillStyle = PALETTE.rockDark;
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 18, y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      const flick = 1 + Math.sin(state.clock * 9 + s.x) * 0.15;
      ctx.fillStyle = PALETTE.fire;
      ctx.beginPath();
      ctx.moveTo(x - 10, y + 6);
      ctx.quadraticCurveTo(x - 12, y - 18 * flick, x, y - 26 * flick);
      ctx.quadraticCurveTo(x + 12, y - 18 * flick, x + 10, y + 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 6);
      ctx.quadraticCurveTo(x - 6, y - 10 * flick, x, y - 15 * flick);
      ctx.quadraticCurveTo(x + 6, y - 10 * flick, x + 5, y + 6);
      ctx.closePath();
      ctx.fill();
    } else if (s.kind === 'wall') {
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 28, y - 14, 56, 10);
      ctx.fillStyle = '#7a5230';
      for (let i = 0; i < 5; i += 1) {
        ctx.fillRect(x - 26 + i * 11, y - 26, 8, 26);
        ctx.beginPath();
        ctx.arc(x - 22 + i * 11, y - 26, 4, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(217, 79, 61, ${Math.max(0, 1 - s.hp / 120)})`;
      ctx.fillRect(x - 28, y - 30, 56, 3);
    } else if (s.kind === 'snare') {
      ctx.strokeStyle = '#c2a878';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 16, y);
      ctx.lineTo(x + 16, y);
      ctx.moveTo(x, y - 16);
      ctx.lineTo(x, y + 16);
      ctx.stroke();
    } else if (s.kind === 'workbench') {
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - 24, y - 6, 48, 8);
      ctx.fillRect(x - 20, y + 2, 6, 14);
      ctx.fillRect(x + 14, y + 2, 6, 14);
      ctx.fillStyle = PALETTE.rock;
      ctx.fillRect(x - 8, y - 14, 16, 8);
    } else if (s.kind === 'torchpost') {
      ctx.fillStyle = '#5a3d24';
      ctx.fillRect(x - 3, y - 30, 6, 34);
      ctx.fillStyle = PALETTE.fire;
      ctx.beginPath();
      ctx.arc(x, y - 34, 7 + Math.sin(state.clock * 8) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.arc(x, y - 34, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (s.kind === 'shelter') {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath();
      ctx.moveTo(x - 34, y + 10);
      ctx.lineTo(x - 10, y - 30);
      ctx.lineTo(x + 30, y - 30);
      ctx.lineTo(x + 34, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5a3d24';
      ctx.beginPath();
      ctx.moveTo(x - 30, y + 10);
      ctx.lineTo(x - 8, y - 24);
      ctx.lineTo(x + 26, y - 24);
      ctx.lineTo(x + 30, y + 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawWolf(state, wolf, cam) {
    const x = wolf.x - cam.x;
    const y = wolf.y - cam.y;
    const bob = Math.sin(state.clock * 10 + wolf.x) * 2;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.rotate(wolf.angle || 0);
    ctx.translate(-x, -(y + bob));
    // (all wolf shapes below are drawn in world space, rotated toward the hunt)
    ctx.fillStyle = PALETTE.wolf;
    ctx.beginPath();
    ctx.ellipse(x, y + bob, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    // A pale outline so the wolf reads against dark grass, even at night.
    ctx.strokeStyle = 'rgba(242, 234, 216, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + 18, y - 6 + bob, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 12, y - 13 + bob);
    ctx.lineTo(x + 15, y - 21 + bob);
    ctx.lineTo(x + 19, y - 13 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 20, y + bob);
    ctx.quadraticCurveTo(x - 34, y - 6 + bob, x - 30, y - 14 + bob);
    ctx.quadraticCurveTo(x - 24, y - 4 + bob, x - 20, y + 2 + bob);
    ctx.fill();
    ctx.fillStyle = PALETTE.wolfEye;
    ctx.beginPath();
    ctx.arc(x + 21, y - 8 + bob, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff2c8';
    ctx.beginPath();
    ctx.arc(x + 22, y - 9 + bob, 1.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore(); // body rotated; the bar and the growl stay upright
    if (wolf.hp < WOLF_HP(state)) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(x - 18, y - 30, 36, 4);
      ctx.fillStyle = PALETTE.hp;
      ctx.fillRect(x - 18, y - 30, 36 * (wolf.hp / 100), 4);
    }
    if (wolf.growl > 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 13px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('GRRR', x, y - 36);
    }
  }

  function WOLF_HP() {
    return 100;
  }

  function drawPlayer(state, cam) {
    const p = state.player;
    const x = p.x - cam.x;
    const y = p.y - cam.y;
    // Torch glow is drawn in the lighting pass; the figure itself:
    const hurt = p.hurtCd > 0.55;
    ctx.save();
    if (hurt) ctx.globalAlpha = 0.55;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    // Cloak.
    ctx.fillStyle = PALETTE.cloak;
    ctx.beginPath();
    ctx.moveTo(x, y - 22);
    ctx.quadraticCurveTo(x + 15, y - 4, x + 13, y + 14);
    ctx.quadraticCurveTo(x, y + 18, x - 13, y + 14);
    ctx.quadraticCurveTo(x - 15, y - 4, x, y - 22);
    ctx.fill();
    // Hood and face.
    ctx.fillStyle = '#5a3620';
    ctx.beginPath();
    ctx.arc(x, y - 16, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8c898';
    ctx.beginPath();
    ctx.arc(x + Math.cos(p.dir) * 4, y - 15, 5.5, 0, Math.PI * 2);
    ctx.fill();
    // Axe in hand.
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 2);
    ctx.lineTo(x + 20, y - 10);
    ctx.stroke();
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.arc(x + 21, y - 11, 6, 0, Math.PI * 2);
    ctx.fill();
    // Swing arc.
    if (p.swing > 0) {
      const progress = 1 - p.swing / 0.32;
      const a0 = p.dir - 1.1 + progress * 2.2;
      ctx.strokeStyle = 'rgba(255, 210, 60, 0.9)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y - 4, 46, a0 - 0.5, a0 + 0.5);
      ctx.stroke();
    }
    ctx.restore();
    // Gather progress ring.
    if (state.gather) {
      const g = state.gather;
      ctx.strokeStyle = 'rgba(0,0,0,0.5)';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(x, y - 34, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.arc(x, y - 34, 12, -Math.PI / 2, -Math.PI / 2 + (g.t / g.time) * Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawParticles(state, cam) {
    for (const pt of state.particles) {
      const a = Math.max(0, pt.life / pt.max);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x - cam.x, pt.y - cam.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawLighting(state, cam) {
    const day = daylight(state);
    const darkness = Math.max(0, 0.62 * (1 - day / 1));
    if (darkness <= 0.02 && isDay(state)) return;
    lightCtx.clearRect(0, 0, VIEW.width, VIEW.height);
    lightCtx.fillStyle = `rgba(10, 18, 38, ${Math.min(0.66, darkness + 0.06)})`;
    lightCtx.fillRect(0, 0, VIEW.width, VIEW.height);
    lightCtx.globalCompositeOperation = 'destination-out';
    const holes = [];
    const p = state.player;
    holes.push({ x: p.x - cam.x, y: p.y - cam.y, r: p.torch > 0 ? 210 : 150 });
    for (const s of state.structures) {
      if (s.kind === 'campfire' && s.lit) holes.push({ x: s.x - cam.x, y: s.y - cam.y, r: 210 });
      if (s.kind === 'torchpost') holes.push({ x: s.x - cam.x, y: s.y - cam.y, r: 150 });
    }
    holes.push({ x: state.lighthouse.x - cam.x, y: state.lighthouse.y - 130 - cam.y, r: 120 });
    for (const h of holes) {
      const grad = lightCtx.createRadialGradient(h.x, h.y, 10, h.x, h.y, h.r);
      grad.addColorStop(0, 'rgba(0,0,0,0.95)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = grad;
      lightCtx.beginPath();
      lightCtx.arc(h.x, h.y, h.r, 0, Math.PI * 2);
      lightCtx.fill();
    }
    lightCtx.globalCompositeOperation = 'source-over';
    ctx.drawImage(lightCanvas, 0, 0);
    // Warm tint around fires after dark.
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const s of state.structures) {
      if ((s.kind === 'campfire' && s.lit) || s.kind === 'torchpost') {
        const x = s.x - cam.x;
        const y = s.y - cam.y;
        const grad = ctx.createRadialGradient(x, y, 4, x, y, 90);
        grad.addColorStop(0, 'rgba(255, 150, 60, 0.16)');
        grad.addColorStop(1, 'rgba(255, 150, 60, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, 90, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function draw(state, screen, best) {
    fitCanvas();
    const cam = cameraFor(state);
    const day = daylight(state);
    // Sky tint over everything: gold at dusk, blue at night.
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    drawGround(state, cam);
    for (const hut of state.huts) drawHut(state, hut, cam);
    drawLighthouse(state, cam);
    // Sort drawables by y so nearer things overlap farther ones.
    const drawables = [];
    for (const node of state.nodes) drawables.push({ y: node.y, fn: () => drawNode(state, node, cam) });
    for (const s of state.structures) drawables.push({ y: s.y, fn: () => drawStructure(state, s, cam) });
    for (const wolf of state.wolves) drawables.push({ y: wolf.y, fn: () => drawWolf(state, wolf, cam) });
    drawables.push({ y: state.player.y, fn: () => drawPlayer(state, cam) });
    drawables.sort((a, b) => a.y - b.y);
    for (const d of drawables) d.fn();
    drawParticles(state, cam);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawLighting(state, cam);
    // Build ghost: the translucent campfire the build menu is about to place.
    if (state.buildGhost) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawStructure(state, { kind: 'campfire', x: state.buildGhost.x, y: state.buildGhost.y, lit: true }, cam);
      ctx.restore();
      ctx.strokeStyle = '#ffd23c';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(state.buildGhost.x - cam.x, state.buildGhost.y - cam.y, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Dusk/dawn colour wash.
    if (!isDay(state)) {
      ctx.fillStyle = `rgba(40, 60, 120, ${0.05 * (1 - day)})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
    drawHud(ctx, state, screen, best, VIEW);
  }

  return { draw, cameraFor };
}
