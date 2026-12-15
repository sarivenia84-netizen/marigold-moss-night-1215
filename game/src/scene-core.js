// Shared scene plumbing for the Marigold & Moss dioramas.
// Panels are 452x380 and diff coordinates in differences.js are panel-local.
// Scene modules register themselves here; drawScene paints wall, floor and
// lamp, then delegates the props to whichever scene registered for the index.
import { SCENES } from './differences.js';

export const PANEL_W = 452;
export const PANEL_H = 380;

const REGISTRY = {};

export function registerScene(i, fn) {
  REGISTRY[i] = fn;
}

export function setSceneRegistry(map) {
  for (const key of Object.keys(map)) REGISTRY[key] = map[key];
}

export function REGISTRY_SIZE() {
  return Object.keys(REGISTRY).length;
}

export function wallWith(p, pal, t) {
  p.rect(0, 0, PANEL_W, PANEL_H, pal.wall);
  for (let x = 6; x < PANEL_W; x += 44) p.rect(x, 0, 20, PANEL_H, pal.sky, 0.4);
  p.rect(0, 0, PANEL_W, 96, pal.glow, 0.06 + 0.02 * Math.sin(t * 0.8));
  p.rect(0, 0, 12, PANEL_H, pal.wood, 0.12);
  p.rect(PANEL_W - 12, 0, 12, PANEL_H, pal.wood, 0.12);
  p.rect(0, 0, PANEL_W, 8, pal.wood, 0.16);
  p.rect(0, PANEL_H - 8, PANEL_W, 8, pal.wood, 0.16);
}

export function woodFloor(p, pal) {
  const fy = 292;
  p.rect(0, fy, PANEL_W, PANEL_H - fy, pal.wood);
  p.rect(0, fy, PANEL_W, 5, pal.glow, 0.22);
  for (let x = 26; x < PANEL_W; x += 68) {
    p.line(x, fy + 5, x - 12, PANEL_H, '#000000', 2, 0.16);
  }
  p.line(0, fy + 34, PANEL_W, fy + 34, '#000000', 1.5, 0.12);
}

export function shelf(p, x, y, w, pal) {
  p.rect(x, y, w, 9, pal.wood);
  p.rect(x, y, w, 3, pal.glow, 0.3);
  p.poly([[x + 8, y + 9], [x + 8, y + 24], [x + 22, y + 9]], pal.wood, 0.85);
  p.poly([[x + w - 8, y + 9], [x + w - 8, y + 24], [x + w - 22, y + 9]], pal.wood, 0.85);
}

export function windowFrame(p, x, y, w, h, pal, t) {
  p.rect(x - 6, y - 6, w + 12, h + 12, pal.wood);
  p.rect(x, y, w, h, pal.sky);
  const drift = Math.sin(t * 0.7) * 2;
  p.save();
  p.clipRect(x, y, w, h);
  p.circle(x + w * 0.72, y + h * 0.3 + drift, 15, pal.glow);
  p.circle(x + w * 0.72, y + h * 0.3 + drift, 9, '#fff4d8', 0.9);
  p.ellipse(x + w * 0.28, y + h + 8, w * 0.5, h * 0.34, pal.accent, 0.75);
  p.ellipse(x + w * 0.8, y + h + 12, w * 0.45, h * 0.28, pal.accent, 0.6);
  p.restore();
  p.rect(x + w / 2 - 2, y, 4, h, pal.wood, 0.9);
  p.rect(x, y + h / 2 - 2, w, 4, pal.wood, 0.9);
  p.rect(x - 10, y + h + 2, w + 20, 9, pal.paper);
  p.rect(x - 10, y + h + 8, w + 20, 3, pal.wood, 0.5);
  p.rect(x + 14, y + h - 12, 18, 14, '#b46a4a');
  p.circle(x + 23, y + h - 17, 7, pal.accent);
  p.circle(x + 18, y + h - 20, 5, pal.accent, 0.9);
}

export function lampGlow(p, x, y, pal, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.4);
  p.line(x, 0, x, y - 16, pal.wood, 3);
  p.circle(x, y + 12, 32 + pulse * 2, pal.glow, 0.14 + pulse * 0.05);
  p.circle(x, y + 12, 21 + pulse, pal.glow, 0.2);
  p.poly([[x - 17, y + 8], [x + 17, y + 8], [x + 9, y - 14], [x - 9, y - 14]], '#c08a2e');
  p.poly([[x - 17, y + 8], [x + 17, y + 8], [x + 12, y + 2], [x - 12, y + 2]], '#8f631d');
  p.circle(x, y + 14, 5, '#fff3d0', 0.95);
}

export function shadow(p, x, y, w) {
  p.ellipse(x, y, w / 2, Math.max(3, w / 7), '#0c2426', 0.28);
}

export function drawScene(p, ox, oy, sceneIdx, variant, t) {
  const pal = (SCENES[sceneIdx] || SCENES[0]).palette;
  p.save();
  p.translate(ox, oy);
  p.clipRect(0, 0, PANEL_W, PANEL_H);
  wallWith(p, pal, t);
  woodFloor(p, pal);
  lampGlow(p, PANEL_W - 40, 46, pal, t);
  p.restore();
  const draw = REGISTRY[sceneIdx];
  if (!draw) return;
  p.save();
  p.clipRect(ox, oy, PANEL_W, PANEL_H);
  draw(p, ox, oy, pal, variant, t);
  p.restore();
}