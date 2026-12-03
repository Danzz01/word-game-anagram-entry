// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. The lab stands on the left (the transmutation circle with the base tiles, the
// flasks, the ten levels); the play area on the right holds the recipe, the cauldron,
// the chain, the feedback and the buttons. Flat rectangles and canvas text.
import { BUTTONS, FIELD, FONT, LEVELS, LIVES, PALETTE, TIMER_SECONDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The transmutation circle's centre and radius. */
const CIRCLE = { x: 250, y: 360, r: 140 };
/** The base tiles' size and their ring radius inside the circle. */
const TILE = 56;
const TILE_RING = 92;
/** The play area's left edge (right of the lab). */
const PLAY_X = 500;
const PLAY_W = FIELD.width - PLAY_X - 40;

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** A pointer event's client coordinates in logical-field coordinates (or null). */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const px = (clientX - rect.left) * ratio;
    const py = (clientY - rect.top) * ratio;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, baseline) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align || 'left';
    context.textBaseline = baseline || 'alphabetic';
    context.fillText(value, x, y);
  }

  function button(rect, label, sub, enabled) {
    context.fillStyle = enabled ? PALETTE.button : PALETTE.panel;
    context.strokeStyle = enabled ? PALETTE.buttonEdge : PALETTE.panelEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.rect(rect.x, rect.y, rect.w, rect.h);
    context.fill();
    context.stroke();
    text(label, rect.x + rect.w / 2, rect.y + 24, 22, enabled ? PALETTE.gold : PALETTE.muted, 'center');
    if (sub) text(sub, rect.x + rect.w / 2, rect.y + 44, 14, PALETTE.muted, 'center');
  }

  /** One letter tile: a rounded square with the letter centred. */
  function tile(x, y, letter, size, used) {
    context.fillStyle = used ? PALETTE.tileUsed : PALETTE.tile;
    context.strokeStyle = used ? PALETTE.panelEdge : PALETTE.tileEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.rect(x, y, size, size);
    context.fill();
    context.stroke();
    text(letter, x + size / 2, y + size / 2 + size * 0.36, size * 0.62, used ? PALETTE.muted : PALETTE.text, 'center', 'middle');
  }

  /** The screen position of a base tile, by its slot in the display order. */
  function tileSlot(world, slot) {
    const count = world.base().length;
    const angle = -Math.PI / 2 + (slot / count) * Math.PI * 2;
    return {
      x: CIRCLE.x + Math.cos(angle) * TILE_RING - TILE / 2,
      y: CIRCLE.y + Math.sin(angle) * TILE_RING - TILE / 2,
    };
  }

  /** The rectangle of a base tile, for click hit-testing. */
  function tileRect(world, slot) {
    const pos = tileSlot(world, slot);
    return { x: pos.x, y: pos.y, w: TILE, h: TILE };
  }

  function drawFlask(x, y, size, filled) {
    // A round flask: a neck, a round body, liquid when filled.
    context.fillStyle = filled ? PALETTE.flask : PALETTE.flaskDim;
    context.strokeStyle = PALETTE.circleGlow;
    context.lineWidth = 2;
    context.beginPath();
    context.rect(x + size * 0.4, y, size * 0.2, size * 0.3);
    context.fill();
    context.beginPath();
    context.arc(x + size / 2, y + size * 0.62, size * 0.38, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    if (filled) {
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.arc(x + size / 2, y + size * 0.62, size * 0.16, 0, Math.PI * 2);
      context.fill();
    }
  }

  function drawLab(world, state) {
    // The transmutation circle: two rings and a triangle, with the base tiles on it.
    context.strokeStyle = PALETTE.circle;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(CIRCLE.x, CIRCLE.y, CIRCLE.r, 0, Math.PI * 2);
    context.stroke();
    context.strokeStyle = PALETTE.circleGlow;
    context.lineWidth = 1;
    context.beginPath();
    context.arc(CIRCLE.x, CIRCLE.y, CIRCLE.r - 18, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    for (let vertex = 0; vertex < 3; vertex += 1) {
      const angle = -Math.PI / 2 + (vertex / 3) * Math.PI * 2;
      const x = CIRCLE.x + Math.cos(angle) * (CIRCLE.r - 18);
      const y = CIRCLE.y + Math.sin(angle) * (CIRCLE.r - 18);
      if (vertex === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.stroke();
    const used = world.tileUsed();
    const base = world.base();
    for (let slot = 0; slot < base.length; slot += 1) {
      const pos = tileSlot(world, slot);
      tile(pos.x, pos.y, base[state.tileOrder[slot]], TILE, used[slot]);
    }
    text('BASE — rearrange these letters', CIRCLE.x, CIRCLE.y + CIRCLE.r + 30, 18, PALETTE.muted, 'center');
    text('ANAGRAM ALCHEMY', 40, 56, 26, PALETTE.gold, 'left');
    // Two decorative flasks beside the circle.
    drawFlask(60, 560, 44, state.level > 1);
    drawFlask(360, 560, 44, state.won);
    // The ten levels as small flasks along the bottom.
    for (let level = 1; level <= LEVELS.length; level += 1) {
      const x = 60 + (level - 1) * 40;
      const y = 640;
      const done = level < state.level || (state.over && state.won);
      const current = level === state.level && !state.over;
      context.fillStyle = done ? PALETTE.gold : current ? PALETTE.flask : PALETTE.panel;
      context.strokeStyle = current ? PALETTE.gold : PALETTE.panelEdge;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(x + 14, y + 14, 13, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      text(`${level}`, x + 14, y + 18, 13, done ? PALETTE.backdrop : PALETTE.text, 'center');
    }
    text('LEVELS', 60, 632, 14, PALETTE.muted, 'left');
  }

  function drawHud(state) {
    text(`Score ${state.score}`, PLAY_X, 44, 26, PALETTE.text, 'left');
    text(`Level ${Math.min(state.level, LEVELS.length)}/${LEVELS.length}`, PLAY_X + 200, 44, 26, PALETTE.text, 'left');
    text(`Streak ${state.streak}`, PLAY_X + 380, 44, 26, PALETTE.gold, 'left');
    // Lives as hearts, top right.
    let x = FIELD.width - 40;
    for (let life = 0; life < LIVES; life += 1) {
      text('♥', x - life * 30, 44, 26, life < state.lives ? PALETTE.heart : PALETTE.heartEmpty, 'right');
    }
    // The timer bar under the HUD, with the seconds beneath its right end.
    const barW = PLAY_W;
    const frac = Math.max(0, state.timer / TIMER_SECONDS);
    context.fillStyle = PALETTE.panel;
    context.fillRect(PLAY_X, 60, barW, 12);
    context.fillStyle = frac < 0.25 ? PALETTE.timerLow : PALETTE.timer;
    context.fillRect(PLAY_X, 60, barW * frac, 12);
    text(`${Math.ceil(state.timer)}s left`, PLAY_X + barW, 92, 16, PALETTE.muted, 'right');
  }

  function drawPlay(world, state) {
    drawHud(state);
    const level = world.levelData();
    // The recipe: what the base must become.
    text('RECIPE', PLAY_X, 128, 20, PALETTE.muted, 'left');
    text(`${level.target.length} letters · starts with ${level.target[0]}`, PLAY_X, 160, 26, PALETTE.gold, 'left');
    text(level.clue, PLAY_X, 192, 22, PALETTE.text, 'left');
    text(world.targetMask(), PLAY_X, 240, 44, PALETTE.gold, 'left');
    // The cauldron: the guess as tiles.
    text('YOUR BREW', PLAY_X, 300, 20, PALETTE.muted, 'left');
    const guess = state.input.toUpperCase();
    if (guess === '') {
      text('Click the base tiles or type…', PLAY_X, 348, 26, PALETTE.muted, 'left');
    } else {
      for (let index = 0; index < guess.length; index += 1) {
        tile(PLAY_X + index * (TILE + 8), 316, guess[index], TILE, false);
      }
    }
    // Feedback.
    text(state.feedback, PLAY_X, 420, 22, state.feedbackGood ? PALETTE.correct : PALETTE.wrong, 'left');
    // The chain: the transmutations so far, newest first.
    text('THE CHAIN', PLAY_X, 470, 18, PALETTE.muted, 'left');
    const recent = state.chain.slice(-3).reverse();
    for (let index = 0; index < recent.length; index += 1) {
      const link = recent[index];
      text(`${link.from} → ${link.to}`, PLAY_X, 500 + index * 30, 22, PALETTE.text, 'left');
    }
    if (recent.length === 0) text('No transmutation yet — brew the recipe!', PLAY_X, 500, 20, PALETTE.muted, 'left');
    // Buttons.
    button(BUTTONS.hint, 'HINT', 'key 1 · −25 pts', true);
    button(BUTTONS.shuffle, 'SHUFFLE', 'key 2 · free', true);
    button(BUTTONS.submit, 'TRANSMUTE', 'ENTER', true);
    text('Type letters or click tiles, ENTER to transmute.  1 = hint, 2 = shuffle, ESC = pause.', PLAY_X, 700, 17, PALETTE.muted, 'left');
  }

  /** Split a line into as many lines as fit `maxWidth` (at the panel's line size). */
  function wrapLine(line, maxWidth) {
    if (line === '') return [''];
    context.font = `22px ${FONT}`;
    if (context.measureText(line).width <= maxWidth) return [line];
    const words = line.split(' ');
    const out = [];
    let current = '';
    for (const word of words) {
      const next = current === '' ? word : `${current} ${word}`;
      if (context.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        if (current !== '') out.push(current);
        current = word;
      }
    }
    if (current !== '') out.push(current);
    return out;
  }

  function drawPanel(title, lines, prompt, panelX, panelWidth) {
    const x = panelX === undefined ? (FIELD.width - 760) / 2 : panelX;
    const width = panelWidth === undefined ? 760 : panelWidth;
    const maxWidth = width - 48;
    const wrapped = [];
    for (const line of lines) wrapped.push(...wrapLine(line, maxWidth));
    const height = 150 + wrapped.length * 36 + 70;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.beginPath();
    context.rect(x, y, width, height);
    context.fill();
    context.stroke();
    text(title, x + width / 2, y + 78, 52, PALETTE.gold, 'center');
    for (let index = 0; index < wrapped.length; index += 1) {
      text(wrapped[index], x + width / 2, y + 140 + index * 36, 22, PALETTE.text, 'center');
    }
    text(prompt, x + width / 2, y + height - 36, 24, PALETTE.gold, 'center');
  }

  const TITLE_LINES = [
    'Turn one word into another — rearrange its letters,',
    'and change, add or drop exactly one letter.',
    'EARTH → HEART → HATER → RATER → WATER…',
    '',
    'Each level shows a base word and a recipe: the length,',
    'the first letter and a clue. Brew the recipe word.',
    'A real word that is not the recipe scores a little.',
    'A word that is not an anagram scores nothing.',
    '',
    'Hint (1) reveals a letter for −25 pts. Shuffle (2) is free.',
    '3 lives, 30 s a level. Brew all ten, win the Stone.',
  ];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(world, state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      drawLab(world, state);
      const lines = [...TITLE_LINES];
      lines.push(`Best score: ${best}`);
      // The panel sits on the right, so the lab stays visible on the left.
      drawPanel('ANAGRAM ALCHEMY', lines, 'Press SPACE or click to start', PLAY_X, PLAY_W);
      return;
    }
    drawLab(world, state);
    if (screen === SCREEN_PAUSED) {
      drawPlay(world, state);
      drawPanel('Paused', ['The cauldron will wait for you.'], 'Press ESC to resume');
    } else if (screen === SCREEN_OVER) {
      const title = state.won ? "PHILOSOPHER'S STONE!" : 'GAME OVER';
      const lines = [
        `Final score: ${state.score}`,
        `Best score: ${Math.max(best, state.score)}`,
        `Levels brewed: ${state.chain.length} / ${LEVELS.length}`,
        `Longest streak: ${state.maxStreak}`,
        `The chain: ${state.chain.map((c) => c.to).join(' → ') || '—'}`,
      ];
      drawPanel(title, lines, 'Press SPACE or click to play again');
    } else {
      drawPlay(world, state);
    }
    return;
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField, tileRect };
}
