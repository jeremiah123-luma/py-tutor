// The rest of Pip's big moments: goals, chests, the score, the daily quest, the week's pictures, the snow event, streaks.
import { act, alive, at, B, BE, bend, both, clamp, curve, ease, face, fill, friend, GO, go, H, K, line, MASK, mix, oval, pip, reach, S, SIT, SK, T, TD, W, type Ctx, type Extras, type Key, type Pose, type Pt } from './rig';
import { antlers, beanie, bow, chest, coin, cloud, cloudFront, confetti, crown, drink, flame, FLAMES, glow, goggles, gradcap, heart, lights, mic, nightcap, propeller, rnd, rr, scarf, shades, snow, spark, text, tile } from './props';
import { path } from './path';
import { BG, bubble, button, fade, put, SCENES, VH, VW, wash, type Scene } from './scenes';

const mute = '#a3a3a3', card = '#1C1C1F', edge = '#303035';
const panel = (c: Ctx, x: number, y: number, w: number, h: number, f = card, e = edge) => both(c, rr(x, y, w, h, 18), f, 2, e);
const tick = (c: Ctx, x: number, y: number, r: number, k: number, f = GO) => k > 0 && at(c, x, y, 0, Math.max(0.01, k), () => (oval(c, 0, 0, r, r, f), line(c, `M${-r * 0.4},0 L${-r * 0.1},${r * 0.32} L${r * 0.46},${-r * 0.34}`, r * 0.24, K)));
const sky = (c: Ctx, a: string, b: string) => {
  const g = c.createLinearGradient(0, 0, 0, VH);
  g.addColorStop(0, a), g.addColorStop(1, b);
  wash(c, g);
};
/** Rays of light turning slowly behind something. */
const rays = (c: Ctx, x: number, y: number, t: number, f: string, a: number) =>
  fade(c, a, () => at(c, x, y, t / 3, 1, () => {
    for (let i = 0; i < 12; i++) at(c, 0, 0, (i / 12) * Math.PI * 2, 1, () => fill(c, 'M0,0 L-70,-760 L70,-760 Z', f));
  }));

// ---------- pick a goal ----------
const GOALS: [number, string][] = [[3, 'A good start'], [7, 'A whole week'], [14, 'Two weeks strong'], [30, 'A real habit']];
const goal: Scene = {
  name: 'Pick a streak goal',
  len: 6,
  draw(c, t) {
    wash(c, BG);
    const pos = go(t, 1.3, 0.5, 'back') + go(t, 2.5, 0.5, 'back'), picked = t > 3.6, i = Math.round(clamp(pos, 0, 3)), cheer = go(t, 3.6, 0.3, 'back');
    glow(c, 195, 380, 300, FLAMES[i][1], 0.32);
    text(c, 'How long can you keep it lit?', 195, 84, 25, { w: 700 });
    if (picked) confetti(c, 195, 330, t - 3.6, 60, 420);
    GOALS.forEach(([n], k) => {
      const d = k - pos, s = mix(1.6, 0.8, clamp(Math.abs(d)));
      fade(c, 1 - clamp(Math.abs(d) - 0.2) * 0.6, () => {
        flame(c, 195 + d * 150, 340, s * (1 + (d === 0 || Math.abs(d) < 0.1 ? cheer * 0.12 * Math.max(0, Math.cos((t - 3.6) * 6)) : 0)), t + k, k, 0.5, String(n));
      });
    });
    text(c, `${GOALS[i][0]} days`, 195, 420, 34, { w: 750 });
    text(c, GOALS[i][1], 195, 450, 18, { w: 500, f: mute });
    GOALS.forEach((_, k) => oval(c, 171 + k * 16, 478, k === i ? 5 : 3.5, k === i ? 5 : 3.5, k === i ? FLAMES[i][0] : '#4a4a50'));
    // his tail does the swiping: up and across for each new flame
    const rest = reach(860, 470, 16), up = reach(900, 330, 16), across = reach(790, 330, 16);
    const flick = (q: number): Key[] => [
      { t: q - 0.35, d: 0.3, to: { tail: up, look: [10, -13], head: [451, 392, 0.05, 1] } },
      { t: q, d: 0.22, e: 'out', to: { tail: across, look: [-8, -13], head: [451, 392, -0.06, 1], mouth: 'big' } },
      { t: q + 0.4, d: 0.4, to: { tail: rest, look: [0, -13], head: [451, 392, 0, 1], mouth: 'grin' } },
    ];
    const p = act([{ t: 0, d: 0.5, to: { look: [0, -13], tail: rest } }, ...flick(1.3), ...flick(2.5), { t: 3.6, d: 0.3, e: 'out', to: { eyes: 'happy', mouth: 'laugh', all: [0, -52, 0, 0.96, 1.06], blush: 1, tail: up } }, { t: 3.9, d: 0.25, e: 'in', to: { all: [0, 0, 0, 1.05, 0.94] } }, { t: 4.15, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }], t);
    put(c, 188, 728, 0.265, alive(p, t));
    button(c, picked ? 'See you tomorrow' : `Go for ${GOALS[i][0]} days`, t, 0.4, picked ? '#16A34A' : B);
  },
};

