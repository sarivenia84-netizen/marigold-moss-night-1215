// Headless screenshot renderer for "Marigold & Moss". Stages four frozen game
// states (the same shapes main.js stages for the browser ?shot= modes), paints
// each through renderFrame into an RGB Painter, encodes a PNG with a small
// self-contained encoder (CRC-32 + node:zlib deflate, colour type 2), and
// writes screenshots/01-cover.png .. 04-finale.png. Node 22, stdlib only.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';
import { createPainter } from './game/src/painter.js';
import { renderFrame, FRAME_W, FRAME_H } from './game/src/frame.js';
import { SCENES } from './game/src/differences.js';
// Side-effect imports: each scene module registers its art with scene-core.
import './game/src/scene-garden.js';
import './game/src/scene-cabinet.js';
import './game/src/scene-workbench.js';
import './game/src/scene-canary.js';
import './game/src/scene-drawer.js';
import './game/src/scene-cellar.js';

const NOW = 1600; // the frozen clock every staged state renders against
const SHOTS_DIR = 'screenshots';
const PNG_MAX_BYTES = 262144;

// ---- minimal PNG encoder ---------------------------------------------------

// Standard CRC-32 (IEEE 802.3, reflected) lookup table, built once.
const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// One PNG chunk: length, type, payload, CRC over type+payload.
function pngChunk(type: string, payload: Uint8Array): Buffer {
  const head = Buffer.alloc(12 + payload.length);
  head.writeUInt32BE(payload.length, 0);
  head.write(type, 4, 'ascii');
  head.set(payload, 8);
  head.writeUInt32BE(crc32(head.subarray(4, 8 + payload.length)), 8 + payload.length);
  return head;
}

// RGB pixels (3 bytes each, from Painter's buffer) -> a complete PNG file
// buffer: 8-bit truecolour (colour type 2), filter byte 0 per scanline,
// zlib deflate via node:zlib.
function encodePng(pixels: Uint8ClampedArray, width: number, height: number): Buffer {
  const stride = width * 3 + 1; // filter byte + RGB row
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    // raw[rowStart] stays 0: the "none" filter.
    Buffer.from(pixels.buffer, y * width * 3, width * 3).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0; // compression: deflate
  ihdr[11] = 0; // filter: adaptive
  ihdr[12] = 0; // interlace: none
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', new Uint8Array(deflateSync(raw, { level: 9 }))),
    pngChunk('IEND', new Uint8Array(0)),
  ]);
}

// ---- staged states ----------------------------------------------------------

// The ids of the first n differences of a scene, the way main.js marks a demo.
function firstIds(sceneIdx: number, n: number): string[] {
  return SCENES[sceneIdx].diffs.slice(0, n).map((d: any) => d.id);
}

// A plain state object shaped like the game brain's, so renderFrame and the
// HUD read exactly what they read in the browser.
function baseState(sceneIdx: number): any {
  return {
    phase: 'play',
    scene: sceneIdx,
    sceneIdx,
    found: [],
    sunT: 0,
    elapsedSec: 0,
    bells: 0,
    combo: 0,
    chainFill: 0,
    lastFind: null,
    confetti: [],
    lens: null,
    hintId: null,
    stars: 0,
    starsByScene: [0, 0, 0, 0, 0, 0],
    sceneStars: [0, 0, 0, 0, 0, 0],
    score: 0,
    totalSec: 0,
    totalElapsedSec: 0,
    nowMs: NOW,
  };
}

// 01-cover.png — the signature night diorama, mid-hunt: The Lamplight Cellar
// with four gold markers up, a x3 combo banner, two lanterns lit (no flash),
// and the fresh find ribbon still showing.
function coverState(): any {
  const s = baseState(5);
  s.scene = 5;
  s.sceneIdx = 5;
  s.found = firstIds(5, 4);
  s.combo = 3;
  s.chainFill = 3;
  s.bells = 2;
  // lanternFlashAt deliberately absent: the rail shows steady lanterns only.
  const last = SCENES[5].diffs[3];
  s.lastFind = { id: last.id, label: last.label, x: last.x, y: last.y, at: NOW - 300 };
  s.elapsedSec = 31.4;
  s.totalSec = 31.4;
  s.totalElapsedSec = 31.4;
  s.sunT = 0;
  s.score = 1400;
  s.starsByScene = [3, 0, 0, 0, 0, 0];
  s.sceneStars = [3, 0, 0, 0, 0, 0];
  s.phase = 'play';
  return s;
}

