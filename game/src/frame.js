// Full-frame composer for "Marigold & Moss": paints the entire 960x500 frame
// from `state` alone - cream backdrop, HUD, both diorama panels, found-marker
// rings, hint sparkles, find ribbon, combo ribbon, confetti, magnifier lens,
// the closing-time warm vignette, and the ledger card. No DOM, no randomness
// beyond a fixed-seed PRNG used only for confetti variation.
import { drawHud, drawCard, collectFoundIds } from './hud.js';
import { drawScene, PANEL_W, PANEL_H } from './scene-core.js';
import { SCENES } from './differences.js';

export const FRAME_W = 960;
export const FRAME_H = 500;
export const HUD_H = 64;
export const PANEL_A = { x: 16, y: 72 };
export const PANEL_B = { x: 492, y: 72 };
const PANEL_SIZE = { w: PANEL_W, h: PANEL_H };

const CREAM_BG = '#f6ead0';
const STRIPE = '#efdfbe';
const TEAL_WOOD = '#1e4b4c';
const TEAL_INNER = '#173f42';
const GOLD = '#ffb542';
const GOLD_DEEP = '#f0b545';
const HALO = '#ffd98a';
const SPARK = '#fff4d8';
const INK = '#1e4b4c';
const BRASS = '#8f631d';

// Deterministic jitter table for confetti (fixed seed, stable per index).
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seededRandom = mulberry32(0x4d415247); // fixed seed for this file
const JITTER = Array.from({ length: 256 }, () => seededRandom());

const CONFETTI_COLORS = ['#f28c28', '#f5c542', '#e8734a', '#ffd98a', '#8ab060'];

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function drawPanel(p, panel, sceneIdx, variant, t) {
  // Frame moulding around the panel, then the scene itself.
  p.rect(panel.x - 8, panel.y - 8, PANEL_SIZE.w + 16, PANEL_SIZE.h + 16, TEAL_WOOD, 1, 10);
  p.rect(panel.x - 4, panel.y - 4, PANEL_SIZE.w + 8, PANEL_SIZE.h + 8, TEAL_INNER, 1, 7);
  drawScene(p, panel.x, panel.y, sceneIdx, variant, t);
  p.rect(panel.x - 4, panel.y - 4, PANEL_SIZE.w + 8, 3, GOLD_DEEP, 0.3);
}

function drawFoundMarkers(p, state, scene, nowMs) {
  const found = collectFoundIds(state);
  const pulse = 0.5 + 0.5 * Math.sin(nowMs / 260);
  scene.diffs.forEach((d, i) => {
    if (!found.has(d.id)) return;
    const wob = 0.5 + 0.5 * Math.sin(nowMs / 300 + i * 1.7);
    for (const panel of [PANEL_A, PANEL_B]) {
      const cx = panel.x + d.x;
      const cy = panel.y + d.y;
      // Soft circle halo first, then glowing gold rings on top - never red.
      p.circle(cx, cy, d.r + 7 + wob * 3, HALO, 0.1 + 0.07 * wob);
      p.ring(cx, cy, d.r + 2 + wob * 2, GOLD, 3, 0.55 + 0.35 * pulse);
      p.ring(cx, cy, d.r + 7 + wob * 3, GOLD, 1.5, 0.18 + 0.16 * pulse);
    }
  });
}

function drawHintSparkle(p, state, scene, nowMs) {
  if (!state.hintId) return;
  const found = collectFoundIds(state);
  if (found.has(state.hintId)) return;
  const d = scene.diffs.find((dd) => dd.id === state.hintId);
  if (!d) return;
  const sp = 0.5 + 0.5 * Math.sin(nowMs / 140);
  for (const panel of [PANEL_A, PANEL_B]) {
    const cx = panel.x + d.x;
    const cy = panel.y + d.y;
    p.circle(cx, cy, d.r + 10 + sp * 5, SPARK, 0.08 + 0.1 * sp);
    p.line(cx - d.r - 13, cy, cx - d.r + 2, cy, SPARK, 2, 0.45 + 0.4 * sp);
    p.line(cx + d.r - 2, cy, cx + d.r + 13, cy, SPARK, 2, 0.45 + 0.4 * sp);
    p.line(cx, cy - d.r - 13, cx, cy - d.r + 2, SPARK, 2, 0.45 + 0.4 * sp);
    p.line(cx, cy + d.r - 2, cx, cy + d.r + 13, SPARK, 2, 0.45 + 0.4 * sp);
    p.circle(cx, cy, 2.5, SPARK, 0.55 + 0.45 * sp);
  }
}

function drawFindRibbon(p, state, nowMs) {
  const lf = state.lastFind;
  if (!lf || lf.label == null) return;
  const age = nowMs - (lf.at || 0);
  if (age < 0 || age >= 2200) return;
  const fade = age > 1600 ? Math.max(0, (2200 - age) / 600) : Math.min(1, age / 150);
  const label = String(lf.label).toUpperCase();
  const w = Math.max(230, label.length * 7 + 44);
  const bx = (FRAME_W - w) / 2;
  const by = FRAME_H - 42;
  // Speech ribbon: soft shadow, cream banner, brass underline, dark text.
  p.rect(bx + 3, by + 4, w, 30, '#0c2426', 0.25 * fade, 15);
  p.rect(bx, by, w, 30, '#fbf3df', 0.95 * fade, 15);
  p.rect(bx + 10, by + 26, w - 20, 2, GOLD_DEEP, 0.8 * fade, 1);
  p.text(label, FRAME_W / 2, by + 15, 12, INK, 'center', fade);
}

