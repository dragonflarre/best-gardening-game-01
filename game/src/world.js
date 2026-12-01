// Verdant Seasons — the day engine: growth, water, weather, pests, weeds,
// seasons, and the win/lose verdict. One day = one call to advanceDay().

import {
  COLS, ROWS, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS, CROPS, CROP_IDS,
  WEATHER, SEASON_WEATHER, PEST_CHANCE_BASE, WEED_CHANCE, PEST_EAT_PER_DAY,
  DRY_PER_DAY, GROWTH_NEEDS_MOISTURE, WATER_PER_CAN,
} from './config.js';
import {
  seasonOf, seasonName, isMature, addMessage, sellPrice,
} from './state.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pickWeather(rng, seasonIdx) {
  const weights = SEASON_WEATHER[seasonIdx];
  const keys = ['sunny', 'cloudy', 'rain', 'storm'];
  let roll = rng();
  for (let i = 0; i < keys.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return keys[i];
  }
  return 'sunny';
}

// Apply one tool use to a plot. Returns a short message or ''.
export function useToolOnPlot(state, plot) {
  const tool = state.selectedTool;
  if (tool === 'can') {
    if (!plot.crop || plot.withered) {
      addMessage(state, plot.withered ? 'That plant withered — clear it with the shovel.' : 'Nothing to water here.', 'warn');
      return 'empty';
    }
    plot.moisture = Math.min(100, plot.moisture + WATER_PER_CAN);
    state.stats.watered++;
    spawnDrops(state, plot);
    return 'water';
  }
  if (tool === 'seeds') {
    const seed = state.selectedSeed;
    if (plot.crop) { addMessage(state, 'A crop already grows here.', 'warn'); return 'empty'; }
    if (plot.weed) { addMessage(state, 'Clear the weed first (shovel).', 'warn'); return 'empty'; }
    if (state.seeds[seed] <= 0) {
      addMessage(state, `No ${CROPS[seed].name} seeds left — buy more in the shop.`, 'warn');
      return 'empty';
    }
    state.seeds[seed]--;
    plot.crop = seed;
    plot.growth = 0;
    plot.moisture = Math.max(plot.moisture, 40);
    plot.pest = false;
    plot.withered = false;
    state.stats.planted++;
    return 'plant';
  }
  if (tool === 'harvest') {
    if (plot.pest) {
      plot.pest = false;
      state.stats.pestsSquashed++;
      addMessage(state, 'Squashed the aphids!', 'good');
      return 'squash';
    }
    if (plot.withered) { addMessage(state, 'Withered plant — clear it with the shovel.', 'warn'); return 'empty'; }
    if (!isMature(plot)) {
      addMessage(state, plot.crop ? 'Not ripe yet — wait for it to mature.' : 'Nothing to harvest here.', 'warn');
      return 'empty';
    }
    const crop = CROPS[plot.crop];
    const id = plot.crop;
    state.harvest[id] = (state.harvest[id] || 0) + crop.yield;
    state.stats.harvested += crop.yield;
    plot.sparkle = 30;
    const wasCrop = plot.crop;
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = Math.max(plot.moisture, 30);
    addMessage(state, `Harvested ${crop.yield} ${crop.name} (+${crop.yield * sellPrice(state, id)}c value).`, 'good');
    return 'harvest';
  }
  if (tool === 'shovel') {
    if (plot.weed) {
      plot.weed = false;
      state.stats.weedsCleared++;
      return 'clear';
    }
    if (plot.withered) {
      plot.crop = null; plot.growth = 0; plot.withered = false;
      return 'clear';
    }
    if (plot.crop) {
      addMessage(state, 'Shovel only clears weeds and withered plants.', 'warn');
      return 'empty';
    }
    return 'empty';
  }
  return 'empty';
}

function spawnDrops(state, plot) {
  const idx = state.plots.indexOf(plot);
  const col = idx % COLS;
  const row = Math.floor(idx / COLS);
  for (let i = 0; i < 8; i++) {
    state.particles.push({
      kind: 'drop', x: 0, y: 0, vx: (Math.random() - 0.5) * 40, vy: 60 + Math.random() * 60,
      life: 0.5, col, row, seed: Math.random() * 10,
    });
  }
}

