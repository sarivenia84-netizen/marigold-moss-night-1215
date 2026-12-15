// HUD chrome for "Marigold & Moss": the top status bar (scene title, remaining
// counter, closing-time sun dial, brass bells, combo readout) and the ledger
// cards shown between dioramas. All drawing is pure painter work driven by
// `state` - no DOM access, no timers of its own.
import { SCENES } from './differences.js';

const BAR_H = 64;
const TEAL = '#143a3c';
const TEAL_DARK = '#0d2b2d';
const CREAM = '#f6ecd2';
const GOLD = '#f0b545';
const GOLD_SOFT = '#ffd98a';
const BRASS = '#c9962e';
const INK = '#1e4b4c';
const PARCHMENT = '#f3e6c8';
const SHADE = '#b9a878';

// Flatten whatever shape `state.found` takes (Set, array of ids, array of diff
// objects, or an id-keyed record) into a Set of difference ids.
export function collectFoundIds(state) {
  const ids = new Set();
  const raw = state && state.found;
  if (!raw) return ids;
  const push = (v) => {
    const id = typeof v === 'string' ? v : v && v.id;
    if (typeof id === 'string') ids.add(id);
  };
  if (raw instanceof Set) {
    for (const v of raw) push(v);
  } else if (Array.isArray(raw)) {
    for (const v of raw) push(v);
  } else if (typeof raw === 'object') {
    for (const key of Object.keys(raw)) if (raw[key]) ids.add(key);
  }
  return ids;
}

// Difference ids look like "s3d5": the digit right after "s" is the 1-based
// scene number.
export function sceneNumOf(id) {
  const m = /^s(\d+)/.exec(String(id || ''));
  return m ? parseInt(m[1], 10) - 1 : -1;
}

export function sceneIndex(state) {
  const i = (state && state.scene) | 0;
  return Math.max(0, Math.min(SCENES.length - 1, i));
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.round((seconds || 0) * 10) / 10);
  const whole = Math.floor(s);
  const m = Math.floor(whole / 60);
  const rest = whole % 60;
  const tenth = Math.floor((s - whole) * 10);
  return m + ':' + String(rest).padStart(2, '0') + '.' + tenth + 's';
}

function starPoints(cx, cy, r) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return pts;
}

function drawStar(p, cx, cy, r, filled) {
  if (filled) {
    p.circle(cx, cy, r * 0.8, GOLD_SOFT, 0.35);
    p.poly(starPoints(cx, cy, r), GOLD);
  } else {
    p.poly(starPoints(cx, cy, r), SHADE, 0.35);
  }
}

// A little half-arc horizon with a sun disc that slides along it as the shop
// closes (sunT 0 = wide morning, sunT 1 = set).
function drawSunDial(p, cx, cy, sunT) {
  const R = 19;
  const clamped = Math.max(0, Math.min(1, sunT || 0));
  let prev = null;
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI + (i / 16) * Math.PI;
    const x = cx + Math.cos(a) * R;
    const y = cy + Math.sin(a) * R;
    if (prev) p.line(prev[0], prev[1], x, y, CREAM, 2, 0.55);
    prev = [x, y];
  }
  p.line(cx - R - 5, cy, cx + R + 5, cy, CREAM, 1, 0.35);
  const a = Math.PI + clamped * Math.PI;
  const sx = cx + Math.cos(a) * R;
  const sy = cy + Math.sin(a) * R;
  const warm = clamped > 0.7 ? '#e8734a' : GOLD_SOFT;
  p.circle(sx, sy, 8, warm, 0.3 + 0.25 * clamped);
  p.circle(sx, sy, 4.5, warm);
}

// Three brass hand-bells; `state.bells` holds how many are still unspent.
function drawBells(p, x, y, bells) {
  const remaining = bells == null ? 3 : Math.max(0, Math.min(3, bells));
  for (let i = 0; i < 3; i++) {
    const lit = i < remaining;
    const bx = x + i * 24;
    p.circle(bx, y, 9, BRASS, lit ? 1 : 0.22);
    p.circle(bx, y, 9, TEAL_DARK, lit ? 0 : 0.3);
    p.poly([[bx - 4.5, y + 3], [bx + 4.5, y + 3], [bx + 2.5, y - 3.5], [bx - 2.5, y - 3.5]],
      lit ? '#5c3d10' : '#31494a', lit ? 1 : 0.35);
    p.rect(bx - 5.5, y + 3, 11, 2, lit ? '#5c3d10' : '#31494a', lit ? 1 : 0.35, 1);
    p.circle(bx, y + 6.5, 1.6, lit ? '#5c3d10' : '#31494a', lit ? 1 : 0.35);
  }
}

