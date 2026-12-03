// The game's rules and state, with no drawing and no browser in it: the ten levels
// of the chain, the transmutations, score, streak, lives and the per-level timer.
// step() advances one fixed step and returns what happened as bit flags, so the
// caller can react without the world knowing about screens or sound.
import { HINT_COST, LEVELS, LIVES, TIMER_SECONDS, WIN_BONUS } from './config.js';
import { pointsFor, reasonText, sidePoints, validate } from './chain.js';

export const EVENT_CORRECT = 1;
export const EVENT_WRONG = 2;
export const EVENT_TIMEOUT = 4;
export const EVENT_OVER = 8;
export const EVENT_WIN = 16;
export const EVENT_HINT = 32;
export const EVENT_SHUFFLE = 64;
export const EVENT_SIDE = 128;

export function createWorld(random) {
  const state = {
    level: 1,
    chain: [],
    tried: new Set(),
    score: 0,
    streak: 0,
    maxStreak: 0,
    lives: LIVES,
    timer: TIMER_SECONDS,
    input: '',
    feedback: '',
    feedbackGood: true,
    revealed: 1,
    tileOrder: [],
    won: false,
    over: false,
  };

  /** The current level's data. After the win the level is one past the last, so
   *  clamp to the last level: the win screen still draws the lab behind its panel. */
  function levelData() {
    return LEVELS[Math.min(state.level, LEVELS.length) - 1];
  }

  function base() {
    return levelData().base;
  }

  function target() {
    return levelData().target;
  }

  function clue() {
    return levelData().clue;
  }

  /** The base's letters in display order (shuffled). */
  function shuffleTiles() {
    const order = base().split('').map((_, index) => index);
    for (let index = order.length - 1; index > 0; index -= 1) {
      const other = Math.floor(random() * (index + 1));
      [order[index], order[other]] = [order[other], order[index]];
    }
    state.tileOrder = order;
  }

  function reset() {
    state.level = 1;
    state.chain = [];
    state.tried = new Set();
    state.score = 0;
    state.streak = 0;
    state.maxStreak = 0;
    state.lives = LIVES;
    state.timer = TIMER_SECONDS;
    state.input = '';
    state.feedback = `Level 1 — transmute ${LEVELS[0].base} into ${LEVELS[0].target.length} letters.`;
    state.feedbackGood = true;
    state.revealed = 1;
    state.won = false;
    state.over = false;
    shuffleTiles();
  }

  /** The target with its revealed letters shown and the rest as blanks. */
  function targetMask() {
    const word = target();
    return word.split('').map((letter, index) => (index < state.revealed ? letter : '·')).join(' ');
  }

  /** Which base tiles the current guess has used, in display order. A tile is used
   *  when the guess holds its letter more times than the earlier tiles already took. */
  function tileUsed() {
    const used = state.tileOrder.map(() => false);
    const taken = new Map();
    for (const letter of state.input.toUpperCase()) {
      for (let slot = 0; slot < state.tileOrder.length; slot += 1) {
        if (used[slot]) continue;
        const tileLetter = base()[state.tileOrder[slot]];
        if (tileLetter !== letter) continue;
        const count = taken.get(letter) ?? 0;
        const inBase = base().split('').filter((c) => c === letter).length;
        if (count >= inBase) continue;
        used[slot] = true;
        taken.set(letter, count + 1);
        break;
      }
    }
    return used;
  }

  /** Move to the next level after a transmutation, or win the game. */
  function advance() {
    state.level += 1;
    state.timer = TIMER_SECONDS;
    state.input = '';
    state.tried = new Set();
    state.revealed = 1;
    if (state.level > LEVELS.length) {
      state.won = true;
      state.over = true;
      state.score += WIN_BONUS;
      state.feedback = `PHILOSOPHER'S STONE! +${WIN_BONUS} bonus.`;
      state.feedbackGood = true;
      return;
    }
    shuffleTiles();
    state.feedback = `Level ${state.level} — transmute ${base()} into ${target().length} letters.`;
    state.feedbackGood = true;
  }

  /** Submit the typed word. Returns events. */
  function submitWord() {
    if (state.over) return 0;
    const result = validate(state.input, base(), target(), state.tried);
    if (!result.ok) {
      state.streak = 0;
      state.feedback = reasonText(result.reason, base());
      state.feedbackGood = false;
      state.input = '';
      return EVENT_WRONG;
    }
    if (result.target) {
      const points = pointsFor(result.word.length, state.streak, state.timer);
      state.score += points;
      state.streak += 1;
      state.maxStreak = Math.max(state.maxStreak, state.streak);
      state.chain.push({ from: base(), to: result.word, level: state.level });
      const gained = points;
      const brewed = result.word;
      advance();
      if (state.won) {
        state.feedback = `PHILOSOPHER'S STONE! ${brewed} +${gained}, bonus +${WIN_BONUS}.`;
        return EVENT_CORRECT | EVENT_WIN;
      }
      state.feedback = `TRANSMUTED! ${brewed} +${gained}. Next: ${base()} → ${target().length} letters.`;
      return EVENT_CORRECT;
    }
    state.score += sidePoints();
    state.tried.add(result.word);
    state.input = '';
    state.feedback = `A real word (+${sidePoints()}) — but not the recipe.`;
    state.feedbackGood = true;
    return EVENT_SIDE;
  }

  /** Reveal the next hidden letter of the target. Costs points. */
  function useHint() {
    if (state.over) return 0;
    if (state.revealed >= target().length) {
      state.feedback = 'The whole recipe is already revealed.';
      state.feedbackGood = true;
      return 0;
    }
    state.revealed += 1;
    state.score = Math.max(0, state.score - HINT_COST);
    state.feedback = `Hint: ${targetMask()} (−${HINT_COST} pts).`;
    state.feedbackGood = true;
    return EVENT_HINT;
  }

  /** Re-shuffle the base tiles (the guess stays, the tiles re-lay out). */
  function useShuffle() {
    if (state.over) return 0;
    shuffleTiles();
    state.feedback = 'Tiles shuffled — look at the letters fresh.';
    state.feedbackGood = true;
    return EVENT_SHUFFLE;
  }

  /** One fixed step: the per-level timer. A timeout costs a life and restarts the
   *  timer on the SAME level (a timeout never advances — idling cannot win). The
   *  epsilon keeps the timeout firing on the step the timer reaches zero: adding
   *  1/60 s sixty times a second leaves a hair of floating-point dust behind. */
  function step(dt) {
    if (state.over) return 0;
    state.timer -= dt;
    if (state.timer > 1e-6) return 0;
    state.lives -= 1;
    state.streak = 0;
    state.feedbackGood = false;
    state.input = '';
    if (state.lives <= 0) {
      state.over = true;
      state.feedback = 'Out of time — and out of lives.';
      return EVENT_TIMEOUT | EVENT_OVER;
    }
    state.timer = TIMER_SECONDS;
    state.feedback = 'Out of time! −1 life. The recipe stays — try again.';
    return EVENT_TIMEOUT;
  }

  /** The autopilot's helper: the target word of the current level. */
  function autopilotTarget() {
    return target();
  }

  reset();
  return {
    state, reset, step, submitWord, useHint, useShuffle, autopilotTarget,
    base, target, clue, levelData, targetMask, tileUsed,
  };
}
