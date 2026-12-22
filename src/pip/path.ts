// The path as it would look with Pip seen from above: in colour where you are, grey until you get there.
import { at, B, both, fill, GO, K, line, oval, S, star, W, type Ctx } from './rig';
import { chest, flame, rr, snow, text } from './props';
import { BG, VH, VW, wash, type Scene } from './scenes';
import { stars, stone, TOP } from './top';

/** Draw something with no colour, a little dim. Works in Safari, which has no canvas filters. */
const spare: HTMLCanvasElement[] = [];
export function grey(c: Ctx, x: number, y: number, w: number, h: number, f: (c: Ctx) => void) {
  const m = c.getTransform(), k = Math.hypot(m.a, m.b);
  const [a, b] = [0, 1].map((i) => {
    const e = (spare[i] ??= document.createElement('canvas'));
    (e.width = Math.ceil(w * k)), (e.height = Math.ceil(h * k));
    return e;
  });
  const p = a.getContext('2d')!, q = b.getContext('2d')!;
  p.scale(k, k), p.translate(-x, -y), f(p);
  q.drawImage(a, 0, 0);
  p.setTransform(1, 0, 0, 1, 0, 0);
  p.globalCompositeOperation = 'saturation';
  (p.fillStyle = '#808080'), p.fillRect(0, 0, a.width, a.height);
  p.globalCompositeOperation = 'destination-in';
  p.drawImage(b, 0, 0);
  c.save(), (c.globalAlpha *= 0.55), c.drawImage(a, x, y, w, h), c.restore();
}
type Kind = 'done' | 'now' | 'later';
function step(c: Ctx, x: number, y: number, kind: Kind, t: number, icon = 'tick') {
  const [f, e] = kind === 'later' ? ['#2B2B2E', '#1D1D20'] : [B, S];
  if (kind === 'now') {
    (c.beginPath(), c.ellipse(x, y + 3, 45, 41, 0, 0, 7), (c.lineWidth = 7), (c.strokeStyle = '#2B2B2E'), c.stroke());
    (c.beginPath(), c.ellipse(x, y + 3, 45, 41, 0, -1.57, 0.55), (c.strokeStyle = GO), (c.lineCap = 'round'), c.stroke());
  }
  oval(c, x, y + 7, 33, 29, e), oval(c, x, y, 33, 29, f);
  const ink = kind === 'later' ? '#5b5b62' : W;
  if (icon === 'tick') line(c, `M${x - 10},${y} L${x - 3},${y + 8} L${x + 12},${y - 8}`, 6, ink);
  else if (icon === 'skip') for (const d of [-11, 4]) fill(c, `M${x + d},${y - 10} L${x + d + 13},${y} L${x + d},${y + 10} Z`, ink);
  else at(c, x, y, 0, 1 + (kind === 'now' ? Math.sin(t * 3) * 0.05 : 0), () => fill(c, star(16), ink));
}
function tag(c: Ctx, x: number, y: number, s: string, t: number, f: string, ink: string) {
  at(c, x, y + Math.sin(t * 3) * 4, 0, 1, () => {
    both(c, rr(-62, -46, 124, 36, 11), f, 2, ink === W ? S : '#3A3A3F');
    fill(c, 'M-9,-11 L0,0 L9,-11 Z', f);
    text(c, s, 0, -22, 15, { w: 700, f: ink });
  });
}
function banner(c: Ctx, y: number, unit: string, name: string, f: string, e: string, snowy = false) {
  fill(c, rr(16, y + 5, 358, 70, 16), e), fill(c, rr(16, y, 358, 70, 16), f);
  text(c, unit, 34, y + (snowy ? 32 : 27), 13.5, { a: 'left', w: 600, f: 'rgb(255 255 255 / .75)' }), text(c, name, 34, y + (snowy ? 56 : 52), 20, { a: 'left', w: 700, f: W });
  if (snowy) fill(c, `M12,${y + 12} C10,${y - 8} 40,${y - 10} 70,${y - 7} C150,${y - 13} 250,${y - 4} 330,${y - 9} C362,${y - 12} 382,${y - 6} 378,${y + 14} C370,${y + 24} 356,${y + 10} 340,${y + 7} C322,${y + 5} 316,${y + 18} 300,${y + 14} C280,${y + 4} 200,${y + 7} 150,${y + 5} C120,${y + 4} 112,${y + 16} 92,${y + 14} C74,${y + 6} 50,${y + 7} 38,${y + 12} C28,${y + 18} 16,${y + 20} 12,${y + 12} Z`, '#EEF2FF');
}
export const path: Scene = {
  name: 'The path',
  len: 1,
  draw(c, t) {
    wash(c, BG);
    text(c, '>>>', 38, 62, 22, { mono: true, w: 700, f: '#C4B5FD', ls: 0 });
    flame(c, 300, 66, 0.2, t, 0, 0), text(c, '6', 322, 63, 17, { w: 700, f: GO });
    banner(c, 90, 'Unit 4', 'for loops', '#7C3AED', '#5B21B6', true);
    step(c, 195, 208, 'done', t), step(c, 232, 274, 'done', t), step(c, 268, 400, 'now', t, 'star'), step(c, 236, 488, 'later', t, 'star');
    tag(c, 268, 356, 'Start', t, '#F5F5F5', K);
    at(c, 92, 326, 0, 0.225, () => (stone(c), TOP['for-loops'](c, t), stars(c, 1, t)));
    at(c, 160, 556, 0, 0.27, () => grey(c, -130, -190, 260, 200, (d) => chest(d, 1, 0)));
    banner(c, 588, 'Unit 5', 'Functions', '#2B2B2E', '#1D1D20');
    step(c, 172, 742, 'later', t, 'skip'), step(c, 128, 816, 'later', t, 'star');
    tag(c, 172, 710, 'Jump here?', t + 1, '#1E1E20', '#C4B5FD');
    at(c, 292, 748, 0, 0.215, () => grey(c, -350, -400, 700, 900, (d) => (d.translate(0, 0), stone(d), TOP.functions(d, t), stars(d, 0, t))));
    at(c, 344, 222, Math.sin(t * 2) * 0.04, 1, () => {
      both(c, rr(-26, -26, 52, 58, 13), '#4C1D95', 2.5, '#C4B5FD');
      at(c, 0, -6, 0, 0.062, () => TOP.basics(c, t));
      text(c, '9 days', 0, 26, 11.5, { w: 700, f: W });
    });
    snow(c, VW, VH, t, 34, 0.5);
  },
};