// ---------- the chest you tap ----------
const RANK = ['Nice', 'Rare', 'Epic', 'Legendary'], SKIES: [string, string][] = [['#232329', '#111111'], ['#1E3A8A', '#0B1530'], ['#5B21B6', '#1A0B38'], ['#9D174D', '#38091F']], REWARD = [10, 15, 20, 25];
const TAPS = [2.2, 5.2, 8.2], OPEN = 11.8, RING = 1.5708;
const chestScene: Scene = {
  name: 'Tap the chest',
  len: 15.2,
  holds: [[0.6, 0.6 + RING, TAPS[0]], ...TAPS.map((q, i): [number, number, number] => [q + 1, q + 1 + RING, TAPS[i + 1] ?? OPEN - 0.7])],
  draw(c, t) {
    const lv = TAPS.filter((q) => t > q + 0.28).length, last = [0, ...TAPS].filter((q) => t > q).pop()!, u = t - last, hit = last > 0 && u < 0.28;
    sky(c, ...SKIES[lv]);
    if (lv) {
      const w = go(t, TAPS[lv - 1] + 0.28, 0.45);
      if (w < 1) (sky(c, ...SKIES[lv - 1]), c.save(), c.beginPath(), c.arc(195, 440, w * 620, 0, 7), c.clip(), sky(c, ...SKIES[lv]), c.restore());
    }
    rays(c, 195, 430, t, W, 0.025 + lv * 0.022);
    // everything but the background sits a little lower, in the middle of the screen
    c.save(), c.translate(0, 34);
    const o = go(t, OPEN, 0.5, 'back'), pop = hit ? 0 : go(t, last + 0.28, 0.6, 'spring'), idle = Math.sin(t * 4) * 0.018;
    glow(c, 195, 420, 260, [W, SK, H, GO][lv], 0.16 + lv * 0.06 + o * 0.3);
    const sq = hit ? ease.out(u / 0.28) * 0.2 : last ? (1 - pop) * -0.22 : 0, shake = t > OPEN - 0.7 && t < OPEN ? Math.sin(t * 60) * 5 : 0;
    oval(c, 195, 504, 150, 14, 'rgb(0 0 0 / .3)');
    at(c, 195 + shake, 502, 0, [1 + sq + idle, 1 - sq - idle], () => chest(c, lv, o, 380));
    if (t > OPEN) {
      for (let i = 0; i < 22; i++) {
        const q = t - OPEN - rnd(i) * 0.35, a = -Math.PI / 2 + (rnd(i + 3) - 0.5) * 1.5, v = 420 + rnd(i + 8) * 330;
        if (q > 0 && 370 + Math.sin(a) * v * q + 620 * q * q < 730) coin(c, 195 + Math.cos(a) * v * q * 0.7, 370 + Math.sin(a) * v * q + 620 * q * q, (13 + rnd(i) * 8) * clamp((2 - q) * 3), q * 9 + i);
      }
      fade(c, 0.85 - go(t, OPEN, 0.5), () => at(c, 0, -34, 0, 1, () => wash(c, W)));
    }
    for (let i = 0; i < 10; i++) {
      const k = last ? clamp((u - 0.28) / 0.6) : 1, a = (i / 10) * 6.28 + last;
      if (k > 0 && k < 1) spark(c, 195 + Math.cos(a) * (90 + k * 130), 430 + Math.sin(a) * (80 + k * 120), 16 * (1 - k), i % 2 ? W : GO, a);
    }
    const n = Math.round(REWARD[lv] * go(t, OPEN + 0.35, 0.9));
    if (o > 0.3) at(c, 195, 104, 0, go(t, OPEN + 0.25, 0.5, 'back') || 0.01, () => (text(c, `+${n}`, 0, 0, 78, { w: 800, f: GO }), text(c, 'points', 0, 34, 22, { w: 600 })));
    else {
      at(c, 195, 190, 0, last ? mix(1.4, 1, go(t, last + 0.28, 0.35)) : 1, () => text(c, RANK[lv], 0, 0, 44, { w: 800 }));
      text(c, lv < 3 ? 'Tap to make it better' : 'Tap to open it', 195, 226, 18, { w: 500, f: 'rgb(255 255 255 / .75)' });
      TAPS.forEach((_, i) => oval(c, 171 + i * 24, 596, 7, 7, i < TAPS.length - lv ? W : 'rgb(255 255 255 / .25)'));
    }
    if (hit) (c.beginPath(), c.arc(195, 430, 20 + u * 260, 0, 7), (c.lineWidth = 5), (c.strokeStyle = `rgb(255 255 255 / ${0.7 - u * 2.4})`), c.stroke());
    c.restore();
    // he only turns up when it opens: his head pops up from the bottom, then ducks away
    const up = t - OPEN - 0.3;
    if (up > 0 && up < 2.4) {
      const p = act([{ t: 0, d: 0.45, e: 'back', to: { all: [0, 0, 0, 1, 1] } }, { t: 0.45, d: 0.15, to: { mouth: 'laugh', blush: 1 } }, { t: 1.65, d: 0.16, e: 'out', to: { all: [0, -26, 0, 0.98, 1.04] } }, { t: 1.81, d: 0.32, e: 'in', to: { all: [0, 640, 0, 1, 1] } }], up, { ...SIT, eyes: 'star', mouth: 'o', all: [0, 640, 0, 0.9, 1.14] });
      put(c, 195, 990, 0.42, alive(p, t, 0.5), { shadow: false });
    }
    if (t > OPEN) button(c, 'Take them', t, OPEN + 2.5, 'rgb(255 255 255 / .2)');
  },
};