// 02-magnifier.png — the Marigold Workbench with the brass lens held over the
// left panel and a burst of confetti hanging in the air from the last find.
function magnifierState(): any {
  const s = baseState(2);
  s.found = firstIds(2, 4);
  s.sunT = 0.25;
  s.elapsedSec = 44.8;
  s.totalSec = 108.2;
  s.totalElapsedSec = 108.2;
  s.bells = 2;
  s.combo = 2;
  s.chainFill = 1;
  const last = SCENES[2].diffs[3];
  s.lastFind = { id: last.id, label: last.label, x: last.x, y: last.y, at: NOW - 350 };
  s.lens = { x: 236, y: 250, tx: 236, ty: 250, radius: 46, zoom: 2 };
  for (let i = 0; i < 18; i++) {
    const angle = (Math.PI * 2 * i) / 18;
    s.confetti.push({
      x: 240,
      y: 220,
      vx: Math.cos(angle) * (1.4 + (i % 5) * 0.35),
      vy: Math.sin(angle) * (1.4 + (i % 4) * 0.4) - 1.2,
      born: NOW - 350,
    });
  }
  return s;
}

// 03-ledger.png — the Windowsill Garden cleared in three stars, the ledger
// card over the dimmed shop.
function ledgerState(): any {
  const s = baseState(0);
  s.found = firstIds(0, SCENES[0].diffs.length);
  s.phase = 'ledger';
  s.elapsedSec = 58;
  s.stars = 3;
  s.starsByScene = [3, 0, 0, 0, 0, 0];
  s.sceneStars = [3, 0, 0, 0, 0, 0];
  s.totalSec = 58;
  s.totalElapsedSec = 58;
  s.bells = 1;
  s.score = 600;
  return s;
}

// 04-finale.png — the Midnight Drawer at closing time: one difference still
// hiding (sparkled by the hint), sunT washed amber, final card up.
function finaleState(): any {
  const s = baseState(4);
  s.found = firstIds(4, 9);
  s.phase = 'finale';
  s.sunT = 0.9;
  const unfound = SCENES[4].diffs.find((d: any) => !s.found.includes(d.id));
  s.hintId = unfound ? unfound.id : null;
  s.elapsedSec = 52.6;
  s.stars = 2;
  s.starsByScene = [3, 2, 3, 3, 2, 2];
  s.sceneStars = [3, 2, 3, 3, 2, 2];
  s.score = 3200;
  s.totalSec = 236;
  s.totalElapsedSec = 236;
  s.bells = 0;
  return s;
}

// ---- render, encode, write --------------------------------------------------

const shots: [string, () => any][] = [
  ['01-cover.png', coverState],
  ['02-magnifier.png', magnifierState],
  ['03-ledger.png', ledgerState],
  ['04-finale.png', finaleState],
];

mkdirSync(SHOTS_DIR, { recursive: true });

for (const [name, make] of shots) {
  const painter = createPainter(FRAME_W, FRAME_H);
  renderFrame(make(), painter);
  if (painter.width !== FRAME_W || painter.height !== FRAME_H) {
    throw new Error(`${name}: painter is ${painter.width}x${painter.height}, expected ${FRAME_W}x${FRAME_H}`);
  }
  const png = encodePng(painter.pixels as Uint8ClampedArray, painter.width, painter.height);
  if (png.length > PNG_MAX_BYTES) {
    throw new Error(`${name}: ${png.length} bytes exceeds the ${PNG_MAX_BYTES}-byte cap`);
  }
  const path = join(SHOTS_DIR, name);
  writeFileSync(path, png);
  console.log(`${path} ${png.length} bytes (${FRAME_W}x${FRAME_H})`);
}