// The screenshot scenes behind ?shot=howto|brew|wrong|stone. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot (the world's own
// target word, a wrong word that is no anagram, a hint), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { WORDS } from './words.js';
import { isAnagramOf } from './chain.js';
import { EVENT_CORRECT, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Seconds of timer the autopilot lets run, so the bar reads partly used. */
const IDLE_SECONDS = 6;
/** Levels the brew scene plays before stopping. */
const BREW_LEVELS = 2;
/** Levels the wrong scene plays correctly before the bad word. */
const WRONG_LEVELS = 1;

function idle(world, seconds) {
  for (let index = 0; index < seconds / STEP; index += 1) world.step(STEP);
}

/** One correct transmutation: type the target and submit it. */
function playTarget(world) {
  const state = world.state;
  state.input = world.autopilotTarget();
  return world.submitWord();
}

/** Play `levels` correct transmutations (or until the game ends). */
function playLevels(world, levels) {
  let events = 0;
  for (let index = 0; index < levels && !world.state.over; index += 1) {
    events = playTarget(world);
    if (!(events & EVENT_CORRECT)) break;
  }
  return events;
}

/** A word from the list that is no anagram of the current base, for the wrong scene. */
function wrongWord(world) {
  for (const word of WORDS) {
    if (!isAnagramOf(word, world.base())) return word;
  }
  return 'ZEBRA';
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Any unknown name is the how-to-play title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'brew') {
    idle(world, IDLE_SECONDS);
    playLevels(world, BREW_LEVELS);
    idle(world, IDLE_SECONDS);
    // A half-typed guess for the next recipe, so the cauldron is not empty.
    world.state.input = world.autopilotTarget().slice(0, 3);
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'wrong') {
    playLevels(world, WRONG_LEVELS);
    const state = world.state;
    state.input = wrongWord(world);
    world.submitWord();
    world.useHint();
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'stone') {
    while (!world.state.over) {
      const events = playTarget(world);
      if (events & EVENT_WIN) break;
      if (events === 0) break;
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
