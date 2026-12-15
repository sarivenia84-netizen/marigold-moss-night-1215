// The game brain for "Marigold & Moss": phase flow (menu -> play -> ledger ->
// finale), clicking, lantern hints, the combo chain multiplier and score,
// confetti, the closing-time sun clock, and every sound. Pure logic - no DOM
// access here; main.js wires the canvas, mouse and keyboard onto these
// methods. Imports cleanly under Node too.
import { SCENES } from './differences.js';

const SUN_SCENE_MS = 150000;    // sunT crosses 1 after 150s in a scene (then it just stays lit)
const COMBO_IDLE_MS = 4000;     // combo decays back to 0 after 4s without a find
const HINT_MS = 4000;           // a spent bell pulses its hint for 4 seconds
const CONFETTI_LIFE_MS = 4000;  // confetti particles are gone by 4s
const PANEL_ORIGIN = [
  { x: 16, y: 72 },   // left panel, frame coordinates (frame.js PANEL_A)
  { x: 492, y: 72 },  // right panel, frame coordinates (frame.js PANEL_B)
];

// The plain state shape. frame.js / hud.js read `scene`, `starsByScene` and
// `totalElapsedSec`, so those aliases ride along and are kept in sync.
export function initialState() {
  return {
    phase: 'menu',            // "menu" | "play" | "ledger" | "finale"
    sceneIdx: 0,
    found: [],                // diff ids found in the current scene
    bells: 3,                 // unspent lantern tokens on the HUD rail
    lanternFlashAt: 0,        // nowMs of the last rail refill (0 = never flashed)
    combo: 0,
    chainFill: 0,             // eased 0..5 display level for the chain meter
    score: 0,                 // find score: each find pays 100 x its multiplier
    lastFindAt: 0,
    lastFind: null,           // { id, label, x, y, at } panel-local
    confetti: [],
    sunT: 0,                  // 0..1 over 150s per scene; at 1 the lamps stay on
    hintId: null,
    lens: null,               // { x, y, tx, ty, radius, zoom } or null
    stars: 0,
    elapsedSec: 0,
    nowMs: 0,
    sceneStars: [],
    totalSec: 0,
    // aliases for the renderers
    scene: 0,
    totalElapsedSec: 0,
    starsByScene: [],
  };
}

