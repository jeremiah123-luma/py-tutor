// Pip, drawn live on a canvas so his whole body can move: any pose melts into any other, with wind-up, overshoot and
// settle. Same outline, colours and face as the stills from scripts/art/pip.py. Both eyes share one lid, so they always
// blink together. No slanted, angry eyes: see BRAND.md.
export type Ctx = CanvasRenderingContext2D;
/** x, y and half the body's width there */
export type Pt = [number, number, number];

export let B = '#8B5CF6', S = '#6D3FD9', SP = '#7A4BE8', H = '#B79CFB', BE = '#E9E0FF', BS = '#C6B4F5';
export type Coat = [string, string, string, string, string, string];
const BLUE: Coat = ['#38BDF8', '#0284C7', '#1EA5E3', '#A5E4FF', '#E6F7FF', '#B5DDF2'];
/** Packed snow. */
export const SNOWY: Coat = ['#F1F5FF', '#C3D0F2', '#DDE6FB', '#FFFFFF', '#FFFFFF', '#D3DEF8'];
/** Draw a friend of Pip's: the same snake in another colour. */
export function friend(f: () => void, coat: Coat = BLUE) {
  const was = [B, S, SP, H, BE, BS];
  [B, S, SP, H, BE, BS] = coat;
  f();
  [B, S, SP, H, BE, BS] = was;
}
export const K = '#1E1038', T = '#F472B6', TD = '#DB4C97', GO = '#FBBF24', GD = '#F59E0B', SK = '#93C5FD', W = '#fff';

const paths = new Map<string, Path2D>();
const P = (d: string) => paths.get(d) ?? (paths.set(d, new Path2D(d)), paths.get(d)!);
type Shape = string | Path2D;
const path = (d: Shape) => (typeof d === 'string' ? P(d) : d);
export const fill = (c: Ctx, d: Shape, f: string | CanvasGradient) => ((c.fillStyle = f), c.fill(path(d)));
export const line = (c: Ctx, d: Shape, w: number, s: string = K) => ((c.lineWidth = w), (c.lineCap = c.lineJoin = 'round'), (c.strokeStyle = s), c.stroke(path(d)));
/** filled, with the dark outline */
export const both = (c: Ctx, d: Shape, f: string | CanvasGradient, w = 10, s: string = K) => (fill(c, d, f), line(c, d, w, s));
export function oval(c: Ctx, x: number, y: number, rx: number, ry: number, f: string | CanvasGradient, rot = 0, w = 0, s: string = K) {
  c.beginPath();
  c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), rot, 0, 7);
  c.fillStyle = f;
  c.fill();
  if (w) ((c.lineWidth = w), (c.strokeStyle = s), c.stroke());
}
/** Draw with the canvas moved, turned and scaled, then put it back. */
export function at(c: Ctx, x: number, y: number, r: number, s: number | [number, number], f: () => void) {
  c.save();
  c.translate(x, y);
  if (r) c.rotate(r);
  if (Array.isArray(s)) c.scale(s[0], s[1]);
  else if (s !== 1) c.scale(s, s);
  f();
  c.restore();
}

