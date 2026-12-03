// Keyboard and pointer input. Letters accumulate in a typed buffer the loop reads;
// one-shot presses (start/restart, pause, hint, shuffle, submit) are queued as bit
// flags and taken once by the loop, so a press between two frames is never lost or
// counted twice. Clicks hit-test the HINT / SHUFFLE / TRANSMUTE buttons and the base
// tiles (a tile click appends its letter); a click anywhere else is a confirm (start
// on the title screen, play again on the end screen).
//
// The action keys are digits and Escape on purpose: H, S and P are letters a word can
// contain, so they type instead of acting. Hint is "1", shuffle is "2", pause is Escape.

import { BUTTONS } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_HINT = 4;
export const ACTION_SHUFFLE = 8;
export const ACTION_SUBMIT = 16;

const PAUSE = new Set(['Escape']);
const CONFIRM = new Set(['Space']);
const HINT = new Set(['Digit1', 'Numpad1']);
const SHUFFLE = new Set(['Digit2', 'Numpad2']);
/** Longest word the buffer keeps; longer typing is ignored. */
const MAX_TYPED = 20;

function inRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

export function createInput(target, toField, tileAt) {
  let actions = 0;
  let typed = '';

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Enter') {
      if (!event.repeat) actions |= ACTION_SUBMIT;
      event.preventDefault();
      return;
    }
    if (event.code === 'Backspace') {
      typed = typed.slice(0, -1);
      event.preventDefault();
      return;
    }
    if (event.code.startsWith('Key') && event.code.length === 4) {
      const letter = event.code[3];
      if (!event.repeat && typed.length < MAX_TYPED) typed += letter;
      event.preventDefault();
      return;
    }
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
    } else if (HINT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_HINT;
      event.preventDefault();
    } else if (SHUFFLE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SHUFFLE;
      event.preventDefault();
    }
  });
  // A key released while the tab is hidden never sends keyup: nothing held here to clear.
  window.addEventListener('blur', () => {
    typed = '';
  });
  target.addEventListener('pointerdown', (event) => {
    const field = toField ? toField(event.clientX, event.clientY) : null;
    if (field !== null) {
      if (inRect(field.x, field.y, BUTTONS.hint)) actions |= ACTION_HINT;
      else if (inRect(field.x, field.y, BUTTONS.shuffle)) actions |= ACTION_SHUFFLE;
      else if (inRect(field.x, field.y, BUTTONS.submit)) actions |= ACTION_SUBMIT;
      else if (tileAt) {
        const letter = tileAt(field.x, field.y);
        if (letter !== null && typed.length < MAX_TYPED) typed += letter;
        else if (letter === null) actions |= ACTION_CONFIRM;
      } else {
        actions |= ACTION_CONFIRM;
      }
    } else {
      actions |= ACTION_CONFIRM;
    }
  });

  return {
    /** The letters typed since the last clear, uppercase. */
    typed() {
      return typed;
    },
    /** Clear the typed buffer (after a submit or a wrong word). */
    clearTyped() {
      typed = '';
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
