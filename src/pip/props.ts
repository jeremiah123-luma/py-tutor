// The things Pip wears, holds and sits on. Hats are drawn in his head's own drawing (see HEAD in rig.ts).
import { B, BE, BS, both, clamp, fill, GD, GO, H, K, line, oval, S, SK, star, T, TD, W, at, type Ctx } from './rig';

export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
export const rr = (x: number, y: number, w: number, h: number, r: number) => {
  const p = new Path2D();
  p.roundRect(x, y, w, h, r);
  return p;
};
export function text(c: Ctx, s: string, x: number, y: number, size: number, o: { w?: number; f?: string; a?: CanvasTextAlign; mono?: boolean; wrap?: number; lh?: number; ls?: number } = {}) {
  c.font = `${o.w ?? 600} ${size}px ${o.mono ? "'Geist Mono Variable','Geist Mono',monospace" : "'Geist Variable',Geist,system-ui,sans-serif"}`;
  c.fillStyle = o.f ?? '#f5f5f5';
  c.textAlign = o.a ?? 'center';
  c.letterSpacing = `${(o.ls ?? (size > 22 ? -0.035 : -0.012)) * size}px`;
  const lines: string[] = [];
  if (o.wrap) {
    let l = '';
    for (const w of s.split(' ')) {
      if (l && c.measureText(`${l} ${w}`).width > o.wrap) (lines.push(l), (l = w));
      else l = l ? `${l} ${w}` : w;
    }
    lines.push(l);
  } else lines.push(s);
  lines.forEach((l, i) => c.fillText(l, x, y + i * size * (o.lh ?? 1.25)));
  c.letterSpacing = '0px';
  return lines.length;
}