// ---------- easing ----------
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = {
  out: (k: number) => 1 - (1 - k) ** 3,
  in: (k: number) => k * k * k,
  io: (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2),
  /** past the mark, then back */
  back: (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  /** a spring that wobbles to a stop */
  spring: (k: number) => (k >= 1 ? 1 : 1 - Math.exp(-6.5 * k) * Math.cos(13 * k)),
};
export type Ease = keyof typeof ease;
/** 0 to 1 between two times */
export const go = (t: number, from: number, len: number, e: Ease = 'out') => ease[e](clamp((t - from) / len));

// ---------- a bendy length of body ----------
const N = 80;
/** A smooth line through the points, always the same number of samples, so two bodies can be mixed. */
export function curve(p: Pt[]): Pt[] {
  const a = p[0], b = p[1], y = p[p.length - 2], z = p[p.length - 1];
  const q: Pt[] = [a.map((v, i) => 2 * v - b[i]) as Pt, ...p, z.map((v, i) => 2 * v - y[i]) as Pt];
  return Array.from({ length: N }, (_, n) => {
    const u = (n / (N - 1)) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(u)), t = u - i;
    const [p0, p1, p2, p3] = q.slice(i, i + 4);
    return p1.map((v, k) => 0.5 * (2 * v + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t * t + (3 * v - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)) as Pt;
  });
}
export interface TubeOpts {
  /** which part of the width is the pale belly, -1 to 1. Left out: none shows, and he gets his spots instead. */
  belly?: [number, number];
  gap?: number;
  shade?: boolean;
  /** the far end narrows to a point */
  tip?: boolean;
  /** the points run from the head down */
  flip?: boolean;
  /** marked like his coils: spots along the back, a highlight, and a thin belly band */
  coat?: boolean;
  /** the near end comes to a point */
  nose?: boolean;
  w?: number;
}
export function tube(c: Ctx, C: Pt[], { belly, gap = 62, shade = true, tip, flip, nose, coat, w = 12 }: TubeOpts) {
  const n = C.length, k = flip ? -1 : 1;
  const M = C.map((_, i) => {
    const a = C[Math.max(0, i - 1)], b = C[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
    return [(-dy / m) * k, (dx / m) * k];
  });
  const pt = (i: number, f: number): [number, number] => [C[i][0] + M[i][0] * Math.max(1.5, C[i][2]) * f, C[i][1] + M[i][1] * Math.max(1.5, C[i][2]) * f];
  const run = (p: Path2D, f: number, back?: boolean, on?: boolean) => {
    for (let j = 0; j < n; j++) {
      const [x, y] = pt(back ? n - 1 - j : j, f);
      if (j || on) p.lineTo(x, y);
      else p.moveTo(x, y);
    }
  };
  const strip = (a: number, b: number) => {
    const p = new Path2D();
    run(p, a);
    run(p, b, true, true);
    p.closePath();
    return p;
  };
  const all = strip(-1, 1);
  const cap = (q: Path2D, i: number, s0: number) => {
    // half a circle round the end, from one side to the other
    const [x, y, r] = C[i], a0 = Math.atan2(M[i][1] * -s0 * k, M[i][0] * -s0 * k);
    for (let j = 1; j < 8; j++) q.lineTo(x + Math.cos(a0 + (j / 8) * Math.PI) * r, y + Math.sin(a0 + (j / 8) * Math.PI) * r);
  };
  if (tip || nose) (all.moveTo(...pt(tip ? n - 1 : 0, 1)), all.arc(C[tip ? n - 1 : 0][0], C[tip ? n - 1 : 0][1], Math.max(1.5, C[tip ? n - 1 : 0][2]), 0, 7));
  fill(c, all, B);
  if (shade) fill(c, strip(0.5, 1), S);
  let d = 0, next = gap * 0.5, side = 1;
  if (coat) {
    fill(c, strip(0.08, 1), S);
    c.save(), c.clip(all);
    let far = 0, at0 = 62;
    for (let i = 1; i < n - 1; i++) {
      far += Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]);
      const r = C[i][2];
      if (far < at0 || r < 15) continue;
      const [x, y] = pt(i, -1.02);
      oval(c, x, y, r * 0.66, r * 0.6, SP, Math.atan2(M[i][1], M[i][0]) + Math.PI / 2, 4);
      at0 = far + 40 + r * 1.9;
    }
    c.restore();
  }
  if (belly) {
    const [lo, hi] = belly;
    fill(c, strip(lo, hi), BE);
    if (shade) fill(c, strip(Math.max(lo, hi - 0.34), hi), BS);
    if (lo > -0.79 && !coat) fill(c, strip(-0.93, -0.8), H);
    for (let i = 1; i < n; i++) {
      d += Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]);
      if (d < next || C[i][2] < (coat ? 11 : 17)) continue;
      const [ax, ay] = pt(i, lo), [bx, by] = pt(i, hi), g = C[i][2] > 40 ? -0.35 : 0, e = C[Math.max(0, i - 2)];
      const p = new Path2D();
      p.moveTo(ax, ay);
      p.quadraticCurveTo((ax + bx) / 2 + (C[i][0] - e[0]) * g, (ay + by) / 2 + (C[i][1] - e[1]) * g, bx, by);
      line(c, p, 3.5);
      next += coat ? 16 + C[i][2] * 0.75 : gap * clamp(C[i][2] / 60, 0.45, 1);
    }
    for (const f of belly) {
      if (Math.abs(f) > 0.98) continue;
      const p = new Path2D();
      run(p, f);
      line(c, p, 4);
    }
  } else {
    c.save();
    c.clip(all);
    for (let i = 2; i < n - 1; i++) {
      d += Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]);
      if (d < next) continue;
      const r = C[i][2], [x, y] = pt(i, 0.95 * side);
      oval(c, x, y, r * 0.5, r * 0.44, SP, Math.atan2(M[i][1], M[i][0]) + Math.PI / 2, 4);
      side = -side;
      next += gap * clamp(r / 60, 0.5, 1);
    }
    c.restore();
    fill(c, strip(-0.62, -0.48), H);
  }
  const e = new Path2D();
  if (nose) (e.moveTo(...pt(0, 1)), cap(e, 0, -1));
  run(e, -1, false, nose);
  if (tip) (cap(e, n - 1, 1), run(e, 1, true, true));
  else run(e, 1, true);
  line(c, e, w);
}

