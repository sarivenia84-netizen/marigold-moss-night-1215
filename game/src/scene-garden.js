// Scene 0 — "The Windowsill Garden": pots on shelves, a window seat bench,
// and gardening odds and ends on the floor.
import { registerScene, shelf, windowFrame, shadow } from './scene-core.js';
import { SCENES } from './differences.js';

registerScene(0, (p, ox, oy, pal, variant, t) => {
  const X = (x) => ox + x;
  const Y = (y) => oy + y;
  const d = {};
  if (variant === 1) for (const it of SCENES[0].diffs) d[it.id] = true;
  const sway = Math.sin(t * 1.1) * 1.5;

  // Left shelf: marigold in a terracotta pot, plus a small succulent.
  shelf(p, X(30), Y(104), 130, pal);
  p.rect(X(70), Y(84), 20, 20, '#b46a4a', 1, 2);
  p.rect(X(70), Y(84), 20, 5, '#8f4f36');
  p.line(X(80), Y(86), X(80 + sway * 0.6), Y(76), '#5c7a3a', 2);
  for (let k = 0; k < 6; k++) {
    if (d.s1d1 && k === 0) continue; // the marigold lost a petal
    const a = (Math.PI / 3) * k;
    p.circle(X(80 + sway * 0.6 + Math.cos(a) * 9.5), Y(70 + Math.sin(a) * 9.5), 5.5, '#f2a03c');
  }
  p.circle(X(80 + sway * 0.6), Y(70), 5, '#c96f1e');
  p.rect(X(126), Y(88), 18, 16, '#a8593c', 1, 2);
  p.circle(X(131), Y(84), 4.5, pal.accent);
  p.circle(X(139), Y(83), 5, pal.accent);
  p.circle(X(135), Y(78), 4, '#6f9e5a');

  // High shelf: the watering can (s1d2 turns it terracotta).
  shelf(p, X(184), Y(76), 60, pal);
  const canColor = d.s1d2 ? '#c26e4a' : '#6f9e83';
  p.rect(X(206), Y(54), 30, 22, canColor, 1, 4);
  p.rect(X(209), Y(57), 6, 16, '#ffffff', 0.18);
  p.line(X(208), Y(62), X(198), Y(52), canColor, 5);
  p.circle(X(197), Y(51), 4, canColor);
  p.line(X(214), Y(54), X(220), Y(45), '#4c7361', 3);
  p.line(X(220), Y(45), X(230), Y(54), '#4c7361', 3);

  // Window with hills, sun and a sill pot; the seed packet rests on the sill
  // and (s1d3) slips ~25px along it in the variant.
  windowFrame(p, X(256), Y(14), 116, 104, pal, t);
  const px = d.s1d3 ? 378 : 356;
  const py = d.s1d3 ? 112 : 100;
  p.rect(X(px), Y(py), 16, d.s1d3 ? 16 : 20, '#e8d9b0', 1, 2);
  p.rect(X(px + 3), Y(py + 5), 10, 8, pal.accent, 0.9);
  p.circle(X(px + 8), Y(py + 9), 2.5, '#5c7a3a');

  // Window seat bench with a leafy friend; s1d4 adds a ladybug to its leaf.
  p.rect(X(56), Y(258), 208, 14, pal.wood);
  p.rect(X(64), Y(248), 192, 10, pal.accent, 1, 3);
  p.rect(X(64), Y(272), 10, 20, pal.wood);
  p.rect(X(248), Y(272), 10, 20, pal.wood);
  p.rect(X(127), Y(236), 26, 22, '#b46a4a', 1, 2);
  p.ellipse(X(128 + sway), Y(222), 12, 7, '#5c8a44');
  p.ellipse(X(152 + sway), Y(224 - sway * 0.5), 14, 9, '#6f9e5a');
  p.ellipse(X(140), Y(210 + sway * 0.5), 10, 8, '#5c8a44');
  if (d.s1d4) {
    p.circle(X(143), Y(231), 4, '#c0392b');
    p.circle(X(143), Y(228), 1.6, '#2b2b2b');
  }
  // Gardening gloves resting on the cushion.
  p.rect(X(188), Y(242), 14, 10, pal.accent, 1, 3);
  p.circle(X(187), Y(244), 3, pal.accent);
  p.rect(X(202), Y(246), 14, 10, '#6f9e5a', 1, 3);

  // Floor: spare seed packet, trowel, smallest pot (s1d5), twine bow (s1d6).
  p.rect(X(52), Y(318), 14, 18, '#e8d9b0', 1, 2);
  shadow(p, X(242), Y(324), 36);
  p.rect(X(226), Y(314), 16, 6, '#8a5a33', 1, 2);
  p.poly([[X(242), Y(311)], [X(262), Y(317)], [X(242), Y(323)]], '#b9c3c6');
  shadow(p, X(300), Y(295), 26);
  p.rect(X(289), Y(266), 22, 28, d.s1d5 ? '#3a5fa8' : '#b46a4a', 1, 3);
  p.rect(X(289), Y(266), 22, 6, '#000000', 0.15);
  p.circle(X(300), Y(261), 6, '#5c8a44');
  shadow(p, X(400), Y(337), 22);
  p.circle(X(400), Y(330), 4, '#c9a24a');
  if (d.s1d6) {
    // Bow came undone: loose twine ends trail off the knot.
    p.line(X(398), Y(332), X(384), Y(341), '#c9a24a', 3);
    p.line(X(402), Y(332), X(414), Y(342), '#c9a24a', 3);
  } else {
    p.poly([[X(398), Y(330)], [X(386), Y(321)], [X(388), Y(337)]], '#c9a24a');
    p.poly([[X(402), Y(330)], [X(414), Y(321)], [X(412), Y(337)]], '#c9a24a');
  }
});