# Anagram Alchemy — transmute words in a lab

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Danzz01/word-game-anagram-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Danzz01/word-game-anagram-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game for the make.fun bounty [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

**The twist:** turn one word into another by rearranging its letters and changing, adding or dropping exactly one letter — EARTH → HEART → HATER → RATER → WATER → WASTER → SWEATER → WATERS → RAWEST → WASTE → SWEAT. Each level shows a base word and a recipe (length, first letter, clue); brew the recipe word to transmute it and climb the chain. A real word that is not the recipe still scores a little; a word that is not an anagram scores nothing.

## How to play

- **Type letters** (A–Z), or **click the base tiles**, then **ENTER** to transmute.
- The guess must be an anagram of the base (±1 letter) and a word this game knows.
- Correct recipe = transmute, +points, +streak, and the target becomes the next base. A real word that is not the recipe = +10 pts. A wrong word = the streak resets (no life lost).
- **1** = hint (reveals a letter of the recipe, −25 pts) · **2** = shuffle the base tiles (free) · **ESC** = pause.
- Mouse: click tiles to build the word, click HINT / SHUFFLE / TRANSMUTE, click to start and to play again.
- Brew all ten levels for the Philosopher's Stone (+500). 3 lives, 30 s a level.

## Run it

```bash
node serve.ts   # then open http://localhost:8080
```

## Hand it in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.
