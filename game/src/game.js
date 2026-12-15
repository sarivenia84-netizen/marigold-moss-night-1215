// Marigold & Moss — the game brain. Pure state and rules: no DOM, no canvas,
// imports cleanly under Node. main.js (the browser shell) drives it with
// clicks, keys and update ticks; frame.js, hud.js and shots.ts read exactly
// the state fields maintained here.

import { SCENES } from './differences.js';

// ---- tuning constants --------------------------------------------------------

const SUN_CROSS_MS = 150000; // the sun crosses a scene in 2.5 min; sunT clamps at 1 and the lamps stay on
const COMBO_WINDOW_MS = 4000; // a find older than this stops counting toward the combo
const HINT_LIFE_MS = 4000; // a lantern's sparkle pulse lasts this long
const CONFETTI_LIFE_MS = 4000; // a confetti particle lives this long
const PANEL_LEFT = { x: 16, y: 72 }; // panel origins in frame coordinates
const PANEL_RIGHT = { x: 492, y: 72 };
const LENS_RADIUS = 46;
const LENS_ZOOM = 2;

const clampNum = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

// ---- state --------------------------------------------------------------------

// A plain state object: every field the renderers read, plus the aliases
// scene / starsByScene / totalElapsedSec that frame.js and hud.js prefer.
export function initialState() {
  return {
    phase: 'menu',
    sceneIdx: 0,
    found: [],
    bells: 3,
    lanternFlashAt: 0,
    combo: 0,
    chainFill: 0,
    score: 0,
    lastFindAt: 0,
    lastFind: null,
    confetti: [],
    sunT: 0,
    hintId: null,
    lens: null,
    stars: 0,
    elapsedSec: 0,
    nowMs: 0,
    sceneStars: [],
    totalSec: 0,
    // aliases, re-pointed by syncAliases() after every mutation
    scene: 0,
    starsByScene: [],
    totalElapsedSec: 0,
  };
}

// Keep the alias fields pointing at their primaries. Called at the end of
// every method that mutates state, so readers never see a stale alias.
function syncAliases(state) {
  state.scene = state.sceneIdx;
  state.starsByScene = state.sceneStars;
  state.totalElapsedSec = state.totalSec;
}

// ---- the game -------------------------------------------------------------------

