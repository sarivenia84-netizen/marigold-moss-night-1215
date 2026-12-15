// Scene 1 — "The Cabinet of Curiosities": a glass-door cabinet of oddities,
// a wall hook and portrait, a side table with a cushion, and a rug.
import { registerScene, shadow } from './scene-core.js';
import { SCENES } from './differences.js';

registerScene(1, (p, ox, oy, pal, variant, t) => {
  const X = (x) => ox + x;
  const Y = (y) => oy + y;
  const d = {};
  if (variant === 1) for (const it of SCENES[1].diffs) d[it.id] = true;
  const LIGHT = '#2c5c5e';
  const BRASS = '#c9962e';

  // Tall cabinet body, crown, interior back and shelves.
  p.rect(X(144), Y(24), 222, 10, pal.wood);
  p.rect(X(150), Y(30), 210, 262, pal.wood);
  p.rect(X(160), Y(40), 190, 150, pal.wood);
  p.rect(X(160), Y(40), 190, 150, pal.glow, 0.07);
  p.rect(X(160), Y(98), 190, 8, LIGHT);
  p.rect(X(160), Y(158), 190, 8, LIGHT);
  p.rect(X(160), Y(196), 190, 84, '#123338');
  p.rect(X(160), Y(236), 190, 8, LIGHT);
  p.rect(X(150), Y(280), 210, 12, pal.wood);

  // Top shelf: hanging brass key (s2d2 flips it), skull mug, jar of marbles.
  p.rect(X(197), Y(70), 6, 5, BRASS);
  p.circle(X(200), Y(79), 4.5, BRASS);
  p.circle(X(200), Y(79), 2, '#123338');
  const tooth = d.s2d2 ? -5 : 5;
  p.rect(X(198), Y(83), 4, 14, BRASS);
  p.rect(X(200 + (tooth > 0 ? 0 : -4)), Y(91), 4, 3, BRASS);
  p.rect(X(200 + (tooth > 0 ? 0 : -4)), Y(86), 4, 3, BRASS);
  p.rect(X(258), Y(80), 18, 18, '#e8e0cc', 1, 3);
  p.circle(X(263), Y(87), 2.2, '#3a3a3a');
  p.circle(X(271), Y(87), 2.2, '#3a3a3a');
  p.rect(X(264), Y(92), 6, 2, '#3a3a3a');
  p.ring(X(278), Y(88), 4, '#e8e0cc', 2.5);
  p.rect(X(328), Y(66), 24, 32, '#cfe3e0', 0.55, 3);
  p.circle(X(334), Y(90), 4, '#7a8fb0');
  p.circle(X(342), Y(92), 4, '#b07a7a');
  p.circle(X(346), Y(86), 4, '#8fb07a');
  if (d.s2d3) {
    // Violets now sprout from the jar instead of plain marbles.
    p.line(X(336), Y(70), X(334), Y(60), '#5c7a3a', 2);
    p.line(X(344), Y(70), X(347), Y(58), '#5c7a3a', 2);
    p.circle(X(334), Y(58), 3.5, '#7a6bb0');
    p.circle(X(347), Y(56), 3.5, '#8b7cc4');
  }

  // Bottom shelf: brass compass, tiny globe, feather fan.
  p.circle(X(196), Y(146), 11, BRASS);
  p.circle(X(196), Y(146), 8, '#f2e6c8');
  p.line(X(196), Y(146), X(200), Y(140), '#a3543f', 2);
  p.circle(X(246), Y(142), 12, '#7a9e8f');
  p.ellipse(X(246), Y(142), 5, 12, '#5c7a6b', 0.7);
  p.rect(X(242), Y(152), 8, 6, pal.wood);
  p.poly([[X(306), Y(156)], [X(292), Y(136)], [X(300), Y(130)], [X(306), Y(134)], [X(312), Y(130)], [X(320), Y(136)]], pal.accent);
  p.line(X(306), Y(156), X(306), Y(134), '#8f631d', 1.5);

  // Lower niche: the music box, lid closed — or open (s2d6).
  p.rect(X(232), Y(214), 36, 22, '#8a5a33', 1, 2);
  p.rect(X(232), Y(222), 36, 4, BRASS, 0.8);
  if (d.s2d6) {
    p.poly([[X(232), Y(214)], [X(268), Y(214)], [X(272), Y(200)], [X(236), Y(202)]], '#a8703f');
    p.circle(X(250), Y(212), 3, '#fff3d0', 0.9);
  } else {
    p.rect(X(230), Y(210), 40, 6, '#a8703f', 1, 2);
  }

  // Glass door frames and a soft sheen over the shelves.
  p.rect(X(162), Y(42), 91, 146, pal.wood, 0.0, 0);
  p.line(X(162), Y(42), X(162), Y(188), pal.wood, 3);
  p.line(X(253), Y(42), X(253), Y(188), pal.wood, 3);
  p.line(X(350), Y(42), X(350), Y(188), pal.wood, 3);
  p.line(X(162), Y(42), X(350), Y(42), pal.wood, 3);
  p.line(X(162), Y(188), X(350), Y(188), pal.wood, 3);
  p.circle(X(247), Y(116), 3, BRASS);
  p.circle(X(261), Y(116), 3, BRASS);
  p.poly([[X(180), Y(188)], [X(230), Y(42)], [X(250), Y(42)], [X(200), Y(188)]], '#ffffff', 0.06);

  // Left wall: hook with pocket watch (s2d1 makes it vanish) and a portrait
  // that loses its sitter (s2d5).
  p.rect(X(57), Y(42), 6, 8, pal.wood);
  if (!d.s2d1) {
    p.line(X(60), Y(50), X(60), Y(55), BRASS, 1.5);
    p.circle(X(60), Y(64), 10, BRASS);
    p.circle(X(60), Y(64), 6.5, '#f5ead0');
    p.line(X(60), Y(64), X(60), Y(59), '#3a3a3a', 1.5);
    p.line(X(60), Y(64), X(64), Y(66), '#3a3a3a', 1.5);
  }
  p.rect(X(82), Y(176), 36, 48, BRASS, 1, 2);
  p.rect(X(86), Y(180), 28, 40, pal.paper);
  if (!d.s2d5) {
    p.circle(X(100), Y(192), 6, '#8a5a33');
    p.poly([[X(90), Y(216)], [X(96), Y(200)], [X(104), Y(200)], [X(110), Y(216)]], '#5c6b8a');
  }

  // Side table with a velvet cushion (s2d4 deepens to plum).
  p.rect(X(396), Y(196), 48, 8, pal.wood);
  p.rect(X(400), Y(204), 6, 84, pal.wood);
  p.rect(X(434), Y(204), 6, 84, pal.wood);
  shadow(p, X(420), Y(290), 44);
  p.rect(X(402), Y(178), 36, 18, d.s2d4 ? '#5e2b4f' : '#a06a7c', 1, 6);
  p.circle(X(420), Y(187), 2.5, d.s2d4 ? '#8a4a76' : '#c493a5');

  // Rug and the candlestick (s2d7 turns sea-green), flame flickering gently.
  p.ellipse(X(240), Y(332), 130, 28, '#a3543f');
  p.ellipse(X(240), Y(332), 104, 20, '#b96a4f', 0.7);
  p.ellipse(X(240), Y(332), 70, 12, '#a3543f');
  const stick = d.s2d7 ? '#4f9e8f' : BRASS;
  shadow(p, X(160), Y(346), 26);
  p.ellipse(X(160), Y(344), 12, 4, stick);
  p.rect(X(157), Y(318), 6, 26, stick);
  p.ellipse(X(160), Y(317), 8, 3, stick);
  p.rect(X(156), Y(300), 8, 17, '#f2e6c8');
  const fl = Math.sin(t * 3) * 1;
  p.circle(X(160), Y(295 + fl * 0.5), 6, '#ffb542', 0.25);
  p.ellipse(X(160 + fl * 0.5), Y(295), 3, 5.5, '#ffb542');
});