// ---------- up through the clouds ----------
const score: Scene = {
  name: 'Your Python score',
  len: 7,
  draw(c, t) {
    sky(c, '#3B1F86', '#F472B6');
    const rush = 1 - go(t, 2.1, 0.8, 'io');
    for (let i = 0; i < 9; i++) {
      const sp = 260 + rnd(i) * 420, y = ((rnd(i + 5) * 1100 + t * (sp * rush + 14)) % 1100) - 120;
      // once he has landed, no clouds behind the words
      const clear = 1 - go(t, 2.5, 0.4) * clamp((y - 400) / 90) * clamp((900 - y) / 60);
      fade(c, (0.2 + rnd(i) * 0.35) * (0.35 + 0.65 * rush) * clear, () => cloud(c, rnd(i + 11) * 440 - 20, y, 0.4 + rnd(i + 2) * 0.5, { light: '#F3EBFF', dark: '#C9B5F2' }));
    }
    if (t < 2.4) for (let i = 0; i < 12; i++) coin(c, 30 + rnd(i) * 330, 900 - ((t * (420 + rnd(i + 4) * 380) + rnd(i + 1) * 700) % 1000), 10 + rnd(i) * 9, t * 8 + i);
    const keys: Key[] = [
      { t: 0.2, d: 0.9, e: 'out', to: { all: [0, 0, 0.08, 0.92, 1.12], eyes: 'squeeze', mouth: 'grin' } },
      { t: 1.35, d: 0.6, e: 'in', to: { all: [0, -300, -0.1, 3.4, 3.8], eyes: 'happy', mouth: 'laugh' } },
      { t: 2.1, d: 0.01, to: { all: [0, -1700, 0, 0.8, 1.1] } },
      { t: 2.35, d: 0.9, e: 'back', to: { all: [0, 0, 0, 1, 1], eyes: 'sparkle', mouth: 'smile', blush: 1, tail: reach(780, 420, 16) } },
    ];
    const p = act(keys, t, { ...SIT, all: [0, 1500, 0, 0.85, 1.25] });
    if (t > 2.4) p.all = [0, p.all[1] + Math.sin(t * 2) * 22, Math.sin(t * 1.4) * 0.03, p.all[3], p.all[4]];
    if (t > 2.6) p.tail = reach(780 + Math.sin(t * 7) * 50, 420, 16).length ? act([{ t: 0, d: 0.01, to: { tail: reach(780 + Math.sin(t * 7) * 50, 420, 16) } }], 1).tail : p.tail;
    const land = p.all[1] * 0.33, cs = Math.max(0.01, 0.86 * go(t, 2.4, 0.5, 'back'));
    if (t > 2.4) cloud(c, 195, 452 + land * 0.6, cs, { ink: true });
    put(c, 195, 440, 0.33, alive(p, t, 0.4), { shadow: false, hat: propeller(t) });
    if (t > 2.4) cloudFront(c, 195, 440 + land * 0.6, cs);
    if (t > 2.9) {
      confetti(c, 195, 300, t - 3.8, 50, 360);
      const v = Math.round(12 * go(t, 3.1, 0.8));
      at(c, 195, 0, 0, 1, () => {
        text(c, 'Your Python score', 0, 592, 22, { w: 650 });
        at(c, 0, 676, 0, go(t, 3, 0.6, 'back') || 0.01, () => text(c, String(v), 0, 0, 92, { w: 800 }));
        text(c, 'It goes up as you finish lessons.', 0, 712, 17, { w: 500, f: 'rgb(255 255 255 / .9)' });
      });
    }
    fade(c, 1 - Math.abs(clamp((t - 1.95) / 0.3) * 2 - 1), () => wash(c, W));
    button(c, 'Continue', t, 4.4, '#7C3AED');
  },
};
const STEPS: [number, string, string][] = [[10, 'First steps', 'Variables, strings, lists'], [35, 'Decisions', 'if, for and while'], [60, 'Builder', 'Functions and files'], [85, 'Problem solver', 'Dictionaries and classes'], [100, 'Pythonista', 'The whole course']];
const ladder: Scene = {
  name: 'What the score means',
  len: 3.4,
  draw(c, t) {
    wash(c, BG);
    text(c, 'Your score grows with you', 195, 104, 26, { w: 700 });
    const top = 640, gap = 112, at0 = (i: number) => top - i * gap;
    line(c, `M58,${at0(0)} V${at0(4)}`, 10, '#2B2B2E');
    line(c, `M58,${at0(0)} V${at0(0) - gap * 0.08 * go(t, 0.9, 0.7)}`, 10, B);
    STEPS.forEach(([n, a, b], i) => {
      const k = go(t, 0.15 + i * 0.13, 0.45, 'back');
      fade(c, k, () => at(c, (1 - k) * 60, at0(i), 0, 1, () => {
        oval(c, 58, 0, 27, 27, i ? '#2B2B2E' : B, 0, 4, BG);
        text(c, String(n), 58, 6, 17, { w: 750, f: i ? mute : W });
        text(c, a, 104, -2, 19, { a: 'left', w: 650, f: i ? '#d4d4d4' : W });
        text(c, b, 104, 20, 15, { a: 'left', w: 450, f: mute });
      }));
    });
    const p = act([{ t: 0.7, d: 0.6, e: 'back', to: { all: [0, 0, 0, 1, 1] } }], t, { ...SIT, all: [700, 0, 0, 1, 1], look: [-8, -12], mouth: 'grin' });
    put(c, 322, 700, 0.17, alive(p, t));
    button(c, 'Got it', t, 1.4);
  },
};

