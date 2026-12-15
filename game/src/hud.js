// HUD and cards for "Marigold & Moss": the 64px top status bar (scene title,
// remaining-differences counter, combo/hint cluster, closing-time sun dial,
// lantern rail with refill flash, and the combo chain meter) plus the
// parchment ledger card and the finale card. Pure painter work driven by
// `state` alone - no DOM, no randomness.

import { SCENES } from './differences.js';

const CREAM = '#f6ecd2';
const TEAL = '#143a3c';
const TEAL_EDGE = '#0d2b2d';
const BRASS = '#c9962e';
const BRASS_DEEP = '#8f631d';
const GOLD = '#f0b545';
const GOLD_SOFT = '#ffd98a';
const EMBER = '#e8734a';
const INK = '#1e4b4c';
const RUST = '#8a4a18';
const PARCHMENT = '#f3e6c8';
const SPENT_METAL = '#5f6d5c';
const SHADE = '#d3c194';

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// ---- found-id plumbing ----

function entryId(entry) {
  if (entry == null) return null;
  if (typeof entry === 'object' && entry.id != null) return String(entry.id);
  return String(entry);
}

// Flatten state.found (a Set, an array of ids, an array of objects with .id,
// or an id-keyed record of truthy values) into a Set of string ids.
export function collectFoundIds(state) {
  const ids = new Set();
  const found = state ? state.found : null;
  if (!found) return ids;
  if (found instanceof Set || Array.isArray(found)) {
    for (const entry of found) {
      const id = entryId(entry);
      if (id != null) ids.add(id);
    }
  } else if (typeof found === 'object') {
    for (const key of Object.keys(found)) {
      if (found[key]) ids.add(String(key));
    }
  }
  return ids;
}

// "s3d5" -> 2 (the 0-based scene index); -1 when the id matches no scene.
export function sceneNumOf(id) {
  const m = /^s(\d)/.exec(String(id == null ? '' : id));
  return m ? Number(m[1]) - 1 : -1;
}

// The current scene index, clamped into the SCENES table.
export function sceneIndex(state) {
  return clamp(state ? state.scene | 0 : 0, 0, SCENES.length - 1);
}

// "M:SS.Ts" - minutes, zero-padded seconds, one tenth digit.
export function formatClock(seconds) {
  const tenths = Math.max(0, Math.floor((Number(seconds) || 0) * 10));
  const m = Math.floor(tenths / 600);
  const s = Math.floor((tenths % 600) / 10);
  const t = tenths % 10;
  return `${m}:${String(s).padStart(2, '0')}.${t}s`;
}

function totalDiffs() {
  return SCENES.reduce((sum, sc) => sum + sc.diffs.length, 0);
}

// ---- stars ----

// A 10-point star polygon: outer radius r, inner r*0.45, first point at -PI/2.
function starPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return pts;
}

function drawStar(p, cx, cy, r, filled) {
  if (filled) {
    p.circle(cx, cy, r * 1.2, GOLD_SOFT, 0.22);
    p.poly(starPoints(cx, cy, r), GOLD, 1);
  } else {
    p.poly(starPoints(cx, cy, r), SHADE, 0.55);
  }
}

// ---- HUD: sun dial, lantern rail, chain meter ----

// A half-circle horizon of 16 cream segments with a sun disc sliding along it.
function drawSunDial(p, state) {
  const cx = p.width - 252;
  const cy = 40;
  const r = 19;
  p.line(cx - r - 3, cy, cx + r + 3, cy, CREAM, 1.5, 0.55);
  for (let i = 0; i < 16; i++) {
    const a0 = Math.PI - (Math.PI * i) / 16;
    const a1 = Math.PI - (Math.PI * (i + 0.6)) / 16;
    p.line(
      cx + Math.cos(a0) * r, cy - Math.sin(a0) * r,
      cx + Math.cos(a1) * r, cy - Math.sin(a1) * r,
      CREAM, 1.6, 0.7,
    );
  }
  const sunT = clamp(state.sunT || 0, 0, 1);
  const a = Math.PI - Math.PI * sunT;
  const sx = cx + Math.cos(a) * r;
  const sy = cy - Math.sin(a) * r;
  const sun = sunT > 0.7 ? EMBER : GOLD_SOFT;
  p.circle(sx, sy, 8, sun, 0.28);
  p.circle(sx, sy, 4.5, sun, 0.95);
}

