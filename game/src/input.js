// Verdant Seasons — mouse + keyboard input: tools, seeds, plots, buttons.
// Hit regions are computed from the same layout render.js draws.

import { CROP_IDS, TOOLS } from './config.js';
import { plotAtPoint, LAYOUT } from './render.js';
import { useToolOnPlot, buySeed, sellAll, advanceDay } from './world.js';
import { addMessage, seasonOf } from './state.js';

export function attachInput(canvas, state, ui, sfx) {
  const rectOf = () => canvas.getBoundingClientRect();
  const toGame = (e) => {
    const r = rectOf();
    return {
      x: ((e.clientX - r.left) / r.width) * LAYOUT.W,
      y: ((e.clientY - r.top) / r.height) * LAYOUT.H,
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    state.cursor.x = p.x; state.cursor.y = p.y;
    state.hoverPlot = plotAtPoint(state, p.x, p.y);
  });

  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    if (state.phase !== 'play') return;
    handleClick(state, ui, sfx, p.x, p.y);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'h') { ui.help = !ui.help; return; }
    if (ui.help) return;
    if (k === 'm') { state.muted = !state.muted; addMessage(state, state.muted ? 'Sound off.' : 'Sound on.'); return; }
    if (state.phase !== 'play') {
      if (k === 'r') ui.restart();
      return;
    }
    if (k === '1') selectTool(state, 'can', sfx);
    else if (k === '2') selectTool(state, 'seeds', sfx);
    else if (k === '3') selectTool(state, 'harvest', sfx);
    else if (k === '4') selectTool(state, 'shovel', sfx);
    else if (k === 'tab') { e.preventDefault(); cycleSeed(state, 1); sfx('click'); }
    else if (k === ' ') { e.preventDefault(); endDay(state, sfx); }
    else if (k === 's') { const got = sellAll(state); if (got > 0) sfx('sell'); }
  });
}

function selectTool(state, tool, sfx) {
  state.selectedTool = tool;
  if (sfx) sfx('click');
}

export function cycleSeed(state, dir) {
  const i = CROP_IDS.indexOf(state.selectedSeed);
  state.selectedSeed = CROP_IDS[(i + dir + CROP_IDS.length) % CROP_IDS.length];
}

export function endDay(state, sfx) {
  advanceDay(state);
  if (sfx) sfx(state.phase === 'won' ? 'win' : state.phase === 'lost' ? 'lose' : 'day');
}

export function handleClick(state, ui, sfx, x, y) {
  const L = LAYOUT;
  // Bottom bar: toolbelt + End Day button
  if (y >= L.bottomY) {
    let tx = 16;
    for (const t of TOOLS) {
      if (x >= tx && x < tx + 170 && y >= L.bottomY + 12 && y < L.bottomY + 58) {
        selectTool(state, t, sfx);
        return;
      }
      tx += 182;
    }
    if (x >= L.W - 220 && x < L.W - 16 && y >= L.bottomY + 12 && y < L.bottomY + 58) {
      endDay(state, sfx);
      return;
    }
  }
  // Right panel: seed shop rows + sell button (rows start at topBar+44, 46px apart)
  if (x >= L.rightX) {
    let sy = L.topBar + 44;
    for (const id of CROP_IDS) {
      if (x >= L.rightX + 10 && x < L.rightX + L.rightW - 10 && y >= sy && y < sy + 40) {
        if (state.selectedSeed === id && state.selectedTool === 'seeds') {
          if (buySeed(state, id)) sfx('buy');
        } else {
          state.selectedSeed = id;
          state.selectedTool = 'seeds';
          sfx('click');
        }
        return;
      }
      sy += 46;
    }
    if (y >= L.bottomY - 64 && y < L.bottomY - 20 && x >= L.rightX + 10 && x < L.rightX + L.rightW - 10) {
      const got = sellAll(state);
      if (got > 0) sfx('sell');
      return;
    }
  }
  // Garden plots
  const plotIdx = plotAtPoint(state, x, y);
  if (plotIdx >= 0) {
    const plot = state.plots[plotIdx];
    const result = useToolOnPlot(state, plot);
    if (result !== 'empty') sfx(result === 'water' ? 'water' : result);
    else sfx('click');
  }
}
