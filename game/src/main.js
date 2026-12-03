// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between four screens: title, play, paused and game over.
//
// ?seed=N fixes the random pattern. ?shot=howto|brew|wrong|stone (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_OVER, EVENT_WIN } from './world.js';
import { ACTION_CONFIRM, ACTION_HINT, ACTION_PAUSE, ACTION_SHUFFLE, ACTION_SUBMIT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
// Test hook: the live play-test reads the level, score and feedback through this.
window.__game = world.state;
// Test hook: the live play-test reads the current recipe through this.
window.__target = () => world.target();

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
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  // A click on a base tile appends its letter to the guess.
  function tileAt(fieldX, fieldY) {
    const base = world.base();
    const used = world.tileUsed();
    for (let slot = 0; slot < base.length; slot += 1) {
      if (used[slot]) continue;
      const rect = renderer.tileRect(world, slot);
      if (fieldX >= rect.x && fieldX < rect.x + rect.w && fieldY >= rect.y && fieldY < rect.y + rect.h) {
        return base[world.state.tileOrder[slot]];
      }
    }
    return null;
  }
  const input = createInput(canvas, renderer.toField, tileAt);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and the feedback.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    input.clearTyped();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. Level 1, transmute ${world.base()} into ${world.target().length} letters.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(world.state.won
      ? `Philosopher's Stone! Final score ${world.state.score}. Best ${best}.`
      : `Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function submitTyped() {
    world.state.input = input.typed();
    const events = world.submitWord();
    input.clearTyped();
    if (events & (EVENT_OVER | EVENT_WIN)) endGame();
    else announce(world.state.feedback);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
      return;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_HINT) {
      world.useHint();
      announce(world.state.feedback);
    }
    if (actions & ACTION_SHUFFLE) {
      world.useShuffle();
      announce(world.state.feedback);
    }
    if (actions & ACTION_SUBMIT) submitTyped();
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    // The typed buffer is the world's input while playing.
    world.state.input = input.typed();
    const events = world.step(STEP);
    if (events & EVENT_OVER) endGame();
    else if (events) announce(world.state.feedback);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the timer run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Anagram Alchemy. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