function drawLitLantern(p, lx, topY) {
  const cy = topY + 13;
  p.circle(lx, cy, 13, GOLD_SOFT, 0.13);                 // soft glow
  p.ring(lx, topY + 2, 2.5, BRASS, 1.5, 0.9);            // hanging ring
  p.rect(lx - 5, topY + 5, 10, 2.5, BRASS, 1, 1);        // cap
  p.rect(lx - 5, topY + 7, 10, 12, BRASS, 1, 2);         // brass body
  p.rect(lx - 3.5, topY + 8.5, 7, 9, '#2b2416', 1, 1);   // dark glass
  p.circle(lx, topY + 13, 2, GOLD_SOFT, 0.95);           // flame dot
}

function drawSpentLantern(p, lx, topY) {
  p.ring(lx, topY + 2, 2.5, SPENT_METAL, 1.2, 0.45);    // hollow ring
  // Hollow shell: a faint wash framed by four thin dim-metal edges.
  p.rect(lx - 5, topY + 6, 10, 12, SPENT_METAL, 0.2, 2);
  p.rect(lx - 5, topY + 6, 10, 1.6, SPENT_METAL, 0.55, 1);
  p.rect(lx - 5, topY + 16.4, 10, 1.6, SPENT_METAL, 0.55, 1);
  p.rect(lx - 5, topY + 6, 1.6, 12, SPENT_METAL, 0.55, 1);
  p.rect(lx + 3.4, topY + 6, 1.6, 12, SPENT_METAL, 0.55, 1);
}

function drawLanternRail(p, state) {
  const railX = p.width - 206;
  const railY = 24;
  const lit = clamp(state.bells | 0, 0, 3);
  // The brass rod the tokens hang from.
  p.rect(railX - 11, railY - 2, 2 * 26 + 22, 3, BRASS, 0.9, 1);
  for (let i = 0; i < 3; i++) {
    const lx = railX + i * 26;
    if (i < lit) drawLitLantern(p, lx, railY);
    else drawSpentLantern(p, lx, railY);
  }
  // Refill flash: fade in over 120ms, hold, then fade out over the last 400ms.
  const flashAt = state.lanternFlashAt || 0;
  const age = (state.nowMs || 0) - flashAt;
  if (flashAt > 0 && age >= 0 && age <= 1300) {
    const fade = Math.min(1, age / 120) * (age > 900 ? Math.max(0, (1300 - age) / 400) : 1);
    const midX = railX + 26;
    p.circle(midX, railY + 11, 32, GOLD_SOFT, 0.2 * fade);
    p.circle(midX, railY + 11, 21, GOLD, 0.16 * fade);
    p.text('+1 REFILLED', midX, railY + 32, 9, GOLD, 'center', fade, 700);
  }
}

function drawChainMeter(p, state) {
  const shown = clamp(Math.max(state.combo | 0, state.chainFill || 0), 0, 5);
  const x = p.width / 2 - 92;
  const y = 50;
  const w = 120;
  const h = 7;
  p.rect(x - 1, y - 1, w + 2, h + 2, TEAL_EDGE, 0.9, 2);   // dark rim
  p.rect(x, y, w, h, '#0f3134', 1, 1.5);                   // empty track
  for (let i = 1; i < 5; i++) {                            // faint segment ticks
    p.rect(x + i * (w / 5) - 0.5, y + 1, 1, h - 2, CREAM, 0.14);
  }
  const fill = (w * shown) / 5;
  if (fill > 0.5) {
    const hot = shown >= 4.5;
    if (hot) p.rect(x - 2, y - 2, fill + 4, h + 4, GOLD_SOFT, 0.22, 3);
    p.rect(x, y, fill, h, hot ? GOLD_SOFT : GOLD, 1, 1.5);
  }
  // The xN badge riding 16px to the right of the track.
  const active = shown >= 0.5;
  const n = clamp(Math.ceil(shown), 1, 5);
  const bcx = x + w + 24;
  const bcy = y + h / 2;
  p.circle(bcx, bcy, 9, active ? GOLD : TEAL_EDGE, 1);
  p.ring(bcx, bcy, 9, active ? '#8a5c12' : '#0a2224', 1.2, 0.8);
  p.text(`x${n}`, bcx, bcy + 0.5, 9, active ? '#241a06' : CREAM, 'center', 1, 700);
}

// ---- the top bar ----