export function createGame() {
  const state = initialState();
  let audioCtx = null;
  let audioAttempted = false;
  let hintSetAt = -1;
  let pointer = { x: 480, y: 280 }; // last canvas position, for Space-toggled lens

  function syncAliases() {
    state.scene = state.sceneIdx;
    state.starsByScene = state.sceneStars;
    state.totalElapsedSec = state.totalSec;
  }

  function currentScene() {
    const i = Math.max(0, Math.min(SCENES.length - 1, state.sceneIdx));
    return SCENES[i];
  }

  function starsFor(seconds) {
    if (seconds < 60) return 3;
    if (seconds < 100) return 2;
    return 1;
  }

  // ---- sound: WebAudio only, created lazily on the first user gesture ----

  function ensureAudio() {
    if (audioCtx || audioAttempted) return audioCtx;
    audioAttempted = true;
    try {
      const Ctor = typeof AudioContext !== 'undefined' ? AudioContext
        : (typeof webkitAudioContext !== 'undefined' ? webkitAudioContext : null);
      if (Ctor) audioCtx = new Ctor();
    } catch {
      audioCtx = null;
    }
    return audioCtx;
  }

  function tone(type, freqFrom, freqTo, dur, volume) {
    const ac = ensureAudio();
    if (!ac) return;
    try {
      const t0 = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, t0);
      if (freqTo && freqTo !== freqFrom) {
        osc.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur * 0.6);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is decoration only; never break the game for it.
    }
  }

  // A rising pop: one semitone higher per combo step, capped at an octave.
  function playPop(combo) {
    const base = 392 * Math.pow(2, Math.min(combo - 1, 12) / 12);
    tone('sine', base, base * 1.6, 0.22, 0.16);
  }

  function playThud() {
    tone('triangle', 130, 68, 0.18, 0.12);
  }

  function playBell() {
    tone('sine', 1568, 1568, 0.5, 0.07);
    tone('sine', 2093, 2093, 0.35, 0.04);
  }

  // ---- confetti ----

  // `stage` (the 1..5 chain multiplier) scales the puff: each combo stage-up
  // bursts more particles, thrown faster, than the one before it.
  function burstConfetti(fx, fy, stage) {
    const tier = Math.max(1, Math.min(5, stage | 0 || 1));
    const count = 16 + (tier - 1) * 6;
    const speedScale = 1 + (tier - 1) * 0.3;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = (1.2 + Math.random() * 2.2) * speedScale;
      state.confetti.push({
        x: fx,
        y: fy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4,
        born: state.nowMs,
      });
    }
  }

  // ---- public methods ----

  function start() {
    const fresh = initialState();
    for (const key of Object.keys(fresh)) state[key] = fresh[key];
    hintSetAt = -1;
    state.phase = 'play';
    syncAliases();
  }

  // panelSide is "left" | "right"; x, y are panel-local.
  // Hit = within r+8 of an unfound diff of the current scene.
  function click(panelSide, x, y) {
    if (state.phase !== 'play') return false;
    const scene = currentScene();
    const foundSet = new Set(state.found);
    for (const d of scene.diffs) {
      if (foundSet.has(d.id)) continue;
      if (Math.hypot(x - d.x, y - d.y) <= d.r + 8) {
        state.found.push(d.id);
        state.combo += 1;
        // The chain multiplier: x1 on the first find, climbing to x5 at 5+.
        const stage = Math.max(1, Math.min(5, state.combo));
        state.score += 100 * stage;
        state.lastFindAt = state.nowMs;
        state.lastFind = { id: d.id, label: d.label, x: d.x, y: d.y, at: state.nowMs };
        if (state.hintId === d.id) state.hintId = null;
        const origin = panelSide === 'right' ? PANEL_ORIGIN[1] : PANEL_ORIGIN[0];
        burstConfetti(origin.x + d.x, origin.y + d.y, stage);
        playPop(state.combo);
        if (state.found.length >= scene.diffs.length) {
          // Clearing a diorama refills the lantern rail to full, with the
          // HUD's golden refill flash keyed off `lanternFlashAt`.
          state.bells = 3;
          state.lanternFlashAt = state.nowMs;
          state.stars = starsFor(state.elapsedSec);
          while (state.sceneStars.length < SCENES.length) state.sceneStars.push(0);
          state.sceneStars[state.sceneIdx] = state.stars;
          state.totalSec += state.elapsedSec;
          state.phase = 'ledger';
        }
        syncAliases();
        return true;
      }
    }
    state.combo = 0;
    playThud();
    return false;
  }

  function spendBell() {
    if (state.phase !== 'play' || state.bells <= 0) return false;
    const scene = currentScene();
    const foundSet = new Set(state.found);
    const next = scene.diffs.find((d) => !foundSet.has(d.id));
    if (!next) return false;
    state.bells -= 1;
    state.hintId = next.id;
    hintSetAt = state.nowMs;
    playBell();
    return true;
  }

  function toggleLens() {
    if (state.lens) {
      state.lens = null;
    } else {
      state.lens = {
        x: pointer.x, y: pointer.y, tx: pointer.x, ty: pointer.y,
        radius: 46, zoom: 2,
      };
    }
  }

  function setLens(x, y) {
    const prev = state.lens;
    state.lens = {
      x: prev ? prev.x : x,
      y: prev ? prev.y : y,
      tx: x,
      ty: y,
      radius: (prev && prev.radius) || 46,
      zoom: (prev && prev.zoom) || 2,
    };
  }

  function hideLens() {
    state.lens = null;
  }

  function setPointer(x, y) {
    pointer = { x, y };
  }

  function key(name) {
    const k = String(name).toLowerCase();
    if (k === 'enter') {
      if (state.phase === 'menu') start();
      else if (state.phase === 'ledger') nextScene();
      return;
    }
    if (k === 'h' || k === 'b') {
      spendBell();
      return;
    }
    if (k === 'space') {
      toggleLens();
    }
  }

  function update(dtMs) {
    const dt = Math.max(0, Math.min(100, dtMs || 0));
    state.nowMs += dt;
    if (state.phase === 'play') {
      state.elapsedSec += dt / 1000;
      state.sunT = Math.min(1, state.sunT + dt / SUN_SCENE_MS);
    }
    if (state.combo > 0 && state.nowMs - state.lastFindAt > COMBO_IDLE_MS) {
      state.combo = 0;
    }
    // The chain meter's display level eases toward the streak: it chases a
    // fresh find quickly and drains back out when the combo breaks.
    const chainTarget = Math.min(5, state.combo);
    if (state.chainFill < chainTarget) {
      state.chainFill = Math.min(chainTarget, state.chainFill + dt * 0.014);
    } else if (state.chainFill > chainTarget) {
      state.chainFill = Math.max(chainTarget, state.chainFill - dt * 0.009);
    }
    if (state.hintId && state.nowMs - hintSetAt > HINT_MS) {
      state.hintId = null;
    }
    if (state.confetti.length > 0) {
      state.confetti = state.confetti.filter(
        (c) => state.nowMs - (c.born || 0) < CONFETTI_LIFE_MS
      );
    }
    if (state.lens) {
      // Ease the lens toward where the pointer actually is.
      const ease = Math.min(1, dt / 80);
      state.lens.x += ((state.lens.tx == null ? state.lens.x : state.lens.tx) - state.lens.x) * ease;
      state.lens.y += ((state.lens.ty == null ? state.lens.y : state.lens.ty) - state.lens.y) * ease;
    }
    syncAliases();
  }

  function nextScene() {
    if (state.phase !== 'ledger') return;
    if (state.sceneIdx >= SCENES.length - 1) {
      state.phase = 'finale';
    } else {
      state.sceneIdx += 1;
      state.found = [];
      state.elapsedSec = 0;
      state.sunT = 0;
      state.bells = 3;
      state.combo = 0;
      state.lastFind = null;
      state.lastFindAt = 0;
      state.hintId = null;
      state.lens = null;
      state.stars = 0;
      state.phase = 'play';
    }
    syncAliases();
  }

  return Object.assign(state, {
    start,
    click,
    key,
    update,
    nextScene,
    spendBell,
    toggleLens,
    setLens,
    hideLens,
    setPointer,
  });
}