// ---------- the coil he sits in ----------
const UP = 'M452,560 C300,556 222,606 222,662 C222,736 330,778 452,778 C582,778 680,734 680,664 C680,606 604,564 452,560 Z';
const LO = 'M450,640 C270,650 182,716 182,785 C182,860 300,903 450,903 C602,903 716,856 716,780 C716,712 630,650 450,640 Z';
const ticks = (c: Ctx, a: number[][]) => a.forEach(([x, y, u, v]) => line(c, `M${x},${y} L${u},${v}`, 3.5));
function clip(c: Ctx, d: Shape, f: () => void) {
  c.save();
  c.clip(path(d));
  f();
  c.restore();
}
export function lower(c: Ctx) {
  fill(c, LO, B);
  clip(c, LO, () => {
    fill(c, 'M716,650 V800 C680,845 600,868 500,876 C590,850 640,800 620,740 Z', S);
    c.globalAlpha *= 0.75;
    fill(c, 'M205,690 C270,775 400,800 500,796 C600,790 670,760 700,720 V640 H205 Z', S);
    c.globalAlpha /= 0.75;
    for (const d of ['M282,756 C276,792 306,806 330,804 C352,802 366,790 368,776', 'M498,784 C504,806 528,816 552,814 C580,812 600,796 598,766']) both(c, d, SP, 4);
    both(c, 'M668,712 C660,740 676,774 716,774', S, 4);
    oval(c, 228, 786, 16, 12, H, 0.6);
    oval(c, 256, 803, 8, 6.5, H, 0.35);
    fill(c, 'M182,796 C214,841 320,867 450,867 C590,867 686,837 717,786 V910 H182 Z', BE);
    fill(c, 'M540,863 C630,851 690,824 717,787 V910 H480 Z', BS);
    line(c, 'M182,796 C214,841 320,867 450,867 C590,867 686,837 717,786', 4);
    ticks(c, [[206, 824, 202, 842], [264, 848, 260, 878], [333, 861, 332, 894], [409, 867, 408, 902], [484, 868, 486, 902], [558, 860, 563, 896], [626, 844, 634, 880], [686, 816, 698, 846]]);
  });
  line(c, LO, 13);
}
export function upper(c: Ctx, hole = true) {
  fill(c, UP, B);
  clip(c, UP, () => {
    fill(c, 'M690,570 C700,740 600,770 500,752 C590,730 616,680 586,628 C574,600 560,580 548,560 Z', S);
    if (hole) fill(c, 'M316,612 C336,590 350,576 372,566 L540,566 C566,580 580,600 590,616 C560,642 510,650 450,650 C400,650 345,640 316,612 Z', S);
    for (const d of ['M262,590 C290,600 296,632 270,640 C254,644 240,640 230,634', 'M337,634 C334,664 356,682 380,682 C404,682 420,668 419,650', 'M511,650 C514,668 530,674 552,673 C576,672 590,654 584,628']) both(c, d, SP, 4);
    both(c, 'M632,600 C610,616 610,664 642,672 C658,676 672,672 682,666', S, 4);
    oval(c, 292, 674, 18, 13, H, 0.6);
    oval(c, 325, 690, 8, 7, H);
    fill(c, 'M222,672 C250,720 340,745 452,745 C570,745 655,716 681,672 V790 H222 Z', BE);
    fill(c, 'M560,736 C630,722 666,700 681,672 V790 H500 Z', BS);
    line(c, 'M222,672 C250,720 340,745 452,745 C570,745 655,716 681,672', 4);
    ticks(c, [[262, 708, 260, 730], [331, 735, 329, 764], [413, 745, 412, 780], [495, 745, 497, 780], [572, 735, 577, 768], [639, 712, 646, 744]]);
  });
  line(c, UP, 13);
}

