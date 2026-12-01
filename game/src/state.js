// Verdant Seasons — game state: plots, inventory, economy, calendar.
// Pure data + small mutations; day simulation lives in world.js.

import {
  COLS, ROWS, PLOTS, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS, GOAL_COINS,
  START_COINS, CROPS, CROP_IDS, SEED_START, WEATHER,
} from './config.js';

export function seasonOf(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function newPlot() {
  return {
    crop: null,      // crop id or null
    growth: 0,       // 0..1 fraction of growthDays
    moisture: 55,    // 0..100
    pest: false,     // aphids present
    weed: false,     // weed blocks planting
    withered: false, // died from wrong season / storm
    sparkle: 0,      // harvest flash timer (frames)
  };
}

export function newGame() {
  const seeds = {};
  for (const id of CROP_IDS) seeds[id] = SEED_START[id] || 0;
  return {
    day: 1,
    coins: START_COINS,
    goal: GOAL_COINS,
    weather: 'sunny',
    forecast: ['sunny', 'cloudy', 'rain'],
    plots: Array.from({ length: PLOTS }, newPlot),
    seeds,
    harvest: {}, // crop id -> count
    selectedTool: 'seeds',
    selectedSeed: 'lettuce',
    cursor: { x: 640, y: 400, plot: -1 },
    hoverPlot: -1,
    messages: [],
    log: [],
    stats: { planted: 0, watered: 0, harvested: 0, sold: 0, earned: 0, pestsSquashed: 0, weedsCleared: 0 },
    phase: 'play', // play | won | lost
    endReason: '',
    muted: false,
    dayFlash: 0,   // banner timer after a new day
    seasonFlash: '', // season name shown on change
    particles: [],
    time: 0,
  };
}

export function cropOf(plot) {
  return plot.crop ? CROPS[plot.crop] : null;
}

export function stageIndex(plot) {
  if (!plot.crop) return 0;
  const g = plot.growth;
  if (g >= 1) return 4;
  if (g >= 0.72) return 3;
  if (g >= 0.45) return 2;
  if (g >= 0.18) return 1;
  return 0;
}

export function isMature(plot) {
  return plot.crop !== null && plot.growth >= 1 && !plot.withered;
}

export function plotAt(state, col, row) {
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return null;
  return state.plots[row * COLS + col];
}

export function harvestValue(state) {
  let total = 0;
  for (const [id, count] of Object.entries(state.harvest)) {
    total += count * sellPrice(state, id);
  }
  return total;
}

export function sellPrice(state, cropId) {
  const crop = CROPS[cropId];
  const affinity = crop.affinity[seasonOf(state.day)];
  const bonus = affinity >= 2 ? 1.5 : 1;
  return Math.round(crop.basePrice * bonus);
}

export function score(state) {
  return state.coins + harvestValue(state);
}

export function addMessage(state, text, kind = 'info') {
  state.messages.unshift({ text, kind, t: state.time });
  if (state.messages.length > 5) state.messages.length = 5;
  state.log.push(`Day ${state.day}: ${text}`);
  if (state.log.length > 200) state.log.shift();
}

export function weatherGlyph(weather) {
  return WEATHER[weather].glyph;
}
