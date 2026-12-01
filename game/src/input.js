// Keyboard and pointer input. Held keys steer the player in four directions;
// one-shot presses are queued as bit flags and taken once by the loop, so a press
// between two frames is never lost and never counted twice.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SWING = 4;
export const ACTION_GATHER = 8;
export const ACTION_BUILD_MENU = 16;
export const ACTION_CRAFT_MENU = 32;
export const ACTION_JOURNAL = 64;

const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let up = false;
  let down = false;
  let left = false;
  let right = false;
  let actions = 0;
  let lastPointer = null;
  const keysDown = new Set();

  window.addEventListener('keydown', (event) => {
    if (UP.has(event.code)) up = true;
    else if (DOWN.has(event.code)) down = true;
    else if (LEFT.has(event.code)) left = true;
    else if (RIGHT.has(event.code)) right = true;
    else if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_SWING;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyE') {
      if (!event.repeat) actions |= ACTION_GATHER;
    } else if (event.code === 'KeyB') {
      if (!event.repeat) actions |= ACTION_BUILD_MENU;
    } else if (event.code === 'KeyC') {
      if (!event.repeat) actions |= ACTION_CRAFT_MENU;
    } else if (event.code === 'KeyJ') {
      if (!event.repeat) actions |= ACTION_JOURNAL;
    } else return;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) event.preventDefault();
    if (!event.repeat) keysDown.add(event.code);
  });
  window.addEventListener('keyup', (event) => {
    if (UP.has(event.code)) up = false;
    else if (DOWN.has(event.code)) down = false;
    else if (LEFT.has(event.code)) left = false;
    else if (RIGHT.has(event.code)) right = false;
    keysDown.delete(event.code);
  });
  // A key released while the tab is hidden never sends keyup: let go of everything on blur.
  window.addEventListener('blur', () => {
    up = false;
    down = false;
    left = false;
    right = false;
  });
  target.addEventListener('pointerdown', (event) => {
    lastPointer = { x: event.clientX, y: event.clientY };
    actions |= ACTION_SWING;
  });

  return {
    /** Steering vector, each axis -1, 0 or 1, normalised by the caller. */
    vector() {
      return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Keys pressed since the last call (for menu digits and consumable hotkeys). */
    takeKeys() {
      const taken = new Set(keysDown);
      keysDown.clear();
      return taken;
    },
    /** Last pointer position in client pixels, or null. */
    pointer() {
      return lastPointer;
    },
  };
}
