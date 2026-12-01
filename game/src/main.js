// Verdant Seasons — entrypoint: game loop, wiring, test hooks.
// Open game/index.html in a desktop browser; ?shot=1..4 stages a screenshot.

import { newGame } from './state.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { makeSfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = newGame();
const ui = { help: false, restart: () => { Object.assign(state, newGame()); } };
const sfx = makeSfx(state);
attachInput(canvas, state, ui, sfx);

// Staged screenshot states (?shot=1..4).
const params = new URLSearchParams(window.location.search);
const shot = Number(params.get('shot') || 0);
if (shot >= 1 && shot <= 4) stageShot(state, shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  state.time += dt;
  if (state.dayFlash > 0) state.dayFlash--;
  for (const p of state.plots) if (p.sparkle > 0) p.sparkle--;
  render(ctx, state, ui);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hooks for the headless self-test (not part of play).
window.__garden = {
  get state() { return state; },
  newGame: () => { state = newGame(); return state; },
  stageShot: (n) => { state = newGame(); stageShot(state, n); return state; },
  version: 'verdant-seasons-1.0.0',
};
