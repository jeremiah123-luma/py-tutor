// Pip's big moments, each one a short film on a phone-sized canvas (390 by 844). t is seconds since it opened.
import { act, alive, at, B, both, clamp, ease, fill, GO, go, H, K, line, mix, oval, pip, reach, S, SIT, SK, star, T, TD, W, type Ctx, type Extras, type Key, type Pose, type Pt } from './rig';
import { confetti, flame, glow, notebook, pencil, rnd, rr, spark, text } from './props';

export const VW = 390, VH = 844, BG = '#111111';
export interface Scene {
  name: string;
  /** seconds until it has settled; it keeps breathing after */
  len: number;
  /** waits here, going round between the first two times, until it's tapped or swiped; then goes to the third */
  holds?: [number, number, number][];
  draw: (c: Ctx, t: number) => void;
}
/** Pip with the middle of his coil at x and the ground at y. */
export const put = (c: Ctx, x: number, y: number, s: number, p: Pose, e?: Extras) => at(c, x - 452 * s, y - 905 * s, 0, s, () => pip(c, p, e));
export const wash = (c: Ctx, f: string | CanvasGradient) => ((c.fillStyle = f), c.fillRect(0, 0, VW, VH));
export const fade = (c: Ctx, a: number, f: () => void) => {
  if (a <= 0.004) return;
  c.save(), (c.globalAlpha *= clamp(a)), f(), c.restore();
};
export function button(c: Ctx, s: string, t: number, from: number, f = B) {
  const k = go(t, from, 0.4, 'back');
  fade(c, go(t, from, 0.2), () => at(c, 195, 780 + (1 - k) * 40, 0, 1, () => {
    fill(c, rr(-171, -24, 342, 52, 14), S);
    fill(c, rr(-171, -28, 342, 50, 14), f);
    text(c, s, 0, 3, 17, { w: 650, f: W });
  }));
}
/** A speech bubble that types itself out. tail: where its point is along the bottom, from the left. */
export function bubble(c: Ctx, x: number, y: number, w: number, s: string, t: number, from: number, tail: number) {
  const k = go(t, from, 0.45, 'back');
  if (t < from) return;
  c.font = "600 19px 'Geist Variable',Geist,system-ui,sans-serif";
  c.letterSpacing = '-0.228px';
  const lines: string[] = [];
  let l = '';
  for (const q of s.split(' ')) {
    if (l && c.measureText(`${l} ${q}`).width > w - 40) (lines.push(l), (l = q));
    else l = l ? `${l} ${q}` : q;
  }
  lines.push(l);
  const h = lines.length * 25 + 34;
  let left = Math.floor((t - from - 0.15) * 42);
  at(c, x + tail, y + h + 14, 0, Math.max(0.01, k), () => {
    c.translate(-tail, -h - 14);
    const p = new Path2D();
    p.roundRect(0, 0, w, h, 20);
    both(c, p, '#1E1E20', 2.5, '#3A3A3F');
    both(c, `M${tail - 13},${h - 1} L${tail + 4},${h + 15} L${tail + 13},${h - 1}`, '#1E1E20', 2.5, '#3A3A3F');
    c.fillStyle = '#1E1E20', c.fillRect(tail - 13, h - 5, 26, 5);
    lines.forEach((q, i) => {
      if (left > 0) text(c, q.slice(0, left), 20, 36 + i * 25, 19, { a: 'left', ls: -0.012 });
      left -= q.length + 1;
    });
  });
}
/** Talking: the mouth opens and shuts while the words arrive. */
const talk = (p: Pose, t: number, from: number, len: number): Pose => (t > from && t < from + len ? { ...p, mouth: Math.sin(t * 19) > 0 ? 'big' : 'grin' } : p);