// ---------- on his head ----------
export const beanie = (f = TD, trim = BE) => (c: Ctx) => {
  both(c, 'M322,158 C322,30 580,30 580,158 Z', f, 11);
  for (const x of [390, 451, 512]) line(c, `M${x},${x === 451 ? 72 : 84} V140`, 5, 'rgb(30 16 56 / .35)');
  both(c, rr(306, 134, 290, 50, 25), trim, 11);
  oval(c, 451, 52, 34, 32, trim, 0, 11);
};
export const goggles = (c: Ctx) => {
  both(c, rr(300, 108, 302, 34, 12), TD, 9);
  const g = c.createLinearGradient(330, 90, 570, 170);
  g.addColorStop(0, SK), g.addColorStop(0.55, H), g.addColorStop(1, T);
  both(c, rr(330, 88, 242, 76, 36), g, 11);
  line(c, 'M362,112 Q386,102 412,104', 9, 'rgb(255 255 255 / .8)');
};
export const phones = (c: Ctx) => {
  // the band follows the top of his head, and the cups sit on its sides
  for (const [w, f] of [[32, K], [15, SK]] as const) line(c, 'M306,196 C292,142 318,104 366,98 C420,94 482,94 536,98 C584,104 610,142 596,196', w, f);
  both(c, 'M300,164 C268,166 262,266 300,270 C322,270 328,250 328,217 C328,184 322,164 300,164 Z', T);
  both(c, 'M602,164 C634,166 640,266 602,270 C580,270 574,250 574,217 C574,184 580,164 602,164 Z', T);
};
export const chef = (c: Ctx) => {
  both(c, 'M352,136 C300,120 286,30 352,18 C372,-34 440,-40 462,-8 C500,-40 562,-16 566,28 C626,44 606,122 552,136 Z', W, 11);
  both(c, rr(346, 112, 212, 46, 14), W, 11);
  line(c, 'M410,60 V100 M492,60 V100', 5, 'rgb(30 16 56 / .3)');
};
export const hardhat = (c: Ctx) => {
  both(c, 'M322,140 C322,16 580,16 580,140 Z', GO, 11);
  both(c, 'M424,44 C424,22 478,22 478,44 V136 H424 Z', '#FDE68A', 8);
  both(c, rr(290, 126, 322, 34, 17), GD, 11);
};
export const crown = (c: Ctx) => {
  both(c, 'M338,132 L322,28 L388,78 L451,6 L514,78 L580,28 L564,132 Z', GO, 11);
  for (const [x, y] of [[322, 26], [451, 4], [580, 26]]) oval(c, x, y, 13, 13, T, 0, 7);
  oval(c, 451, 98, 14, 14, TD, 0, 6);
};
export const shades = (c: Ctx) => {
  line(c, 'M300,176 L602,176', 12);
  for (const x of [322, 466]) {
    both(c, `M${x},172 H${x + 116} C${x + 116},236 ${x + 96},258 ${x + 58},258 C${x + 20},258 ${x},236 ${x},172 Z`, '#2A1B4A', 11);
    line(c, `M${x + 26},196 L${x + 46},232`, 9, 'rgb(255 255 255 / .55)');
  }
};
export const glasses = (c: Ctx) => {
  for (const x of [370, 532]) (c.beginPath(), c.ellipse(x, 214, 58, 62, 0, 0, 7), (c.lineWidth = 15), (c.strokeStyle = K), c.stroke(), (c.lineWidth = 6), (c.strokeStyle = GO), c.stroke());
  line(c, 'M428,206 Q451,192 474,206', 13);
  line(c, 'M428,206 Q451,192 474,206', 5, GO);
};
export const gradcap = (c: Ctx) => {
  both(c, 'M362,96 V148 C400,172 502,172 540,148 V96 Z', '#3B2A66', 11);
  both(c, 'M451,14 L640,76 L451,134 L262,76 Z', '#3B2A66', 11);
  line(c, 'M451,74 L596,92 V150', 7, GO);
  oval(c, 596, 158, 11, 17, GO, 0, 6);
};
export const nightcap = (c: Ctx) => {
  both(c, 'M326,150 C330,30 470,-10 640,70 C660,82 664,110 650,130 C600,90 570,100 576,150 Z', '#5B8DEF', 11);
  both(c, rr(308, 128, 286, 46, 23), BE, 11);
  oval(c, 652, 142, 26, 26, BE, 0, 10);
};
export const tophat = (c: Ctx) => {
  both(c, 'M356,128 L342,-26 H560 L546,128 Z', '#2A1B4A', 11);
  fill(c, 'M352,94 H550 L546,124 H356 Z', TD);
  both(c, rr(292, 112, 318, 30, 15), '#2A1B4A', 11);
};
export const antlers = (c: Ctx) => {
  for (const s of [1, -1]) at(c, 451, 110, 0, [s, 1], () => {
    const d = 'M78,6 C80,-50 110,-70 116,-128 M92,-46 C128,-48 150,-64 158,-100 M104,-84 C84,-96 74,-112 74,-134';
    line(c, d, 32), line(c, d, 14, '#B7793F');
  });
  oval(c, 451, 292, 32, 28, '#EF4444', 0, 9);
  oval(c, 441, 282, 8, 6, W);
};
export const bow = (c: Ctx) => {
  both(c, 'M451,92 C380,10 318,32 330,92 C340,142 410,130 451,92 Z', T, 11);
  both(c, 'M451,92 C522,10 584,32 572,92 C562,142 492,130 451,92 Z', T, 11);
  oval(c, 451, 92, 26, 24, TD, 0, 10);
};
export const marshmallows = (c: Ctx) => {
  for (const [x, y, r] of [[388, 92, -0.3], [512, 94, 0.25], [448, 62, 0.05]]) at(c, x, y, r, 1, () => both(c, rr(-38, -30, 76, 60, 20), '#FFF7FB', 10));
};
export const shellHat = (c: Ctx) => both(c, 'M330,150 C330,20 572,20 572,150 L540,118 L504,152 L468,116 L430,152 L394,118 L360,152 Z', '#FFF7FB', 11);

