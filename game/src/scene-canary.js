// Scene 3 — "The Canary Corner": a cage on a stand, a mirror, a songbook
// shelf, a fern on a stool, and a spare canary dozing on a floor cushion.
import { registerScene, shelf, shadow } from './scene-core.js';
import { SCENES } from './differences.js';

function bird(p, X, Y, x, y, c, bob) {
  p.line(X(x - 7), Y(y + 1), X(x - 15), Y(y + 8), c, 3);
  p.ellipse(X(x), Y(y), 8, 6, c);
  p.ellipse(X(x - 1), Y(y), 5, 3.5, '#000000', 0.12);
  p.circle(X(x + 7), Y(y - 7 + bob), 4.5, c);
  p.circle(X(x + 8.5), Y(y - 8 + bob), 1.2, '#2b2b2b');
  p.poly([[X(x + 11), Y(y - 8 + bob)], [X(x + 16), Y(y - 6.5 + bob)], [X(x + 11), Y(y - 5 + bob)]], '#e8762a');
  p.line(X(x - 2), Y(y + 5), X(x - 2), Y(y + 8), '#e8762a', 1.5);
  p.line(X(x + 3), Y(y + 5), X(x + 3), Y(y + 8), '#e8762a', 1.5);
}

registerScene(3, (p, ox, oy, pal, variant, t) => {
  const X = (x) => ox + x;
  const Y = (y) => oy + y;
  const d = {};
  if (variant === 1) for (const it of SCENES[3].diffs) d[it.id] = true;
  const bob = Math.sin(t * 2.2) * 1;
  const fs = Math.sin(t * 0.9) * 1.5;

  // Cage on its stand: bars, perches, and the singer (s4d1 hops perches).
  p.rect(X(74), Y(189), 12, 84, pal.wood);
  p.line(X(76), Y(266), X(52), Y(292), pal.wood, 5);
  p.line(X(84), Y(266), X(108), Y(292), pal.wood, 5);
  shadow(p, X(80), Y(292), 56);
  for (let bx = 40; bx <= 120; bx += 10) p.line(X(bx), Y(45), X(bx), Y(175), pal.wood, 2);
  p.rect(X(33), Y(36), 94, 10, pal.wood);
  p.circle(X(80), Y(28), 5, '#c9962e');
  p.rect(X(33), Y(100), 94, 5, pal.wood);
  p.rect(X(46), Y(64), 68, 4, '#8a5a33');
  p.rect(X(46), Y(130), 68, 4, '#8a5a33');
  if (d.s4d1) bird(p, X, Y, 70, 122, '#f5c542', bob);
  else bird(p, X, Y, 58, 56, '#f5c542', bob);
  // The little bell hangs from the mid band — unless it disappears (s4d5).
  if (!d.s4d5) {
    p.line(X(90), Y(105), X(90), Y(160), '#8a7a5a', 1.5);
    p.poly([[X(84), Y(174)], [X(96), Y(174)], [X(93), Y(160)], [X(87), Y(160)]], '#c9962e');
    p.circle(X(90), Y(177), 2, '#8f631d');
  }
  p.rect(X(31), Y(175), 98, 14, pal.wood);
  p.rect(X(31), Y(175), 98, 4, pal.glow, 0.25);

  // Wall dressing: framed bird portrait, songbook shelf, mirror.
  p.rect(X(138), Y(104), 28, 36, '#8a5a33', 1, 2);
  p.rect(X(142), Y(108), 20, 28, pal.paper);
  p.ellipse(X(152), Y(122), 5, 4, '#c9962e');
  p.circle(X(156), Y(116), 2.5, '#c9962e');
  p.line(X(158), Y(116), X(161), Y(117), '#e8762a', 1.5);
  shelf(p, X(286), Y(66), 48, pal);
  if (d.s4d3) {
    p.rect(X(304), Y(52), 20, 12, pal.wood, 1, 1);
    p.rect(X(306), Y(55), 16, 7, pal.paper);
    p.rect(X(308), Y(57), 12, 2, '#a3543f');
  } else {
    p.poly([[X(300), Y(50)], [X(313), Y(46)], [X(313), Y(64)], [X(300), Y(66)]], pal.paper);
    p.poly([[X(326), Y(50)], [X(313), Y(46)], [X(313), Y(64)], [X(326), Y(66)]], '#f0e6cc');
    p.circle(X(306), Y(56), 1.4, '#3a3a3a');
    p.circle(X(319), Y(54), 1.4, '#3a3a3a');
  }
  p.rect(X(361), Y(50), 6, 8, pal.wood);
  p.ring(X(364), Y(88), 28, '#c9962e', 5);
  p.circle(X(364), Y(88), 25, pal.sky);
  p.line(X(352), Y(100), X(372), Y(72), '#ffffff', 3, 0.3);
  p.line(X(360), Y(104), X(378), Y(80), '#ffffff', 2, 0.25);

  // Seed jar on its shelf: millet sprigs, or sunflower seeds (s4d2).
  shelf(p, X(160), Y(92), 60, pal);
  p.rect(X(180), Y(70), 20, 22, '#cfe3e0', 0.6, 2);
  if (d.s4d2) {
    p.ellipse(X(186), Y(86), 3.5, 2, '#5a4a3a');
    p.ellipse(X(193), Y(87), 3.5, 2, '#5a4a3a');
    p.ellipse(X(189), Y(82), 3.5, 2, '#6b5a48');
    p.ellipse(X(186), Y(68), 2.5, 3.5, '#5a4a3a');
    p.ellipse(X(194), Y(66), 2.5, 3.5, '#5a4a3a');
  } else {
    p.line(X(186), Y(72), X(183), Y(58), '#5c7a3a', 1.5);
    p.line(X(191), Y(72), X(191), Y(55), '#5c7a3a', 1.5);
    p.line(X(195), Y(72), X(198), Y(59), '#5c7a3a', 1.5);
    p.ellipse(X(183), Y(57), 2.5, 4, '#e8c25a');
    p.ellipse(X(191), Y(54), 2.5, 4, '#e8c25a');
    p.ellipse(X(198), Y(58), 2.5, 4, '#e8c25a');
  }

  // Side table with a doily (s4d6 shifts left) and the chipped-cup shelf.
  p.ellipse(X(220), Y(206), 34, 8, '#8a5a33');
  p.rect(X(216), Y(212), 8, 74, '#8a5a33');
  p.ellipse(X(220), Y(288), 16, 5, '#8a5a33');
  const dx = d.s4d6 ? 202 : 220;
  p.ellipse(X(dx), Y(200), 24, 6, '#f5eeda');
  p.ellipse(X(dx), Y(200), 17, 4, pal.accent, 0.25);
  p.circle(X(dx - 18), Y(202), 2.5, '#f5eeda');
  p.circle(X(dx + 18), Y(202), 2.5, '#f5eeda');
  shelf(p, X(384), Y(150), 56, pal);
  p.rect(X(402), Y(136), 16, 14, '#f0e8d4', 1, 2);
  p.ellipse(X(410), Y(136), 8, 2.5, '#e0d4b4');
  p.ring(X(420), Y(142), 3.5, '#f0e8d4', 2);
  if (d.s4d4) {
    p.poly([[X(415), Y(133)], [X(419), Y(136)], [X(414), Y(137)]], pal.wall);
    p.line(X(414), Y(137), X(416), Y(141), '#b0a184', 1);
  }

  // Fern on a stool; a feather leans against the pot (s4d7).
  p.rect(X(322), Y(240), 56, 8, pal.wood);
  p.rect(X(328), Y(248), 7, 44, pal.wood);
  p.rect(X(364), Y(248), 7, 44, pal.wood);
  p.poly([[X(330), Y(202)], [X(366), Y(202)], [X(361), Y(240)], [X(335), Y(240)]], '#b46a4a');
  p.rect(X(327), Y(198), 42, 8, '#8f4f36', 1, 2);
  p.ellipse(X(322 + fs), Y(178), 16, 7, '#5c8a44');
  p.ellipse(X(348 + fs), Y(164), 8, 16, '#6f9e5a');
  p.ellipse(X(372 + fs), Y(176), 16, 7, '#5c8a44');
  p.ellipse(X(334 + fs), Y(158), 12, 9, '#7fae66');
  p.ellipse(X(362 - fs), Y(156), 12, 9, '#4f7a3c');
  if (d.s4d7) {
    p.line(X(352), Y(234), X(357), Y(206), '#e8e0cc', 2);
    p.poly([[X(357), Y(206)], [X(362), Y(216)], [X(357), Y(230)], [X(353), Y(216)]], pal.paper);
    p.line(X(357), Y(208), X(357), Y(228), '#d8c9a0', 1);
  }

  // Floor: seed dish, the saucer (s4d8) and the pale canary (s4d9).
  shadow(p, X(140), Y(306), 30);
  p.ellipse(X(140), Y(302), 16, 5, pal.paper);
  p.ellipse(X(140), Y(301), 11, 3.2, '#e0d4b4');
  p.circle(X(136), Y(300), 1.4, '#8a6a3a');
  p.circle(X(142), Y(301), 1.4, '#8a6a3a');
  shadow(p, X(70), Y(307), 28);
  p.ellipse(X(70), Y(302), 15, 4.5, '#f0e8d4');
  if (d.s4d8) {
    p.circle(X(63), Y(301), 1.6, pal.accent);
    p.circle(X(70), Y(303), 1.6, pal.accent);
    p.circle(X(77), Y(301), 1.6, pal.accent);
  } else {
    p.line(X(59), Y(301), X(81), Y(301), pal.accent, 1.5);
    p.line(X(62), Y(304), X(78), Y(304), pal.accent, 1.5);
  }
  shadow(p, X(200), Y(348), 46);
  p.ellipse(X(200), Y(342), 26, 8, '#a3543f');
  p.circle(X(200), Y(338), 2, '#7a3a2c');
  bird(p, X, Y, 200, 330, d.s4d9 ? '#93a7b5' : '#f5c542', 0);
});