// ---------- the face ----------
export type Eyes = 'open' | 'wide' | 'soft' | 'happy' | 'shut' | 'squeeze' | 'star' | 'sparkle' | 'tear';
export type Mouth = 'smile' | 'grin' | 'big' | 'laugh' | 'side' | 'sad' | 'o' | 'sleep' | 'none';
const HEAD = 'M410,109 C426,120 476,120 492,109 C505,99 518,96 531,97 C560,98 571,122 577,150 C584,190 598,214 614,236 C626,252 631,263 630,277 C627,312 588,350 526,386 C502,402 477,411 451,411 C425,411 400,402 376,386 C314,350 275,312 272,277 C271,263 276,252 288,236 C304,214 318,190 325,150 C331,122 342,98 371,97 C384,96 397,99 410,109 Z';
const SMILE = 'M330,298 C346,334 384,352 418,350 C434,349 443,344 451,338 C459,344 468,349 484,350 C518,352 556,334 572,298';
const LIPS = 'M402,352 C420,350 440,348 451,338 C462,348 482,350 500,352 C492,378 474,391 451,391 C428,391 410,378 402,352 Z';
const BIG = 'M346,304 C388,332 514,332 556,304 C550,352 508,380 451,380 C394,380 352,352 346,304 Z';
const LAUGH = 'M338,292 C388,318 514,318 564,292 C566,352 514,396 451,396 C388,396 336,352 338,292 Z';
const TONGUE = 'M443,362 C446,392 440,420 429,454 Q444,446 452,432 Q460,446 475,454 C464,420 458,392 461,362 Z';
export function star(r: number, k = 0.46, n = 5) {
  const p = new Path2D();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n, q = i % 2 ? r * k : r;
    p.lineTo(q * Math.sin(a), -q * Math.cos(a));
  }
  p.closePath();
  return p;
}
const STAR = typeof Path2D === 'undefined' ? (null as unknown as Path2D) : star(27);
function eye(c: Ctx, x: number, kind: Eyes, [lx, ly]: [number, number], s: 1 | -1, shut: boolean) {
  if (kind === 'happy') return line(c, `M${x - 32},228 Q${x},166 ${x + 32},228`, 15);
  if (kind === 'squeeze') return line(c, s === 1 ? `M${x - 26},186 L${x + 24},212 L${x - 26},238` : `M${x + 26},186 L${x - 24},212 L${x + 26},238`, 15);
  if (kind === 'shut' || shut) return line(c, `M${x - 32},212 Q${x},244 ${x + 32},212`, 14);
  const big = kind === 'sparkle' || kind === 'wide' ? 1.07 : 1;
  at(c, x, 212, 0, big, () => {
    oval(c, 0, 0, 36, 54, K);
    c.save();
    c.beginPath();
    c.ellipse(0, 0, 31, 47, 0, 0, 7);
    c.clip();
    oval(c, 0, 0, 31, 47, W);
    if (kind === 'star') {
      oval(c, 0, 0, 31, 47, '#3B1F86');
      at(c, 0, 3, 0, 1, () => both(c, STAR, GO, 5, GO));
    } else {
      oval(c, 5 * s + lx, 9 + ly, 28 * (kind === 'sparkle' ? 1.08 : 1), 45, K);
      if (kind === 'sparkle') {
        const g = c.createLinearGradient(0, 0, 0, 52);
        g.addColorStop(0, 'rgb(124 58 237 / 0)');
        g.addColorStop(1, '#A855F7');
        oval(c, 5 * s + lx, 9 + ly, 28, 44, g);
        oval(c, -7 + lx, -12 + ly, 13, 17, W, 0.2);
        oval(c, 14 + lx, 20 + ly, 6.5, 8, W);
        oval(c, -10 + lx, 28 + ly, 3.6, 4.4, W);
      } else {
        oval(c, 8 * s + lx, -10 + ly, 10, 14, W, 0.24 * s);
        oval(c, 3 * s + lx, 29 + ly, 5, 5, W);
      }
    }
    if (kind === 'soft') (c.fillStyle = B), c.fillRect(-44, -72, 88, 42), line(c, 'M-40,-28 Q0,-40 40,-28', 9);
    if (kind === 'tear') oval(c, 0, 46, 40, 15, SK);
    c.restore();
  });
}
export interface Face {
  eyes: Eyes;
  mouth: Mouth;
  look: [number, number];
  /** 0 open, 1 shut: one number for both eyes. There is nothing between: a half-shut eye makes him look like someone else. */
  lid: number;
  /** how far the brows are up; left out, there are none */
  brows?: number;
  blush: number;
}
/** The shape of his head with nothing on it yet. */
export function skull(c: Ctx) {
  fill(c, HEAD, B);
  clip(c, HEAD, () => {
    fill(c, 'M578,130 C574,200 612,250 600,290 C585,335 520,365 470,412 H660 V130 Z', S);
    line(c, 'M288,268 C290,250 306,226 318,206 C332,180 336,140 346,122 C352,112 364,108 378,110', 7, H);
    line(c, 'M428,124 Q451,128 474,124', 6, H);
    line(c, 'M498,112 C510,106 526,106 536,110', 6, H);
  });
  line(c, HEAD, 13);
}
/** His head, chin at 451,392 in its own drawing. */
export function face(c: Ctx, f: Face, over?: (c: Ctx) => void) {
  skull(c);
  if (f.blush > 0.02) {
    const g = c.globalAlpha;
    c.globalAlpha = g * f.blush * 0.85;
    for (const [x, r] of [[318, 0.3], [584, -0.3]] as const) oval(c, x, 272, 25, 15, T, r);
    c.globalAlpha = g;
  }
  line(c, 'M410,109 Q424,120 428,140', 6);
  line(c, 'M492,109 Q478,120 474,140', 6);
  line(c, 'M398,268 Q451,242 506,268', 5);
  oval(c, 417, 298, 7, 13, K, -0.49);
  oval(c, 485, 298, 7, 13, K, 0.49);
  eye(c, 370, f.eyes, f.look, 1, f.lid > 0.5);
  eye(c, 532, f.eyes, f.look, -1, f.lid > 0.5);
  if (f.brows !== undefined) for (const [x, s] of [[370, -1], [532, 1]] as const) line(c, `M${x - 26 * s},${140 - f.brows} Q${x + 2 * s},${126 - f.brows} ${x + 28 * s},${138 - f.brows}`, 8);
  const corners = () => (line(c, 'M318,302 Q328,290 342,291', 6), line(c, 'M584,302 Q574,290 560,291', 6));
  const m = f.mouth;
  if (m === 'smile') {
    both(c, LIPS, K, 8);
    clip(c, LIPS, () => oval(c, 451, 386, 38, 24, TD));
    line(c, SMILE, 8);
    corners();
    both(c, TONGUE, T, 5);
  } else if (m === 'grin') line(c, SMILE, 8), corners();
  else if (m === 'big' || m === 'laugh') {
    const d = m === 'big' ? BIG : LAUGH;
    fill(c, d, K);
    clip(c, d, () => oval(c, 451, m === 'big' ? 380 : 398, 62, m === 'big' ? 32 : 48, T));
    line(c, d, 9);
    corners();
  } else if (m === 'side') line(c, 'M396,346 Q458,356 516,326', 9), line(c, 'M508,316 Q520,320 522,332', 6);
  else if (m === 'sad') line(c, 'M404,358 Q451,326 498,358', 9);
  else if (m === 'o') oval(c, 451, 348, 21, 26, K), oval(c, 451, 361, 13, 11, T);
  else if (m === 'sleep') line(c, 'M414,342 Q451,362 488,342', 9);
  over?.(c);
}