// ---------- round his neck, in the body's drawing, at his chin ----------
export const scarf = (x: number, y: number, f = TD, blow = 0) => (c: Ctx) => {
  // two loose ends from one knot. blow: how far the wind takes them, minus is to the left
  const end = (o: number, l: number) => {
    const sx = x + 46 * (blow < 0 ? -1 : 1), a = blow * 1.5, q = `M${sx - 20},${y + 24} C${sx - 16 + a * 0.5},${y + 60 + o} ${sx - 24 + a},${y + l - 40 - Math.abs(blow) * 0.7} ${sx - 26 + a * 1.7},${y + l - Math.abs(blow) * 1.1} L${sx + 26 + a * 1.7},${y + l + 8 - Math.abs(blow) * 1.1} C${sx + 28 + a},${y + l - 40 - Math.abs(blow) * 0.6} ${sx + 26 + a * 0.5},${y + 60 + o} ${sx + 22},${y + 24} Z`;
    both(c, q, f, 10);
  };
  if (Math.abs(blow) > 30) {
    // a real wind: two ribbons streaming out flat
    const s = Math.sign(blow), w = (blow % 20) * 0.9;
    for (const [dy, l] of [[-10, 190], [16, 230]]) both(c, `M${x + 40 * s},${y + dy - 2} C${x + s * 100},${y + dy - 34 + w} ${x + s * 150},${y + dy + 30 - w} ${x + s * l},${y + dy - 14 + w} L${x + s * (l - 6)},${y + dy + 30 + w} C${x + s * 150},${y + dy + 66 - w} ${x + s * 100},${y + dy + 6 + w} ${x + 40 * s},${y + dy + 32} Z`, f, 10);
  } else end(-14, 118), end(0, 146);
  both(c, rr(x - 88, y - 14, 176, 58, 29), f, 11);
  for (const d of [-52, -14, 24]) line(c, `M${x + d - 8},${y - 6} L${x + d + 8},${y + 36}`, 6, 'rgb(255 255 255 / .45)');
  oval(c, x + 46 * (blow < 0 ? -1 : 1), y + 18, 27, 25, f, 0, 10);
};
export const medal = (x: number, y: number) => (c: Ctx) => {
  both(c, `M${x - 60},${y + 6} L${x},${y + 116} L${x + 60},${y + 6} L${x + 30},${y} L${x},${y + 62} L${x - 30},${y} Z`, SK, 8);
  oval(c, x, y + 138, 42, 42, GO, 0, 10);
  at(c, x, y + 140, 0, 1, () => fill(c, star(24), GD));
};

