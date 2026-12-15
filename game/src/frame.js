// Frame compositor for "Marigold & Moss": paints the whole 960x500 stage —
// backdrop, HUD, the two teal-moulded diorama panels, found-difference
// markers, hint sparkles, the find/combo ribbons, confetti, the magnifier
// lens, the closing-time vignette, and the ledger/finale cards on top.
// Everything here is pure painter work driven by `state`; the only randomness
// is a fixed-seed jitter table so identical states render identically.
import { drawHud, drawCard, collectFoundIds } from './hud.js';
import { drawScene, PANEL_W, PANEL_H } from './scene-core.js';
import { SCENES } from './differences.js';

export const FRAME_W = 960;
export const FRAME_H = 500;
export const HUD_H = 64;
export const PANEL_A = { x: 16, y: 72 };
export const PANEL_B = { x: 492, y: 72 };

const CREAM = '#f6ead0';
const CREAM_STRIPE = '#efdfbe';
const INK = '#1e4b4c';
const GOLD = '#f0b545';
const GOLD_DEEP = '#c08a2e';

function clampScene(i) {
  return Math.max(0, Math.min(SCENES.length - 1, i | 0));
}

// mulberry32: a tiny fixed-seed PRNG. Pre-draw 256 values once so the
// confetti jitter table is stable across frames and reloads.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const JITTER = (() => {
  const rand = mulberry32(0x4d415247);
  const table = new Float64Array(256);
  for (let i = 0; i < 256; i++) table[i] = rand();
  return table;
})();

function jitter(i) {
  return JITTER[i & 255];
}

// Step 1: cream wash plus soft vertical wallpaper stripes under the HUD.
function drawBackdrop(p) {
  p.rect(0, 0, FRAME_W, FRAME_H, CREAM);
  for (let x = 0; x < FRAME_W; x += 40) {
    p.rect(x, HUD_H, 18, FRAME_H - HUD_H, CREAM_STRIPE, 0.45);
  }
}

// Step 3: one diorama panel — outer then inner moulding, the scene itself,
// and a faint gold hairline along the top inner edge.
function drawPanel(p, panel, variant, sceneIdx, t) {
  p.rect(panel.x - 8, panel.y - 8, PANEL_W + 16, PANEL_H + 16, '#1e4b4c', 1, 10);
  p.rect(panel.x - 4, panel.y - 4, PANEL_W + 8, PANEL_H + 8, '#173f42', 1, 7);
  drawScene(p, panel.x, panel.y, sceneIdx, variant, t);
  p.rect(panel.x, panel.y, PANEL_W, 1.5, GOLD, 0.3);
}

// Step 4: gold rings and halos around every difference already found in the
// current scene, drawn on both panels (the find reads the same on each side).
function drawFoundMarkers(p, state, sceneIdx) {
  const nowMs = state.nowMs || 0;
  const scene = SCENES[sceneIdx];
  const found = collectFoundIds(state);
  const diffs = scene.diffs.filter((d) => found.has(d.id));
  if (!diffs.length) return;
  const pulse = 0.725 + 0.175 * Math.sin(nowMs / 260); // ring alpha 0.55..0.9
  for (const panel of [PANEL_A, PANEL_B]) {
    for (let k = 0; k < diffs.length; k++) {
      const d = diffs[k];
      const wobble = Math.sin(nowMs / 300 + k * 1.7);
      const cx = panel.x + d.x;
      const cy = panel.y + d.y;
      // Soft warm halo behind the marker.
      p.circle(cx, cy, d.r + 7 + wobble * 3, '#ffd98a', 0.135 + 0.035 * Math.sin(nowMs / 260 + k));
      // Glowing gold ring, then a fainter outer one. Never red.
      p.ring(cx, cy, d.r + 2 + wobble * 2, '#ffb542', 3, pulse);
      p.ring(cx, cy, d.r + 7 + wobble * 2, '#ffb542', 1.5, 0.35 + 0.1 * Math.sin(nowMs / 260 + k));
    }
  }
}

