// Verdant Seasons — everything drawn: garden beds, plants at every stage,
// the season calendar, seed & harvest inventories, toolbelt and overlays.
// Canvas 2D only, no assets: every plant is drawn from its crop's palette.

import {
  COLS, ROWS, DAYS_PER_SEASON, SEASONS, TOTAL_DAYS, CROPS, CROP_IDS,
  WEATHER, TOOLS, TOOL_NAMES, GROWTH_NEEDS_MOISTURE,
} from './config.js';
import {
  seasonOf, seasonName, dayInSeason, stageIndex, isMature, sellPrice,
  harvestValue, score,
} from './state.js';

export const LAYOUT = {
  W: 1280, H: 800,
  topBar: 56,
  left: 0, leftW: 200,
  gardenX: 208, gardenY: 64, gardenW: 784, gardenH: 648,
  rightX: 1000, rightW: 280,
  bottomY: 720,
  plotW: 122, plotH: 148, plotGapX: 8, plotGapY: 10,
};

export function plotRect(col, row) {
  const L = LAYOUT;
  return {
    x: L.gardenX + col * (L.plotW + L.plotGapX),
    y: L.gardenY + row * (L.plotH + L.plotGapY),
    w: L.plotW, h: L.plotH,
  };
}

export function plotAtPoint(state, x, y) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * COLS + col;
    }
  }
  return -1;
}

