// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/**
 * The transmutation chain: ten levels, each one turning a base word into a target
 * word. Every target is an anagram of its base, or an anagram with exactly one
 * letter added, removed or changed. The target of one level is the base of the next.
 */
export const LEVELS = [
  { base: 'EARTH', target: 'HEART', clue: 'the organ that pumps blood' },
  { base: 'HEART', target: 'HATER', clue: 'one who dislikes' },
  { base: 'HATER', target: 'RATER', clue: 'one who rates or judges' },
  { base: 'RATER', target: 'WATER', clue: 'you drink it' },
  { base: 'WATER', target: 'WASTER', clue: 'one who wastes' },
  { base: 'WASTER', target: 'SWEATER', clue: 'a warm knitted garment' },
  { base: 'SWEATER', target: 'WATERS', clue: 'seas and rivers' },
  { base: 'WATERS', target: 'RAWEST', clue: 'most uncooked' },
  { base: 'RAWEST', target: 'WASTE', clue: 'rubbish, or to squander' },
  { base: 'WASTE', target: 'SWEAT', clue: 'what you do when hot' },
];

/** Seconds the player gets to solve each level. */
export const TIMER_SECONDS = 30;
/** Lives; a timeout costs one. A wrong word costs no life, only the streak. */
export const LIVES = 3;
/** Points a hint costs. */
export const HINT_COST = 25;
/** Points for brewing the Philosopher's Stone (finishing level 10). */
export const WIN_BONUS = 500;
/** A guess must be at least this long. */
export const MIN_WORD = 3;
/** Points for a valid word that is not the recipe. */
export const SIDE_WORD_POINTS = 10;

/** Score for transmuting the target: a base, plus length, plus streak, plus speed. */
export function scoreFor(length, streak, secondsLeft) {
  return 100 + length * 10 + streak * 25 + Math.round(secondsLeft) * 2;
}

export const PALETTE = {
  backdrop: '#17102a',
  panel: '#241a3a',
  panelEdge: '#5a4a7a',
  circle: '#6b5a8a',
  circleGlow: '#8a7ab0',
  flask: '#4ecdc4',
  flaskDim: '#2a5a56',
  gold: '#f2c94c',
  goldDim: '#a8892e',
  text: '#f5efe0',
  muted: '#b8a67e',
  correct: '#5cb85c',
  wrong: '#e5534b',
  input: '#2a1f45',
  inputEdge: '#f2c94c',
  button: '#3a2f5a',
  buttonEdge: '#f2c94c',
  timer: '#f2c94c',
  timerLow: '#e5534b',
  heart: '#e5534b',
  heartEmpty: '#4a3a6a',
  tile: '#3a2f5a',
  tileEdge: '#8a7ab0',
  tileUsed: '#241a3a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'anagram-alchemy.best';

/** Clickable buttons, in logical-field coordinates. */
export const BUTTONS = {
  hint: { x: 560, y: 620, w: 150, h: 52 },
  shuffle: { x: 730, y: 620, w: 150, h: 52 },
  submit: { x: 900, y: 620, w: 180, h: 52 },
};
