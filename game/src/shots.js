// Verdant Seasons — deterministic staged states for screenshots.
// ?shot=1..4 builds a mid-game garden that shows beds at several growth
// stages, the watering can in hand, seed + harvest inventories and the
// season calendar. Used only by the screenshot run, never by players.

import { CROP_IDS, CROPS } from './config.js';
import { advanceDay } from './world.js';

// Plant a pattern of crops at staggered growth by simulating days:
// plant on day 1, water every day, then jump to the target day.
function growTo(state, targetDay, layout) {
  // layout: array of crop ids (or null) per plot index, planted on day 1.
  state.selectedTool = 'seeds';
  layout.forEach((id, i) => {
    if (!id) return;
    state.selectedSeed = id;
    state.plots[i].crop = id;
    state.plots[i].growth = 0;
    state.plots[i].moisture = 90;
    state.seeds[id] = Math.max(state.seeds[id] - 1, 0);
    state.stats.planted++;
  });
  while (state.day < targetDay && state.phase === 'play') {
    // keep everything watered so growth is steady and deterministic
    for (const p of state.plots) if (p.crop) p.moisture = 90;
    state.weather = 'sunny';
    advanceDay(state);
    // advanceDay re-rolls weather; force sunny again for the next loop
    state.weather = 'sunny';
  }
  // settle: clear random pests/weeds the sim added, then stage extras
  for (const p of state.plots) { p.pest = false; p.weed = false; }
  state.messages.length = 0; // staged shots write their own messages
}

const MIX = [
  'lettuce', 'carrot', 'tomato', 'sunflower',
  'turnip', 'lettuce', 'chili', 'pumpkin',
  'carrot', 'tomato', 'lettuce', 'frostberry',
  'sunflower', 'turnip', 'pumpkin', 'carrot',
  'tomato', 'chili', 'lettuce', 'turnip',
  'frostberry', 'pumpkin', 'sunflower', 'tomato',
];

export function stageShot(state, n) {
  const s = state;
  if (n === 1) {
    // COVER — Day 12, Summer: mixed stages, can in hand, full inventories.
    growTo(s, 12, MIX);
    s.selectedTool = 'can';
    s.cursor = { x: 560, y: 300, plot: 9 };
    s.hoverPlot = 9;
    s.coins = 127;
    s.harvest = { lettuce: 4, carrot: 2, tomato: 3 };
    s.seeds = { lettuce: 5, turnip: 3, carrot: 4, tomato: 2, chili: 2, sunflower: 2, pumpkin: 1, frostberry: 1 };
    s.weather = 'sunny';
    s.forecast = ['sunny', 'cloudy', 'cloudy'];
    s.messages.unshift({ text: 'Tomato is ripe and ready to harvest!', kind: 'good', t: 0 });
    s.messages.unshift({ text: 'Summer arrives! Crop affinities and prices shift.', kind: 'good', t: 0 });
  } else if (n === 2) {
    // SPRING START — Day 3, rain: fresh sprouts, lettuce rows, can watering.
    const spring = Array(24).fill(null);
    [0, 1, 6, 7, 12, 13].forEach((i) => { spring[i] = 'lettuce'; });
    [2, 3, 8, 9].forEach((i) => { spring[i] = 'carrot'; });
    [4, 5].forEach((i) => { spring[i] = 'turnip'; });
    growTo(s, 3, spring);
    s.weather = 'rain';
    s.forecast = ['rain', 'cloudy', 'sunny'];
    s.selectedTool = 'can';
    s.cursor = { x: 430, y: 260, plot: 6 };
    s.hoverPlot = 6;
    s.coins = 34;
    s.seeds = { lettuce: 6, turnip: 4, carrot: 3, tomato: 2, chili: 1, sunflower: 2, pumpkin: 1, frostberry: 0 };
    s.messages.unshift({ text: 'Rain waters the beds for free.', kind: 'info', t: 0 });
  } else if (n === 3) {
    // AUTUMN HARVEST — Day 20: ripe pumpkins, full basket, one aphid patch.
    const autumn = Array(24).fill(null);
    [0, 1, 6, 7].forEach((i) => { autumn[i] = 'pumpkin'; });
    [2, 3, 8, 9, 14, 15].forEach((i) => { autumn[i] = 'carrot'; });
    [4, 5, 10, 11].forEach((i) => { autumn[i] = 'turnip'; });
    [12, 13, 18, 19].forEach((i) => { autumn[i] = 'lettuce'; });
    [16, 17, 22, 23].forEach((i) => { autumn[i] = 'frostberry'; });
    growTo(s, 20, autumn);
    s.selectedTool = 'harvest';
    s.cursor = { x: 340, y: 220, plot: 0 };
    s.hoverPlot = 0;
    s.coins = 214;
    s.harvest = { pumpkin: 6, carrot: 8, turnip: 4, lettuce: 6 };
    s.seeds = { lettuce: 2, turnip: 2, carrot: 1, tomato: 0, chili: 0, sunflower: 1, pumpkin: 2, frostberry: 3 };
    s.weather = 'cloudy';
    s.forecast = ['cloudy', 'rain', 'rain'];
    s.plots[10].pest = true;
    s.plots[21].weed = false;
    s.messages.unshift({ text: 'Aphids on your Turnip! Click them with any tool.', kind: 'warn', t: 0 });
    s.messages.unshift({ text: 'Harvested 2 Pumpkin (+28c value).', kind: 'good', t: 0 });
  } else {
    // WINTER — Day 26: frostberries in the snow, calendar almost done.
    const winter = Array(24).fill(null);
    [0, 1, 6, 7, 12, 13].forEach((i) => { winter[i] = 'frostberry'; });
    [2, 3, 8, 9].forEach((i) => { winter[i] = 'turnip'; });
    [4, 5, 10, 11].forEach((i) => { winter[i] = 'lettuce'; });
    growTo(s, 26, winter);
    s.selectedTool = 'can';
    s.cursor = { x: 690, y: 420, plot: 14 };
    s.hoverPlot = 14;
    s.coins = 268;
    s.harvest = { frostberry: 6, turnip: 2 };
    s.seeds = { lettuce: 1, turnip: 1, carrot: 0, tomato: 0, chili: 0, sunflower: 0, pumpkin: 0, frostberry: 4 };
    s.weather = 'cloudy';
    s.forecast = ['cloudy', 'rain', 'cloudy'];
    s.messages.unshift({ text: 'Winter arrives! Crop affinities and prices shift.', kind: 'good', t: 0 });
    s.messages.unshift({ text: 'Frostberry is ripe and ready to harvest!', kind: 'good', t: 0 });
  }
  s.dayFlash = 0;
  return s;
}
