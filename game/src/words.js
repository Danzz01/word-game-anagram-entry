// The word list: every real word a player can brew in this game. Each one is an
// anagram of some level's base, or an anagram with exactly one letter added,
// removed or changed. The list is the dictionary the guess is checked against; the
// anagram rule itself is checked by letter counts, not by this list, so a word
// that is not here is refused even when its letters fit.
export const WORDS = [
  'ASTER', 'CATER', 'CATERS', 'DATER', 'DATERS', 'EARTH', 'EATER', 'EATERS',
  'HART', 'HASTE', 'HATE', 'HATER', 'HATERS', 'HATRED', 'HEAR', 'HEART',
  'HEARTH', 'HEARTS', 'HEARTY', 'HEAT', 'LATER', 'MASTER', 'MATER', 'MATERS',
  'PATER', 'RARE', 'RATE', 'RATER', 'RATERS', 'RAWEST', 'SAWEST', 'SWEAT',
  'SWEATED', 'SWEATER', 'SWEATERS', 'TASTE', 'TASTER', 'TATER', 'TEAR',
  'WASTE', 'WASTED', 'WASTER', 'WASTERS', 'WASTES', 'WATER', 'WATERS',
  'WATERY',
];

/** The dictionary as a Set, for the guess check. */
const WORD_SET = new Set(WORDS);

/** Is `word` a word this game knows? */
export function isWord(word) {
  return WORD_SET.has(word);
}

/** The letter counts of `word`, as a map from letter to how many times it appears. */
export function letterCounts(word) {
  const counts = new Map();
  for (const letter of word) counts.set(letter, (counts.get(letter) ?? 0) + 1);
  return counts;
}