// Step 5: the hint pulse — a soft white sparkle over the hinted region while
// the hint is active and still unfound.
function drawHintSparkle(p, state, sceneIdx) {
  const id = state.hintId;
  if (!id) return;
  const found = collectFoundIds(state);
  if (found.has(id)) return;
  const scene = SCENES[sceneIdx];
  const d = scene.diffs.find((x) => x.id === id);
  if (!d) return;
  const nowMs = state.nowMs || 0;
  const sp = 0.5 + 0.5 * Math.sin(nowMs / 140);
  const color = '#fff4d8';
  for (const panel of [PANEL_A, PANEL_B]) {
    const cx = panel.x + d.x;
    const cy = panel.y + d.y;
    p.circle(cx, cy, d.r + 10 + sp * 5, color, 0.14 + 0.08 * sp);
    const inner = d.r + 13;
    const outer = d.r + 19 + sp * 3;
    // Four short ticks just outside the region, one per side.
    p.line(cx - inner, cy, cx - outer, cy, color, 2, 0.5 + 0.3 * sp);
    p.line(cx + inner, cy, cx + outer, cy, color, 2, 0.5 + 0.3 * sp);
    p.line(cx, cy - inner, cx, cy - outer, color, 2, 0.5 + 0.3 * sp);
    p.line(cx, cy + inner, cx, cy + outer, color, 2, 0.5 + 0.3 * sp);
    p.circle(cx, cy, 2.2, color, 0.75 + 0.25 * sp);
  }
}

// Step 6: the little speech ribbon that names the last difference found.
function drawFindRibbon(p, state) {
  const lf = state.lastFind;
  if (!lf || !lf.label) return;
  const nowMs = state.nowMs || 0;
  const age = nowMs - (lf.at || 0);
  if (age < 0 || age > 2200) return;
  const fade = age < 150 ? age / 150 : age > 1600 ? Math.max(0, (2200 - age) / 600) : 1;
  const label = String(lf.label).toUpperCase();
  const w = Math.max(230, label.length * 7 + 44);
  const cx = FRAME_W / 2;
  const cy = FRAME_H - 42;
  const x = cx - w / 2;
  const y = cy - 15;
  p.rect(x + 4, y + 5, w, 30, '#0c2426', 0.3 * fade, 15);
  p.rect(x, y, w, 30, CREAM, 0.96 * fade, 15);
  p.rect(x + 14, y + 24, w - 28, 2, GOLD, 0.9 * fade, 1);
  p.text(label, cx, cy - 1, 12, INK, 'center', fade);
}

// Step 7: a wobbling gold "Xn COMBO" banner tucked under the HUD's right side.
function drawComboRibbon(p, state, t) {
  const combo = state.combo | 0;
  if (combo < 2) return;
  const label = 'X' + combo + ' COMBO';
  const w = Math.max(76, label.length * 7 + 16);
  const cx = FRAME_W - 88;
  const cy = HUD_H + 28 + Math.sin(t * 6) * 2;
  const x = cx - w / 2;
  const y = cy - 11;
  // Forked ribbon tail on the left.
  p.poly([[x - 12, y - 2], [x + 2, y - 2], [x + 2, y + 24], [x - 12, y + 24], [x - 5, y + 11]], GOLD_DEEP);
  p.rect(x, y, w, 22, GOLD, 1, 6);
  p.rect(x, y + 18, w, 4, GOLD_DEEP, 0.85, 2);
  p.text(label, cx, cy + 0.5, 11, '#4a2f08', 'center');
}

// Step 8: confetti puffs after a clear. Positions and sizes are jittered from
// the fixed-seed table, so the same state always paints the same confetti.
const CONFETTI_COLORS = ['#f28c28', '#f5c542', '#e8734a', '#ffd98a', '#8ab060'];

