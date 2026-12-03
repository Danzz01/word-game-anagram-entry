// The transmutation rules: what makes a guess a legal brew, what it scores, and
// how to find the target (for the screenshot autopilot). No drawing, no browser.
import { MIN_WORD, SIDE_WORD_POINTS, scoreFor } from './config.js';
import { isWord, letterCounts } from './words.js';

/** The reasons a guess can be refused, in the order the checks run. */
export const REASON_SHORT = 'short';
export const REASON_BASE = 'base';
export const REASON_ANAGRAM = 'anagram';
export const REASON_WORD = 'word';
export const REASON_USED = 'used';

/**
 * How far `guess` is from `base` in letters: the number of letters to add and the
 * number to remove to turn one multiset into the other. A pure anagram is 0 and 0;
 * adding one letter is 1 and 0; removing one is 0 and 1; changing one letter is
 * 1 and 1. Anything more is not a transmutation.
 */
export function letterDistance(guess, base) {
  const from = letterCounts(base);
  const to = letterCounts(guess);
  let add = 0;
  let remove = 0;
  for (const [letter, count] of to) {
    if (count > (from.get(letter) ?? 0)) add += count - (from.get(letter) ?? 0);
  }
  for (const [letter, count] of from) {
    if (count > (to.get(letter) ?? 0)) remove += count - (to.get(letter) ?? 0);
  }
  return { add, remove };
}

/** Is `guess` an anagram of `base`, or one letter added, removed or changed? */
export function isAnagramOf(guess, base) {
  const { add, remove } = letterDistance(guess, base);
  return add <= 1 && remove <= 1;
}

/**
 * Is `word` a legal guess for this level? Returns { ok: true, target: boolean }
 * or { ok: false, reason }. The target always passes; any other word must be an
 * anagram of the base (plus or minus one letter), a word this game knows, and not
 * one the player already tried. The base itself is never a guess.
 */
export function validate(word, base, target, tried) {
  const upper = word.toUpperCase();
  if (upper.length < MIN_WORD) return { ok: false, reason: REASON_SHORT };
  if (upper === base) return { ok: false, reason: REASON_BASE };
  if (upper === target) return { ok: true, target: true, word: upper };
  if (!isAnagramOf(upper, base)) return { ok: false, reason: REASON_ANAGRAM };
  if (!isWord(upper)) return { ok: false, reason: REASON_WORD };
  if (tried.has(upper)) return { ok: false, reason: REASON_USED };
  return { ok: true, target: false, word: upper };
}

/** The feedback line for a refusal reason, naming the rule that failed. */
export function reasonText(reason, base) {
  if (reason === REASON_SHORT) return `Too short — at least ${MIN_WORD} letters.`;
  if (reason === REASON_BASE) return `That's the base — transmute it!`;
  if (reason === REASON_ANAGRAM) return `Not an anagram of ${base} (±1 letter).`;
  if (reason === REASON_WORD) return `Not a word I know.`;
  if (reason === REASON_USED) return 'Already tried — pick another.';
  return '';
}

/** Points for transmuting the target, with the streak and the seconds left. */
export function pointsFor(length, streak, secondsLeft) {
  return scoreFor(length, streak, secondsLeft);
}

/** Points for a real word that is not the recipe. */
export function sidePoints() {
  return SIDE_WORD_POINTS;
}