export function drawHud(p, state) {
  const W = p.width;
  const idx = sceneIndex(state);
  const scene = SCENES[idx];
  const found = collectFoundIds(state);
  let foundHere = 0;
  for (const id of found) if (sceneNumOf(id) === idx) foundHere++;
  const remaining = Math.max(0, scene.diffs.length - foundHere);

  // Bar.
  p.rect(0, 0, W, BAR_H, TEAL);
  p.rect(0, 0, W, 3, TEAL_DARK);
  p.rect(0, BAR_H - 3, W, 3, BRASS, 0.85);
  p.rect(0, BAR_H - 5, W, 1, GOLD_SOFT, 0.4);

  // Left: scene name and subtitle.
  p.text(scene.name, 16, 23, 15, CREAM);
  p.text(scene.subtitle, 16, 45, 10, CREAM, 'left', 0.7);

  // Center: the big remaining counter.
  p.text(remaining + ' of ' + scene.diffs.length + ' left', W / 2, 33, 26, GOLD, 'center', 1, 700);

  // Right cluster: sun dial, bells, combo indicator.
  const rx = W - 16;
  if ((state.combo || 0) >= 2) {
    p.text('COMBO X' + state.combo, rx, 16, 12, GOLD_SOFT, 'right');
  } else {
    p.text('PRESS H FOR A HINT', rx, 16, 10, CREAM, 'right', 0.5);
  }
  drawSunDial(p, W - 252, 40, state.sunT);
  drawBells(p, W - 196, 38, state.bells);
}

function drawLedgerCard(p, state, x, y, cw, ch, scene) {
  const cx = x + cw / 2;
  p.text(scene.name.toUpperCase(), cx, y + 46, 21, INK, 'center', 1, 700);
  p.text('DIORAMA CLEARED', cx, y + 74, 10, BRASS, 'center', 0.9);

  p.text('ELAPSED TIME  ' + formatClock(state.elapsedSec), cx, y + 108, 13, INK, 'center');

  // Star row: 1-3 gold stars.
  const stars = Math.max(0, Math.min(3, state.stars | 0));
  for (let i = 0; i < 3; i++) {
    drawStar(p, cx + (i - 1) * 48, y + 156, 17, i < stars);
  }

  const total = collectFoundIds(state).size;
  p.text('TOTAL FINDS SO FAR: ' + total + ' OF 40', cx, y + 202, 12, INK, 'center', 0.85);

  p.text('PRESS ENTER TO OPEN THE NEXT DIORAMA', cx, y + ch - 32, 11, BRASS, 'center', 0.85);
}

function drawFinaleCard(p, state, x, y, cw, ch) {
  const cx = x + cw / 2;
  const totalDiffs = SCENES.reduce((n, s) => n + s.diffs.length, 0);
  p.text('EVERY DIORAMA CLEARED', cx, y + 40, 20, INK, 'center', 1, 700);
  p.text('TOTAL TIME  ' + formatClock(state.totalElapsedSec != null ? state.totalElapsedSec : state.elapsedSec),
    cx, y + 70, 12, INK, 'center');
  p.text('ALL ' + totalDiffs + ' DIFFERENCES FOUND', cx, y + 92, 12, INK, 'center', 0.85);

  // Per-scene star ledger.
  const per = Array.isArray(state.starsByScene) ? state.starsByScene : [];
  for (let i = 0; i < SCENES.length; i++) {
    const ry = y + 122 + i * 24;
    p.text((i + 1) + '. ' + SCENES[i].name, x + 84, ry, 11, INK, 'left', 0.9);
    const n = Math.max(0, Math.min(3, per[i] | 0));
    for (let s = 0; s < 3; s++) {
      drawStar(p, x + cw - 116 + s * 26, ry, 9, s < n);
    }
  }

  p.text('THE SHOP IS CLOSED - THANK YOU FOR NOTICEING', cx, y + ch - 30, 12, '#8a4a18', 'center', 0.95);
}

export function drawCard(p, state) {
  const W = p.width;
  const H = p.height;
  const cw = 600;
  const ch = 300;
  const x = (W - cw) / 2;
  const y = (H - ch) / 2;

  // Drop shadow, parchment, brass border.
  p.rect(x + 7, y + 9, cw, ch, '#0c2426', 0.35, 16);
  p.rect(x, y, cw, ch, PARCHMENT, 1, 16);
  p.rect(x + 6, y + 6, cw - 12, 2, BRASS, 0.65, 1);
  p.rect(x + 6, y + ch - 8, cw - 12, 2, BRASS, 0.65, 1);
  p.rect(x + 6, y + 6, 2, ch - 12, BRASS, 0.65, 1);
  p.rect(x + cw - 8, y + 6, 2, ch - 12, BRASS, 0.65, 1);
  // A few faint age spots on the parchment.
  p.circle(x + 60, y + ch - 52, 14, '#c9a86a', 0.12);
  p.circle(x + cw - 74, y + 46, 10, '#c9a86a', 0.1);

  if (state.phase === 'finale') {
    drawFinaleCard(p, state, x, y, cw, ch);
  } else {
    drawLedgerCard(p, state, x, y, cw, ch, SCENES[sceneIndex(state)]);
  }
}