// ---------- a pose, and moving between them ----------
export interface Pose extends Face {
  /** coil: sitting in his coil. free: the whole body is loose. */
  body: 'coil' | 'free';
  /** coil: up the neck, bottom to top. free: from the head down to the tail. */
  spine: Pt[];
  tail: Pt[];
  /** the chin: where it is, how far it's turned, and how big */
  head: [number, number, number, number];
  /** the whole of him: moved x and y, turned, stretched x and y (from the ground) */
  all: [number, number, number, number, number];
}
type Loose = Partial<Omit<Pose, 'spine' | 'tail'>> & { spine?: Pt[]; tail?: Pt[] };
export interface Key {
  /** seconds in, and how long it takes to get there */
  t: number;
  d?: number;
  e?: Ease;
  to: Loose;
}
/**
 * A tail along one smooth curve, evenly spaced, from as thick as the coil down to a rounded point. Where the curve is
 * tighter than the tail is thick it gets slimmer, so the inside of a bend never folds over itself.
 */
export function bend(a: number[], b: number[], c: number[], d: number[], w0 = 52, w1 = 10): Pt[] {
  const M = 400, raw = Array.from({ length: M + 1 }, (_, i) => {
    const t = i / M, q = 1 - t;
    return [0, 1].map((k) => q * q * q * a[k] + 3 * q * q * t * b[k] + 3 * q * t * t * c[k] + t * t * t * d[k]);
  });
  const len = [0];
  for (let i = 1; i <= M; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  let j = 0;
  const xy = Array.from({ length: N }, (_, i) => {
    const want = (len[M] * i) / (N - 1);
    while (j < M - 1 && len[j + 1] < want) j++;
    const k = clamp((want - len[j]) / (len[j + 1] - len[j] || 1));
    return [mix(raw[j][0], raw[j + 1][0], k), mix(raw[j][1], raw[j + 1][1], k)];
  });
  const step = len[M] / (N - 1);
  let w = xy.map((_, i) => {
    const u = i / (N - 1), lo = clamp(i, 1, N - 2), [p, q, r] = [xy[lo - 1], xy[lo], xy[lo + 1]];
    const turn = Math.abs(Math.atan2((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]), (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1])));
    return Math.min(mix(w0, w1, u ** 1.15), (step / Math.max(turn, 1e-4)) * 0.72);
  });
  for (let n = 0; n < 8; n++) w = w.map((v, i) => Math.min(v, ((w[i - 1] ?? v) + v + (w[i + 1] ?? v)) / 3));
  return xy.map(([x, y], i) => [x, y, w[i]] as Pt);
}
export const SIT: Pose = { body: 'coil', spine: curve([[452, 690, 92], [452, 600, 88], [452, 500, 68], [452, 384, 63]]), tail: bend([640, 810], [800, 826], [838, 690], [752, 634]), head: [451, 392, 0, 1], all: [0, 0, 0, 1, 1], eyes: 'open', mouth: 'grin', look: [0, 0], lid: 0, blush: 0 };
/** The tail stretched out to hold or touch something: as thick as the coil where it leaves, down to a point. */
export const reach = (x: number, y: number, w = 10): Pt[] => {
  const lap = x < 760, out = lap ? 1040 : Math.max(x, 800) + 70;
  return bend([640, 810], [out, 846], lap ? [1010, y - 70] : [out + 10, mix(810, y, 0.55)], [x, y], 52, w);
};
/** The tail arched up and over to the front, its tip coming down on something. */
export const tap = (x: number, y: number): Pt[] => bend([632, 806], [1120, 800], [x + 250, y - 560], [x, y], 50, 21);
const list = (a: number[], b: number[], k: number) => a.map((v, i) => mix(v, b[i], k));
/** Where he is at time t, given the poses he passes through. Keys can overlap, so one move flows into the next. */
export function act(keys: Key[], t: number, from: Pose = SIT): Pose {
  let s: Pose = from;
  for (const q of keys) {
    if (t < q.t) break;
    const raw = clamp((t - q.t) / (q.d ?? 0.4)), k = ease[q.e ?? 'back'](raw), o: Pose = { ...s };
    const { spine, tail, ...rest } = q.to;
    for (const [n, to] of [['spine', spine], ['tail', tail]] as const) if (to) {
      const c = to.length === N ? to : curve(to);
      o[n] = raw >= 1 ? c : s[n].map((p, i) => list(p, c[i], k) as Pt);
    }
    for (const n of Object.keys(rest) as (keyof typeof rest)[]) {
      const a = s[n], b = rest[n];
      if (Array.isArray(b) && Array.isArray(a)) (o as unknown as Record<string, unknown>)[n] = list(a as number[], b as number[], k);
      else if (typeof b === 'number') (o as unknown as Record<string, unknown>)[n] = mix((a as number) ?? 0, b, k);
      else (o as unknown as Record<string, unknown>)[n] = b;
    }
    s = o;
  }
  return s;
}
/** The small things that never stop: a breath, a drifting tail, a blink of both eyes. */
export function alive(p: Pose, t: number, amount = 1): Pose {
  const b = Math.sin(t * 2.1) * amount, cyc = t % 3.7, blink = p.eyes === 'open' || p.eyes === 'soft' || p.eyes === 'wide' || p.eyes === 'sparkle' || p.eyes === 'tear';
  const lid = blink && cyc > 3.56 ? 1 : 0;
  return {
    ...p,
    lid: Math.max(p.lid, lid),
    tail: p.tail.map(([x, y, w], i) => {
      const k = (i / (N - 1)) ** 1.6 * amount;
      return [x + Math.sin(t * 2.6 - i * 0.09) * 16 * k, y + Math.cos(t * 2.2 - i * 0.07) * 7 * k, w] as Pt;
    }),
    spine: p.body === 'coil' ? p.spine.map(([x, y, w], i) => [x + b * 3 * (i / N) ** 2, y + b * 3 * (i / N), w] as Pt) : p.spine,
    head: [p.head[0] + b * 3, p.head[1] + b * 4, p.head[2] + Math.sin(t * 1.7) * 0.014 * amount, p.head[3]],
  };
}
export interface Extras {
  /** drawn on his head, in the head's own drawing */
  hat?: (c: Ctx) => void;
  /** round the neck, over the body and under the head */
  neck?: (c: Ctx) => void;
  behind?: (c: Ctx) => void;
  front?: (c: Ctx) => void;
  /** at the tip of his tail */
  hold?: (c: Ctx, x: number, y: number, turn: number) => void;
  /** the tail passes in front of him */
  tailFront?: boolean;
  shadow?: boolean;
  /** loose body only: seen from the side, purple back and pale belly underneath */
  side?: boolean;
}
let sheet: HTMLCanvasElement | undefined;
const TAILCOAT: TubeOpts = { belly: [0.44, 1], tip: true, shade: false, coat: true };
export const LIP = 'M316,612 C345,640 400,650 450,650 C510,650 560,642 590,616';
/** everything above the front lip of his coil: clip to it and a thing sits down inside */
export const MASK = 'M-600,-900 H1600 V604 H594 C560,642 510,650 450,650 C400,650 345,640 312,604 H-600 Z';
export function pip(c: Ctx, p: Pose, x: Extras = {}) {
  const [ax, ay, ar, sx, sy] = p.all;
  if (x.shadow !== false && p.body === 'coil') oval(c, 452 + ax, 908, 300 * sx, 17, 'rgb(0 0 0 / .18)');
  at(c, 452 + ax, 905 + ay, ar, [sx, sy], () => {
    c.translate(-452, -905);
    const e = p.body === 'coil' ? p.tail[N - 1] : p.spine[N - 1], b = p.body === 'coil' ? p.tail[N - 6] : p.spine[N - 6];
    const held = () => x.hold?.(c, e[0], e[1], Math.atan2(e[1] - b[1], e[0] - b[0]) + Math.PI / 2);
    const tail = () => tube(c, p.tail, TAILCOAT);
    // In front of him: it is drawn behind first, then again on top from the point where it is clear of his coil.
    const tailOver = () => {
      const area = new Path2D(), clear = ([x, y, w]: Pt) => ((x - 450) / (266 + w + 14)) ** 2 + ((y - 772) / (131 + w + 14)) ** 2 > 1, i0 = p.tail.findIndex(clear);
      if (i0 < 0) return;
      for (const [x, y, w] of p.tail.slice(i0)) area.moveTo(x + w + 9, y), area.arc(x, y, w + 9, 0, 7);
      // painted on its own sheet first, so its edge leaves no seam where it meets the part already drawn
      const m = c.getTransform(), cv = (sheet ??= document.createElement('canvas'));
      if (cv.width !== c.canvas.width || cv.height !== c.canvas.height) (cv.width = c.canvas.width), (cv.height = c.canvas.height);
      const d = cv.getContext('2d')!;
      d.setTransform(1, 0, 0, 1, 0, 0), d.clearRect(0, 0, cv.width, cv.height), d.setTransform(m);
      tube(d, p.tail, TAILCOAT);
      clip(c, area, () => (c.setTransform(1, 0, 0, 1, 0, 0), c.drawImage(cv, 0, 0)));
    };
    x.behind?.(c);
    if (p.body === 'coil') {
      tail();
      if (!x.tailFront) held();
      lower(c);
      upper(c);
      clip(c, MASK, () => tube(c, p.spine, { belly: [-0.62, 0.62] }));
      line(c, LIP, 7);
    } else tube(c, p.spine, x.side ? { belly: [0.3, 1], tip: true, shade: false, coat: true } : { belly: [-0.62, 0.62], gap: 60, tip: true, flip: true }), held();
    x.neck?.(c);
    at(c, p.head[0], p.head[1], p.head[2], p.head[3], () => (c.translate(-451, -392), face(c, p, x.hat)));
    x.front?.(c);
    if (p.body === 'coil' && x.tailFront) tailOver(), held();
  });
}

