// Scene 2 — "The Marigold Workbench": a dye-and-paint bench with tools,
// thread spools, a vase of marigolds, scissors, an apron and a petal press.
import { registerScene, shelf, shadow } from './scene-core.js';
import { SCENES } from './differences.js';

registerScene(2, (p, ox, oy, pal, variant, t) => {
  const X = (x) => ox + x;
  const Y = (y) => oy + y;
  const d = {};
  if (variant === 1) for (const it of SCENES[2].diffs) d[it.id] = true;
  const sway = Math.sin(t * 1.2) * 1.5;
  // High shelf: the paint tin (s3d1 turns marigold orange) and a brush jar.
  shelf(p, X(30), Y(88), 120, pal);
  const tin = d.s3d1 ? pal.accent : '#7d9e8f';
  p.rect(X(58), Y(64), 24, 24, tin, 1, 3);
  p.ellipse(X(70), Y(64), 12, 3.5, '#000000', 0.18);
  p.rect(X(62), Y(70), 16, 8, '#f2e6c8', 0.85);
  p.line(X(60), Y(62), X(56), Y(54), '#4c5a56', 2.5);
  p.rect(X(110), Y(70), 16, 18, '#cfd8cf', 1, 2);
  p.line(X(114), Y(70), X(112), Y(58), '#8a5a33', 2);
  p.line(X(120), Y(70), X(122), Y(56), '#8a5a33', 2);
  // Brush rack: two brushes stand; the middle one (s3d2) rolls off.
  p.rect(X(170), Y(58), 80, 6, pal.wood);
  for (const bx of [185, 227]) {
    p.rect(X(bx - 2), Y(40), 4, 18, '#8a5a33');
    p.rect(X(bx - 3), Y(34), 6, 7, '#b9c3c6');
    p.poly([[X(bx - 3), Y(34)], [X(bx + 3), Y(34)], [X(bx), Y(26)]], '#5c4a3a');
  }
  if (d.s3d2) {
    p.rect(X(222), Y(62), 20, 4, '#8a5a33', 1, 2);
    p.rect(X(242), Y(61), 5, 6, '#b9c3c6');
    p.poly([[X(247), Y(61)], [X(247), Y(67)], [X(254), Y(64)]], '#5c4a3a');
  } else {
    p.rect(X(208), Y(38), 4, 20, '#8a5a33');
    p.rect(X(207), Y(32), 6, 7, '#b9c3c6');
    p.poly([[X(207), Y(32)], [X(213), Y(32)], [X(210), Y(24)]], '#5c4a3a');
  }
  // Petal press on its own little shelf; s3d3 removes the top petal.
  shelf(p, X(326), Y(110), 48, pal);
  p.rect(X(332), Y(103), 36, 7, '#8a5a33', 1, 2);
  p.line(X(338), Y(72), X(338), Y(103), pal.wood, 3);
  p.line(X(362), Y(72), X(362), Y(103), pal.wood, 3);
  p.circle(X(350), Y(70), 4, '#c9962e');
  p.ellipse(X(350), Y(99), 9, 3, '#e8762a');
  p.ellipse(X(350), Y(94), 9, 3, '#f2a03c');
  p.ellipse(X(350), Y(89), 8, 3, '#e8762a');
  if (!d.s3d3) p.ellipse(X(350), Y(84), 8, 3, '#f2b45c');
  // Peg rail with the rag (s3d6) folded — or folded itself into a crane.
  p.rect(X(150), Y(150), 110, 6, pal.wood);
  if (d.s3d6) {
    p.poly([[X(170), Y(166)], [X(190), Y(166)], [X(185), Y(174)], [X(175), Y(174)]], pal.paper);
    p.poly([[X(176), Y(166)], [X(180), Y(152)], [X(186), Y(166)]], '#e8d9b0');
    p.line(X(188), Y(164), X(194), Y(156), pal.paper, 2.5);
    p.poly([[X(194), Y(156)], [X(199), Y(157)], [X(194), Y(160)]], '#e8762a');
  } else {
    p.rect(X(166), Y(156), 28, 8, pal.paper, 1, 2);
    p.rect(X(168), Y(164), 24, 8, '#e8d9b0', 1, 2);
    p.rect(X(170), Y(172), 20, 8, pal.paper, 1, 2);
  }
  // Wall extras: recipe card (s3d5 goes blank), hanging scissors, apron.
  p.rect(X(44), Y(172), 32, 36, pal.paper, 1, 2);
  p.circle(X(60), Y(175), 2, '#a3543f');
  if (!d.s3d5) {
    p.rect(X(48), Y(180), 24, 3, '#8a7a5a');
    p.rect(X(48), Y(187), 24, 2, '#b0a184');
    p.rect(X(48), Y(193), 20, 2, '#b0a184');
    p.rect(X(48), Y(199), 22, 2, '#b0a184');
  }
  p.rect(X(267), Y(126), 6, 6, pal.wood);
  p.line(X(270), Y(134), X(264), Y(156), '#b9c3c6', 2.5);
  p.line(X(270), Y(134), X(276), Y(156), '#b9c3c6', 2.5);
  p.ring(X(263), Y(161), 4, pal.accent, 2.5);
  p.ring(X(277), Y(161), 4, pal.accent, 2.5);
  p.rect(X(319), Y(144), 6, 6, pal.wood);
  p.line(X(314), Y(152), X(311), Y(162), '#8a7a5a', 2);
  p.line(X(326), Y(152), X(329), Y(162), '#8a7a5a', 2);
  p.poly([[X(311), Y(162)], [X(329), Y(162)], [X(334), Y(202)], [X(306), Y(202)]], pal.paper);
  p.rect(X(314), Y(184), 12, 10, pal.accent, 0.55, 2);
  // The workbench itself, with thread spools, the marigold vase and dye jar.
  p.rect(X(36), Y(238), 404, 14, pal.wood);
  p.rect(X(36), Y(238), 404, 4, pal.glow, 0.25);
  p.rect(X(56), Y(252), 14, 40, pal.wood);
  p.rect(X(410), Y(252), 14, 40, pal.wood);
  p.rect(X(60), Y(254), 346, 8, pal.wood);
  p.rect(X(60), Y(254), 346, 3, pal.glow, 0.18);
  for (const [sx, sy, sc] of [[84, 220, '#c0392b'], [100, 214, pal.accent], [116, 220, '#f2c230']]) {
    p.rect(X(sx), Y(sy), 10, 16, sc);
    p.rect(X(sx - 2), Y(sy - 2), 14, 3, '#8a5a33');
    p.rect(X(sx - 2), Y(sy + 15), 14, 3, '#8a5a33');
  }
  p.poly([[X(196), Y(206)], [X(220), Y(206)], [X(216), Y(238)], [X(200), Y(238)]], '#e3d9c0');
  p.rect(X(196), Y(212), 24, 5, pal.accent, 0.6);
  p.line(X(208), Y(206), X(204 + sway), Y(192), '#5c7a3a', 2);
  p.line(X(208), Y(206), X(220 + sway), Y(186), '#5c7a3a', 2);
  p.line(X(208), Y(206), X(232 + sway), Y(194), '#5c7a3a', 2);
  for (const [fx, fy] of [[204, 190], [220, 182], [234, 192]]) {
    p.circle(X(fx + sway), Y(fy), 8, '#f28c28');
    p.circle(X(fx + sway), Y(fy), 4, '#e8762a');
  }
  p.rect(X(406), Y(200), 28, 38, '#cfe3e0', 0.6, 3);
  p.rect(X(409), Y(214), 22, 22, '#f28c28', 0.9);
  p.rect(X(404), Y(196), 32, 6, '#8a5a33', 1, 2);
  if (d.s3d4) {
    // A snail has climbed the dye jar.
    p.ellipse(X(420), Y(226), 8, 3, '#d8c9a0');
    p.circle(X(422), Y(220), 5, '#c9a24a');
    p.ring(X(422), Y(220), 2.5, '#8f631d', 1.5);
    p.line(X(413), Y(225), X(410), Y(221), '#d8c9a0', 1.5);
  }
  // Under-bench: tealight (s3d7) lit or out; floor: the big palette (s3d8).
  p.rect(X(292), Y(244), 16, 10, '#e8e0cc', 1, 2);
  p.ellipse(X(300), Y(244), 8, 2.5, '#f5eeda');
  if (!d.s3d7) {
    const fl = Math.sin(t * 3.4) * 0.8;
    p.circle(X(300), Y(238), 6, '#ffb542', 0.22);
    p.ellipse(X(300 + fl), Y(238), 2.5, 4.5, '#ffb542');
  } else {
    p.line(X(300), Y(244), X(300), Y(240), '#6b6b6b', 1.5);
  }
  shadow(p, X(140), Y(340), 60);
  p.ellipse(X(140), Y(320), 32, 20, '#c9a24a');
  p.ellipse(X(140), Y(318), 28, 16, '#e0bd6a');
  p.circle(X(122), Y(326), 4, '#123338');
  p.circle(X(128), Y(312), 4.5, '#c0392b');
  p.circle(X(146), Y(308), 4.5, '#f2c230');
  p.circle(X(134), Y(330), 4.5, '#5c8a44');
  if (!d.s3d8) p.circle(X(156), Y(322), 4.5, '#3a5fa8');
});