// ---------- objects ----------
export const FLAMES: [string, string][] = [['#FBBF24', '#F97316'], ['#FB923C', '#EC4899'], ['#F472B6', '#8B5CF6'], ['#A78BFA', '#38BDF8']];
/** The light part of a flame that carries a number: wide enough to hold two digits with room around them. */
export const ROOMY = 'M9,-66 C28,-50 36,-34 30,-17 C24,-4 -18,-4 -25,-17 C-31,-33 -14,-42 9,-66 Z';
/** Its foot at x, y; about 125 tall at size 1. num sits inside the light part and moves with it. */
export function flame(c: Ctx, x: number, y: number, s: number, t: number, hue = 0, o = 1, num = '') {
  const [a, b] = FLAMES[hue], w = Math.sin(t * 9) * 0.045;
  at(c, x, y, Math.sin(t * 5.3) * 0.03, [s * (1 + w), s * (1 - w)], () => {
    c.transform(1, 0, Math.sin(t * 6.1) * 0.05, 1, 0, 0);
    const g = c.createLinearGradient(0, -110, 0, 16);
    g.addColorStop(0, hue ? b : a), g.addColorStop(1, a);
    fill(c, 'M0,-122 C46,-76 54,-42 36,-14 C24,8 -22,8 -34,-16 C-46,-42 -30,-62 -20,-78 C-14,-68 -10,-62 -8,-60 C2,-80 4,-100 0,-122 Z', g);
    if (o) line(c, 'M0,-122 C46,-76 54,-42 36,-14 C24,8 -22,8 -34,-16 C-46,-42 -30,-62 -20,-78 C-14,-68 -10,-62 -8,-60 C2,-80 4,-100 0,-122 Z', 9 * o);
    fill(c, num ? ROOMY : 'M0,-60 C20,-36 20,-20 10,-8 C2,0 -8,0 -14,-10 C-20,-24 -10,-38 0,-60 Z', hue || num ? '#FDE68A' : b);
    if (num) text(c, num, 2.5, -18, num.length > 1 ? 26 : 30, { w: 800, f: K });
  });
}
export const glow = (c: Ctx, x: number, y: number, r: number, f: string, a = 1) => {
  const g = c.createRadialGradient(x, y, 0, x, y, Math.max(1, r));
  const h = f.length === 4 ? f.replace(/[0-9a-f]/gi, '$&$&') : f;
  // fade to the same colour with nothing in it: fading to clear black leaves a dirty edge
  g.addColorStop(0, h), g.addColorStop(0.5, `${h}59`), g.addColorStop(1, `${h}00`);
  c.save(), (c.globalAlpha *= a), (c.fillStyle = g), c.fillRect(x - r, y - r, r * 2, r * 2), c.restore();
};
/** A giant pencil, centred, pointing right. */
export function pencil(c: Ctx, len = 600, h = 104) {
  const x = -len / 2;
  both(c, rr(x, -h / 2, 92, h, 40), T, 12);
  both(c, `M${x + 62},${-h / 2} H${x + 112} V${h / 2} H${x + 62} Z`, SK, 10);
  both(c, `M${x + 108},${-h / 2} H${-x - 120} V${h / 2} H${x + 108} Z`, GO, 12);
  fill(c, `M${x + 116},${h * 0.16} H${-x - 126} V${h / 2 - 6} H${x + 116} Z`, GD);
  line(c, `M${x + 150},${-h * 0.2} H${-x - 170}`, 9, '#FDE68A');
  both(c, `M${-x - 122},${-h / 2} L${-x},0 L${-x - 122},${h / 2} Z`, '#FFE9C7', 12);
  both(c, `M${-x - 42},-18 L${-x},0 L${-x - 42},18 Z`, TD, 9);
}
const PUFFS = [[-158, 22, 42], [-104, 34, 50], [-34, 44, 54], [42, 42, 54], [112, 32, 48], [164, 20, 38], [-112, -14, 52], [-50, -48, 62], [32, -58, 70], [100, -20, 54]];
/** A real cloud: round puffs all the way round, lit from above, lavender underneath. ink: his outline, for one he sits on. */
export function cloud(c: Ctx, x: number, y: number, s: number, o: { ink?: boolean; light?: string; dark?: string } = {}) {
  const { ink, light = '#fff', dark = '#CFC2F7' } = o;
  const all = new Path2D(), ring = (p: Path2D, a: number, b: number, r: number) => (p.moveTo(a + r, b), p.arc(a, b, Math.max(0, r), 0, 7));
  for (const [a, b, r] of PUFFS) ring(all, a, b, r);
  ring(all, 0, 8, 62), ring(all, -78, 14, 50), ring(all, 74, 10, 50);
  at(c, x, y, 0, s, () => {
    if (ink) line(c, all, 11);
    fill(c, all, dark);
    c.save(), c.clip(all);
    const lit = new Path2D();
    for (const [a, b, r] of PUFFS) ring(lit, a, b > 0 ? b - 20 : b, r);
    ring(lit, 0, -6, 66), ring(lit, -78, -2, 50), ring(lit, 70, -6, 52);
    fill(c, lit, light);
    c.restore();
    if (ink) for (const d of ['M-88,-36 C-78,-22 -64,-16 -50,-18', 'M66,-24 C76,-10 92,-4 106,-8', 'M-132,14 C-124,24 -112,28 -100,26']) line(c, d, 5, '#BBAAF0');
  });
}
/** The puffs in front of him, so he sinks into the cloud a little. */
export function cloudFront(c: Ctx, x: number, y: number, s: number) {
  at(c, x, y, 0, s, () => {
    for (const [a, b, r] of [[-62, 6, 30], [60, 4, 32], [-2, 12, 36]]) {
      oval(c, a, b, r, r, '#fff');
      c.beginPath(), c.arc(a, b, r, Math.PI * 1.1, Math.PI * 1.9), (c.lineWidth = 5.5), (c.lineCap = 'round'), (c.strokeStyle = K), c.stroke();
    }
  });
}
// ---------- the 3D things: rendered in Blender (scripts/art/chest3d.py, coin3d.py), shown as pictures ----------
const pics = new Map<string, HTMLImageElement>();
/** Pages without the app around them (the storyboard) hand their pictures over in PIP_ART. */
export function picture(name: string) {
  let i = pics.get(name);
  if (!i) {
    i = new Image();
    i.src = (globalThis as { PIP_ART?: Record<string, string> }).PIP_ART?.[name] ?? `/pip-3d/${name}.webp`;
    pics.set(name, i);
  }
  return i;
}
const show = (c: Ctx, name: string, x: number, y: number, size: number) => {
  const i = picture(name);
  if (i.complete && i.naturalWidth) c.drawImage(i, x, y, size, size);
};
/** Ask for every chest and coin picture early, so nothing pops in half-way. */
export const loadChest = () => {
  for (let l = 0; l < 4; l++) for (let f = 0; f < 8; f++) picture(`chest-${l}-${f}`);
  for (let f = 0; f < 12; f++) picture(`coin-${f}`);
};
/** Its foot in the middle at 0,0. size is the whole picture, open lid included. open: 0 shut, 1 wide open. */
export const chest = (c: Ctx, level: number, open: number, size: number) => show(c, `chest-${level}-${Math.round(clamp(open) * 7)}`, -size * 0.515, -size * 0.965, size);
export const coin = (c: Ctx, x: number, y: number, r: number, turn: number) => show(c, `coin-${(((Math.round((turn / (Math.PI * 2)) * 12) % 12) + 12) % 12)}`, x - r, y - r, r * 2);