// ---------- he leans in from the side ----------
const lean = (x: number, y: number): Pt[] => [[451 + x, 372 + y, 62], [520 + x * 0.7, 500 + y * 0.8, 68], [690 + x * 0.3, 610 + y * 0.4, 80], [900, 640, 90], [1130, 650, 90]];
const LEAN: Pose = { ...SIT, body: 'free', spine: SIT.spine, all: [0, 0, 0, 1, 1] };
const encourage: Scene = {
  name: 'You are still learning',
  len: 4,
  draw(c, t) {
    wash(c, BG);
    glow(c, 390, 470, 330, B, 0.28 * go(t, 0, 0.8));
    const keys: Key[] = [
      { t: 0, d: 0.01, to: { spine: lean(520, 60), head: [971, 452, 0.5, 1], eyes: 'open', mouth: 'grin' } },
      { t: 0.15, d: 0.6, e: 'back', to: { spine: lean(0, 0), head: [451, 392, -0.2, 1], look: [-9, -4] } },
      { t: 2.7, d: 0.35, to: { spine: lean(-26, 12), head: [425, 404, -0.3, 1], eyes: 'happy', mouth: 'smile', blush: 1 } },
      { t: 3.7, d: 0.4, to: { spine: lean(0, 0), head: [451, 392, -0.16, 1], eyes: 'open', mouth: 'grin', look: [-4, 0] } },
    ];
    at(c, 20, 306, 0, 0.42, () => pip(c, talk(alive(act(keys, t, LEAN), t), t, 0.8, 1.7)));
    bubble(c, 28, 190, 290, 'Getting one wrong is how it sticks. Keep going!', t, 0.65, 190);
    button(c, 'Continue', t, 1.3);
  },
};

// ---------- the giant pencil ----------
const mistakes: Scene = {
  name: 'Let’s fix some mistakes',
  len: 4.4,
  draw(c, t) {
    wash(c, BG);
    glow(c, 195, 560, 300, B, 0.26);
    const q = t < 0.7 ? 0 : (t - 0.7) % 4.2, carry = reach(700, 470, 22), wind = reach(760, 640, 22), high = reach(690, 330, 20);
    const base = act([{ t: 0, d: 0.55, e: 'back', to: { all: [0, 0, 0, 1, 1], tail: carry } }], t, { ...SIT, all: [0, 500, 0, 1, 1] });
    const p = act(
      [
        { t: 0, d: 0.01, to: { tail: carry, mouth: 'side', brows: 6, head: [451, 392, 0.06, 1], look: [-5, 0] } },
        { t: 1.1, d: 0.28, e: 'out', to: { tail: wind, all: [0, 0, 0, 1.06, 0.93], look: [8, 0] } },
        { t: 1.38, d: 0.2, e: 'out', to: { tail: high, all: [0, -20, 0, 0.95, 1.07], eyes: 'wide', mouth: 'big', look: [0, -12], head: [451, 392, -0.06, 1] } },
        { t: 2.35, d: 0.2, e: 'out', to: { tail: wind, all: [0, 0, 0, 1.07, 0.92], eyes: 'happy', mouth: 'laugh' } },
        { t: 2.6, d: 0.5, e: 'back', to: { tail: carry, all: [0, 0, 0, 1, 1] } },
        { t: 3.5, d: 0.3, to: { eyes: 'open', mouth: 'side', look: [-5, 0], head: [451, 392, 0.06, 1] } },
      ],
      q, base,
    );
    const u = clamp((q - 1.48) / 0.9), up = u > 0 && u < 1;
    put(c, 158, 690, 0.38, alive(p, t, 0.6), {
      tailFront: true,
      hold: (d, x, y) => !up && at(d, x - 40, y - 20, -0.62 + (q > 1.1 && q < 1.5 ? (q - 1.1) * 0.5 : 0), 1, () => pencil(d, 620, 100)),
      behind: (d) => up && at(d, mix(620, 680, u) - Math.sin(u * Math.PI) * 130, mix(310, 620, u) - 4 * u * (1 - u) * 520, -0.62 + ease.io(u) * Math.PI * 4, 1, () => pencil(d, 620, 100)),
    });
    bubble(c, 40, 96, 310, 'Let’s go back and fix the ones you missed.', t, 0.75, 118);
    button(c, 'Let’s go', t, 1.4);
  },
};

