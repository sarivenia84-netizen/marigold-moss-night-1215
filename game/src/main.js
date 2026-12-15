// Browser bootstrap for "Marigold & Moss": wires canvas #game (960x500) to
// the game brain, runs the RAF loop, handles mouse/keyboard, and stages
// query-string shots (?scene=K, ?demo=N, ?shot=cover|magnifier|ledger|finale).
// The six scene art modules register themselves via the <script> tags in
// index.html, which load before this module. No network, no external assets.
import { createGame } from './game.js';
import { createPainter } from './painter.js';
import { renderFrame, FRAME_W, FRAME_H } from './frame.js';
import { SCENES } from './differences.js';
import './scene-cellar.js';

const PANEL_A = { x: 16, y: 72 };
const PANEL_B = { x: 492, y: 72 };
const PANEL_H = 380;
const PANEL_SPLIT_X = 480; // left half / right half between y 72..452

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const painter = createPainter(ctx, FRAME_W, FRAME_H);
const game = createGame();

// ---- coordinate helpers -------------------------------------------------

function canvasCoords(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (FRAME_W / (rect.width || FRAME_W)),
    y: (clientY - rect.top) * (FRAME_H / (rect.height || FRAME_H)),
  };
}

function clickAt(clientX, clientY) {
  const { x, y } = canvasCoords(clientX, clientY);
  if (game.phase === 'menu') {
    game.start();
    return;
  }
  if (game.phase !== 'play') return;
  if (y < PANEL_A.y || y > PANEL_A.y + PANEL_H) return;
  const side = x < PANEL_SPLIT_X ? 'left' : 'right';
  const origin = side === 'left' ? PANEL_A : PANEL_B;
  game.click(side, x - origin.x, y - origin.y);
}

// ---- mouse ---------------------------------------------------------------

let rightDown = false;

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 2) {
    rightDown = true;
    e.preventDefault();
    return;
  }
  if (e.button === 0) {
    canvas.focus();
    clickAt(e.clientX, e.clientY);
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 2) {
    rightDown = false;
    if (!heldKeys.has(' ')) game.hideLens();
  }
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousemove', (e) => {
  const { x, y } = canvasCoords(e.clientX, e.clientY);
  game.setPointer(x, y);
  if (heldKeys.has(' ') || rightDown) game.setLens(x, y);
});

// ---- keyboard (heldKeys stops Space auto-repeat from flapping the lens) --

const heldKeys = new Set();

window.addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === ' ' || k === 'Enter') e.preventDefault();
  if (k === ' ') {
    if (!e.repeat && !heldKeys.has(' ')) {
      heldKeys.add(' ');
      game.key('Space'); // toggles the lens on
    }
    return;
  }
  if (e.repeat) return;
  if (k === 'Enter') {
    game.key('Enter');
    return;
  }
  if (k === 'h' || k === 'H' || k === 'b' || k === 'B') {
    game.key(k.toLowerCase());
    return;
  }
  // Arrows and everything else move nothing.
});

window.addEventListener('keyup', (e) => {
  if (e.key === ' ') {
    heldKeys.delete(' ');
    if (!rightDown) game.hideLens();
  }
});

window.addEventListener('blur', () => {
  heldKeys.clear();
  rightDown = false;
  game.hideLens();
});

// ---- RAF loop -------------------------------------------------------------

let lastTs = null;

function loop(ts) {
  const dt = lastTs == null ? 16.7 : Math.min(64, ts - lastTs);
  lastTs = ts;
  game.update(dt);
  renderFrame(game, painter);
  requestAnimationFrame(loop);
}

// ---- query staging ---------------------------------------------------------

function syncAliases() {
  game.scene = game.sceneIdx;
  game.starsByScene = game.sceneStars;
  game.totalElapsedSec = game.totalSec;
}

function firstIds(sceneIdx, n) {
  return SCENES[sceneIdx].diffs.slice(0, n).map((d) => d.id);
}

// Marks the first n differences of scene `k` as found, sets sunT to 0.25 and
// puts the game into play (no confetti).
function applyDemo(sceneIdx, n) {
  game.sceneIdx = sceneIdx;
  game.found = firstIds(sceneIdx, Math.min(n, SCENES[sceneIdx].diffs.length));
  game.sunT = 0.25;
  game.phase = 'play';
  syncAliases();
}

function stageShot(name) {
  const now = 1600;
  game.nowMs = now;
  switch (name) {
    case 'cover': {
      applyDemo(0, 5);
      const last = SCENES[0].diffs[4];
      game.lastFindAt = now - 300;
      game.lastFind = { id: last.id, label: last.label, x: last.x, y: last.y, at: now - 300 };
      game.combo = 3;
      game.elapsedSec = 31.4;
      game.bells = 2;
      break;
    }
    case 'magnifier': {
      applyDemo(2, 4);
      game.elapsedSec = 44.8;
      game.bells = 2;
      game.lens = { x: 236, y: 250, tx: 236, ty: 250, radius: 46, zoom: 2 };
      // A confetti burst hanging in the air over the left panel.
      for (let i = 0; i < 18; i++) {
        const angle = (Math.PI * 2 * i) / 18;
        game.confetti.push({
          x: 240,
          y: 220,
          vx: Math.cos(angle) * (1.4 + (i % 5) * 0.35),
          vy: Math.sin(angle) * (1.4 + (i % 4) * 0.4) - 1.2,
          born: now - 350,
        });
      }
      break;
    }
    case 'ledger': {
      applyDemo(0, SCENES[0].diffs.length);
      game.elapsedSec = 47.3;
      game.stars = 3;
      game.sceneStars = [3, 0, 0, 0, 0];
      game.totalSec = 47.3;
      game.bells = 1;
      game.phase = 'ledger';
      break;
    }
    case 'finale': {
      applyDemo(4, 9);
      game.sunT = 0.9;
      const unfound = SCENES[4].diffs.find((d) => !game.found.includes(d.id));
      game.hintId = unfound ? unfound.id : null;
      game.elapsedSec = 52.6;
      game.sceneStars = [3, 2, 3, 3, 2, 2];
      game.stars = 2;
      game.totalSec = 236.4;
      game.bells = 0;
      game.phase = 'finale';
      break;
    }
    default:
      return false;
  }
  syncAliases();
  renderFrame(game, painter);
  window.__shotReady = true;
  return true;
}

function applySceneParams() {
  const q = new URLSearchParams(window.location.search);
  const sceneParam = parseInt(q.get('scene') || '', 10);
  const demoParam = parseInt(q.get('demo') || '', 10);
  if (!Number.isFinite(sceneParam) && !Number.isFinite(demoParam)) return;
  game.start();
  if (Number.isFinite(sceneParam)) {
    const k = Math.max(0, Math.min(SCENES.length - 1, sceneParam - 1));
    game.sceneIdx = k;
    game.scene = k;
  }
  if (Number.isFinite(demoParam)) {
    game.found = firstIds(game.sceneIdx, Math.max(0, demoParam));
    game.sunT = 0.25;
  }
}

// ---- boot -------------------------------------------------------------------

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  stageShot(shotName);
} else {
  applySceneParams();
  canvas.focus();
  requestAnimationFrame(loop);
}