export function createGame() {
  const state = initialState();
  syncAliases(state);

  // -- sound: decoration only, created lazily, never allowed to break the game --

  let audioCtx = null;

  function tone(type, freqFrom, freqTo, durSec, volume) {
    try {
      if (!audioCtx) {
        const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Ctor) return; // no WebAudio here: play on in silence
        audioCtx = new Ctor();
      }
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') audioCtx.resume();
      const t0 = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, freqFrom), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t0 + durSec);
      gain.gain.setValueAtTime(Math.max(0.0001, volume), t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + durSec);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(t0);
      osc.stop(t0 + durSec + 0.02);
    } catch {
      // Any WebAudio trouble is ignored: sound never stands between a player and a find.
    }
  }

  // A rising pop that climbs a semitone per combo step (capped at an octave).
  function playPop() {
    const semis = Math.min(Math.max(state.combo - 1, 0), 12);
    const f = 392 * Math.pow(2, semis / 12);
    tone('sine', f, f * 1.6, 0.22, 0.12);
  }

  // A low thud for a miss.
  function playThud() {
    tone('triangle', 130, 68, 0.18, 0.16);
  }

  // A soft two-tone bell when a lantern is spent.
  function playBell() {
    tone('sine', 1568, 1568, 0.3, 0.07);
    tone('sine', 2093, 2093, 0.45, 0.05);
  }

  // A small warm chime when a scene is cleared (polish on top of the spec).
  function playClearChime() {
    tone('sine', 523.25, 523.25, 0.35, 0.08);
    tone('sine', 784, 784, 0.5, 0.06);
  }

  // -- private bookkeeping that need not live in the state shape --

  let pointer = { x: 0, y: 0 }; // last canvas position seen by the browser shell
  let hintAt = 0; // when the current hint pulse started

  const currentScene = () => SCENES[clampNum(state.sceneIdx, 0, SCENES.length - 1)];
  const unfoundDiffs = () => currentScene().diffs.filter((d) => !state.found.includes(d.id));

  // -- methods --

  function start() {
    Object.assign(state, initialState()); // methods survive; fields go fresh
    state.phase = 'play';
    pointer = { x: 0, y: 0 };
    hintAt = 0;
    syncAliases(state);
  }

  // A click in panel-local coordinates on one of the two panels. Returns true
  // when it landed on an unfound difference.
  function click(panelSide, x, y) {
    if (state.phase !== 'play') return false;
    const origin = panelSide === 'left' ? PANEL_LEFT : PANEL_RIGHT;
    const diffs = currentScene().diffs;

    let hit = null;
    for (const d of diffs) {
      if (state.found.includes(d.id)) continue;
      if (Math.hypot(x - d.x, y - d.y) <= d.r + 8) {
        hit = d;
        break;
      }
    }

    if (!hit) {
      state.combo = 0;
      playThud();
      syncAliases(state);
      return false;
    }

    state.found.push(hit.id);
    state.combo += 1;
    const stage = clampNum(state.combo, 1, 5);
    state.score += 100 * stage;
    state.lastFindAt = state.nowMs;
    state.lastFind = { id: hit.id, label: hit.label, x: hit.x, y: hit.y, at: state.nowMs };
    if (state.hintId === hit.id) state.hintId = null;

    // Confetti burst at the hit's frame coordinates: a fan thrown up-and-out,
    // denser and livelier the higher the combo stage.
    const fx = origin.x + hit.x;
    const fy = origin.y + hit.y;
    const count = 16 + (stage - 1) * 6;
    const speedScale = 1 + (stage - 1) * 0.3;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (i / count - 0.5) * Math.PI * 1.3;
      const speed = (1.5 + (i % 4) * 0.45) * speedScale;
      state.confetti.push({
        x: fx,
        y: fy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.4, // thrown up
        born: state.nowMs,
      });
    }

    playPop();

    // The scene's last difference: refill the lanterns, flash the rail, bank
    // the stars and the time, and raise the ledger card.
    if (state.found.length === diffs.length) {
      state.bells = 3;
      state.lanternFlashAt = state.nowMs;
      state.stars = state.elapsedSec < 60 ? 3 : state.elapsedSec < 100 ? 2 : 1;
      state.sceneStars[state.sceneIdx] = state.stars;
      state.totalSec += state.elapsedSec;
      state.phase = 'ledger';
      playClearChime();
    }

    syncAliases(state);
    return true;
  }

  // Spend one lantern on a hint over the first unfound difference.
  function spendBell() {
    if (state.phase !== 'play' || state.bells <= 0) return false;
    state.bells -= 1;
    const next = unfoundDiffs()[0] || null;
    state.hintId = next ? next.id : null;
    hintAt = state.nowMs;
    playBell();
    syncAliases(state);
    return true;
  }

  // Keyboard: enter starts / advances, h and b spend a lantern, space toggles the lens.
  function key(name) {
    if (name === 'enter') {
      if (state.phase === 'menu') {
        start();
        return true;
      }
      if (state.phase === 'ledger') {
        nextScene();
        return true;
      }
      return false;
    }
    if (name === 'h' || name === 'b') return spendBell();
    if (name === 'space') {
      toggleLens();
      return true;
    }
    return false;
  }

  // -- lens helpers: x,y ease behind the target tx,ty inside update() --

  function setPointer(x, y) {
    pointer.x = x;
    pointer.y = y;
  }

  function setLens(x, y) {
    if (state.lens) {
      state.lens.tx = x;
      state.lens.ty = y;
    } else {
      state.lens = { x, y, tx: x, ty: y, radius: LENS_RADIUS, zoom: LENS_ZOOM };
    }
    syncAliases(state);
  }

  function toggleLens() {
    if (state.lens) hideLens();
    else setLens(pointer.x, pointer.y);
  }

  function hideLens() {
    state.lens = null;
    syncAliases(state);
  }

  // -- the tick --

  function update(dtMs) {
    const dt = clampNum(Number.isFinite(dtMs) ? dtMs : 0, 0, 100);
    state.nowMs += dt;

    if (state.phase === 'play') {
      state.elapsedSec += dt / 1000;
      state.sunT = clampNum(state.sunT + dt / SUN_CROSS_MS, 0, 1);
    }

    // The combo window: a find older than the window stops counting.
    if (state.combo > 0 && state.nowMs - state.lastFindAt > COMBO_WINDOW_MS) {
      state.combo = 0;
    }

    // chainFill eases toward min(5, combo): quicker up than down.
    const target = Math.min(5, state.combo);
    if (state.chainFill < target) state.chainFill = Math.min(target, state.chainFill + dt * 0.014);
    else if (state.chainFill > target) state.chainFill = Math.max(target, state.chainFill - dt * 0.009);

    // The hint pulse expires.
    if (state.hintId && state.nowMs - hintAt > HINT_LIFE_MS) state.hintId = null;

    // Retire spent confetti.
    if (state.confetti.length > 0) {
      state.confetti = state.confetti.filter((c) => state.nowMs - (c.born || 0) <= CONFETTI_LIFE_MS);
    }

    // The lens glass eases toward where the hand points.
    if (state.lens) {
      const k = Math.min(1, dt / 80);
      state.lens.x += (state.lens.tx - state.lens.x) * k;
      state.lens.y += (state.lens.ty - state.lens.y) * k;
    }

    syncAliases(state);
  }

  // -- between scenes --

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
      // chainFill is left alone: update() drains it toward the new zero combo.
      state.lastFind = null;
      state.lastFindAt = 0;
      state.hintId = null;
      state.lens = null;
      state.stars = 0;
      state.phase = 'play';
    }
    syncAliases(state);
  }

  // The state object, extended with the methods main.js wires input onto.
  state.start = start;
  state.click = click;
  state.spendBell = spendBell;
  state.key = key;
  state.setPointer = setPointer;
  state.toggleLens = toggleLens;
  state.setLens = setLens;
  state.hideLens = hideLens;
  state.update = update;
  state.nextScene = nextScene;

  return state;
}