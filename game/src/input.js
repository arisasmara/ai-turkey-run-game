// Gobble Run — keyboard and pointer input. Held keys steer, one-shot
// presses fire actions, and the same object answers both the live game and
// the menu buttons drawn on the canvas.

export const ACTION = {
  jump: 1,
  start: 2,
  pause: 4,
  restart: 8,
  mute: 16,
};

const KEYMAP = {
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
  ArrowDown: 'slide',
  KeyS: 'slide',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Enter: 'start',
  KeyP: 'pause',
  KeyR: 'restart',
  KeyM: 'mute',
};

export function createInput() {
  return {
    held: { left: false, right: false, slide: false },
    pressed: 0,
    pointer: { x: 0, y: 0, down: false, clicked: false },
  };
}

/** Snapshot the current held state into the shape stepWorld wants. */
export function readGameInput(input) {
  const jump = (input.pressed & ACTION.jump) !== 0;
  input.pressed &= ~ACTION.jump;
  return {
    left: input.held.left,
    right: input.held.right,
    jump,
    slide: input.held.slide,
  };
}

/** Take and clear one-shot presses, as a bitmask of ACTION flags. */
export function takePressed(input) {
  const flags = input.pressed;
  input.pressed = 0;
  return flags;
}

/** Wire a canvas element and the window to an input object. */
export function bindInput(input, canvas) {
  const down = (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (event.code === 'Space' || event.code.startsWith('Arrow')) event.preventDefault();
    if (action === 'jump') input.pressed |= ACTION.jump;
    else if (action === 'start') input.pressed |= ACTION.start;
    else if (action === 'pause') input.pressed |= ACTION.pause;
    else if (action === 'restart') input.pressed |= ACTION.restart;
    else if (action === 'mute') input.pressed |= ACTION.mute;
    else if (action === 'left') input.held.left = true;
    else if (action === 'right') input.held.right = true;
    else if (action === 'slide') input.held.slide = true;
  };
  const up = (event) => {
    const action = KEYMAP[event.code];
    if (!action) return;
    if (action === 'left') input.held.left = false;
    else if (action === 'right') input.held.right = false;
    else if (action === 'slide') input.held.slide = false;
  };
  const pointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.pointer.x = ((event.clientX - rect.left) / rect.width) * 1280;
    input.pointer.y = ((event.clientY - rect.top) / rect.height) * 720;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  // Losing the window must not leave a key stuck down: the turkey would
  // keep sliding into a fence while the player is elsewhere.
  window.addEventListener('blur', () => {
    input.held.left = false;
    input.held.right = false;
    input.held.slide = false;
  });
  canvas.addEventListener('pointermove', pointer);
  canvas.addEventListener('pointerdown', (event) => {
    pointer(event);
    input.pointer.down = true;
    input.pointer.clicked = true;
    input.pressed |= ACTION.jump;
  });
  canvas.addEventListener('pointerup', () => {
    input.pointer.down = false;
  });
  canvas.addEventListener('pointerleave', () => {
    input.pointer.down = false;
  });
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

/** True when the pointer clicked inside a rectangle this frame. */
export function clickedIn(input, rect) {
  if (!input.pointer.clicked) return false;
  const { x, y } = input.pointer;
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Clear the click flag at the end of a frame so one click fires once. */
export function endFrameInput(input) {
  input.pointer.clicked = false;
}