// Buy one seed of the selected type (shop is the seed list itself).
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) {
    addMessage(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost}c).`, 'warn');
    return false;
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId]++;
  state.selectedSeed = cropId;
  return true;
}

// Sell the whole harvest at today's prices.
export function sellAll(state) {
  let total = 0;
  let count = 0;
  for (const [id, n] of Object.entries(state.harvest)) {
    if (!n) continue;
    total += n * sellPrice(state, id);
    count += n;
    state.harvest[id] = 0;
  }
  if (count === 0) {
    addMessage(state, 'Harvest basket is empty — nothing to sell.', 'warn');
    return 0;
  }
  state.coins += total;
  state.stats.sold += count;
  state.stats.earned += total;
  addMessage(state, `Sold ${count} produce for ${total} coins!`, 'good');
  return total;
}

export function advanceDay(state) {
  if (state.phase !== 'play') return;
  const rng = mulberry32(state.day * 7919 + 13);
  const seasonIdx = seasonOf(state.day);
  const weather = WEATHER[state.weather];
  const rain = weather.rain;

  // 1. Weather waters the soil.
  for (const plot of state.plots) {
    if (rain > 0) plot.moisture = Math.min(100, plot.moisture + rain);
  }
  // 2. Crops grow (or wither in a hated season, or get eaten by aphids).
  for (const plot of state.plots) {
    if (!plot.crop || plot.withered) continue;
    const crop = CROPS[plot.crop];
    const affinity = crop.affinity[seasonIdx];
    if (affinity === 0) {
      plot.withered = true;
      addMessage(state, `${crop.name} withered in the ${seasonName(state.day)} cold!`, 'bad');
      continue;
    }
    if (plot.moisture <= GROWTH_NEEDS_MOISTURE) continue; // dry soil: no growth
    let gain = (1 / crop.growthDays) * affinity * weather.growth;
    if (plot.pest) gain *= (1 - PEST_EAT_PER_DAY);
    plot.growth = Math.min(1, plot.growth + gain);
    if (plot.growth >= 1 && plot.growth - gain < 1) {
      addMessage(state, `${crop.name} is ripe and ready to harvest!`, 'good');
    }
  }
  // 3. Soil dries; storm may smash one mature crop.
  for (const plot of state.plots) {
    plot.moisture = Math.max(0, plot.moisture - DRY_PER_DAY * (rain > 0 ? 0.4 : 1));
  }
  if (state.weather === 'storm') {
    const mature = state.plots.filter((p) => isMature(p));
    if (mature.length > 0) {
      const victim = mature[Math.floor(rng() * mature.length)];
      victim.withered = true;
      addMessage(state, 'The storm smashed a ripe crop!', 'bad');
    }
  }
  // 4. Pests and weeds arrive.
  for (const plot of state.plots) {
    if (plot.crop && !plot.withered && !plot.pest && rng() < PEST_CHANCE_BASE + weather.pest * 0.5) {
      plot.pest = true;
      addMessage(state, `Aphids on your ${CROPS[plot.crop].name}! Click them with any tool.`, 'warn');
    }
    if (!plot.crop && !plot.weed && rng() < WEED_CHANCE) plot.weed = true;
  }
  // 5. Roll tomorrow's weather + forecast.
  const nextSeason = seasonOf(state.day + 1);
  state.weather = pickWeather(rng, nextSeason);
  state.forecast = [
    state.weather,
    pickWeather(rng, seasonOf(state.day + 2)),
    pickWeather(rng, seasonOf(state.day + 3)),
  ];
  // 6. Advance the calendar.
  state.day++;
  state.dayFlash = 90;
  if (seasonOf(state.day) !== seasonIdx) {
    state.seasonFlash = seasonName(state.day);
    addMessage(state, `${seasonName(state.day)} arrives! Crop affinities and prices shift.`, 'good');
  }
  // 7. End of the year: verdict.
  if (state.day > TOTAL_DAYS) {
    const total = state.coins + Object.entries(state.harvest)
      .reduce((s, [id, n]) => s + n * sellPrice(state, id), 0);
    if (total >= state.goal) {
      state.phase = 'won';
      state.endReason = `You finished the year with ${total} coins — the village feasts on your harvest!`;
    } else {
      state.phase = 'lost';
      state.endReason = `The year ended at ${total} coins, short of ${state.goal}. The garden will try again next spring.`;
    }
  }
}

export { CROP_IDS };