// ---------- the daily quest ----------
const quest: Scene = {
  name: 'Daily quest done',
  len: 4.6,
  draw(c, t) {
    wash(c, BG);
    const k = go(t, 0.8, 0.8, 'io'), done = go(t, 1.65, 0.5, 'spring');
    glow(c, 195, 330, 300, GO, 0.3 * done);
    const p = act([{ t: 0, d: 0.5, to: { look: [0, 14] } }, { t: 1.6, d: 0.2, e: 'out', to: { all: [0, 0, 0, 1.1, 0.86] } }, { t: 1.8, d: 0.28, e: 'out', to: { all: [0, -110, 0, 0.95, 1.07], eyes: 'star', mouth: 'laugh', blush: 1 } }, { t: 2.08, d: 0.24, e: 'in', to: { all: [0, 0, 0, 1.06, 0.93] } }, { t: 2.32, d: 0.45, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }], t);
    confetti(c, 195, 300, t - 1.7, 60, 420);
    put(c, 195, 396, 0.3, alive(p, t));
    text(c, done > 0.3 ? 'Quest complete!' : 'Daily quest', 195, 462, 30, { w: 750 });
    panel(c, 24, 500, 342, 128, done > 0.3 ? '#2A2110' : card, done > 0.3 ? GO : edge);
    text(c, 'Get 5 in a row right', 46, 540, 18, { a: 'left', w: 600 });
    fill(c, rr(46, 562, 212, 22, 11), '#38383D');
    fill(c, rr(46, 562, Math.max(22, 212 * mix(0.8, 1, k)), 22, 11), GO);
    fill(c, rr(54, 566, Math.max(8, 212 * mix(0.8, 1, k) - 18), 5, 3), 'rgb(255 255 255 / .45)');
    text(c, k >= 1 ? '5 / 5' : '4 / 5', 152, 608, 14, { w: 600, f: mute });
    const wig = t > 2.1 ? Math.sin(t * 22) * 0.09 * Math.max(0, Math.sin(t * 2.6)) : 0;
    at(c, 318, 602, wig, 1 + 0.06 * done, () => chest(c, 3, 0, 96));
    button(c, 'Open the chest', t, 2.1);
  },
};