function drawConfetti(p, state) {
  const items = state.confetti;
  if (!Array.isArray(items)) return;
  const nowMs = state.nowMs || 0;
  for (let i = 0; i < items.length; i++) {
    const c = items[i];
    if (!c) continue;
    const age = (nowMs - (c.born || 0)) / 1000;
    if (age < 0 || age > 4) continue;
    const alpha = Math.max(0, Math.min(1, 1 - age / 3.2));
    if (alpha <= 0) continue;
    const j1 = jitter(i * 3);
    const j3 = jitter(i * 3 + 2);
    const x = (c.x || 0) + (c.vx || 0) * age * 60;
    const y = (c.y || 0) + (c.vy || 0) * age * 60 + 26 * age * age;
    const size = 4 + j1 * 4;
    const color = CONFETTI_COLORS[Math.floor(j3 * CONFETTI_COLORS.length) % CONFETTI_COLORS.length];
    if (i % 3 === 0) {
      p.circle(x, y, size / 2, color, alpha);
    } else {
      p.rect(x - size / 2, y - size / 4, size, size / 2, color, alpha, 1);
    }
  }
}

// Step 9: the magnifier lens — magnify what is underneath, then brass rim,
// inner gold ring, a glass glint and a wooden handle.
function drawLens(p, state) {
  const lens = state.lens;
  if (!lens) return;
  const x = lens.x;
  const y = lens.y;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const r = lens.radius || 46;
  const zoom = lens.zoom || 2;
  p.magnify(x, y, r, zoom);
  p.ring(x, y, r, '#8f631d', 6);
  p.ring(x, y, r - 4, GOLD, 2, 0.9);
  // Glass glint toward the top-left of the lens.
  p.circle(x - r * 0.42, y - r * 0.42, r * 0.14, '#ffffff', 0.5);
  // Wooden handle going down-right from the rim edge.
  const a = Math.PI / 4;
  p.line(x + Math.cos(a) * r, y + Math.sin(a) * r,
    x + Math.cos(a) * (r + 26), y + Math.sin(a) * (r + 26), '#6b4a16', 5);
}

// Step 10: the closing-time wash — amber over everything, nested warm-dark
// border bands, and growing halos around each panel's lamp.
function drawClosingVignette(p, state, t) {
  const sunT = Math.max(0, Math.min(1, state.sunT || 0));
  if (sunT <= 0) return;
  p.rect(0, 0, FRAME_W, FRAME_H, '#e8912f', 0.16 * sunT);
  for (let i = 0; i < 4; i++) {
    const e = i * 16;
    const a = sunT * (0.1 - 0.022 * i);
    if (a <= 0) continue;
    const band = 14;
    p.rect(e, e, FRAME_W - 2 * e, band, '#7a3d12', a);
    p.rect(e, FRAME_H - e - band, FRAME_W - 2 * e, band, '#7a3d12', a);
    p.rect(e, e, band, FRAME_H - 2 * e, '#7a3d12', a);
    p.rect(FRAME_W - e - band, e, band, FRAME_H - 2 * e, '#7a3d12', a);
  }
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.4);
  for (const panel of [PANEL_A, PANEL_B]) {
    const lx = panel.x + PANEL_W - 40;
    const ly = panel.y + 58;
    p.circle(lx, ly, 26 + 16 * sunT, '#ffd98a', (0.10 + 0.05 * pulse) * sunT);
    p.circle(lx, ly, 4.5 + pulse, '#fff3d0', 0.8 * sunT + 0.2);
  }
}

// Compose one full frame. `state` carries scene, found ids, timings, combo,
// confetti, lens and phase; `p` is any Painter (canvas or RGB buffer).
export function renderFrame(state, p) {
  const nowMs = state.nowMs || 0;
  const t = nowMs / 1000;
  const sceneIdx = clampScene(state.scene);

  drawBackdrop(p);
  drawHud(p, state);
  drawPanel(p, PANEL_A, 0, sceneIdx, t);
  drawPanel(p, PANEL_B, 1, sceneIdx, t);
  drawFoundMarkers(p, state, sceneIdx);
  drawHintSparkle(p, state, sceneIdx);
  drawFindRibbon(p, state);
  drawComboRibbon(p, state, t);
  drawConfetti(p, state);
  drawLens(p, state);
  drawClosingVignette(p, state, t);

  if (state.phase === 'ledger' || state.phase === 'finale') {
    p.rect(0, 0, FRAME_W, FRAME_H, '#0c2426', 0.35);
    drawCard(p, state);
  }
}