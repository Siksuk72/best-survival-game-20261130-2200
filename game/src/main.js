// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, game over and win.
//
// ?seed=N fixes the island. ?shot=cover|night|build|danger (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady.

import { BEST_KEY, BUILDS, RECIPES, STEP } from './config.js';
import { createWorld } from './world.js';
import { createInventory } from './inventory.js';
import {
  ACTION_BUILD_MENU, ACTION_CONFIRM, ACTION_CRAFT_MENU, ACTION_GATHER,
  ACTION_JOURNAL, ACTION_PAUSE, ACTION_SWING, createInput,
} from './input.js';
import { cameraFor, createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stepWorld } from './step.js';
import { startGather, cancelGather } from './gather.js';
import { craftRecipe, placeBuild } from './craft.js';
import { useConsumable } from './hunger.js';
import { startSwing } from './player.js';
import { unlockFeat } from './feats.js';
import { stageShot } from './shots.js';
import { unlockAudio, sfx } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function freshState() {
  const state = createWorld(seed);
  state.inv = createInventory();
  return state;
}

let state = freshState();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best run then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, seed);
  state = staged.state;
  let painted = 0;
  function paint() {
    renderer.draw(state, staged.screen, staged.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    state = freshState();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Survive seven nights at Gullcry Lighthouse.');
  }

  function endGame(won) {
    screen = won ? SCREEN_WIN : SCREEN_OVER;
    const nights = state.day - 1;
    if (nights > best) {
      best = nights;
      saveBest(best);
    }
    if (won) sfx.win();
    else sfx.lose();
    announce(won ? 'You relit the lighthouse. You survived.' : `Game over. You survived ${nights} nights.`);
  }

  function closeMenus() {
    state.buildMenu = false;
    state.craftMenu = false;
    state.journal = false;
    state.buildGhost = null;
  }

  function handleMenuKeys(keys) {
    if (state.buildMenu) {
      for (const b of BUILDS) {
        if (keys.has(`Digit${b.key}`)) {
          const line = placeBuild(state, b.id);
          if (line) state.log.push(line);
          if (state.structures.some((s) => s.kind === b.id)) {
            if (b.id === 'campfire') unlockFeat(state, 'fire');
            if (b.id === 'wall') unlockFeat(state, 'wall');
            if (b.id === 'snare') unlockFeat(state, 'snare');
            sfx.build();
          }
          closeMenus();
        }
      }
      return true;
    }
    if (state.craftMenu) {
      for (const r of RECIPES) {
        if (keys.has(`Digit${r.key}`)) {
          const line = craftRecipe(state, r.id);
          if (line) state.log.push(line);
          if (r.id === 'cooked') unlockFeat(state, 'cook');
          if (r.id === 'bandage') unlockFeat(state, 'bandage');
          if (r.id === 'torch') unlockFeat(state, 'torch');
          if (r.id === 'axe') unlockFeat(state, 'axe');
          if (r.id === 'ember') unlockFeat(state, 'torch');
          sfx.cook();
          closeMenus();
        }
      }
      return true;
    }
    if (state.journal) return true;
    return false;
  }

  function handleActions() {
    const actions = input.takeActions();
    const keys = input.takeKeys();
    if (actions || keys.size > 0) unlockAudio();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER || screen === SCREEN_WIN) {
      if (actions & ACTION_CONFIRM) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_BUILD_MENU) {
      state.buildMenu = !state.buildMenu;
      if (state.buildMenu) {
        state.craftMenu = false;
        state.journal = false;
        cancelGather(state);
      }
      return;
    }
    if (actions & ACTION_CRAFT_MENU) {
      state.craftMenu = !state.craftMenu;
      if (state.craftMenu) {
        state.buildMenu = false;
        state.journal = false;
        cancelGather(state);
      }
      return;
    }
    if (actions & ACTION_JOURNAL) {
      state.journal = !state.journal;
      if (state.journal) {
        state.buildMenu = false;
        state.craftMenu = false;
        cancelGather(state);
      }
      return;
    }
    if (handleMenuKeys(keys)) return;
    if (actions & ACTION_GATHER) {
      const line = startGather(state);
      if (line) state.log.push(line);
      return;
    }
    if (keys.has('Digit1') || keys.has('Digit2') || keys.has('Digit3')) {
      const key = keys.has('Digit1') ? '1' : keys.has('Digit2') ? '2' : '3';
      const line = useConsumable(state, key);
      if (line) state.log.push(line);
      return;
    }
    if (actions & ACTION_SWING) {
      // Aim the swing at the pointer when the click came from the mouse.
      const pointer = input.pointer();
      if (pointer) {
        const rect = canvas.getBoundingClientRect();
        const sx = ((pointer.x - rect.left) / rect.width) * 1280;
        const sy = ((pointer.y - rect.top) / rect.height) * 720;
        const cam = cameraFor(state);
        state.player.dir = Math.atan2(sy + cam.y - state.player.y, sx + cam.x - state.player.x);
      }
      if (startSwing(state)) sfx.swing();
    }
  }

  function step() {
    if (screen !== SCREEN_PLAY) return;
    const vec = input.vector();
    const swing = state.player.swing > 0;
    const events = stepWorld(state, vec, swing);
    if (events.won) endGame(true);
    else if (events.dead) endGame(false);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting wolves hunt unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Emberfall. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
