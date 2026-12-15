// Offline screenshot renderer for "Marigold & Moss" (Node 22, standard library
// only). Stages the four states main.js uses for its ?shot= URLs plus one
// extra night-diorama state, paints each with renderFrame onto a fresh RGB
// buffer, and encodes real PNGs by hand: node:zlib deflateSync for IDAT plus
// our own CRC32, filter type 0 per scanline, 8-bit truecolour (color type 2).
// Output: screenshots/01..05.

import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

import { renderFrame, FRAME_W, FRAME_H } from './game/src/frame.js';
import { createPainter } from './game/src/painter.js';
import { initialState } from './game/src/game.js';
import { SCENES } from './game/src/differences.js';

// Scene modules self-register into scene-core.js's registry on load; import
// them all here so the diorama props are drawn before any renderFrame call.
import './game/src/scene-garden.js';
import './game/src/scene-cabinet.js';
import './game/src/scene-workbench.js';
import './game/src/scene-canary.js';
import './game/src/scene-drawer.js';
import './game/src/scene-cellar.js';

const NOW = 1600; // the same staging clock main.js uses for ?shot= frames
const OUT_DIR = 'screenshots';

// ---- minimal PNG writer ----------------------------------------------------

// Standard CRC-32 (IEEE 802.3, polynomial 0xedb88320) built at startup.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function u32be(value: number): Uint8Array {
  return new Uint8Array([
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ]);
}

// A PNG chunk: length, type, data, then CRC over type+data.
function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const body = new Uint8Array(12 + data.length);
  body.set(u32be(data.length), 0);
  for (let i = 0; i < 4; i++) body[4 + i] = type.charCodeAt(i);
  body.set(data, 8);
  body.set(u32be(crc32(body.subarray(4, 8 + data.length))), 8 + data.length);
  return body;
}

// Encode an RGB buffer (3 bytes per pixel, row-major) as an 8-bit truecolour
// PNG. Every scanline is prefixed with filter byte 0 (None).
function encodePng(pixels: Uint8ClampedArray | Uint8Array, width: number, height: number): Uint8Array {
  const stride = 1 + width * 3;
  const raw = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const row = y * stride; // raw[row] stays 0: filter type None
    for (let x = 0; x < width; x++) {
      const src = (y * width + x) * 3;
      raw[row + 1 + x * 3] = pixels[src];
      raw[row + 2 + x * 3] = pixels[src + 1];
      raw[row + 3 + x * 3] = pixels[src + 2];
    }
  }
  const ihdr = new Uint8Array(13);
  ihdr.set(u32be(width), 0);
  ihdr.set(u32be(height), 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type 2: truecolour RGB
  // bytes 10..12 (compression, filter, interlace) remain 0.
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), // PNG signature
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

// ---- staged states (same field names main.js uses for ?shot=) --------------

function firstIds(sceneIdx: number, n: number) {
  return SCENES[sceneIdx].diffs.slice(0, n).map((d) => d.id);
}

function baseState() {
  const s = initialState();
  s.nowMs = NOW;
  return s;
}

// Cover: scene 1 in play with its first 5 differences found and a fresh find
// ribbon on screen; sunT 0.25 puts the morning light a little into the day.
function stageCover() {
  const s = baseState();
  s.phase = 'play';
  s.sceneIdx = 0;
  s.scene = 0;
  s.found = firstIds(0, 5);
  s.sunT = 0.25;
  const last = SCENES[0].diffs[4];
  s.lastFindAt = NOW - 300;
  s.lastFind = { id: last.id, label: last.label, x: last.x, y: last.y, at: NOW - 300 };
  s.combo = 3;
  s.elapsedSec = 31.4;
  s.bells = 2;
  return s;
}

// Magnifier: scene 3 with 4 found, the lens held over the left panel and a
// confetti burst still hanging in the air from the last find.
function stageMagnifier() {
  const s = baseState();
  s.phase = 'play';
  s.sceneIdx = 2;
  s.scene = 2;
  s.found = firstIds(2, 4);
  s.sunT = 0.25;
  s.elapsedSec = 44.8;
  s.bells = 2;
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

// Ledger: scene 1 cleared - every difference found, three stars, 58s on the
// clock - with the parchment ledger card over the dimmed dioramas.
function stageLedger() {
  const s = baseState();
  s.phase = 'ledger';
  s.sceneIdx = 0;
  s.scene = 0;
  s.found = firstIds(0, SCENES[0].diffs.length);
  s.sunT = 0.25;
  s.elapsedSec = 58;
  s.stars = 3;
  s.sceneStars = [3, 0, 0, 0, 0];
  s.starsByScene = s.sceneStars;
  s.totalSec = 58;
  s.totalElapsedSec = 58;
  s.bells = 1;
  return s;
}

// Finale: scene 5 with 9 found, the hint bell pulsing the one remaining
// difference, closing-time light at sunT 0.9, and the finale card on top.
function stageFinale() {
  const s = baseState();
  s.phase = 'finale';
  s.sceneIdx = 4;
  s.scene = 4;
  s.found = firstIds(4, 9);
  const unfound = SCENES[4].diffs.find((d) => !s.found.includes(d.id));
  s.hintId = unfound ? unfound.id : null;
  s.sunT = 0.9;
  s.elapsedSec = 52.6;
  s.sceneStars = [3, 2, 3, 3, 2, 2];
  s.starsByScene = s.sceneStars;
  s.stars = 2;
  s.totalSec = 236.4;
  s.totalElapsedSec = 236.4;
  s.bells = 0;
  return s;
}

// Night diorama: scene 6 ("The Lamplight Cellar") mid-play at closing light,
// its first 4 mix-ups ringed in gold with 4 still hidden, one lantern spent
// on the rail (two lit + one dim), and the combo chain meter wound to x3 with
// a fresh find ribbon still readable.
function stageNight() {
  const s = baseState();
  s.phase = 'play';
  s.sceneIdx = 5;
  s.scene = 5;
  s.found = firstIds(5, 4);
  s.sunT = 0.9;
  s.elapsedSec = 63.4;
  s.bells = 2;
  s.combo = 3;
  s.chainFill = 3;
  const last = SCENES[5].diffs[3];
  s.lastFindAt = NOW - 350;
  s.lastFind = { id: last.id, label: last.label, x: last.x, y: last.y, at: NOW - 350 };
  return s;
}

// ---- render every shot -----------------------------------------------------

const shots = [
  [`${OUT_DIR}/01-cover.png`, stageCover()],
  [`${OUT_DIR}/02-magnifier.png`, stageMagnifier()],
  [`${OUT_DIR}/03-ledger.png`, stageLedger()],
  [`${OUT_DIR}/04-finale.png`, stageFinale()],
  [`${OUT_DIR}/05-night.png`, stageNight()],
];

for (const [file, state] of shots) {
  // painter.js takes a buffer target as (width, height) numbers: it allocates
  // a fresh Uint8ClampedArray RGB buffer and exposes it as painter.pixels -
  // exactly the { width, height, pixels } triple we encode below.
  const painter = createPainter(FRAME_W, FRAME_H);
  renderFrame(state, painter);
  const png = encodePng(painter.pixels, FRAME_W, FRAME_H);
  writeFileSync(file, png);
  console.log(`${file}: ${png.length} bytes (${FRAME_W}x${FRAME_H})`);
}