function drawComboRibbon(p, state, t) {
  const combo = state.combo | 0;
  if (combo < 2) return;
  const cx = FRAME_W - 88;
  const cy = HUD_H + 28;
  const wob = Math.sin(t * 6) * 2;
  const w = Math.max(76, ('X' + combo + ' COMBO').length * 7 + 16);
  // Forked ribbon tail on the left, gold banner, dark lettering.
  p.poly([[cx - w / 2, cy - 9 + wob], [cx - w / 2 - 14, cy - 14 + wob], [cx - w / 2 - 8, cy + wob],
    [cx - w / 2 - 14, cy + 14 + wob], [cx - w / 2, cy + 9 + wob]], '#c08a2e', 0.9);
  p.rect(cx - w / 2, cy - 13 + wob, w, 26, GOLD_DEEP, 0.95, 8);
  p.rect(cx - w / 2, cy + 10 + wob, w, 3, '#c08a2e', 0.9, 1);
  p.text('X' + combo + ' COMBO', cx, cy + wob, 11, '#4a2f08', 'center');
}

function drawConfetti(p, state, nowMs) {
  const confetti = state.confetti;
  if (!Array.isArray(confetti)) return;
  for (let i = 0; i < confetti.length; i++) {
    const c = confetti[i];
    if (!c) continue;
    const age = (nowMs - (c.born || 0)) / 1000;
    if (age < 0 || age > 4) continue;
    const alpha = Math.max(0, 1 - age / 3.2);
    const px = (c.x || 0) + (c.vx || 0) * age * 60;
    const py = (c.y || 0) + (c.vy || 0) * age * 60 + 26 * age * age;
    const j = JITTER[i % JITTER.length];
    const size = 4 + j * 4;
    const color = CONFETTI_COLORS[Math.floor(j * CONFETTI_COLORS.length) % CONFETTI_COLORS.length];
    if (i % 3 === 0) {
      p.circle(px, py, size / 2, color, alpha);
    } else {
      p.rect(px - size / 2, py - size / 2, size, size * (0.6 + j * 0.5), color, alpha, 1);
    }
  }
}

function drawLens(p, state) {
  const lens = state.lens;
  if (!lens || !Number.isFinite(lens.x) || !Number.isFinite(lens.y)) return;
  const r = lens.radius || 46;
  const zoom = lens.zoom || 2;
  // Magnify whatever is already painted underneath (both panels), then rim it.
  p.magnify(lens.x, lens.y, r, zoom);
  p.ring(lens.x, lens.y, r + 3, BRASS, 6, 0.95);
  p.ring(lens.x, lens.y, r - 1, GOLD_DEEP, 2, 0.65);
  p.circle(lens.x - r * 0.35, lens.y - r * 0.35, r * 0.16, '#ffffff', 0.16);
  const hx = lens.x + (r + 4) * 0.7071;
  const hy = lens.y + (r + 4) * 0.7071;
  p.line(hx, hy, hx + 22, hy + 22, '#5c3d10', 7, 0.95);
}

function drawClosingVignette(p, state, t) {
  const sunT = clamp01(state.sunT || 0);
  if (sunT <= 0) return;
  // Warm amber wash over the whole frame that deepens as closing approaches.
  p.rect(0, 0, FRAME_W, FRAME_H, '#e8912f', 0.16 * sunT);
  // Dim warm edge vignette: nested bands, strongest at the border.
  for (let i = 0; i < 4; i++) {
    const inset = i * 16;
    const a = sunT * (0.1 - 0.022 * i);
    const w = 16;
    p.rect(inset, inset, FRAME_W - inset * 2, w, '#7a3d12', a);
    p.rect(inset, FRAME_H - inset - w, FRAME_W - inset * 2, w, '#7a3d12', a);
    p.rect(inset, inset + w, w, FRAME_H - inset * 2 - w * 2, '#7a3d12', a);
    p.rect(FRAME_W - inset - w, inset + w, w, FRAME_H - inset * 2 - w * 2, '#7a3d12', a);
  }
  // The shop lamps glow brighter as the sun sets.
  const lampPulse = 0.5 + 0.5 * Math.sin(t * 1.4);
  for (const panel of [PANEL_A, PANEL_B]) {
    const lx = panel.x + PANEL_W - 40;
    const ly = panel.y + 46 + 12;
    p.circle(lx, ly, 26 + 16 * sunT + lampPulse * 4, HALO, 0.06 + 0.26 * sunT);
    p.circle(lx, ly, 12 + 6 * sunT, '#fff3d0', 0.05 + 0.18 * sunT);
  }
}

export function renderFrame(state, p) {
  const nowMs = state.nowMs || 0;
  const t = nowMs / 1000;
  const idx = Math.max(0, Math.min(SCENES.length - 1, state.scene | 0));
  const scene = SCENES[idx];

  // Backdrop.
  p.clear(CREAM_BG);
  for (let x = 0; x < FRAME_W; x += 40) {
    p.rect(x, HUD_H, 18, FRAME_H - HUD_H, STRIPE, 0.45);
  }

  // HUD bar (delegated to hud.js).
  drawHud(p, state);

  // Both diorama panels: A shows variant 0, B shows variant 1.
  drawPanel(p, PANEL_A, idx, 0, t);
  drawPanel(p, PANEL_B, idx, 1, t);

  // Overlay stack, back to front.
  drawFoundMarkers(p, state, scene, nowMs);
  drawHintSparkle(p, state, scene, nowMs);
  drawFindRibbon(p, state, nowMs);
  drawComboRibbon(p, state, t);
  drawConfetti(p, state, nowMs);
  drawLens(p, state);
  drawClosingVignette(p, state, t);

  // Ledger / finale card on a dimmed backdrop.
  if (state.phase === 'ledger' || state.phase === 'finale') {
    p.rect(0, 0, FRAME_W, FRAME_H, '#0c2426', 0.35);
    drawCard(p, state);
  }
}