// HUD chrome for "Marigold & Moss": the top status bar (scene title, remaining
// counter, closing-time sun dial, lantern rail, combo chain meter, combo
// readout) and the ledger cards shown between dioramas. All drawing is pure
// painter work driven by `state` - no DOM access, no timers of its own.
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

// One brass lantern token on the rail. Lit lanterns carry a warm glow in the
// glass; spent ones are drawn dim and hollow. cx/cy is the glass-body centre.
function drawLantern(p, cx, cy, lit) {
  const metal = lit ? BRASS : '#4c5c54';
  const trim = lit ? '#8a6420' : '#3a4c46';
  if (lit) p.circle(cx, cy + 1, 11, GOLD_SOFT, 0.28);
  // Hanging loop and cap.
  p.ring(cx, cy - 12, 2.6, metal, 1.6, lit ? 1 : 0.55);
  p.poly([[cx - 7, cy - 8], [cx + 7, cy - 8], [cx + 4, cy - 11], [cx - 4, cy - 11]],
    metal, lit ? 1 : 0.55);
  if (lit) {
    // Filled body with a burning wick.
    p.rect(cx - 6, cy - 8, 12, 15, trim, 1, 3);
    p.rect(cx - 4.5, cy - 6.5, 9, 12, '#3d2c0c', 1, 2);
    p.circle(cx, cy + 0.5, 4.2, GOLD, 0.95);
    p.circle(cx, cy + 1, 2, '#fff3d0', 1);
  } else {
    // Hollow shell: dim tint plus an outline ring, no glow.
    p.rect(cx - 6, cy - 8, 12, 15, '#22403f', 0.5, 3);
    p.ring(cx, cy, 7.5, metal, 1.2, 0.5);
  }
  // Foot.
  p.rect(cx - 7, cy + 7, 14, 2.4, metal, lit ? 1 : 0.55, 1);
}

// The lantern rail replaces the old bells display: three tokens on a brass
// rod, `state.bells` still counting the unspent hint pulses. Right after a
// scene clear (`state.lanternFlashAt`) the rail flashes gold and shows a
// small "+1 refilled" ribbon while the fresh lanterns settle in.
function drawLanternRail(p, state) {
  const W = p.width;
  const cx0 = W - 206;
  const cy = 24;
  const remaining = state.bells == null ? 3 : Math.max(0, Math.min(3, state.bells | 0));
  // The rod the lanterns hang from.
  p.rect(cx0 - 12, 7, 78, 2, BRASS, 0.6, 1);
  for (let i = 0; i < 3; i++) drawLantern(p, cx0 + i * 26, cy, i < remaining);

  const flashAt = state.lanternFlashAt || 0;
  const age = (state.nowMs || 0) - flashAt;
  if (!flashAt || age < 0 || age >= 1300) return;
  const fade = age > 900 ? Math.max(0, (1300 - age) / 400) : Math.min(1, age / 120);
  const pulse = 0.75 + 0.25 * Math.sin((state.nowMs || 0) / 70);
  for (let i = 0; i < 3; i++) {
    p.circle(cx0 + i * 26, cy + 1, 14 + 2 * pulse, GOLD_SOFT, 0.3 * fade * pulse);
  }
  const bx = cx0 + 26;
  p.rect(bx - 46, 43, 92, 15, '#7a5410', 0.5 * fade, 7);
  p.rect(bx - 45, 41, 90, 15, GOLD, 0.95 * fade, 7);
  p.rect(bx - 38, 53, 76, 2, '#7a5410', 0.7 * fade, 1);
  p.text('+1 REFILLED', bx, 48.5, 8, '#3d2a06', 'center', fade);
}

// The combo chain meter: a short bar under the remaining counter that fills
// with the streak (capped at 5 segments) and carries an x1..x5 multiplier
// badge at its end. `state.chainFill` eases behind the logical combo in
// game.js so a broken combo drains out of the bar visibly; staged states
// without it simply show the raw combo.
function drawChainMeter(p, state) {
  const W = p.width;
  const shown = Math.max(0, Math.min(5, Math.max(state.combo | 0, state.chainFill || 0)));
  const level = Math.min(5, Math.max(1, Math.ceil(shown - 0.001)));
  const x0 = W / 2 - 92;
  const y0 = 50;
  const trackW = 120;
  const trackH = 7;
  // Track, rim and segment ticks.
  p.rect(x0 - 2, y0 - 2, trackW + 4, trackH + 4, TEAL_DARK, 0.85, 5);
  p.rect(x0, y0, trackW, trackH, '#0a2224', 0.9, 3);
  for (let i = 1; i < 5; i++) {
    p.rect(x0 + (trackW * i) / 5, y0, 1, trackH, CREAM, 0.18);
  }
  // Fill; the top stage gets a soft halo.
  const fw = (trackW * shown) / 5;
  if (fw > 0.5) {
    const hot = shown >= 4.5;
    p.rect(x0, y0, fw, trackH, hot ? GOLD_SOFT : GOLD, 0.95, 3);
    if (hot) p.rect(x0, y0 - 1, fw, trackH + 2, GOLD_SOFT, 0.25, 4);
  }
  // Multiplier badge at the bar's right end.
  const bx = x0 + trackW + 16;
  const by = y0 + trackH / 2;
  const active = shown >= 0.5;
  p.circle(bx, by, 9, active ? GOLD : TEAL_DARK, active ? 1 : 0.7);
  p.ring(bx, by, 9, active ? '#8a6420' : '#31494a', 1.5, active ? 1 : 0.6);
  p.text('x' + level, bx, by + 0.5, 9, active ? '#3d2a06' : CREAM, 'center', active ? 1 : 0.55);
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

  // Right cluster: sun dial, lantern rail, combo indicator.
  const rx = W - 16;
  if ((state.combo || 0) >= 2) {
    p.text('COMBO X' + state.combo, rx, 16, 12, GOLD_SOFT, 'right');
  } else {
    p.text('PRESS H FOR A HINT', rx, 16, 10, CREAM, 'right', 0.5);
  }
  drawSunDial(p, W - 252, 40, state.sunT);
  drawLanternRail(p, state);

  // The chain meter sits directly under the remaining counter.
  drawChainMeter(p, state);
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
  const allDiffs = SCENES.reduce((n, s) => n + s.diffs.length, 0);
  p.text('TOTAL FINDS SO FAR: ' + total + ' OF ' + allDiffs, cx, y + 202, 12, INK, 'center', 0.85);

  p.text('PRESS ENTER TO OPEN THE NEXT DIORAMA', cx, y + ch - 32, 11, BRASS, 'center', 0.85);
}

function drawFinaleCard(p, state, x, y, cw, ch) {
  const cx = x + cw / 2;
  const totalDiffs = SCENES.reduce((n, s) => n + s.diffs.length, 0);
  p.text('EVERY DIORAMA CLEARED', cx, y + 40, 20, INK, 'center', 1, 700);
  p.text('TOTAL TIME  ' + formatClock(state.totalElapsedSec != null ? state.totalElapsedSec : state.elapsedSec),
    cx, y + 70, 12, INK, 'center');
  p.text('ALL ' + totalDiffs + ' DIFFERENCES FOUND', cx, y + 92, 12, INK, 'center', 0.85);

  // Find score: every find paid out its chain-multiplier at the time.
  p.text('FIND SCORE  ' + (state.score | 0), cx, y + 113, 14, '#8a4a18', 'center', 1, 700);

  // Per-scene star ledger.
  const per = Array.isArray(state.starsByScene) ? state.starsByScene : [];
  for (let i = 0; i < SCENES.length; i++) {
    const ry = y + 136 + i * 22;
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