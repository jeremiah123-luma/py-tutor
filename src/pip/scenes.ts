// Pip's big moments, each one a short film on a phone-sized canvas (390 by 844). t is seconds since it opened.
import { act, alive, at, B, both, clamp, ease, fill, GO, go, H, K, line, mix, oval, pip, reach, S, SIT, SK, star, T, tap, TD, W, type Ctx, type Extras, type Key, type Pose, type Pt } from './rig';
import { confetti, flame, glow, keyAt, keyboard, rnd, rr, spark, text } from './props';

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
/** Each button colour's own darker edge. */
const EDGE: Record<string, string> = { [B]: S, '#16A34A': '#0F7A36', '#7C3AED': '#5521B0' };
export function button(c: Ctx, s: string, t: number, from: number, f = B) {
  const k = go(t, from, 0.4, 'back');
  fade(c, go(t, from, 0.2), () => at(c, 195, 780 + (1 - k) * 40, 0, 1, () => {
    fill(c, rr(-171, -24, 342, 52, 14), EDGE[f] ?? 'rgb(0 0 0 / .25)');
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

// ---------- fixing mistakes: Backspace, then type it right ----------
/** Where his keyboard lies, in his own drawing. */
export const KB = { x: 450, y: 886, s: 0.94 };
export const onKey = (k: [number, number], up = 0): Pt[] => {
  const [x, y] = keyAt(...k);
  return tap(KB.x + x * KB.s, KB.y + y * KB.s - 14 - up);
};
/** One press: down fast, up a little slower. Returns the tail and which key is down. */
export function typing(t: number, keys: [number, number][], from: number, each: number) {
  const i = Math.floor((t - from) / each), u = (t - from) / each - i;
  if (t < from || i >= keys.length) return null;
  const near = keys[i], next = keys[Math.min(keys.length - 1, i + 1)], down = u < 0.42, k = down ? 0 : ease.io((u - 0.42) / 0.58), lift = down ? 0 : Math.sin(k * Math.PI) * 46;
  const p = onKey(near), q = onKey(next);
  return { tail: p.map((v, n) => [mix(v[0], q[n][0], k), mix(v[1], q[n][1], k) - lift * (n / p.length) ** 2, v[2]] as Pt), key: down ? near : null, done: i + 1, last: i === keys.length - 1 && !down };
}
const BACK: [number, number] = [0, 6], WORDS: [number, number][] = [[1, 5], [0, 4], [1, 6], [0, 5], [1, 4], [0, 5], [1, 6], [1, 7]];
const WIPE = 2.7, WRITE = 4.35, FIXED = 6.15;
const mistakes: Scene = {
  name: 'Let’s fix some mistakes',
  len: 7.2,
  draw(c, t) {
    wash(c, BG);
    const good = go(t, FIXED, 0.4);
    glow(c, 195, 560, 300, good ? '#22C55E' : B, 0.24);
    // the line of code he's fixing
    const wiped = Math.min(8, Math.max(0, Math.floor((t - WIPE) / 0.17) + 1)), wrote = Math.min(8, Math.max(0, Math.floor((t - WRITE) / 0.2) + 1));
    const str = 'pritn("hi")'.slice(0, 11 - (t < WIPE ? 0 : wiped)) + (t < WRITE ? '' : 'nt("hi")'.slice(0, wrote));
    const card = go(t, 0.25, 0.5, 'back');
    fade(c, go(t, 0.25, 0.2), () => at(c, 195, 246, 0, [1, Math.max(0.05, card)], () => {
      both(c, rr(-150, -36, 300, 72, 16), '#18181B', 2.5, good ? '#22C55E' : t < WIPE ? '#7F1D1D' : '#303035');
      c.font = "600 24px 'Geist Mono Variable','Geist Mono',monospace", (c.textAlign = 'left'), (c.letterSpacing = '0px');
      let x = -124;
      const q = str.indexOf('('), parts: [string, string][] = q < 0 ? [[str, '#93C5FD']] : [[str.slice(0, q), '#93C5FD'], [str[q], '#e5e5e5'], [str.slice(q + 1).replace(')', ''), '#86EFAC'], [str.includes(')') ? ')' : '', '#e5e5e5']];
      for (const [s, f] of parts) (c.fillStyle = f), c.fillText(s, x, 8), (x += c.measureText(s).width);
      if (t < WIPE) for (let i = 0; i < 9; i++) line(c, `M${-124 + i * 8},${i % 2 ? 21 : 17} L${-116 + i * 8},${i % 2 ? 17 : 21}`, 2.5, '#F87171');
      else if (!good && Math.sin(t * 9) > -0.3) (c.fillStyle = '#C4B5FD'), c.fillRect(x + 2, -14, 3, 27);
      if (good) at(c, 122, 0, 0, go(t, FIXED, 0.5, 'spring') || 0.01, () => (oval(c, 0, 0, 14, 14, '#22C55E'), line(c, 'M-6,0 L-1.5,5 L7,-5', 3.6, W)));
    }));
    // his keyboard: spinning on the tip of his tail, then down in front of him
    const drop = 1.75, land = go(t, drop, 0.42, 'in'), spin = t < drop, held = reach(836, 372, 12);
    const press = typing(t, Array(8).fill(BACK), WIPE, 0.17) ?? typing(t, WORDS, WRITE, 0.2);
    let p = act(
      [
        { t: 0.05, d: 0.6, e: 'back', to: { all: [0, 0, 0, 1, 1] } },
        { t: 0.5, d: 0.2, to: { look: [12, -14], mouth: 'big' } },
        { t: drop, d: 0.25, to: { eyes: 'wide', look: [0, 8], mouth: 'o' } },
        { t: drop + 0.42, d: 0.12, e: 'out', to: { all: [0, 0, 0, 1.05, 0.94] } },
        { t: drop + 0.5, d: 0.42, e: 'io', to: { tail: onKey(BACK, 40), all: [0, 0, 0, 1, 1], eyes: 'open', mouth: 'side', brows: 5, look: [7, 12], head: [451, 400, 0.05, 1] } },
        { t: WRITE - 0.1, d: 0.25, to: { mouth: 'grin', look: [0, 13], head: [451, 400, -0.03, 1] } },
        { t: FIXED, d: 0.5, e: 'spring', to: { all: [0, -26, 0, 0.98, 1.04], eyes: 'happy', mouth: 'laugh', blush: 1, tail: held, look: [0, 0], head: [451, 392, 0, 1] } },
        { t: FIXED + 0.5, d: 0.35, to: { all: [0, 0, 0, 1, 1] } },
      ],
      t, { ...SIT, tail: held, all: [0, 620, 0, 1, 1] },
    );
    if (press) p = { ...p, tail: press.tail };
    const turn = t * 5.2, air = spin || land < 1;
    put(c, 176, 668, 0.37, alive(p, t, press ? 0.25 : 0.6), {
      tailFront: true,
      front: (d) => {
        if (!air) {
          const jolt = Math.exp(-(t - drop - 0.42) * 9) * Math.cos((t - drop) * 40) * 0.05;
          at(d, KB.x, KB.y, 0, [KB.s * (1 + jolt), KB.s * (1 - jolt)], () => keyboard(d, press?.key));
        }
      },
      hold: (d, x, y) => {
        // spinning flat like a basketball: it narrows and widens as it goes round
        if (air) at(d, mix(x, KB.x, land), mix(y - 66, KB.y, land) - Math.sin(land * Math.PI) * 60, spin ? Math.sin(t * 6) * 0.05 : 0, [mix(0.62, KB.s, land) * (spin ? Math.cos(turn) || 0.02 : 1), mix(0.62, KB.s, land)], () => keyboard(d));
      },
    });
    bubble(c, 40, 74, 310, 'Let’s fix the ones you missed.', t, 0.7, 118);
    button(c, 'Let’s go', t, 1.2);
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
  len: 9.2,
  holds: [[0, 1.9635, 2.3]],
  draw(c, t) {
    wash(c, '#0B0912');
    const u = t - LIT, lit = u > 0, form = go(u, 0.12, 0.8, 'spring'), aside = go(u, 1.5, 0.5, 'io'), fx = mix(195, 108, aside), fs = mix(2.3, 1.45, aside), fy = mix(480, 440, aside);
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
    // he has been behind the flame all along: he peeks out, ducks, then hops down beside it and gets typing
    const pop = LIT + 1.9, v = t - pop, HOP = 1.12, SAT = HOP + 0.46;
    const him = () => {
      let p = act(
        [
          { t: 0, d: 0.34, e: 'back', to: { all: [-520, 0, 0.36, 0.8, 0.86], look: [9, 2] } },
          { t: 0.55, d: 0.2, to: { mouth: 'grin', look: [0, 0] } },
          { t: HOP - 0.16, d: 0.16, e: 'out', to: { all: [-540, 0, 0.16, 0.92, 0.6], eyes: 'happy', mouth: 'big' } },
          { t: HOP, d: 0.26, e: 'out', to: { all: [-220, -300, 0.1, 0.94, 1.12] } },
          { t: HOP + 0.26, d: 0.2, e: 'in', to: { all: [0, 0, 0, 1.1, 0.88] } },
          { t: SAT, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } },
          { t: SAT + 0.4, d: 0.4, e: 'io', to: { eyes: 'open', mouth: 'grin', look: [0, 13], head: [451, 398, 0.04, 1], tail: onKey([1, 5], 30) } },
          { t: SAT + 2.45, d: 0.35, to: { eyes: 'sparkle', mouth: 'smile', look: [0, 0], blush: 0.8, head: [451, 392, -0.05, 1] } },
        ],
        v, { ...SIT, eyes: 'wide', mouth: 'o', all: [-635, 0, 0, 0.6, 0.3] },
      );
      const press = typing(v, [...WORDS, ...WORDS.slice(0, 3).reverse()], SAT + 0.8, 0.15);
      if (press) p = { ...p, tail: press.tail };
      put(c, 262, 446, 0.255, alive(p, t, press ? 0.25 : 0.6), {
        tailFront: v > SAT, shadow: v > HOP,
        front: (d) => v > SAT + 0.1 && at(d, KB.x, KB.y, 0, KB.s * go(v, SAT + 0.1, 0.4, 'back'), () => keyboard(d, press?.key)),
      });
    };
    if (v > 0 && v < HOP) him();
    flame(c, fx, fy, Math.max(0.01, fs * form), t, 0, 0.55);
    for (let i = 0; i < 46; i++) {
      const a = rnd(i) * 6.28, v = 160 + rnd(i + 9) * 420, k = clamp(u / (0.6 + rnd(i + 5) * 0.7));
      if (k < 1) spark(c, 195 + Math.cos(a) * v * ease.out(k), 400 + Math.sin(a) * v * ease.out(k) + k * k * 60, (1 - k) * (6 + rnd(i + 2) * 12), [GO, '#F97316', W, T][i % 4], a);
    }
    fade(c, 1 - go(u, 0.12, 0.55, 'io'), () => wash(c, '#FFF7E0'));
    if (v >= HOP) him();
    const flip = go(u, 0.55, 0.45, 'back');
    fade(c, go(u, 0.35, 0.2), () => {
      at(c, 195, 530, 0, [1, Math.max(0.05, Math.abs(flip * 2 - 1))], () => text(c, flip > 0.5 ? '1' : '0', 0, 26, 84, { w: 800, f: GO }));
      text(c, 'day streak', 195, 588, 22, { w: 650, f: GO });
    });
    bubble(c, 36, 96, 318, 'A streak is born! A little Python every day keeps it lit.', t, pop + SAT + 0.1, 228);
    fade(c, go(u, 3.9, 0.3), () => {
      fill(c, rr(24, 622, 342, 92, 18), '#1A1626');
      'TWTFSSM'.split('').forEach((d, i) => {
        const x = 56 + i * 46.4, k = i === 0 ? go(u, 4.3, 0.5, 'spring') : 0;
        text(c, d, x, 650, 13, { w: 650, f: i ? '#7D7596' : GO });
        oval(c, x, 682, 15, 15, '#2E2842');
        if (k) at(c, x, 682, 0, Math.max(0.01, k), () => (oval(c, 0, 0, 15, 15, GO), line(c, 'M-6,0 L-1.5,5 L7,-5', 3.6, K)));
      });
    });
    button(c, 'I’m in', t, LIT + 4.8);
  },
};
export const SCENES: Record<string, Scene> = { encourage, mistakes, complete, ignite };
export { H, star };
