// The HUD: every number the player needs, drawn in the same inked-watercolour voice
// as the world — health, hunger and warmth bars, the day clock, the nine-slot bag,
// gather prompts, build/craft/journal panels, feat toasts, and the title, pause,
// game-over and win screens. Also owns feat unlocks (a toast + a chime + the log).

import { BUILDS, CONSUMABLES, FEATS, FONT, FONT_UI, NEIGHBOURS, NIGHTS_TO_WIN, PALETTE, RECIPES } from './config.js';
import { clockLabel, isDay } from './daynight.js';
import { costText } from './craft.js';
import { ITEMS, ITEM_LABEL } from './inventory.js';
import { nearestNode, nodeLabel } from './world.js';
import { GATHER_RANGE } from './config.js';

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4);
  ctx.strokeStyle = 'rgba(242,234,216,0.7)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 12px ${FONT_UI}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(value)), x + w - 6, y + h / 2 + 4);
}

function itemGlyph(ctx, item, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'wood') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-2, -8, 4, 16);
    ctx.fillStyle = '#5d7a44';
    ctx.beginPath();
    ctx.arc(0, -9, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'stone') {
    ctx.fillStyle = PALETTE.rock;
    ctx.beginPath();
    ctx.moveTo(-7, 5);
    ctx.lineTo(-4, -6);
    ctx.lineTo(5, -6);
    ctx.lineTo(7, 5);
    ctx.closePath();
    ctx.fill();
  } else if (item === 'berry') {
    ctx.fillStyle = PALETTE.berry;
    ctx.beginPath();
    ctx.arc(-3, -2, 4, 0, Math.PI * 2);
    ctx.arc(4, 1, 4, 0, Math.PI * 2);
    ctx.arc(0, -6, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (item === 'fish') {
    ctx.fillStyle = '#7fb8d4';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(13, -4);
    ctx.lineTo(13, 4);
    ctx.closePath();
    ctx.fill();
  } else if (item === 'ember') {
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.quadraticCurveTo(6, 0, 0, 7);
    ctx.quadraticCurveTo(-6, 0, 0, -8);
    ctx.fill();
  } else if (item === 'herb') {
    ctx.strokeStyle = PALETTE.herb;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, 6);
    ctx.lineTo(-4, -6);
    ctx.moveTo(0, 6);
    ctx.lineTo(1, -8);
    ctx.moveTo(4, 6);
    ctx.lineTo(5, -5);
    ctx.stroke();
  } else if (item === 'cooked') {
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-9, -1, 3, 2);
  } else if (item === 'bandage') {
    ctx.fillStyle = '#e8ddc4';
    ctx.fillRect(-8, -4, 16, 8);
    ctx.strokeStyle = '#b8452e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
  } else if (item === 'torch') {
    ctx.fillStyle = '#5a3d24';
    ctx.fillRect(-2, -2, 4, 10);
    ctx.fillStyle = PALETTE.fire;
    ctx.beginPath();
    ctx.arc(0, -6, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawVitals(ctx, state) {
  const p = state.player;
  panel(ctx, 16, 14, 300, 86);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(clockLabel(state), 28, 34);
  ctx.font = `12px ${FONT_UI}`;
  ctx.fillStyle = isDay(state) ? '#ffd23c' : '#9fc6d8';
  ctx.fillText(isDay(state) ? '☀ DAY — gather, build, cook' : '☾ NIGHT — wolves hunt. Stay near fire.', 28, 52);
  ctx.font = `12px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  const objective = state.day > NIGHTS_TO_WIN
    ? 'The lighthouse burns again.'
    : `Survive until dawn — night ${state.day} of ${NIGHTS_TO_WIN}`;
  ctx.fillText(objective, 28, 70);
  ctx.fillText(`Feats ${state.feats.length}/20 · Wolves driven off ${state.stats.wolvesSlain}`, 28, 88);
  bar(ctx, 330, 16, 220, 20, p.hp / 100, PALETTE.hp, 'HEALTH', p.hp);
  bar(ctx, 330, 42, 220, 20, p.hunger / 100, PALETTE.hunger, 'HUNGER', p.hunger);
  bar(ctx, 330, 68, 220, 20, p.warmth / 100, PALETTE.warmth, 'WARMTH', p.warmth);
  // Best run, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillText('EMBERFALL', 1264, 32);
  ctx.font = `12px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Gullcry Lighthouse · the Last Storm comes', 1264, 50);
}

function drawInventory(ctx, state) {
  const slotW = 62;
  const totalW = ITEMS.length * slotW + 10;
  const x0 = (1280 - totalW) / 2;
  const y0 = 720 - 62;
  panel(ctx, x0, y0, totalW, 52);
  ITEMS.forEach((item, i) => {
    const x = x0 + 8 + i * slotW;
    const count = state.inv[item] || 0;
    ctx.fillStyle = count > 0 ? 'rgba(242,234,216,0.10)' : 'rgba(0,0,0,0.25)';
    ctx.fillRect(x, y0 + 6, 56, 40);
    itemGlyph(ctx, item, x + 16, y0 + 24);
    ctx.fillStyle = count > 0 ? PALETTE.text : PALETTE.muted;
    ctx.font = `700 14px ${FONT_UI}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(count), x + 52, y0 + 30);
    ctx.font = `9px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(ITEM_LABEL[item].split(' ')[0].toUpperCase(), x + 28, y0 + 44);
  });
  // Consumable hotkeys.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `11px ${FONT_UI}`;
  ctx.fillText('1 eat berry · 2 eat roast fish · 3 bandage · E gather · B build · C craft · J neighbours', x0, y0 - 8);
}

function drawPrompt(ctx, state) {
  if (state.screen !== 'play') return;
  const node = state.gather ? state.gather.node : nearestNode(state, GATHER_RANGE);
  let text = null;
  if (state.gather) text = `${nodeLabel(state.gather.node.kind)}… ${Math.round((state.gather.t / state.gather.time) * 100)}%`;
  else if (node) text = `E — ${nodeLabel(node.kind)}`;
  else if (state.wolves.length > 0) text = 'SPACE / CLICK — swing your axe!';
  if (!text) return;
  ctx.font = `700 15px ${FONT_UI}`;
  const w = ctx.measureText(text).width + 28;
  panel(ctx, (1280 - w) / 2, 720 - 128, w, 34);
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText(text, 640, 720 - 105);
}

function drawToasts(ctx, state) {
  let y = 112;
  for (const toast of state.toasts) {
    ctx.globalAlpha = Math.min(1, toast.life);
    ctx.font = `700 15px ${FONT}`;
    const w = ctx.measureText(toast.text).width + 30;
    panel(ctx, (1280 - w) / 2, y, w, 32);
    ctx.fillStyle = '#ffd23c';
    ctx.textAlign = 'center';
    ctx.fillText(toast.text, 640, y + 21);
    ctx.globalAlpha = 1;
    y += 40;
  }
}

function drawBuildMenu(ctx, state) {
  panel(ctx, 340, 150, 600, 380);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('BUILD — press a number, B to close', 364, 182);
  ctx.font = `13px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Built at your feet, facing where you stand.', 364, 204);
  BUILDS.forEach((b, i) => {
    const y = 228 + i * 52;
    const afford = Object.entries(b.cost).every(([item, n]) => (state.inv[item] || 0) >= n);
    ctx.fillStyle = afford ? 'rgba(242,234,216,0.08)' : 'rgba(0,0,0,0.3)';
    ctx.fillRect(356, y - 18, 568, 44);
    ctx.fillStyle = afford ? PALETTE.text : PALETTE.muted;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(`${b.key}. ${b.name}`, 368, y + 2);
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText(b.desc, 368, y + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = afford ? '#ffd23c' : '#d94f3d';
    ctx.fillText(costText(b.cost), 912, y + 2);
    ctx.textAlign = 'left';
  });
}

function drawCraftMenu(ctx, state) {
  panel(ctx, 340, 150, 600, 380);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('CRAFT — press a number, C to close', 364, 182);
  ctx.font = `13px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Roast fish and stews need a lit campfire nearby.', 364, 204);
  RECIPES.forEach((r, i) => {
    const y = 228 + i * 52;
    const afford = Object.entries(r.cost).every(([item, n]) => (state.inv[item] || 0) >= n);
    ctx.fillStyle = afford ? 'rgba(242,234,216,0.08)' : 'rgba(0,0,0,0.3)';
    ctx.fillRect(356, y - 18, 568, 44);
    ctx.fillStyle = afford ? PALETTE.text : PALETTE.muted;
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(`${r.key}. ${r.name}`, 368, y + 2);
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText(r.desc, 368, y + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = afford ? '#ffd23c' : '#d94f3d';
    ctx.fillText(costText(r.cost), 912, y + 2);
    ctx.textAlign = 'left';
  });
}

function drawJournal(ctx, state) {
  panel(ctx, 240, 110, 800, 500);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('THE NEIGHBOURS OF GULLCRY — press J to close', 264, 146);
  NEIGHBOURS.forEach((n, i) => {
    const y = 178 + i * 68;
    ctx.fillStyle = '#ffd23c';
    ctx.font = `700 16px ${FONT}`;
    ctx.fillText(`${n.name} — ${n.role}`, 264, y);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `13px ${FONT_UI}`;
    ctx.fillText(n.story, 264, y + 20);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `italic 13px ${FONT}`;
    ctx.fillText(n.tip, 264, y + 40);
  });
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `13px ${FONT_UI}`;
  ctx.fillText(`Feats unlocked: ${state.feats.length} / 20 — ${state.feats.map((f) => FEATS.find((x) => x.id === f)?.name).filter(Boolean).join(', ') || 'none yet'}`, 264, 178 + 6 * 68 + 8);
}

function drawLog(ctx, state) {
  const lines = state.log.slice(-3);
  ctx.font = `13px ${FONT_UI}`;
  ctx.textAlign = 'left';
  lines.forEach((line, i) => {
    ctx.globalAlpha = 0.45 + 0.55 * ((i + 1) / lines.length);
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(line, 20, 606 - (lines.length - 1 - i) * 20);
  });
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(10, 16, 28, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = `700 64px ${FONT}`;
  ctx.fillText('EMBERFALL', 640, 190);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `italic 22px ${FONT}`;
  ctx.fillText('7 nights at Gullcry Lighthouse — 6 builds, 6 recipes, 6 neighbours, 20 feats', 640, 232);
  ctx.fillText('before the Last Storm', 640, 262);
  ctx.font = `15px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  const story = [
    'The lamp of Gullcry Lighthouse is dark, and the Last Storm is seven nights away.',
    'You are Wren, the keeper’s apprentice. Gather pine and shale, raise a fire,',
    'cook what you catch — and when the ash-wolves come at night, do not be cold,',
    'hungry, or far from flame. Survive all seven nights and relight the lamp.',
  ];
  story.forEach((line, i) => ctx.fillText(line, 640, 310 + i * 22));
  ctx.font = `700 18px ${FONT_UI}`;
  ctx.fillStyle = '#ffd23c';
  ctx.fillText('PRESS SPACE OR CLICK TO BEGIN', 640, 450);
  ctx.font = `14px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('WASD / arrows move · E gather · SPACE swing · B build · C craft · J neighbours · 1/2/3 eat & heal · P pause', 640, 490);
  if (best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Best run so far: survived ${best} night${best === 1 ? '' : 's'}`, 640, 520);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10, 16, 28, 0.6)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText('PAUSED', 640, 340);
  ctx.font = `16px ${FONT_UI}`;
  ctx.fillText('Press P or ESC to keep surviving.', 640, 380);
}

function drawOver(ctx, state) {
  ctx.fillStyle = 'rgba(20, 8, 8, 0.78)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = `700 52px ${FONT}`;
  ctx.fillText('THE COLD TOOK YOU', 640, 300);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `18px ${FONT}`;
  ctx.fillText(`You survived ${state.day - 1} night${state.day - 1 === 1 ? '' : 's'} at Gullcry — ${state.feats.length} of 20 feats.`, 640, 350);
  ctx.font = `15px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('The lighthouse stays dark. Press SPACE to try again.', 640, 390);
}

function drawWin(ctx, state) {
  ctx.fillStyle = 'rgba(10, 20, 14, 0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23c';
  ctx.font = `700 52px ${FONT}`;
  ctx.fillText('THE LIGHT RETURNS', 640, 290);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Seven nights survived. At dawn the lamp of Gullcry burns again,', 640, 340);
  ctx.fillText('and the ships out on the grey water turn toward home.', 640, 370);
  ctx.font = `16px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`Feats ${state.feats.length} / 20 · Wolves driven off ${state.stats.wolvesSlain} · Built ${state.stats.built} · Cooked ${state.stats.cooked}`, 640, 420);
  ctx.fillStyle = '#ffd23c';
  ctx.font = `700 17px ${FONT_UI}`;
  ctx.fillText('PRESS SPACE TO PLAY AGAIN', 640, 470);
}

/** Draw every HUD layer for the current screen. */
export function drawHud(ctx, state, screen, best, view) {
  if (screen === 'title') {
    drawTitle(ctx, state, best);
    return;
  }
  drawVitals(ctx, state);
  drawInventory(ctx, state);
  drawLog(ctx, state);
  drawPrompt(ctx, state);
  drawToasts(ctx, state);
  if (state.buildMenu) drawBuildMenu(ctx, state);
  if (state.craftMenu) drawCraftMenu(ctx, state);
  if (state.journal) drawJournal(ctx, state);
  if (screen === 'paused') drawPaused(ctx);
  if (screen === 'over') drawOver(ctx, state);
  if (screen === 'win') drawWin(ctx, state);
}