// ---------- a different picture for each day of the week ----------
type Pic = { f: [string, string]; name: string; draw: (c: Ctx, t: number) => void };
const P = (o: Partial<Pose>): Pose => ({ ...SIT, ...o });
const small = (c: Ctx, p: Pose, e?: Extras, x = 0, y = 78, s = 0.165) => put(c, x, y, s, p, e);
const ground = (c: Ctx, f: string, y = 66) => fill(c, `M-110,${y} C-60,${y - 12} 40,${y - 10} 110,${y + 2} V110 H-110 Z`, f);
/** Riding: low along the board, head up at the front, tail out behind for balance. */
const RIDE: Pt[] = curve([[600, 392, 60], [606, 500, 63], [560, 640, 68], [440, 752, 74], [270, 780, 66], [120, 700, 46], [66, 560, 26], [110, 470, 10]]);
export const DAYS: Pic[] = [
  {
    // he's curled round it, keeping it safe
    name: 'Handle with care', f: ['#5B21B6', '#A78BFA'], draw: (c, t) => {
      glow(c, 0, 20, 110, GO, 0.55 + Math.sin(t * 3) * 0.08);
      ground(c, '#7C5CE0');
      small(c, alive(P({ eyes: 'sparkle', mouth: 'grin', look: [0, 13], blush: 1, head: [451, 402, 0.1, 1], }), t, 0.5), { front: (d) => { d.save(), d.clip(new Path2D(MASK)), glow(d, 452, 560, 190, GO, 0.5), flame(d, 452, 660, 1.95, t, 0, 0.75), d.restore(), line(d, 'M316,612 C345,640 400,650 450,650 C510,650 560,642 590,616', 7); } }, -8, 82, 0.185);
    },
  },
  {
    name: 'Campfire', f: ['#0F2E4D', '#1F7A6B'], draw: (c, t) => {
      for (let i = 0; i < 12; i++) oval(c, rnd(i) * 200 - 100, rnd(i + 3) * 90 - 96, 1.4, 1.4, W);
      for (const [x, h] of [[-84, 74], [-60, 54], [92, 66]]) for (const k of [0, 1, 2]) fill(c, `M${x},${44 - h + k * 14} L${x - 14 - k * 5},${70 - h + k * 18} H${x + 14 + k * 5} Z`, '#0E4A4A');
      ground(c, '#175F55', 58);
      glow(c, -50, 50, 84, '#F97316', 0.6);
      for (const r of [0.3, -0.3]) at(c, -52, 80, r, 1, () => both(c, rr(-28, -5, 56, 11, 5), '#8A5A2B', 2));
      flame(c, -52, 76, 0.5, t, 0, 0.6);
      const toast = 0.5 + 0.5 * Math.sin(t * 0.9);
      at(c, 42, 0, 0, [-1, 1], () => small(c, alive(P({ eyes: 'happy', mouth: 'smile', blush: 1, tail: bend([640, 810], [860, 830], [880, 720], [820, 600], 52, 16) }), t, 0.4), {
        hold: (d, x, y) => {
          line(d, `M${x - 34},${y + 34} L${x + 214},${y - 138}`, 17), line(d, `M${x - 34},${y + 34} L${x + 214},${y - 138}`, 7, '#C98B4B');
          at(d, x + 176, y - 112, 0.96, 1, () => (both(d, rr(-34, -42, 68, 84, 24), '#FFF9F2', 10), fill(d, rr(-28, 2, 56, 34, 16), `rgb(193 122 60 / ${0.25 + toast * 0.6})`)));
        },
      }, 0, 82, 0.165));
    },
  },
  {
    name: 'Downhill', f: ['#BE185D', '#FDA4AF'], draw: (c, t) => {
      const run = (t * 170) % 60;
      at(c, 9, 3, 0.1, 0.92, () => {
        fill(c, rr(-190, 80, 380, 120, 0), '#9D174D');
        for (let i = -3; i < 4; i++) fill(c, rr(i * 60 - run, 88, 30, 4, 2), '#F9A8D4');
        for (const [y, w, k] of [[-44, 40, 1], [-14, 58, 1.5], [18, 34, 1.2]]) line(c, `M${-46 - ((t * 60 * k) % 50)},${y} h${-w}`, 3.5, 'rgb(255 255 255 / .55)');
        const bob = Math.abs(Math.sin(t * 9)) * -1.6;
        at(c, -70, 66 + bob, -1.5, 0.38, () => flame(c, 0, 0, 1, t * 1.6, 0, 1.1));
        at(c, 0, bob, 0, 1, () => {
          both(c, 'M-76,60 C-66,68 -60,69 -52,69 H52 C60,69 66,66 76,56 L80,61 C70,75 62,78 52,78 H-52 C-62,78 -70,76 -80,66 Z', GO, 2.4);
          for (const x of [-44, 44]) (both(c, rr(x - 9, 76, 18, 6, 2), '#A1A1AA', 2), oval(c, x - 0, 85, 8, 8, W, 0, 2.6), at(c, x, 85, t * 14, 1, () => (oval(c, 0, 0, 3, 3, TD), line(c, 'M0,-6 V-4', 2, H))));
          const p = alive({ ...P({ eyes: 'wide', mouth: 'laugh', head: [600, 404, 0.12, 1] }), body: 'free', spine: RIDE }, t, 0.4);
          at(c, -66, -68, 0, 0.165, () => pip(c, p, { neck: scarf(604, 428, SK, -86 + Math.sin(t * 10) * 9), shadow: false, side: true }));
        });
      });
    },
  },
  {
    name: 'Pool day', f: ['#38BDF8', '#BAE6FD'], draw: (c, t) => {
      glow(c, -58, -60, 60, '#FEF9C3', 0.9), oval(c, -58, -60, 19, 19, '#FDE047');
      fill(c, 'M-110,30 H110 V110 H-110 Z', '#0EA5E9');
      const bob = Math.sin(t * 1.8) * 2.4, ring = (from: number, to: number) => {
        for (const [w, f] of [[104, K], [82, T]] as const) (c.beginPath(), c.ellipse(452, 800, 300, 96, 0, from, to), (c.lineCap = 'butt'), (c.lineWidth = w), (c.strokeStyle = f), c.stroke());
        for (let i = 0; i < 10; i++) if ((i / 10) * 6.28 + 0.2 > from && (i / 10) * 6.28 + 0.44 < to) (c.beginPath(), c.ellipse(452, 800, 300, 96, 0, (i / 10) * 6.28 + 0.2, (i / 10) * 6.28 + 0.44), (c.lineWidth = 82), (c.strokeStyle = '#FFF1F7'), c.stroke());
      };
      at(c, 0, bob, Math.sin(t * 1.3) * 0.035, 1, () => at(c, -78, -84, 0, 0.17, () => {
        ring(Math.PI, 6.283);
        pip(c, alive(P({ mouth: 'side', head: [451, 392, 0.07, 1], tail: bend([640, 800], [880, 790], [890, 640], [800, 560], 50, 18) }), t, 0.6), { hat: shades, shadow: false, hold: (d, x, y) => at(d, x + 4, y - 16, 0.08, 1.15, () => drink(d)) });
        ring(0, Math.PI);
      }));
      for (const [y, f, k] of [[66, '#0284C7', 1], [82, '#0369A1', -1.3]] as const) {
        const q = new Path2D();
        q.moveTo(-110, 110);
        for (let x = -110; x <= 110; x += 4) q.lineTo(x, y + bob * 0.5 + Math.sin(x * 0.075 + t * 1.7 * k) * 4);
        q.lineTo(110, 110), fill(c, q, f);
      }
    },
  },
  {
    name: 'Sleepover', f: ['#1E1B4B', '#4338CA'], draw: (c, t) => {
      for (let i = 0; i < 11; i++) oval(c, rnd(i + 1) * 200 - 100, rnd(i + 5) * 74 - 96, 1.5, 1.5, '#C7D2FE');
      const br = Math.sin(t * 1.5) * 1.6;
      both(c, rr(-90, -30, 180, 116, 18), '#8A5A2B', 2.4);
      both(c, rr(-80, -4, 78, 46, 17), '#F5F0FF', 2.2), both(c, rr(4, -4, 72, 46, 17), '#F5F0FF', 2.2);
      flame(c, 40, 42, 0.5, t * 0.5, 0, 0.8);
      for (const x of [31, 45]) line(c, `M${x},20 q4,4 8,0`, 2.2);
      at(c, -39, 36, -0.16, 0.185, () => (c.translate(-451, -392), face(c, { eyes: 'shut', mouth: 'sleep', look: [0, 0], lid: 0, blush: 1 }, nightcap)));
      both(c, `M-86,48 C-70,${32 - br} -14,${32 - br} 0,42 C14,34 66,34 86,46 V100 H-86 Z`, '#7C3AED', 2.6);
      fill(c, `M-84,48 C-70,${33 - br} -14,${33 - br} 0,43 C14,35 66,35 84,47 V60 C66,48 14,48 0,56 C-14,46 -70,46 -84,60 Z`, '#C4B5FD');
      for (const [x, y] of [[-56, 76], [-18, 84], [22, 74], [60, 82]]) fill2(c, x, y);
      for (let i = 0; i < 2; i++) {
        const k = (t * 0.3 + i / 2) % 1;
        fade(c, Math.sin(k * Math.PI), () => at(c, -4 + k * 14, -34 - k * 40, 0.12, 0.13 + k * 0.1, () => line(c, 'M-26,-28 H26 L-26,28 H26', 13, '#E0E7FF')));
      }
    },
  },
  {
    name: 'On the mic', f: ['#701A75', '#E879F9'], draw: (c, t) => {
      for (const [x, r] of [[-74, 0.42], [74, -0.42]]) at(c, x, -106, r + Math.sin(t * 1.6 + x) * 0.1, 1, () => fill(c, 'M-7,0 L-46,230 H46 L7,0 Z', 'rgb(255 255 255 / .17)'));
      oval(c, 0, 80, 84, 17, '#4A044E'), oval(c, 0, 76, 84, 17, '#A21CAF');
      small(c, alive(P({ eyes: 'shut', mouth: 'laugh', blush: 1, head: [448, 392, -0.1 + Math.sin(t * 5) * 0.06, 1], tail: bend([640, 806], [990, 830], [950, 500], [640, 452], 52, 18) }), t, 0.4), { tailFront: true, hold: (d, x, y) => at(d, x - 22, y - 18, -0.75, 1.15, () => mic(d)) }, -10, 80, 0.165);
      for (const [x, y, i] of [[-70, -34, 0], [62, -58, 1], [-52, -72, 2]]) at(c, x, y + Math.sin(t * 3 + i) * 5, Math.sin(t * 2 + i) * 0.2, 0.9, () => (line(c, 'M0,10 V-12 L14,-16 V6', 3.4, W), oval(c, -4, 10, 5, 4, W, -0.3), oval(c, 10, 6, 5, 4, W, -0.3)));
      for (const [x, h] of [[-78, 0], [-48, 2], [52, 1], [82, 3]]) flame(c, x, 104, 0.3 + Math.max(0, Math.sin(t * 5 + x)) * 0.03, t + x, h, 0.8);
    },
  },
  {
    name: 'A whole week', f: ['#B45309', '#FDE68A'], draw: (c, t) => {
      rays(c, 0, -6, t, W, 0.16);
      both(c, rr(-50, 44, 100, 70, 8), '#7C3AED', 2.6), fill(c, rr(-48.5, 46, 97, 9, 4), '#A78BFA');
      text(c, '7', 0, 92, 36, { w: 800, f: GO });
      small(c, alive(P({ eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(850, 470, 20) }), t, 0.6), { hat: crown, tailFront: true, hold: (d, x, y) => { both(d, `M${x - 20},${y - 44} H${x + 24} L${x + 12},${y + 66} H${x - 8} Z`, GO, 10); flame(d, x + 2, y - 44, 1.6, t, 0, 1); } }, -6, 47, 0.145);
      for (let i = 0; i < 14; i++) at(c, rnd(i) * 200 - 100, ((rnd(i + 2) * 200 + t * (16 + rnd(i) * 18)) % 200) - 100, t * 2 + i, 1, () => fill(c, rr(-3, -2, 6, 4, 1), [T, SK, W, '#8B5CF6'][i % 4]));
    },
  },
];
const fill2 = (c: Ctx, x: number, y: number) => at(c, x, y, 0, 0.5, () => line(c, 'M-7,-7 L0,0 L-7,7 M3,8 H12', 5, '#A78BFA'));
export function day(c: Ctx, i: number, t: number, size: number) {
  const { f, draw } = DAYS[i];
  c.save(), c.beginPath(), c.roundRect(-size / 2, -size / 2, size, size, size * 0.18), c.clip();
  const g = c.createLinearGradient(0, -size / 2, 0, size / 2);
  g.addColorStop(0, f[0]), g.addColorStop(1, f[1]);
  (c.fillStyle = g), c.fillRect(-size / 2, -size / 2, size, size), c.scale(size / 200, size / 200);
  oval(c, 0, 112, 150, 40, 'rgb(0 0 0 / .13)');
  draw(c, t), c.restore();
}
const week: Scene = {
  name: 'A new picture every day',
  len: 5,
  draw(c, t) {
    wash(c, BG);
    const flip = go(t, 0.7, 0.7, 'back'), i = 2, s = Math.cos(flip * Math.PI);
    glow(c, 195, 280, 260, DAYS[i].f[1], 0.35 * flip);
    at(c, 195, 280, Math.sin(t * 1.2) * 0.012, [Math.max(0.03, Math.abs(s)), 1], () => (flip > 0.5 ? day(c, i, t, 248) : (both(c, rr(-124, -124, 248, 248, 44), S, 6, B), text(c, '?', 0, 34, 100, { w: 800, f: H }))));
    fade(c, go(t, 1.2, 0.3), () => (text(c, 'Day 3', 195, 452, 17, { w: 600, f: GO }), text(c, DAYS[i].name, 195, 486, 30, { w: 750 })));
    for (let k = 0; k < 7; k++) {
      const x = 57 + (k % 4) * 92 + (k > 3 ? 46 : 0), y = 562 + Math.floor(k / 4) * 92, a = go(t, 1.5 + k * 0.07, 0.4, 'back');
      if (a > 0) at(c, x, y, 0, a, () => (k <= i ? day(c, k, t, 78) : (both(c, rr(-39, -39, 78, 78, 15), card, 2, edge), text(c, String(k + 1), 0, 9, 24, { w: 700, f: '#6b6b72' }))));
    }
    button(c, 'Continue', t, 2.3);
  },
};