// ---------- his keyboard ----------
const ROWS: [number, number][][] = [
  [[-226, 52], [-168, 52], [-110, 52], [-52, 52], [6, 52], [64, 52], [184, 176]],
  [[-212, 80], [-140, 52], [-82, 52], [-24, 52], [34, 52], [92, 52], [150, 52], [230, 84]],
  [[-190, 124], [20, 284], [221, 102]],
];
/** Where a key's middle is, on the keyboard's own drawing. */
export const keyAt = (row: number, n: number): [number, number] => [ROWS[row][n][0], -58 + row * 60];
/** Chunky, in his outline. 560 wide, centred. down: the key being pressed, as [row, n]. */
export function keyboard(c: Ctx, down?: [number, number] | null) {
  both(c, rr(-292, -96, 584, 212, 40), '#2A1B4A', 12);
  both(c, rr(-292, -106, 584, 204, 40), '#4C3A82', 12);
  line(c, 'M-250,-94 H140', 6, '#7462B4');
  ROWS.forEach((r, i) => r.forEach(([x, w], n) => {
    const hit = down?.[0] === i && down[1] === n, y = -58 + i * 60 + (hit ? 6 : 0), back = i === 0 && n === 6, enter = i === 1 && n === 7, run = i === 2 && n === 0;
    const [f, e] = back ? [T, TD] : enter ? [SK, '#5B9BD9'] : run ? [GO, GD] : ['#F5F0FF', BS];
    both(c, rr(x - w / 2, y - 24, w, 50 - (hit ? 5 : 0), 13), e, 7);
    fill(c, rr(x - w / 2 + 2, y - 23, w - 4, 38, 11), f);
    if (back) line(c, `M${x - 6},${y - 13} H${x + 32} V${y + 5} H${x - 6} L${x - 22},${y - 4} Z M${x + 6},${y - 9} L${x + 17},${y + 1} M${x + 17},${y - 9} L${x + 6},${y + 1}`, 5);
    if (enter) line(c, `M${x + 15},${y - 12} V${y - 1} H${x - 13} M${x - 5},${y - 9} L${x - 14},${y - 1} L${x - 5},${y + 7}`, 5);
    if (run) for (const d of [-26, -4, 18]) line(c, `M${x + d},${y - 12} L${x + d + 11},${y - 4} L${x + d},${y + 4}`, 6);
  }));
}
/** A tile with a letter or number on it. */
export function tile(c: Ctx, s: string, size: number, f = W, ink = K) {
  both(c, rr(-size / 2, -size / 2, size, size, size * 0.26), f, size * 0.09);
  text(c, s, 0, size * 0.23, size * 0.66, { mono: true, w: 700, f: ink, ls: 0 });
}
export function lights(c: Ctx, d: string, t: number, pts: [number, number][]) {
  line(c, d, 11), line(c, d, 4, '#4C8C5F');
  pts.forEach(([x, y], i) => {
    const on = Math.floor(t * 2.4 + i) % 2, f = [GO, T, SK, '#86EFAC'][i % 4];
    if (on) glow(c, x, y + 12, 44, f, 0.55);
    oval(c, x, y + 14, 13, 18, on ? f : S, 0, 6);
  });
}
export function snow(c: Ctx, w: number, h: number, t: number, n = 46, a = 0.8) {
  for (let i = 0; i < n; i++) {
    const s = 1 + rnd(i) * 2.6, y = (rnd(i + 90) * h + t * (16 + s * 13)) % (h + 12), x = (rnd(i + 40) * w + Math.sin(t * 0.8 + i) * 12 + w) % w;
    oval(c, x, y - 6, s, s, `rgb(255 255 255 / ${a * (0.35 + rnd(i + 7) * 0.65)})`);
  }
}
export function confetti(c: Ctx, x: number, y: number, t: number, n = 40, v = 330) {
  if (t < 0 || t > 2.6) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rnd(i) - 0.5) * 2.5, s = v * (0.45 + rnd(i + 20) * 0.75);
    c.globalAlpha = clamp((2.6 - t) * 1.6);
    at(c, x + Math.cos(a) * s * t, y + Math.sin(a) * s * t + 300 * t * t, rnd(i) * 6 + t * (rnd(i + 3) * 10 - 5), [1, Math.cos(t * 9 + i)], () => fill(c, rr(-5, -3.5, 10, 7, 2), [GO, T, SK, H, W][i % 5]));
  }
  c.globalAlpha = 1;
}
export const spark = (c: Ctx, x: number, y: number, r: number, f = W, turn = 0) => at(c, x, y, turn, 1, () => fill(c, star(Math.max(0.1, r), 0.3, 4), f));
export const heart = (c: Ctx, x: number, y: number, s: number, f = T) => at(c, x, y, 0, s, () => both(c, 'M0,30 C-46,0 -30,-34 -8,-26 C-3,-24 0,-18 0,-14 C0,-18 3,-24 8,-26 C30,-34 46,0 0,30 Z', f, 5));
export { B };