const SEASON_COLORS = ['#8fce6e', '#f4c542', '#d97b29', '#7fb3d5'];
const SEASON_ICONS = ['🌱', '☀️', '🍂', '❄️'];

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = '') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function drawPlant(ctx, cropId, stage, cx, baseY, scale, opts = {}) {
  const crop = CROPS[cropId];
  const s = scale;
  ctx.save();
  ctx.translate(cx, baseY);
  if (stage === 0) {
    // seed mound
    ctx.fillStyle = '#5d4037';
    ctx.beginPath(); ctx.ellipse(0, -2 * s, 7 * s, 3.5 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath(); ctx.arc(-2 * s, -4 * s, 1.8 * s, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(2.5 * s, -3 * s, 1.6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (stage === 1) {
    ctx.strokeStyle = '#4caf50'; ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0, -12 * s, -3 * s, -16 * s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(0, -12 * s, 3 * s, -15 * s); ctx.stroke();
    ctx.fillStyle = '#66bb6a';
    ctx.beginPath(); ctx.ellipse(-4 * s, -16 * s, 5 * s, 3 * s, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4 * s, -15 * s, 5 * s, 3 * s, 0.5, 0, Math.PI * 2); ctx.fill();
  } else {
    const h = stage === 2 ? 26 : stage === 3 ? 38 : 46;
    ctx.strokeStyle = '#388e3c'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(2 * s, -h * s * 0.6, 0, -h * s); ctx.stroke();
    // leaves
    ctx.fillStyle = stage >= 3 ? '#43a047' : '#66bb6a';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(dir * 10 * s, -h * s * 0.55, 11 * s, 6 * s, dir * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === 3) {
      // flower buds
      ctx.fillStyle = cropId === 'sunflower' ? '#ffd60a' : '#ffffff';
      for (const dx of [-8, 0, 8]) {
        ctx.beginPath(); ctx.arc(dx * s, -h * s - 4 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = crop.fruit;
      ctx.beginPath(); ctx.arc(0, -h * s - 4 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
    }
    if (stage === 4) drawFruit(ctx, cropId, crop, h, s);
  }
  if (opts.withered) {
    ctx.strokeStyle = '#6d4c41'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(6 * s, -14 * s, 10 * s, -8 * s); ctx.stroke();
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath(); ctx.ellipse(8 * s, -8 * s, 5 * s, 2.5 * s, 0.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawFruit(ctx, cropId, crop, h, s) {
  const y = -h * s - 6 * s;
  ctx.fillStyle = crop.fruit;
  if (cropId === 'sunflower') {
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath(); ctx.arc(0, y, 12 * s, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd60a';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * 14 * s, y + Math.sin(a) * 14 * s, 6 * s, 3 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5d4037';
    ctx.beginPath(); ctx.arc(0, y, 6 * s, 0, Math.PI * 2); ctx.fill();
  } else if (cropId === 'pumpkin') {
    ctx.beginPath(); ctx.ellipse(0, y + 4 * s, 16 * s, 13 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#e07b00'; ctx.lineWidth = 1.5 * s;
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath(); ctx.moveTo(dx * s, y - 8 * s); ctx.quadraticCurveTo(dx * s, y + 4 * s, dx * s, y + 16 * s); ctx.stroke();
    }
  } else if (cropId === 'carrot' || cropId === 'turnip') {
    ctx.beginPath(); ctx.moveTo(-6 * s, y - 2 * s); ctx.lineTo(6 * s, y - 2 * s); ctx.lineTo(0, y + 16 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#66bb6a';
    for (const dx of [-5, 0, 5]) {
      ctx.beginPath(); ctx.ellipse(dx * s, y - 8 * s, 4 * s, 7 * s, dx * 0.08, 0, Math.PI * 2); ctx.fill();
    }
  } else if (cropId === 'frostberry') {
    for (const [dx, dy] of [[-9, 2], [0, -4], [9, 2], [-4, 8], [5, 8]]) {
      ctx.beginPath(); ctx.arc(dx * s, y + dy * s, 4.5 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#bcd0ff';
      ctx.beginPath(); ctx.arc(dx * s - 1.2 * s, y + dy * s - 1.2 * s, 1.4 * s, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  } else {
    // tomato / chili / lettuce: round or pod fruit
    const spots = cropId === 'chili'
      ? [[-10, 4, 1], [0, -2, 1], [10, 4, 1]]
      : [[-9, 2, 1], [0, -4, 1], [9, 2, 1]];
    for (const [dx, dy] of spots) {
      if (cropId === 'chili') {
        ctx.beginPath(); ctx.ellipse(dx * s, y + dy * s, 3 * s, 7 * s, dx * 0.05, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(dx * s, y + dy * s, 5.5 * s, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (cropId === 'lettuce') {
      ctx.fillStyle = '#8ed081';
      ctx.beginPath(); ctx.ellipse(0, y + 8 * s, 15 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawCan(ctx, x, y, scale) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#78909c';
  rr(ctx, -16 * s, -10 * s, 26 * s, 18 * s, 4 * s); ctx.fill();
  ctx.fillStyle = '#90a4ae';
  ctx.fillRect(-14 * s, -14 * s, 18 * s, 6 * s);
  ctx.strokeStyle = '#546e7a'; ctx.lineWidth = 3 * s;
  ctx.beginPath(); ctx.moveTo(10 * s, -4 * s); ctx.lineTo(24 * s, -14 * s); ctx.stroke();
  ctx.fillStyle = '#4fc3f7';
  ctx.beginPath(); ctx.arc(25 * s, -15 * s, 4 * s, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#90a4ae'; ctx.lineWidth = 2.5 * s;
  ctx.beginPath(); ctx.arc(-18 * s, -1 * s, 7 * s, -1.2, 1.2); ctx.stroke();
  ctx.restore();
}

export function render(ctx, state, ui) {
  const L = LAYOUT;
  const seasonIdx = seasonOf(state.day);
  // Sky / grass backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, L.H);
  bg.addColorStop(0, '#223d1f'); bg.addColorStop(1, '#16240f');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, L.W, L.H);

  drawTopBar(ctx, state, seasonIdx);
  drawLeftPanel(ctx, state, seasonIdx);
  drawGarden(ctx, state, seasonIdx);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawMessages(ctx, state);
  drawParticles(ctx, state);
  drawCursorTool(ctx, state, ui);
  if (ui.help) drawHelp(ctx);
  if (state.phase !== 'play') drawEndScreen(ctx, state);
  if (state.dayFlash > 0 && state.phase === 'play') {
    const a = Math.min(1, state.dayFlash / 60);
    ctx.fillStyle = `rgba(0,0,0,${0.35 * a})`;
    ctx.fillRect(L.gardenX, L.gardenY, L.gardenW, 64);
    text(ctx, `Day ${Math.min(state.day, TOTAL_DAYS)} — ${seasonName(state.day)}`, L.gardenX + L.gardenW / 2, L.gardenY + 40, 30, `rgba(255,255,255,${a})`, 'center', 'bold');
  }
}

function drawTopBar(ctx, state, seasonIdx) {
  const L = LAYOUT;
  ctx.fillStyle = '#1b2f17'; ctx.fillRect(0, 0, L.W, L.topBar);
  ctx.fillStyle = '#3a5a2e'; ctx.fillRect(0, L.topBar - 3, L.W, 3);
  text(ctx, '🌿 VERDANT SEASONS', 16, 36, 24, '#e8f5d6', 'left', 'bold');
  text(ctx, `Day ${Math.min(state.day, TOTAL_DAYS)} / ${TOTAL_DAYS}`, 330, 36, 20, '#fff');
  text(ctx, `${SEASON_ICONS[seasonIdx]} ${seasonName(state.day)} ${dayInSeason(state.day)}/7`, 480, 36, 20, SEASON_COLORS[seasonIdx], 'left', 'bold');
  text(ctx, `${WEATHER[state.weather].glyph} ${WEATHER[state.weather].name}`, 660, 36, 20, '#cfe8ff');
  text(ctx, `🪙 ${state.coins} coins`, 880, 36, 20, '#ffd54f', 'left', 'bold');
  text(ctx, `Goal ${state.goal}c — ${score(state)}c now`, 1010, 36, 18, state.coins + harvestValue(state) >= state.goal ? '#8dff8d' : '#e8f5d6');
}

function drawLeftPanel(ctx, state, seasonIdx) {
  const L = LAYOUT;
  ctx.fillStyle = '#243d1f'; ctx.fillRect(0, L.topBar, L.leftW, L.H - L.topBar);
  ctx.fillStyle = '#3a5a2e'; ctx.fillRect(L.leftW - 3, L.topBar, 3, L.H - L.topBar);
  text(ctx, 'SEASON CALENDAR', 14, L.topBar + 26, 15, '#cfe8b0', 'left', 'bold');
  // 4 season rows x 7 day cells
  let y = L.topBar + 44;
  for (let s = 0; s < 4; s++) {
    text(ctx, `${SEASON_ICONS[s]} ${SEASONS[s]}`, 14, y + 15, 14, SEASON_COLORS[s], 'left', 'bold');
    for (let d = 0; d < DAYS_PER_SEASON; d++) {
      const dayNum = s * DAYS_PER_SEASON + d + 1;
      const cx = 14 + d * 25;
      const cy = y + 22;
      const isCurrent = dayNum === Math.min(state.day, TOTAL_DAYS);
      const isPast = dayNum < state.day;
      ctx.fillStyle = isCurrent ? '#ffd54f' : isPast ? SEASON_COLORS[s] : '#334d2a';
      rr(ctx, cx, cy, 21, 21, 4); ctx.fill();
      if (isCurrent) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; rr(ctx, cx, cy, 21, 21, 4); ctx.stroke(); }
      text(ctx, String(d + 1), cx + 10.5, cy + 15.5, 11, isCurrent ? '#222' : '#e8f5d6', 'center', isCurrent ? 'bold' : '');
    }
    y += 56;
  }
  y += 6;
  text(ctx, 'FORECAST', 14, y + 16, 15, '#cfe8b0', 'left', 'bold');
  y += 24;
  state.forecast.forEach((w, i) => {
    text(ctx, `${WEATHER[w].glyph} ${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : 'Day +2'}: ${WEATHER[w].name}`, 14, y + i * 22 + 12, 14, '#e8f5d6');
  });
  y += 78;
  text(ctx, 'GOAL', 14, y + 16, 15, '#cfe8b0', 'left', 'bold');
  const pct = Math.min(1, score(state) / state.goal);
  ctx.fillStyle = '#334d2a'; rr(ctx, 14, y + 26, 172, 16, 8); ctx.fill();
  ctx.fillStyle = '#ffd54f'; rr(ctx, 14, y + 26, 172 * pct, 16, 8); ctx.fill();
  text(ctx, `${score(state)} / ${state.goal} coins by Day 28`, 14, y + 62, 13, '#e8f5d6');
  text(ctx, 'Harvest in-season', 14, y + 84, 13, '#a8c98a');
  text(ctx, 'sells for +50%!', 14, y + 102, 13, '#a8c98a');
  text(ctx, 'H: help · M: mute', 14, L.H - 24, 13, '#7ba05b');
}

function drawGarden(ctx, state, seasonIdx) {
  const L = LAYOUT;
  // garden ground
  ctx.fillStyle = '#33511f'; rr(ctx, L.gardenX - 6, L.gardenY - 6, L.gardenW + 12, L.gardenH + 12, 12); ctx.fill();
  ctx.fillStyle = '#2a421a'; rr(ctx, L.gardenX, L.gardenY, L.gardenW, L.gardenH, 10); ctx.fill();
  // 6 beds (2x2 plots each) with wooden frames
  for (let bed = 0; bed < 6; bed++) {
    const bc = (bed % 3) * 2, br = Math.floor(bed / 3) * 2;
    const r0 = plotRect(bc, br);
    const r1 = plotRect(bc + 1, br + 1);
    ctx.fillStyle = '#6d4c2f';
    rr(ctx, r0.x - 6, r0.y - 6, (r1.x + r1.w) - r0.x + 12, (r1.y + r1.h) - r0.y + 12, 10); ctx.fill();
    ctx.fillStyle = '#4a3520';
    rr(ctx, r0.x - 2, r0.y - 2, (r1.x + r1.w) - r0.x + 4, (r1.y + r1.h) - r0.y + 4, 8); ctx.fill();
  }
  // plots
  state.plots.forEach((plot, i) => {
    const col = i % COLS, row = Math.floor(i / COLS);
    const r = plotRect(col, row);
    const hover = state.hoverPlot === i;
    ctx.fillStyle = hover ? '#7a5230' : '#5d3f24';
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    // soil texture dots
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let d = 0; d < 6; d++) {
      ctx.beginPath(); ctx.arc(r.x + 14 + ((d * 37 + i * 11) % 96), r.y + 18 + ((d * 53 + i * 7) % 116), 2.5, 0, Math.PI * 2); ctx.fill();
    }
    // moisture bar
    const mw = (r.w - 20) * (plot.moisture / 100);
    ctx.fillStyle = '#2e2118'; rr(ctx, r.x + 10, r.y + r.h - 16, r.w - 20, 8, 4); ctx.fill();
    ctx.fillStyle = plot.moisture > GROWTH_NEEDS_MOISTURE ? '#4fc3f7' : '#b0bec5';
    if (mw > 2) { rr(ctx, r.x + 10, r.y + r.h - 16, mw, 8, 4); ctx.fill(); }
    if (plot.weed) {
      ctx.fillStyle = '#558b2f';
      for (const dx of [-14, 0, 14]) {
        ctx.beginPath(); ctx.moveTo(r.x + r.w / 2 + dx, r.y + 70);
        ctx.quadraticCurveTo(r.x + r.w / 2 + dx - 6, r.y + 40, r.x + r.w / 2 + dx - 10, r.y + 28);
        ctx.quadraticCurveTo(r.x + r.w / 2 + dx, r.y + 42, r.x + r.w / 2 + dx + 10, r.y + 28);
        ctx.quadraticCurveTo(r.x + r.w / 2 + dx + 6, r.y + 40, r.x + r.w / 2 + dx, r.y + 70);
        ctx.fill();
      }
      text(ctx, 'WEED', r.x + r.w / 2, r.y + 92, 12, '#c5e1a5', 'center', 'bold');
    } else if (plot.crop) {
      const stage = stageIndex(plot);
      drawPlant(ctx, plot.crop, stage, r.x + r.w / 2, r.y + r.h - 34, 1.15, { withered: plot.withered });
      if (plot.withered) {
        text(ctx, 'WITHERED', r.x + r.w / 2, r.y + 26, 11, '#d7ccc8', 'center', 'bold');
      } else if (isMature(plot)) {
        const pulse = 0.6 + 0.4 * Math.sin(state.time / 180);
        ctx.fillStyle = `rgba(255,213,79,${pulse})`;
        rr(ctx, r.x + r.w / 2 - 34, r.y + 8, 68, 20, 10); ctx.fill();
        text(ctx, '★ RIPE ★', r.x + r.w / 2, r.y + 23, 12, '#4a3500', 'center', 'bold');
      } else {
        text(ctx, CROPS[plot.crop].name, r.x + r.w / 2, r.y + 22, 12, '#e8f5d6', 'center', 'bold');
        const pct = Math.round(plot.growth * 100);
        text(ctx, `${pct}%`, r.x + r.w / 2, r.y + 38, 11, '#b9d89a', 'center');
      }
      if (plot.pest) {
        ctx.fillStyle = '#212121';
        for (const [dx, dy] of [[-16, -8], [0, -16], [16, -6]]) {
          ctx.beginPath(); ctx.arc(r.x + r.w / 2 + dx, r.y + 52 + dy, 4, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#ff5252';
        ctx.beginPath(); ctx.arc(r.x + r.w - 14, r.y + 14, 11, 0, Math.PI * 2); ctx.fill();
        text(ctx, '!', r.x + r.w - 14, r.y + 18.5, 13, '#fff', 'center', 'bold');
        text(ctx, 'APHIDS!', r.x + r.w / 2, r.y + 108, 11, '#ff8a80', 'center', 'bold');
      }
      if (plot.sparkle > 0) {
        ctx.fillStyle = `rgba(255,255,150,${plot.sparkle / 30})`;
        ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 60, 26, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      text(ctx, '+ plant', r.x + r.w / 2, r.y + r.h / 2 + 4, 13, '#a1887f', 'center');
    }
    if (hover) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 3; rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke(); }
  });
  // winter snow tint
  if (seasonIdx === 3) {
    ctx.fillStyle = 'rgba(220,235,245,0.10)';
    ctx.fillRect(L.gardenX, L.gardenY, L.gardenW, L.gardenH);
  }
}

function drawRightPanel(ctx, state) {
  const L = LAYOUT;
  ctx.fillStyle = '#243d1f'; ctx.fillRect(L.rightX, L.topBar, L.rightW, L.H - L.topBar);
  ctx.fillStyle = '#3a5a2e'; ctx.fillRect(L.rightX, L.topBar, 3, L.H - L.topBar);
  let y = L.topBar + 26;
  text(ctx, '🌱 SEED SHOP  (click to buy)', L.rightX + 16, y, 15, '#cfe8b0', 'left', 'bold');
  y += 10;
  for (const id of CROP_IDS) {
    const crop = CROPS[id];
    const rowY = y + 8;
    const selected = state.selectedSeed === id;
    const afford = state.coins >= crop.seedCost;
    ctx.fillStyle = selected ? '#4a6b2f' : '#2c4a24';
    rr(ctx, L.rightX + 10, rowY, L.rightW - 20, 40, 6); ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2; rr(ctx, L.rightX + 10, rowY, L.rightW - 20, 40, 6); ctx.stroke(); }
    drawPlant(ctx, id, 4, L.rightX + 36, rowY + 34, 0.55);
    text(ctx, crop.name, L.rightX + 58, rowY + 17, 14, '#fff', 'left', 'bold');
    text(ctx, `${crop.growthDays}d · ${crop.affinity[seasonOf(state.day)] >= 2 ? '★ in season' : crop.affinity[seasonOf(state.day)] === 0 ? '✕ dies' : 'ok'}`, L.rightX + 58, rowY + 33, 11, '#b9d89a');
    text(ctx, `x${state.seeds[id]}`, L.rightX + L.rightW - 66, rowY + 17, 14, '#fff', 'right', 'bold');
    text(ctx, `${crop.seedCost}c`, L.rightX + L.rightW - 66, rowY + 33, 12, afford ? '#ffd54f' : '#ff8a80', 'right');
    y += 46;
  }
  y += 6;
  text(ctx, '🧺 HARVEST BASKET', L.rightX + 16, y + 16, 15, '#cfe8b0', 'left', 'bold');
  y += 24;
  const entries = Object.entries(state.harvest).filter(([, n]) => n > 0);
  if (entries.length === 0) {
    text(ctx, 'Empty — harvest ripe crops!', L.rightX + 16, y + 18, 13, '#8aa872');
    y += 24;
  } else {
    for (const [id, n] of entries) {
      const crop = CROPS[id];
      drawPlant(ctx, id, 4, L.rightX + 32, y + 26, 0.45);
      text(ctx, `${crop.name} x${n}`, L.rightX + 52, y + 20, 14, '#fff');
      text(ctx, `${n * sellPrice(state, id)}c`, L.rightX + L.rightW - 16, y + 20, 14, '#ffd54f', 'right', 'bold');
      y += 28;
    }
  }
  // Sell button (above the bottom bar)
  const sellY = L.bottomY - 64;
  const hasHarvest = entries.length > 0;
  ctx.fillStyle = hasHarvest ? '#f9a825' : '#5d6b52';
  rr(ctx, L.rightX + 10, sellY, L.rightW - 20, 44, 8); ctx.fill();
  text(ctx, hasHarvest ? `SELL ALL — ${harvestValue(state)}c  (S)` : 'SELL ALL  (S)', L.rightX + L.rightW / 2, sellY + 29, 16, hasHarvest ? '#3e2700' : '#dfe8d2', 'center', 'bold');
  text(ctx, 'Prices rise +50% in season', L.rightX + L.rightW / 2, sellY + 58, 12, '#a8c98a', 'center');
}

function drawBottomBar(ctx, state) {
  const L = LAYOUT;
  ctx.fillStyle = '#1b2f17'; ctx.fillRect(0, L.bottomY, L.W, L.H - L.bottomY);
  ctx.fillStyle = '#3a5a2e'; ctx.fillRect(0, L.bottomY, L.W, 3);
  const tools = [
    { id: 'can', label: '1 · Watering Can', hint: 'Click a crop to water it' },
    { id: 'seeds', label: '2 · Seeds', hint: 'Click an empty plot to plant' },
    { id: 'harvest', label: '3 · Harvest', hint: 'Click ripe crops (or aphids!)' },
    { id: 'shovel', label: '4 · Shovel', hint: 'Clear weeds & withered plants' },
  ];
  let x = 16;
  for (const t of tools) {
    const selected = state.selectedTool === t.id;
    ctx.fillStyle = selected ? '#6b8e3a' : '#2c4a24';
    rr(ctx, x, L.bottomY + 12, 170, 46, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 2.5; rr(ctx, x, L.bottomY + 12, 170, 46, 8); ctx.stroke(); }
    if (t.id === 'can') drawCan(ctx, x + 24, L.bottomY + 36, 0.9);
    else if (t.id === 'seeds') drawPlant(ctx, state.selectedSeed, 1, x + 24, L.bottomY + 50, 0.9);
    else if (t.id === 'harvest') { ctx.fillStyle = '#ffd54f'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center'; ctx.fillText('🧺', x + 24, L.bottomY + 42); }
    else { ctx.fillStyle = '#bcaaa4'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'center'; ctx.fillText('⛏', x + 24, L.bottomY + 42); }
    text(ctx, t.label, x + 44, L.bottomY + 32, 14, '#fff', 'left', 'bold');
    text(ctx, selected ? t.hint : '', x + 44, L.bottomY + 50, 11, '#cfe8b0');
    x += 182;
  }
  // End Day button
  const bx = L.W - 220;
  ctx.fillStyle = '#2e7d32';
  rr(ctx, bx, L.bottomY + 12, 204, 46, 8); ctx.fill();
  ctx.strokeStyle = '#a5d6a7'; ctx.lineWidth = 2; rr(ctx, bx, L.bottomY + 12, 204, 46, 8); ctx.stroke();
  text(ctx, '☀ END DAY  (Space)', bx + 102, L.bottomY + 42, 17, '#fff', 'center', 'bold');
}

function drawMessages(ctx, state) {
  const L = LAYOUT;
  let y = L.bottomY - 14;
  for (const m of state.messages.slice(0, 4)) {
    const color = m.kind === 'good' ? '#c5e1a5' : m.kind === 'bad' ? '#ffab91' : m.kind === 'warn' ? '#ffe082' : '#e8f5d6';
    const w = ctx.measureText(m.text).width + 24;
    ctx.font = '13px system-ui, sans-serif';
    const mw = ctx.measureText(m.text).width + 24;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, L.gardenX + 4, y - 18, mw, 22, 6); ctx.fill();
    text(ctx, m.text, L.gardenX + 16, y - 2, 13, color);
    y -= 26;
  }
}

function drawParticles(ctx, state) {
  const L = LAYOUT;
  const raining = state.weather === 'rain' || state.weather === 'storm';
  const snowing = seasonOf(state.day) === 3 && (state.weather === 'cloudy' || state.weather === 'rain');
  if (raining || snowing) {
    ctx.strokeStyle = raining ? 'rgba(174,214,241,0.7)' : 'rgba(255,255,255,0.85)';
    ctx.lineWidth = raining ? 2 : 1.5;
    const n = raining ? 40 : 30;
    for (let i = 0; i < n; i++) {
      const px = L.gardenX + ((i * 173 + state.time * (raining ? 0.35 : 0.05)) % L.gardenW);
      const py = L.gardenY + ((i * 97 + state.time * (raining ? 0.9 : 0.25)) % L.gardenH);
      ctx.beginPath();
      if (raining) { ctx.moveTo(px, py); ctx.lineTo(px - 3, py + 12); }
      else { ctx.arc(px, py, 2.5, 0, Math.PI * 2); }
      ctx.stroke();
    }
  }
  // water drops from the can
  for (const p of state.particles) {
    p.life -= 1 / 60;
    const r = plotRect(p.col, p.row);
    const px = r.x + r.w / 2 + Math.sin(p.seed * 7 + state.time / 90) * 20;
    const py = r.y + 30 + (0.5 - p.life) * 90;
    ctx.fillStyle = `rgba(79,195,247,${Math.max(0, p.life * 2)})`;
    ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI * 2); ctx.fill();
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function drawCursorTool(ctx, state, ui) {
  if (state.selectedTool !== 'can') return;
  const { x, y } = state.cursor;
  if (x < LAYOUT.gardenX || x > LAYOUT.gardenX + LAYOUT.gardenW) return;
  if (y < LAYOUT.gardenY || y > LAYOUT.gardenY + LAYOUT.gardenH) return;
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawCan(ctx, x, y - 8, 1.1);
  ctx.restore();
}

function drawHelp(ctx) {
  const L = LAYOUT;
  ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fillRect(0, 0, L.W, L.H);
  ctx.fillStyle = '#243d1f'; rr(ctx, 340, 110, 600, 560, 14); ctx.fill();
  ctx.strokeStyle = '#6b8e3a'; ctx.lineWidth = 2; rr(ctx, 340, 110, 600, 560, 14); ctx.stroke();
  text(ctx, 'HOW TO PLAY', 640, 160, 28, '#ffd54f', 'center', 'bold');
  const lines = [
    'Grow a garden through all four seasons in 28 days.',
    'Reach 300 coins by the end of Day 28 to win.',
    '',
    '1 / 2 / 3 / 4 — pick a tool (can, seeds, harvest, shovel)',
    'Tab — cycle seed type · Click a seed to buy it',
    'Click a plot — use the selected tool there',
    'Space — end the day (crops grow, weather rolls in)',
    'S — sell everything in the harvest basket',
    'H — this help · M — mute · R — restart after the year ends',
    '',
    'Crops grow only in moist soil — water them!',
    'Each crop loves one season (grows 2×, sells +50%)',
    'and hates another (tomatoes die in winter frost).',
    'Rain waters for free. Storms can smash ripe crops.',
    'Aphids eat growth — click them to squash them.',
    'Weeds block empty plots — clear them with the shovel.',
  ];
  lines.forEach((line, i) => text(ctx, line, 380, 200 + i * 30, line === '' ? 10 : 16, line.startsWith('Crops') || line.startsWith('Each') || line.startsWith('and hates') || line.startsWith('Rain') || line.startsWith('Aphids') || line.startsWith('Weeds') ? '#cfe8b0' : '#e8f5d6'));
  text(ctx, 'Press H to close', 640, 640, 15, '#8aa872', 'center');
}

function drawEndScreen(ctx, state) {
  const L = LAYOUT;
  ctx.fillStyle = 'rgba(0,0,0,0.68)'; ctx.fillRect(0, 0, L.W, L.H);
  const won = state.phase === 'won';
  ctx.fillStyle = '#243d1f'; rr(ctx, 330, 150, 620, 440, 16); ctx.fill();
  ctx.strokeStyle = won ? '#ffd54f' : '#ff8a80'; ctx.lineWidth = 3; rr(ctx, 330, 150, 620, 440, 16); ctx.stroke();
  text(ctx, won ? '🏆 HARVEST FESTIVAL!' : '🥀 THE YEAR ENDS', 640, 220, 34, won ? '#ffd54f' : '#ffab91', 'center', 'bold');
  text(ctx, state.endReason, 640, 262, 16, '#e8f5d6', 'center');
  const s = state.stats;
  const rows = [
    ['Final coins', `${state.coins}c`],
    ['Harvest value left', `${harvestValue(state)}c`],
    ['Crops planted', `${s.planted}`],
    ['Crops harvested', `${s.harvested}`],
    ['Coins earned selling', `${s.earned}c`],
    ['Aphids squashed', `${s.pestsSquashed}`],
    ['Weeds cleared', `${s.weedsCleared}`],
  ];
  rows.forEach(([k, v], i) => {
    text(ctx, k, 420, 310 + i * 32, 16, '#cfe8b0');
    text(ctx, v, 860, 310 + i * 32, 16, '#fff', 'right', 'bold');
  });
  text(ctx, 'Press R to plant a new year', 640, 556, 16, '#8aa872', 'center');
}