// ---------- the snow event ----------
export const COSTUMES: [string, Pose, Extras][] = [
  ['Bows', P({ eyes: 'happy', mouth: 'smile', blush: 1 }), { hat: bow }],
  ['Snowboarder', P({ mouth: 'big' }), { hat: goggles, neck: scarf(452, 416, SK) }],
  ['Cozy', P({ mouth: 'grin', blush: 0.8 }), { hat: beanie(), neck: scarf(452, 416) }],
  ['Reindeer', P({ eyes: 'wide', mouth: 'grin' }), { hat: antlers }],
  ['Graduate', P({ mouth: 'side' }), { hat: gradcap }],
  ['All lit up', P({ eyes: 'sparkle', mouth: 'smile' }), {}],
];
const LIGHTS: [number, number][] = [[250, 640], [330, 668], [420, 676], [510, 670], [600, 646], [230, 800], [320, 838], [430, 850], [540, 846], [640, 818]];
const winter: Scene = {
  name: 'Snow days',
  len: 4.6,
  draw(c, t) {
    sky(c, '#1E1B4B', '#4C1D95');
    fill(c, 'M0,330 C90,286 160,300 230,322 C290,340 340,316 390,300 V440 H0 Z', '#E9E0FF');
    fill(c, 'M0,366 C120,326 250,372 390,340 V440 H0 Z', '#fff');
    // no flakes behind the words
    const sky2 = new Path2D('M0,0 H390 V400 H0 Z M80,52 H310 V130 H80 Z');
    c.save(), c.clip(sky2, 'evenodd'), snow(c, VW, 400, t), c.restore();
    text(c, 'Snow days', 195, 92, 36, { w: 800 });
    text(c, 'Finish lessons to find pieces', 195, 120, 16, { w: 500, f: 'rgb(255 255 255 / .8)' });
    const lit: Extras = { front: (d) => lights(d, 'M246,634 C340,684 560,684 658,628 M222,796 C340,858 560,858 682,784', t, LIGHTS) };
    [[2, 80, 372, 0.19], [5, 195, 384, 0.24], [3, 312, 372, 0.19]].forEach(([k, x, y, s], i) => {
      const [, p, e] = COSTUMES[k], hop = act([{ t: 0.15 + i * 0.16, d: 0.7, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }], t, { ...p, all: [0, 200, 0, 0.3, 0.3] });
      if (t > 0.15 + i * 0.16) at(c, x, 0, 0, [i ? 1 : -1, 1], () => put(c, 0, y, s, alive(hop, t + i), k === 5 ? lit : e));
    });
    fill(c, rr(0, 400, VW, VH, 26), BG);
    COSTUMES.forEach(([name, p, e], k) => {
      const x = 75 + (k % 3) * 120, y = 478 + Math.floor(k / 3) * 162, got = k < 3, a = go(t, 0.9 + k * 0.09, 0.4, 'back');
      if (a <= 0) return;
      at(c, x, y, 0, a, () => {
        both(c, rr(-52, -58, 104, 104, 18), got ? ['#BE185D', '#1D4ED8', '#7C3AED'][k] : card, 2, got ? 'rgb(255 255 255 / .2)' : edge);
        c.save(), c.beginPath(), c.roundRect(-51, -57, 102, 102, 17), c.clip();
        if (!got) c.globalAlpha *= 0.36;
        put(c, 0, [84, 84, 84, 90, 86, 44][k], [0.158, 0.158, 0.158, 0.14, 0.15, 0.108][k], alive(p, t + k), k === 5 ? lit : e), c.restore();
        text(c, name, 0, 65, 14, { w: 600, f: got ? W : mute });
        const n = got ? 4 : k === 3 ? 2 : 0;
        for (let q = 0; q < 4; q++) fill(c, rr(-34 + q * 18, 74, 14, 5, 2.5), q < n ? GO : '#38383D');
      });
    });
    button(c, 'Find a piece', t, 1.8);
  },
};