export function drawHud(p, state) {
  const W = p.width;
  const idx = sceneIndex(state);
  const scene = SCENES[idx];
  let sceneFound = 0;
  for (const id of collectFoundIds(state)) {
    if (sceneNumOf(id) === idx) sceneFound++;
  }
  const remaining = Math.max(0, scene.diffs.length - sceneFound);

  // Bar: teal field, darker top edge, gold hairline over the brass foot.
  p.rect(0, 0, W, 64, TEAL);
  p.rect(0, 0, W, 6, TEAL_EDGE);
  p.rect(0, 57, W, 2, GOLD_SOFT, 0.35);
  p.rect(0, 60, W, 4, BRASS);

  // Left: where we are.
  p.text(scene.name, 16, 23, 15, CREAM);
  p.text(scene.subtitle, 16, 43, 10, CREAM, 'left', 0.7);

  // Center: how much of this diorama is left.
  p.text(`${remaining} of ${scene.diffs.length} left`, W / 2, 23, 26, GOLD, 'center', 1, 700);

  // Right cluster: the live combo, or the hint reminder.
  const combo = state.combo | 0;
  if (combo >= 2) p.text(`COMBO x${combo}`, W - 16, 23, 12, GOLD_SOFT, 'right', 1, 700);
  else p.text('PRESS H FOR A HINT', W - 16, 23, 10, CREAM, 'right', 0.5);

  drawSunDial(p, state);
  drawLanternRail(p, state);
  drawChainMeter(p, state);
}

// ---- parchment cards ----

function cardFrame(p) {
  const w = 600;
  const h = 300;
  const x = Math.round(p.width / 2 - w / 2);
  const y = Math.round(p.height / 2 - h / 2);
  // Drop shadow, parchment, brass inner border strips, two age spots.
  p.rect(x + 6, y + 9, w, h, '#0c2426', 0.32, 10);
  p.rect(x, y, w, h, PARCHMENT, 1, 10);
  p.rect(x + 8, y + 8, w - 16, 2, BRASS_DEEP, 0.5);
  p.rect(x + 8, y + h - 10, w - 16, 2, BRASS_DEEP, 0.5);
  p.rect(x + 8, y + 8, 2, h - 16, BRASS_DEEP, 0.5);
  p.rect(x + w - 10, y + 8, 2, h - 16, BRASS_DEEP, 0.5);
  p.circle(x + w - 96, y + 64, 27, SHADE, 0.3);
  p.circle(x + 74, y + h - 74, 35, SHADE, 0.22);
  return { x, y, w, h };
}

function drawFinaleCard(p, state, box) {
  const { x, y, w, h } = box;
  const cx = x + w / 2;
  p.text('EVERY DIORAMA CLEARED', cx, y + 34, 20, INK, 'center', 1, 700);
  const clock = formatClock(state.totalElapsedSec != null ? state.totalElapsedSec : state.elapsedSec);
  p.text(`TOTAL TIME ${clock}`, cx, y + 60, 12, INK, 'center', 0.9);
  p.text(`ALL ${totalDiffs()} DIFFERENCES FOUND`, cx, y + 80, 12, INK, 'center', 0.85);
  p.text(`FIND SCORE ${state.score | 0}`, cx, y + 104, 14, RUST, 'center', 1, 700);
  const starsByScene = Array.isArray(state.starsByScene) ? state.starsByScene : [];
  SCENES.forEach((sc, i) => {
    const ry = y + 134 + i * 22;
    p.text(`${i + 1}. ${sc.name}`, x + 84, ry, 11, INK, 'left', 0.9);
    const got = clamp(starsByScene[i] | 0, 0, 3);
    for (let s = 0; s < 3; s++) {
      drawStar(p, x + w - 116 + s * 26, ry, 9, s < got);
    }
  });
  p.text('THE SHOP IS CLOSED - THANK YOU FOR NOTICEING', cx, y + h - 22, 12, RUST, 'center', 0.95);
}

function drawLedgerCard(p, state, box) {
  const { x, y, w, h } = box;
  const cx = x + w / 2;
  const scene = SCENES[sceneIndex(state)];
  p.text(scene.name.toUpperCase(), cx, y + 44, 21, INK, 'center', 1, 700);
  p.text('DIORAMA CLEARED', cx, y + 70, 10, BRASS_DEEP, 'center', 0.9);
  p.text(`ELAPSED TIME  ${formatClock(state.elapsedSec || 0)}`, cx, y + 94, 13, INK, 'center');
  const stars = clamp(state.stars | 0, 0, 3);
  for (let s = 0; s < 3; s++) {
    drawStar(p, cx - 48 + s * 48, y + 152, 17, s < stars);
  }
  p.text(`TOTAL FINDS SO FAR: ${collectFoundIds(state).size} OF ${totalDiffs()}`, cx, y + 212, 12, INK, 'center', 0.9);
  p.text('PRESS ENTER TO OPEN THE NEXT DIORAMA', cx, y + h - 34, 11, BRASS_DEEP, 'center', 0.9);
}

export function drawCard(p, state) {
  const box = cardFrame(p);
  if (state.phase === 'finale') drawFinaleCard(p, state, box);
  else drawLedgerCard(p, state, box);
}