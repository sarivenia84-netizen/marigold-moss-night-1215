// Scene 6 — "The Lamplight Cellar": after closing, the back room sinks into
// night-blue. Stone arches hold their breath, dusty bottles wait on the rack,
// braids of garlic and onions trade places, and one small lantern on a barrel
// keeps the whole dark company. High-contrast warm glow against deep indigo.
import { registerScene, shadow } from './scene-core.js';
import { SCENES } from './differences.js';

registerScene(5, (p, ox, oy, pal, variant, t) => {
  const X = (x) => ox + x;
  const Y = (y) => oy + y;
  const d = {};
  if (variant === 1) for (const it of SCENES[5].diffs) d[it.id] = true;

  // Night wash: sink the warm shop palette into deep indigo-navy dark first,
  // then let the stone, wood and lantern glow read against it.
  p.rect(X(0), Y(0), 452, 380, '#0a0e22', 0.52);

  const STONE = '#4a5380';
  const STONE_DARK = '#3a4266';
  const VOID = '#0b0f22';
  const CRATE = '#6b5138';
  const CRATE_EDGE = '#8a6a48';
  const CRATE_SHADE = '#57422c';

  // Two stone arches brooding over the middle of the back wall.
  const arch = (cx) => {
    p.circle(X(cx), Y(104), 32, STONE_DARK);
    p.rect(X(cx - 32), Y(104), 64, 62, STONE_DARK);
    p.rect(X(cx - 5), Y(68), 10, 12, STONE);
    p.circle(X(cx), Y(104), 24, VOID);
    p.rect(X(cx - 24), Y(104), 48, 58, VOID);
    p.rect(X(cx - 36), Y(166), 72, 6, STONE, 0.9);
  };
  arch(196);
  arch(316);

  // The coal chute: a stone-framed black mouth in the right wall. Something
  // small may or may not be peeking out of it (s6d6).
  p.poly([[X(362), Y(70)], [X(438), Y(70)], [X(430), Y(52)], [X(370), Y(52)]], STONE_DARK);
  p.rect(X(366), Y(70), 66, 104, STONE, 1, 3);
  p.rect(X(374), Y(80), 50, 86, VOID);
  p.rect(X(374), Y(80), 50, 6, '#000000', 0.4);
  if (d.s6d6) {
    const rx = 398;
    const ry = 126;
    p.ellipse(X(rx), Y(ry + 14), 11, 7, '#565664');
    p.circle(X(rx), Y(ry), 8, '#62626f');
    p.circle(X(rx - 6), Y(ry - 6), 3.5, '#62626f');
    p.circle(X(rx + 6), Y(ry - 6), 3.5, '#62626f');
    p.circle(X(rx - 6), Y(ry - 6), 1.8, '#8f7a86');
    p.circle(X(rx + 6), Y(ry - 6), 1.8, '#8f7a86');
    p.circle(X(rx - 3), Y(ry - 1), 1.3, '#e8e8f0');
    p.circle(X(rx + 3), Y(ry - 1), 1.3, '#e8e8f0');
    p.circle(X(rx), Y(ry + 4), 1.6, '#c98f8f');
    p.line(X(rx - 14), Y(ry + 2), X(rx - 7), Y(ry + 3), '#9a9aa8', 1, 0.7);
    p.line(X(rx + 14), Y(ry + 2), X(rx + 7), Y(ry + 3), '#9a9aa8', 1, 0.7);
  }

  // The rack of dusty bottles: the middle one keeps its green, or turns
  // cobalt (s6d2).
  p.rect(X(40), Y(84), 8, 66, CRATE_SHADE);
  p.rect(X(150), Y(84), 8, 66, CRATE_SHADE);
  p.rect(X(36), Y(96), 130, 6, CRATE);
  p.rect(X(36), Y(150), 130, 8, CRATE);
  p.rect(X(36), Y(150), 130, 2, CRATE_EDGE, 0.8);
  const bottle = (cx, body) => {
    p.rect(X(cx - 8), Y(124), 16, 26, body, 1, 3);
    p.rect(X(cx - 3), Y(113), 6, 13, body, 1, 2);
    p.rect(X(cx - 4), Y(108), 8, 6, '#8a6a48', 1, 1);
    p.line(X(cx - 5), Y(128), X(cx - 5), Y(144), '#ffffff', 1.5, 0.12);
  };
  bottle(66, '#4f7a4a');
  bottle(96, d.s6d2 ? '#2f54c9' : '#5c8a44');
  bottle(126, '#a3742e');
  // Dusty jars on the upper shelf.
  p.rect(X(58), Y(78), 14, 18, '#7a86a8', 0.85, 2);
  p.rect(X(80), Y(74), 12, 22, '#8a7a5c', 0.85, 2);
  p.rect(X(100), Y(80), 16, 16, '#6b76a3', 0.85, 2);

  // Braids hanging from the rafters: garlic and onions trade sides (s6d5).
  const braid = (x, kind) => {
    p.line(X(x), Y(6), X(x), Y(34), '#8f8468', 1.5, 0.9);
    const bulbs = kind === 'garlic'
      ? [[0, 40, 7], [-3, 50, 6], [3, 60, 6], [0, 70, 5], [-2, 79, 4]]
      : [[0, 42, 7], [2, 53, 6.5], [-2, 64, 6], [1, 74, 5]];
    for (const [dx, by, r] of bulbs) {
      p.circle(X(x + dx), Y(by), r, kind === 'garlic' ? '#e6dcc2' : '#b46a4a');
      p.circle(X(x + dx - r * 0.3), Y(by - r * 0.3), r * 0.35, '#ffffff', 0.18);
    }
  };
  if (d.s6d5) {
    braid(238, 'onion');
    braid(278, 'garlic');
  } else {
    braid(238, 'garlic');
    braid(278, 'onion');
  }

  // Stacked crates: the top one keeps its lid, or shows an empty dark mouth
  // (s6d7). A stub of candle appears on the small side crate (s6d4).
  shadow(p, X(96), Y(296), 120);
  p.rect(X(52), Y(234), 88, 58, CRATE, 1, 2);
  p.rect(X(52), Y(234), 88, 4, CRATE_EDGE);
  p.line(X(52), Y(263), X(140), Y(263), CRATE_SHADE, 2, 0.9);
  p.line(X(54), Y(290), X(138), Y(236), CRATE_SHADE, 1.5, 0.4);
  p.rect(X(64), Y(186), 64, 48, CRATE, 1, 2);
  p.rect(X(64), Y(186), 64, 3, CRATE_EDGE);
  if (!d.s6d7) {
    p.rect(X(58), Y(178), 76, 9, CRATE_EDGE, 1, 2);
    p.rect(X(58), Y(178), 76, 3, '#a3835c');
  } else {
    p.rect(X(70), Y(188), 52, 9, VOID);
    p.rect(X(72), Y(190), 48, 5, '#000000', 0.5);
  }
  shadow(p, X(173), Y(294), 54);
  p.rect(X(150), Y(250), 46, 42, CRATE_SHADE, 1, 2);
  p.rect(X(150), Y(250), 46, 3, CRATE_EDGE, 0.9);
  if (d.s6d4) {
    p.circle(X(172), Y(228), 12, pal.glow, 0.16);
    p.rect(X(168), Y(230), 9, 20, pal.paper, 1, 2);
    p.ellipse(X(172), Y(230), 4.5, 2, '#f7ecd2');
    p.line(X(172), Y(228), X(172), Y(224), '#3a3a3a', 1.2);
    p.ellipse(X(172), Y(222), 2.4, 4, '#ffd98a');
    p.circle(X(172), Y(223), 1.1, '#fff3d0');
  }

  // The barrel and its lantern: the one warm heart of the cellar. The flame
  // burns lantern-gold, or turns a strange calm blue (s6d1).
  shadow(p, X(328), Y(296), 76);
  p.ellipse(X(328), Y(238), 27, 8, '#7d5f40');
  p.rect(X(301), Y(238), 54, 54, CRATE, 1, 4);
  p.line(X(314), Y(240), X(314), Y(290), CRATE_SHADE, 1.5, 0.7);
  p.line(X(342), Y(240), X(342), Y(290), CRATE_SHADE, 1.5, 0.7);
  p.rect(X(301), Y(248), 54, 4, '#2e2418', 0.9);
  p.rect(X(301), Y(276), 54, 4, '#2e2418', 0.9);
  const halo = d.s6d1 ? '#7ab8ff' : pal.glow;
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.7);
  p.circle(X(328), Y(212), 74 + pulse * 4, halo, 0.07);
  p.circle(X(328), Y(210), 42 + pulse * 3, halo, 0.15);
  p.ellipse(X(328), Y(296), 68, 11, halo, 0.13);
  p.poly([[X(313), Y(196)], [X(343), Y(196)], [X(336), Y(184)], [X(320), Y(184)]], '#c08a2e');
  p.ring(X(328), Y(180), 5, '#c08a2e', 2);
  p.rect(X(319), Y(196), 18, 30, halo, 0.22);
  p.line(X(319), Y(196), X(319), Y(226), '#8f631d', 2);
  p.line(X(337), Y(196), X(337), Y(226), '#8f631d', 2);
  p.rect(X(316), Y(226), 24, 6, '#8f631d', 1, 1);
  p.ellipse(X(328), Y(214), 4.5, 8, d.s6d1 ? '#6db3ff' : '#ffcf7d');
  p.circle(X(328), Y(215), 2.4, d.s6d1 ? '#d8ecff' : '#fff3d0');

  // A few dust motes drifting lazily through the lantern light, so the dark
  // air around the flame never feels quite still. Same in both variants.
  const motes = [[292, 246, 1.4], [364, 234, 1.1], [304, 160, 1.2]];
  for (let i = 0; i < motes.length; i++) {
    const [mx, my, mr] = motes[i];
    const drift = Math.sin(t * 0.9 + i * 2.1) * 3;
    p.circle(X(mx + drift * 0.4), Y(my + drift), mr, pal.glow, 0.22);
  }

  // The coal sack: spilt and flat on the boards, or standing up and full
  // (s6d3).
  if (d.s6d3) {
    shadow(p, X(218), Y(348), 56);
    p.ellipse(X(218), Y(324), 21, 25, '#8a7a5c');
    p.ellipse(X(218), Y(318), 16, 16, '#97876a', 0.6);
    p.rect(X(211), Y(296), 14, 10, '#7d6e50', 1, 2);
    p.rect(X(209), Y(302), 18, 3, '#5c503a', 1, 1);
    p.circle(X(214), Y(296), 2, '#1a1a22');
    p.circle(X(221), Y(294), 1.6, '#1a1a22');
  } else {
    shadow(p, X(216), Y(344), 66);
    p.ellipse(X(210), Y(332), 26, 13, '#8a7a5c');
    p.ellipse(X(232), Y(330), 7, 8, '#6e6048');
    p.ellipse(X(232), Y(330), 4.5, 5.5, '#241f14');
    for (const [lx, ly] of [[244, 338], [252, 334], [258, 340], [248, 344], [262, 336]]) {
      p.circle(X(lx), Y(ly), 3.4, '#1a1a22');
      p.circle(X(lx - 1), Y(ly - 1), 1.1, '#3c3c4a');
    }
  }

  // A cobweb in the corner; in the draft its threads swing aside (s6d8).
  const web = (rays) => {
    const cx = 18;
    const cy = 16;
    for (const [dx, dy] of rays) p.line(X(cx), Y(cy), X(cx + dx), Y(cy + dy), '#cfd6ee', 1, 0.4);
    for (let ring = 1; ring <= 2; ring++) {
      const f = ring * 0.34;
      for (let i = 0; i + 1 < rays.length; i++) {
        const [ax, ay] = rays[i];
        const [bx, by] = rays[i + 1];
        p.line(X(cx + ax * f), Y(cy + ay * f), X(cx + bx * f), Y(cy + by * f), '#cfd6ee', 1, 0.3);
      }
    }
  };
  web(d.s6d8
    ? [[40, 10], [50, 26], [36, 46], [14, 58], [6, 40]]
    : [[52, 6], [58, 28], [42, 50], [20, 62], [4, 44]]);
});