// ---------- lesson complete ----------
const STATS: [string, number, string, string, string][] = [['Points', 25, '', GO, 'Total'], ['Right first try', 92, '%', '#86EFAC', 'Great'], ['Time', 164, 't', SK, 'Quick']];
const complete: Scene = {
  name: 'Lesson complete',
  len: 4.8,
  draw(c, t) {
    wash(c, BG);
    const out = go(t, 1.65, 0.55, 'io');
    for (let i = 0; i < 6; i++) {
      const k = go(t, i * 0.05, 0.4) - go(t, 1.6 + i * 0.05, 0.4, 'in');
      at(c, 195, 422, -0.42, 1, () => {
        c.fillStyle = [B, TD, '#7C3AED', T, S, SK][i];
        c.fillRect(-760 + (i % 2 ? (1 - k) * 1520 : 0), -600 + i * 200, 1520 * k, 202);
      });
    }
    glow(c, 195, 400, 320, B, 0.3 * out);
    confetti(c, 195, 330, t - 0.35, 80, 560);
    const bounce = t > 2.3 ? Math.abs(Math.sin((t - 2.3) * 3.4)) : 0;
    const p = act(
      [
        { t: 0.12, d: 0.75, e: 'spring', to: { all: [0, 0, 0, 1, 1], eyes: 'happy', mouth: 'laugh' } },
        { t: 1.5, d: 0.18, e: 'out', to: { all: [0, 0, 0, 1.1, 0.88] } },
        { t: 1.68, d: 0.6, e: 'back', to: { all: [0, 0, 0, 1, 1], eyes: 'sparkle', mouth: 'smile', blush: 1, head: [451, 392, 0.09, 1] } },
      ],
      t, { ...SIT, all: [0, 900, -0.2, 0.7, 1.4], mouth: 'big' },
    );
    p.all = [p.all[0], p.all[1] - bounce * 34, p.all[2], p.all[3] + (1 - bounce) * 0.03 * out, p.all[4] - (1 - bounce) * 0.03 * out];
    put(c, 195, mix(800, 440, out), mix(0.82, 0.36, out), alive(p, t, 0.7));
    fade(c, go(t, 0.35, 0.2) * (1 - go(t, 1.55, 0.2)), () => at(c, 195, 96, -0.05, mix(1.5, 1, go(t, 0.35, 0.4, 'back')), () => {
      c.font = "800 42px 'Geist Variable',Geist,system-ui,sans-serif";
      c.letterSpacing = '-1.47px', c.textAlign = 'center', c.lineWidth = 12, c.lineJoin = 'round', c.strokeStyle = K;
      c.strokeText('Lesson complete!', 0, 0);
      text(c, 'Lesson complete!', 0, 0, 42, { w: 800, f: W });
    }));
    if (out > 0.9) for (let i = 0; i < 6; i++) spark(c, 195 + [-128, 130, -112, 118, -84, 92][i], 200 + [40, 20, 120, 130, -30, -40][i], 11 * Math.max(0, Math.sin(t * 2.6 + i * 1.7)), i % 2 ? GO : W, t * 0.4);
    fade(c, go(t, 2.1, 0.3), () => {
      text(c, 'Variables, done', 195, 512, 30, { w: 700 });
      text(c, 'You wrote real Python today.', 195, 542, 17, { w: 450, f: '#a3a3a3' });
    });
    STATS.forEach(([name, n, unit, f, tag], i) => {
      const a = 2.5 + i * 0.32, k = go(t, a, 0.45, 'back'), v = Math.round(n * go(t, a + 0.1, 0.7));
      if (t < a) return;
      at(c, 77 + i * 118, 640, 0, Math.max(0.01, k), () => {
        fill(c, rr(-54, -46, 108, 92, 16), f);
        fill(c, rr(-51, -20, 102, 63, 13), BG);
        text(c, tag, 0, -28, 13, { w: 700, f: K });
        text(c, unit === 't' ? `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}` : `${v}${unit}`, 0, 13, 25, { w: 750, f });
        text(c, name, 0, 32, 11.5, { w: 500, f: '#a3a3a3' });
      });
    });
    button(c, 'Continue', t, 3.7);
  },
};