// ---------- seen from above, looking up at you ----------
/** One long spiral, tail tip on the outside, head in the middle. */
const TURN = Math.PI * 2;
const spiral = (from: number, to: number, start: number, wag: number): Pt[] =>
  Array.from({ length: 70 }, (_, i) => {
    const u = mix(from, to, i / 69), a = start + u * TURN * 1.86, out = clamp(1 - u / 0.13), r = mix(236, 74, u ** 1.12) + out * out * (34 + wag);
    return [Math.cos(a) * r, Math.sin(a) * r * 0.76 + mix(62, -14, u), 1.5 + 56 * ease.out(clamp(u / 0.34))];
  });
export interface TopOpts extends Partial<Face> {
  hat?: (c: Ctx) => void;
  /** on the stone, under him / over him */
  under?: (c: Ctx) => void;
  over?: (c: Ctx) => void;
  tilt?: number;
  t?: number;
  /** where the tail tip lies, as an angle */
  from?: number;
  /** turns the coil round, for the unit that chases its tail */
  turn?: number;
}
/** Centred on 0,0 and about 640 wide. */
export function above(c: Ctx, o: TopOpts = {}) {
  const t = o.t ?? 0, b = Math.sin(t * 2), wag = Math.sin(t * 2.4) * 0.05, cyc = (t + 1) % 4.1;
  o.under?.(c);
  oval(c, 6, 78, 286, 206, 'rgb(0 0 0 / .28)');
  const from = (o.from ?? 0.35) + (o.turn ?? 0);
  for (const [a, z] of [[0, 0.36], [0.34, 0.68], [0.66, 1]]) tube(c, spiral(a, z, from, wag * 160), { gap: 104, w: 12, nose: a === 0 });
  oval(c, 4, 38, 150, 74, 'rgb(30 16 56 / .38)');
  const f: Face = { eyes: 'open', mouth: 'grin', look: [0, -7], lid: 0, blush: 0, ...o };
  if (cyc > 3.85 && ['open', 'wide', 'soft', 'sparkle'].includes(f.eyes)) f.lid = Math.sin(((cyc - 3.85) / 0.25) * Math.PI);
  at(c, b * 2, 78 + b * 4, (o.tilt ?? 0) + Math.sin(t * 1.3) * 0.02, [1.06, 0.98], () => (c.translate(-451, -392), face(c, f, o.hat)));
  o.over?.(c);
}