// ---------- the streak page and friends ----------
const streak: Scene = {
  name: 'Your streak',
  len: 3,
  draw(c, t) {
    wash(c, BG);
    glow(c, 284, 170, 190, '#F97316', 0.3);
    text(c, 'Streak', 195, 58, 18, { w: 650 });
    text(c, String(Math.round(6 * go(t, 0.1, 0.7))), 28, 188, 104, { a: 'left', w: 800, f: GO });
    text(c, 'day streak', 32, 224, 22, { a: 'left', w: 650, f: GO });
    // he keeps the flame safe inside his coil
    const p = act([{ t: 0.3, d: 0.5, e: 'back', to: { eyes: 'happy', mouth: 'grin', blush: 1, head: [451, 392, 0.06, 1] } }], t, { ...SIT, look: [0, 13] });
    put(c, 276, 252, 0.2, alive(p, t), { front: (d) => { d.save(), d.clip(new Path2D(MASK)), glow(d, 452, 560, 190, GO, 0.5), flame(d, 452, 660, 1.9, t, 0, 0.75), d.restore(), line(d, 'M316,612 C345,640 400,650 450,650 C510,650 560,642 590,616', 7); } });
    [['9', 'days practiced'], ['1', 'freeze ready']].forEach(([n, s], i) => (panel(c, 24 + i * 174, 272, 168, 60), text(c, n, 42 + i * 174, 311, 26, { a: 'left', w: 750, f: i ? SK : GO }), text(c, s, 66 + i * 174, 309, 14.5, { a: 'left', w: 500, f: mute })));
    text(c, 'December', 26, 372, 19, { a: 'left', w: 650 });
    panel(c, 24, 386, 342, 250);
    'SMTWTFS'.split('').forEach((d, i) => text(c, d, 57 + i * 46, 413, 13, { w: 600, f: '#7a7a82' }));
    // six days running: Thursday the 17th to today, the 22nd
    const spot = (d: number): [number, number] => [57 + ((d + 1) % 7) * 46, 440 + Math.floor((d + 1) / 7) * 38], k = go(t, 0.5, 0.8, 'io') * 6;
    const run = (from: number, to: number, a: number) => a > 0 && fill(c, rr(spot(from)[0] - 17, spot(from)[1] - 17, 34 + 46 * (to - from) * Math.min(1, a), 34, 17), 'rgb(251 191 36 / .25)');
    run(17, 19, k / 3), run(20, 22, (k - 3) / 3);
    for (let d = 1; d <= 31; d++) {
      const [x, y] = spot(d), on = d === 22, goalDay = d === 23, once = [8, 9, 12].includes(d);
      if (on) oval(c, x, y, 17, 17, GO);
      if (once) oval(c, x, y, 17, 17, 'rgb(251 191 36 / .16)');
      if (goalDay) (c.beginPath(), c.arc(x, y, 16, 0, 7), c.setLineDash([4, 5]), (c.lineCap = 'round'), (c.lineWidth = 2), (c.strokeStyle = GO), c.stroke(), c.setLineDash([]));
      text(c, String(d), x, y + 5, 14.5, { w: on ? 750 : 500, f: on ? K : goalDay ? GO : d < 23 ? '#d4d4d4' : '#6b6b72' });
      if (goalDay) flame(c, x + 14, y - 5, 0.13, t, 0, 0.3);
    }
    text(c, 'One more day to 7', 26, 684, 19, { a: 'left', w: 650 });
    fill(c, rr(82, 716, 226, 18, 9), '#2B2B2E'), fill(c, rr(82, 716, Math.max(18, 226 * 0.86 * go(t, 0.7, 0.8)), 18, 9), GO);
    at(c, 50, 725, 0, 0.48, () => tile(c, '3', 90, '#4C3A82', W)), at(c, 340, 725, Math.sin(t * 3) * 0.05, 0.48, () => tile(c, '7', 90, GO));
    text(c, 'Tomorrow you’ll have a whole week.', 26, 786, 15.5, { a: 'left', w: 500, f: mute });
  },
};
const friends: Scene = {
  name: 'Friend streaks',
  len: 3.4,
  draw(c, t) {
    wash(c, BG);
    glow(c, 195, 360, 300, TD, 0.25);
    const u = t % 3.4, hit = clamp((u - 0.9) / 0.18), back = go(u, 1.25, 0.5, 'back'), x = 113 - ease.in(hit) * 8 + back * 8, face0: Partial<Pose> = u > 0.9 && u < 2.6 ? { eyes: 'happy', mouth: 'laugh', blush: 1 } : { eyes: 'open', mouth: 'grin' };
    const tail = act([{ t: 0.35, d: 0.4, e: 'back', to: { tail: bend([640, 810], [800, 836], [856, 720], [796, 610], 52, 18) } }, { t: 0.9, d: 0.12, e: 'in', to: { tail: bend([640, 810], [776, 830], [770, 640], [860, 500], 52, 18) } }, { t: 1.25, d: 0.6, to: { tail: SIT.tail } }], u).tail;
    for (const s of [1, -1]) {
      const one = () => at(c, 195, 0, 0, [s, 1], () => put(c, -x - 2, 470, 0.255, alive(P({ ...face0, tail, head: [451, 392, 0.05, 1], look: [9, 0] }), t + (s < 0 ? 1.3 : 0), 0.5), { tailFront: true, ...(s < 0 ? { hat: beanie(TD, BE) } : {}) }));
      if (s < 0) friend(one);
      else one();
    }
    if (hit === 1 && u < 1.5) for (let i = 0; i < 9; i++) spark(c, 195 + Math.cos(i * 0.7) * (u - 1) * 190, 366 + Math.sin(i * 0.7) * (u - 1) * 190, 15 * (1.5 - u) * 2, i % 2 ? GO : W);
    at(c, 195, 250 - go(u, 1.05, 0.5, 'back') * 20, 0, 1 + 0.18 * go(u, 1.05, 0.4, 'spring') * (1 - go(u, 2.4, 0.4)), () => flame(c, 0, 0, 0.85, t, 1, 0.5));
    text(c, 'Keep a streak together', 195, 558, 28, { w: 750 });
    text(c, 'Pick a friend. If you both do a little', 195, 594, 17, { w: 450, f: mute });
    text(c, 'Python today, the flame grows.', 195, 618, 17, { w: 450, f: mute });
    button(c, 'Invite a friend', t, 0.4);
  },
};
export const ALL: Record<string, Scene> = { path, ...SCENES, goal, chest: chestScene, score, ladder, quest, week, winter, streak, friends };
export { bubble, heart, tick, SIT };
