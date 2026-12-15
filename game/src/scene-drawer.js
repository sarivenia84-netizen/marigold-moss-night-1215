// Scene 4 — "The Midnight Drawer": a writing desk over a half-open drawer
// spilling ribbons, with a sleeping cat, a clock and small keepsakes.
import { registerScene, shelf, shadow } from './scene-core.js';
import { SCENES } from './differences.js';

registerScene(4, (p, ox, oy, pal, variant, t) => {
  const X = (x) => ox + x;
  const Y = (y) => oy + y;
  const d = {};
  if (variant === 1) for (const it of SCENES[4].diffs) d[it.id] = true;
  const breath = 14 + Math.sin(t * 1.5);

  // Ribbon on its wall nail: midnight blue, or crimson (s5d1).
  const rib = d.s5d1 ? '#a3283c' : pal.accent;
  p.rect(X(57), Y(36), 6, 6, pal.wood);
  p.rect(X(47), Y(42), 9, 32, rib, 1, 2);
  p.poly([[X(47), Y(74)], [X(56), Y(74)], [X(51), Y(81)]], rib);
  p.rect(X(61), Y(42), 9, 27, rib, 1, 2);
  p.poly([[X(61), Y(69)], [X(70), Y(69)], [X(65), Y(76)]], rib);

  // Wall clock above a pinned letter; its wax seal is whole or broken (s5d2).
  p.ring(X(170), Y(42), 16, '#c9962e', 4);
  p.circle(X(170), Y(42), 13, pal.paper);
  p.line(X(170), Y(42), X(170), Y(33), '#3a3a3a', 2);
  p.line(X(170), Y(42), X(177), Y(45), '#3a3a3a', 2);
  p.circle(X(170), Y(42), 1.8, '#3a3a3a');
  p.rect(X(156), Y(74), 28, 24, pal.paper, 1, 1);
  p.circle(X(170), Y(77), 2.5, '#a3543f');
  if (d.s5d2) {
    p.circle(X(167), Y(86), 4, '#a3283c');
    p.circle(X(173), Y(91), 3.5, '#8f1f30');
    p.line(X(166), Y(84), X(172), Y(90), pal.paper, 1.5);
  } else {
    p.circle(X(170), Y(88), 5, '#a3283c');
    p.ring(X(170), Y(88), 5, '#7a1f2e', 1.5);
  }

  // High shelf with a stack of papers; a star chart peeks out (s5d3).
  shelf(p, X(250), Y(84), 80, pal);
  p.rect(X(266), Y(76), 48, 8, '#7a4a68', 1, 1);
  p.rect(X(270), Y(68), 42, 8, '#3f6b5e', 1, 1);
  p.rect(X(272), Y(60), 38, 8, '#8a5a33', 1, 1);
  if (d.s5d3) {
    p.poly([[X(292), Y(64)], [X(308), Y(48)], [X(314), Y(54)], [X(298), Y(70)]], '#2b3a6b');
    p.circle(X(303), Y(56), 1.3, '#f5c542');
    p.circle(X(308), Y(52), 1.1, '#f5c542');
  }

  // Key board: three brass keys; the smallest one can vanish (s5d4).
  p.rect(X(376), Y(66), 52, 7, pal.wood);
  for (const kx of [384, 400, 416]) p.line(X(kx), Y(73), X(kx), Y(78), '#8f631d', 2);
  p.circle(X(384), Y(83), 4.5, '#c9962e');
  p.circle(X(384), Y(83), 2, pal.wall);
  p.rect(X(382), Y(87), 4, 17, '#c9962e');
  p.rect(X(386), Y(99), 5, 3, '#c9962e');
  p.rect(X(386), Y(93), 4, 3, '#c9962e');
  if (!d.s5d4) {
    p.circle(X(400), Y(81), 3.5, '#c9962e');
    p.circle(X(400), Y(81), 1.6, pal.wall);
    p.rect(X(398.5), Y(84), 3, 17, '#c9962e');
    p.rect(X(401), Y(96), 4, 2.5, '#c9962e');
    p.rect(X(401), Y(91), 3, 2.5, '#c9962e');
  }
  p.circle(X(416), Y(83), 4, '#c9962e');
  p.circle(X(416), Y(83), 1.8, pal.wall);
  p.rect(X(414), Y(87), 4, 15, '#c9962e');
  p.rect(X(418), Y(97), 4, 3, '#c9962e');

  // The writing desk and its half-open drawer spilling ribbons.
  p.rect(X(30), Y(196), 320, 12, pal.wood);
  p.rect(X(30), Y(196), 320, 3, pal.glow, 0.2);
  p.rect(X(44), Y(208), 12, 84, pal.wood);
  p.rect(X(324), Y(208), 12, 84, pal.wood);
  p.rect(X(154), Y(234), 152, 16, '#123338');
  p.circle(X(180), Y(240), 5, pal.accent);
  p.circle(X(210), Y(242), 5, '#a3543f');
  p.circle(X(240), Y(240), 5, pal.paper);
  p.rect(X(150), Y(248), 160, 32, pal.wood);
  p.rect(X(150), Y(248), 160, 4, pal.glow, 0.2);
  p.circle(X(230), Y(264), 4, '#c9962e');
  p.rect(X(168), Y(228), 9, 44, pal.accent, 1, 2);
  p.poly([[X(168), Y(272)], [X(177), Y(272)], [X(172), Y(279)]], pal.accent);
  p.rect(X(206), Y(224), 8, 38, pal.paper, 1, 2);
  p.poly([[X(206), Y(262)], [X(214), Y(262)], [X(210), Y(269)]], pal.paper);
  p.rect(X(252), Y(230), 9, 42, '#a3543f', 1, 2);
  p.poly([[X(252), Y(272)], [X(261), Y(272)], [X(256), Y(279)]], '#a3543f');

  // Desk top: inkwell (s5d5 fills with moonlight gold), quill and letter
  // (s5d6 tucks the letter under the holder), and the locket (s5d7).
  p.rect(X(58), Y(172), 26, 24, '#33406e', 1, 3);
  p.rect(X(64), Y(166), 14, 8, '#33406e', 1, 2);
  if (d.s5d5) {
    p.circle(X(71), Y(168), 11, '#e8c25a', 0.22);
    p.ellipse(X(71), Y(167), 6, 2.5, '#e8c25a');
    p.ellipse(X(71), Y(178), 9, 4, '#e8c25a', 0.75);
  } else {
    p.ellipse(X(71), Y(167), 6, 2.5, '#141c3a');
    p.ellipse(X(71), Y(178), 9, 4, '#141c3a', 0.7);
  }
  if (d.s5d6) p.rect(X(176), Y(190), 30, 7, pal.paper, 1, 1);
  else p.rect(X(196), Y(188), 40, 8, pal.paper, 1, 1);
  p.rect(X(198), Y(178), 16, 18, '#7a4a68', 1, 2);
  p.line(X(206), Y(178), X(214), Y(148), '#e8e0cc', 2);
  p.poly([[X(214), Y(148)], [X(222), Y(130)], [X(227), Y(142)], [X(219), Y(154)]], '#f0e8d4');
  if (d.s5d7) {
    p.ellipse(X(318), Y(184), 9, 12, '#c9962e');
    p.line(X(318), Y(174), X(318), Y(194), '#8f631d', 1.5);
    p.circle(X(318), Y(190), 1.8, '#8f631d');
  } else {
    p.ellipse(X(318), Y(188), 9, 8, '#c9962e');
    p.ellipse(X(318), Y(188), 6, 5, pal.paper);
    p.circle(X(318), Y(187), 2, '#8a5a33');
    p.ellipse(X(306), Y(174), 6, 8, '#c9962e');
    p.ellipse(X(306), Y(174), 3.5, 5, pal.paper);
    p.circle(X(330), Y(182), 1.2, '#c9962e');
    p.circle(X(334), Y(188), 1.2, '#c9962e');
  }

  // Side table; a lavender sprig appears in its vase (s5d8).
  shadow(p, X(422), Y(292), 40);
  p.rect(X(398), Y(240), 48, 8, pal.wood);
  p.rect(X(402), Y(248), 7, 44, pal.wood);
  p.rect(X(436), Y(248), 7, 44, pal.wood);
  if (d.s5d8) {
    p.rect(X(412), Y(220), 14, 20, '#cfe3e0', 0.7, 2);
    p.line(X(416), Y(220), X(413), Y(204), '#5c6b4a', 1.5);
    p.line(X(419), Y(220), X(419), Y(200), '#5c6b4a', 1.5);
    p.line(X(423), Y(220), X(426), Y(205), '#5c6b4a', 1.5);
    p.ellipse(X(413), Y(202), 2.5, 5, '#7a6bb0');
    p.ellipse(X(419), Y(198), 2.5, 5, '#8b7cc4');
    p.ellipse(X(426), Y(203), 2.5, 5, '#7a6bb0');
  }

  // Floor: the thimble (s5d9) rolls toward the drawer, the indigo jar (s5d10)
  // keeps its lid or loses it, and the cat naps, breathing softly.
  const tx = d.s5d9 ? 126 : 104;
  shadow(p, X(tx), Y(307), 18);
  p.poly([[X(tx - 5), Y(306)], [X(tx + 5), Y(306)], [X(tx + 4), Y(296)], [X(tx - 4), Y(296)]], '#b9c3c6');
  p.rect(X(tx - 5), Y(294), 10, 3, '#8f9a9c', 1, 1);
  p.circle(X(tx - 1), Y(299), 0.8, '#6b7678');
  shadow(p, X(261), Y(326), 30);
  p.rect(X(248), Y(292), 26, 32, '#3f4a7b', 1, 4);
  p.rect(X(251), Y(296), 6, 24, '#ffffff', 0.12);
  if (!d.s5d10) {
    p.rect(X(244), Y(286), 34, 8, '#c9962e', 1, 2);
    p.circle(X(261), Y(284), 3, '#8f631d');
  } else {
    p.ellipse(X(261), Y(293), 12, 3.5, '#141c3a');
  }
  shadow(p, X(160), Y(352), 60);
  p.ellipse(X(160), Y(344), 34, 10, pal.accent);
  p.ellipse(X(160), Y(342), 28, 7, '#6b76a3');
  p.ellipse(X(160), Y(332), 24, breath, '#8a7a68');
  p.line(X(152), Y(326), X(160), Y(324), '#6b5c4c', 2.5);
  p.line(X(182), Y(338), X(190), Y(330), '#8a7a68', 4);
  p.circle(X(190), Y(328), 2.5, '#6b5c4c');
  p.circle(X(144), Y(326), 10, '#8a7a68');
  p.poly([[X(137), Y(320)], [X(139), Y(310)], [X(145), Y(318)]], '#8a7a68');
  p.poly([[X(147), Y(318)], [X(152), Y(310)], [X(154), Y(320)]], '#8a7a68');
  p.line(X(139), Y(325), X(143), Y(326), '#3a3228', 1.5);
  p.line(X(147), Y(326), X(151), Y(325), '#3a3228', 1.5);
  p.circle(X(145), Y(330), 1.5, '#c98f8f');
});