// ---------- more props ----------
/** Smoke: one soft cloud that swells, breaks into puffs from the middle and thins away. k goes 0 to 1. */
export function poof(c: Ctx, x: number, y: number, r: number, k: number) {
  if (k <= 0 || k >= 1) return;
  const puffs = Array.from({ length: 13 }, (_, i) => {
    // one in the middle, four round it, eight on the outside. The inner ones go first
    const ring = i === 0 ? 0 : i < 5 ? 1 : 2, a = ring === 1 ? (i / 4) * 6.28 : (i / 8) * 6.28 + 0.3;
    const far = r * [0, 0.36, 0.68][ring] * (0.45 + 0.55 * Math.min(1, k * 4)) * (1 + k * 0.18), life = clamp((1 - k) / [0.72, 0.62, 0.5][ring] + (rnd(i) - 0.5) * 0.3);
    return [x + Math.cos(a) * far, y + Math.sin(a) * far * 0.86 - k * k * r * 0.35, r * [0.5, 0.42, 0.33][ring] * Math.min(1, 0.4 + k * 5) * life * (0.9 + rnd(i + 4) * 0.2)] as const;
  }).filter((q) => q[2] > 1);
  for (const [a, b, q] of puffs) oval(c, a, b, q, q, '#C9BDEB');
  for (const [a, b, q] of puffs) oval(c, a - q * 0.08, b - q * 0.13, q * 0.88, q * 0.86, '#F6F2FF');
}
/** A little propeller hat. */
export const propeller = (t: number) => (c: Ctx) => {
  both(c, 'M326,152 C326,30 576,30 576,152 Z', SK, 11);
  fill(c, 'M400,146 C396,90 420,58 451,58 C482,58 506,90 502,146 Z', GO);
  both(c, rr(306, 130, 290, 40, 20), TD, 11);
  line(c, 'M451,60 V6', 15), line(c, 'M451,60 V6', 5, BE);
  // the disc is the blur of the blades going round
  oval(c, 451, 2, 176, 30, 'rgb(255 255 255 / .22)');
  const k = 0.55 + 0.45 * Math.cos(t * 17);
  for (const s of [1, -1]) at(c, 451, 4, 0, [s * k, 1], () => both(c, 'M4,-10 C60,-46 160,-36 172,-2 C162,26 60,20 4,10 Z', s > 0 ? T : GO, 10));
  oval(c, 451, 4, 14, 14, BE, 0, 8);
};
export const mic = (c: Ctx) => {
  both(c, 'M-17,-6 L-11,120 H11 L17,-6 Z', '#3B2A66', 10);
  both(c, rr(-32, -18, 64, 24, 10), GO, 9);
  oval(c, 0, -46, 38, 40, '#D9D4EA', 0, 10);
  for (const d of [-16, 0, 16]) line(c, `M${d - 14},${-72 + Math.abs(d) * 0.4} L${d + 14},${-22 - Math.abs(d) * 0.4}`, 4, 'rgb(30 16 56 / .35)');
};
/** A soft drink with a straw and a slice. */
export const drink = (c: Ctx) => {
  line(c, 'M10,-60 L36,-132 L66,-138', 17), line(c, 'M10,-60 L36,-132 L66,-138', 7, W);
  both(c, 'M-44,-74 H44 L32,40 C31,48 -31,48 -32,40 Z', '#FDE68A', 10);
  fill(c, 'M-38,-34 H38 L30,36 C28,42 -28,42 -30,36 Z', '#FB923C');
  at(c, -40, -76, -0.3, 1, () => (oval(c, 0, 0, 26, 26, GO, 0, 8), oval(c, 0, 0, 15, 15, '#FEF3C7')));
};