// ---------- light your streak ----------
export const LIT = 3.2;
const ignite: Scene = {
  name: 'Light your streak',
  len: 7.6,
  holds: [[0, 1.9635, 2.3]],
  draw(c, t) {
    wash(c, '#0B0912');
    const u = t - LIT, lit = u > 0, form = go(u, 0.12, 0.8, 'spring'), aside = go(u, 1.5, 0.5, 'io'), fx = mix(195, 122, aside), fs = mix(2.3, 1.45, aside), fy = mix(480, 440, aside);
    if (!lit) {
      const pulse = 0.5 + 0.5 * Math.sin(t * 3.2), tug = clamp((t - 2.3) / 0.9);
      glow(c, 195, 440, 150 + pulse * 40 + tug * 90, '#F97316', 0.25 + pulse * 0.2 + tug * 0.35);
      at(c, 195, 480, 0, [2.3 * (1 + tug * 0.05), 2.3 * (1 - tug * 0.06)], () => {
        both(c, 'M0,-122 C46,-76 54,-42 36,-14 C24,8 -22,8 -34,-16 C-46,-42 -30,-62 -20,-78 C-14,-68 -10,-62 -8,-60 C2,-80 4,-100 0,-122 Z', '#2A2440', 5, '#3D3558');
        glow(c, 0, -22, 34 + pulse * 10, '#FBBF24', 0.9);
        oval(c, 0, -20, 7 + pulse * 2, 7 + pulse * 2, '#FDE68A');
      });
      const lift = (t * 1.0186) % 1;
      fade(c, Math.sin(lift * Math.PI), () => line(c, `M177,${660 - lift * 60} L195,${642 - lift * 60} L213,${660 - lift * 60}`, 5, GO));
      text(c, 'Swipe up to light your streak', 195, 710, 20, { w: 650 });
      return;
    }
    glow(c, fx, fy - 90, 330, '#F97316', 0.5 * form);
    flame(c, fx, fy, Math.max(0.01, fs * form), t, 0, 0.55);
    for (let i = 0; i < 46; i++) {
      const a = rnd(i) * 6.28, v = 160 + rnd(i + 9) * 420, k = clamp(u / (0.6 + rnd(i + 5) * 0.7));
      if (k < 1) spark(c, 195 + Math.cos(a) * v * ease.out(k), 400 + Math.sin(a) * v * ease.out(k) + k * k * 60, (1 - k) * (6 + rnd(i + 2) * 12), [GO, '#F97316', W, T][i % 4], a);
    }
    fade(c, 1 - go(u, 0.12, 0.55, 'io'), () => wash(c, '#FFF7E0'));
    const pop = LIT + 1.75;
    if (t > pop) {
      const p = act(
        [
          { t: 0, d: 0.7, e: 'spring', to: { all: [0, 0, 0, 1, 1], eyes: 'happy', mouth: 'big' } },
          { t: 0.8, d: 0.4, to: { eyes: 'open', mouth: 'grin', look: [6, 12], head: [451, 396, 0.08, 1], tail: reach(640, 640, 16) } },
          { t: 2.4, d: 0.35, to: { eyes: 'sparkle', mouth: 'smile', look: [0, 0], blush: 0.8, head: [451, 392, -0.05, 1] } },
        ],
        t - pop, { ...SIT, all: [0, 120, 0, 0.2, 0.2] },
      );
      const w = t - pop > 1.1 && t - pop < 2.3 ? Math.sin(t * 24) * 7 : 0;
      put(c, 268, 446, 0.27, alive(p, t, 0.6), {
        tailFront: true,
        front: (d) => t - pop > 0.8 && at(d, 470, 660, -0.06, 1.15 * go(t - pop, 0.8, 0.35, 'back'), () => notebook(d)),
        hold: (d, x, y) => t - pop > 0.8 && at(d, x - 16 + w, y - 10, 2.2, 0.42, () => pencil(d, 300, 60)),
      });
    }
    for (let i = 0; i < 9; i++) {
      const k = clamp((t - pop + 0.05) / 0.7), a = (i / 9) * 6.28;
      if (t > pop - 0.05 && k < 1) fade(c, 1 - k, () => oval(c, 268 + Math.cos(a) * (30 + k * 70), 400 + Math.sin(a) * (24 + k * 50), 26 * (1 - k * 0.4), 24 * (1 - k * 0.4), '#CFC6E8'));
    }
    const flip = go(u, 0.55, 0.45, 'back');
    fade(c, go(u, 0.35, 0.2), () => {
      at(c, 195, 530, 0, [1, Math.max(0.05, Math.abs(flip * 2 - 1))], () => text(c, flip > 0.5 ? '1' : '0', 0, 26, 84, { w: 800, f: GO }));
      text(c, 'day streak', 195, 588, 22, { w: 650, f: GO });
    });
    bubble(c, 36, 96, 318, 'A streak is born! A little Python every day keeps it lit.', t, pop + 0.55, 228);
    fade(c, go(u, 2.6, 0.3), () => {
      fill(c, rr(24, 622, 342, 92, 18), '#1A1626');
      'TWTFSSM'.split('').forEach((d, i) => {
        const x = 56 + i * 46.4, k = i === 0 ? go(u, 3, 0.5, 'spring') : 0;
        text(c, d, x, 650, 13, { w: 650, f: i ? '#7D7596' : GO });
        oval(c, x, 682, 15, 15, '#2E2842');
        if (k) at(c, x, 682, 0, Math.max(0.01, k), () => (oval(c, 0, 0, 15, 15, GO), line(c, 'M-6,0 L-1.5,5 L7,-5', 3.6, K)));
      });
    });
    button(c, 'I’m in', t, LIT + 3.5);
  },
};
export const SCENES: Record<string, Scene> = { encourage, mistakes, complete, ignite };
export { H, star };
