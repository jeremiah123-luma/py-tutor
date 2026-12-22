// The rest of Pip's big moments: goals, chests, the score, the daily quest, the week's pictures, the snow event, streaks.
import { act, alive, at, B, BE, both, clamp, ease, fill, GO, go, H, K, line, mix, oval, reach, S, SIT, SK, T, TD, W, type Ctx, type Extras, type Key, type Pose } from './rig';
import { antlers, beanie, bow, chest, coin, cloud, confetti, crown, flame, FLAMES, glow, goggles, gradcap, heart, lights, marshmallows, nightcap, notebook, phones, rnd, rr, scarf, shades, snow, spark, text, tile } from './props';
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
        flame(c, 195 + d * 150, 340, s * (1 + (d === 0 || Math.abs(d) < 0.1 ? cheer * 0.12 * Math.max(0, Math.cos((t - 3.6) * 6)) : 0)), t + k, k, 0.5);
        text(c, String(n), 195 + d * 150, 340 - 22 * s, 32 * s, { w: 800, f: K });
      });
    });
    text(c, `${GOALS[i][0]} days`, 195, 420, 34, { w: 750 });
    text(c, GOALS[i][1], 195, 450, 18, { w: 500, f: mute });
    GOALS.forEach((_, k) => oval(c, 171 + k * 16, 478, k === i ? 5 : 3.5, k === i ? 5 : 3.5, k === i ? FLAMES[i][0] : '#4a4a50'));
    const p = act([{ t: 0, d: 0.5, to: { look: [0, -12] } }, { t: 1.3, d: 0.3, to: { eyes: 'wide', mouth: 'o' } }, { t: 2.1, d: 0.3, to: { eyes: 'open', mouth: 'grin' } }, { t: 2.5, d: 0.3, to: { eyes: 'wide', mouth: 'big' } }, { t: 3.6, d: 0.4, e: 'spring', to: { eyes: 'happy', mouth: 'laugh', all: [0, -30, 0, 1, 1.03], blush: 1 } }], t);
    put(c, 195, 712, 0.23, alive(p, t));
    button(c, picked ? 'See you tomorrow' : `Go for ${GOALS[i][0]} days`, t, 0.4, picked ? '#16A34A' : B);
  },
};

// ---------- the chest you tap ----------
const RANK = ['Nice', 'Rare', 'Epic', 'Legendary'], SKIES: [string, string][] = [['#232329', '#111111'], ['#1E3A8A', '#0B1530'], ['#5B21B6', '#1A0B38'], ['#9D174D', '#38091F']], REWARD = [10, 15, 20, 25];
const TAPS = [2.2, 5.2, 8.2], OPEN = 11.8, RING = 1.5708;
const chestScene: Scene = {
  name: 'Tap the chest',
  len: 14,
  holds: [[0.6, 0.6 + RING, TAPS[0]], ...TAPS.map((q, i): [number, number, number] => [q + 1, q + 1 + RING, TAPS[i + 1] ?? OPEN - 0.7])],
  draw(c, t) {
    const lv = TAPS.filter((q) => t > q + 0.28).length, last = [0, ...TAPS].filter((q) => t > q).pop()!, u = t - last, hit = last > 0 && u < 0.28;
    sky(c, ...SKIES[lv]);
    if (lv) {
      const w = go(t, TAPS[lv - 1] + 0.28, 0.45);
      if (w < 1) (sky(c, ...SKIES[lv - 1]), c.save(), c.beginPath(), c.arc(195, 440, w * 620, 0, 7), c.clip(), sky(c, ...SKIES[lv]), c.restore());
    }
    rays(c, 195, 430, t, W, 0.025 + lv * 0.022);
    const o = go(t, OPEN, 0.5, 'back'), pop = hit ? 0 : go(t, last + 0.28, 0.6, 'spring'), idle = Math.sin(t * 4) * 0.018;
    glow(c, 195, 420, 260, [W, SK, H, GO][lv], 0.16 + lv * 0.06 + o * 0.3);
    const sq = hit ? ease.out(u / 0.28) * 0.2 : last ? (1 - pop) * -0.22 : 0, shake = t > OPEN - 0.7 && t < OPEN ? Math.sin(t * 60) * 5 : 0;
    oval(c, 195, 504, 150, 14, 'rgb(0 0 0 / .3)');
    at(c, 195 + shake, 502, 0, [1.12 * (1 + sq + idle), 1.12 * (1 - sq - idle)], () => chest(c, lv, o));
    if (t > OPEN) {
      for (let i = 0; i < 22; i++) {
        const q = t - OPEN - rnd(i) * 0.35, a = -Math.PI / 2 + (rnd(i + 3) - 0.5) * 1.5, v = 420 + rnd(i + 8) * 330;
        if (q > 0 && q < 2) coin(c, 195 + Math.cos(a) * v * q * 0.7, 370 + Math.sin(a) * v * q + 620 * q * q, 13 + rnd(i) * 8, q * 9 + i);
      }
      fade(c, 0.85 - go(t, OPEN, 0.5), () => wash(c, W));
    }
    for (let i = 0; i < 10; i++) {
      const k = last ? clamp((u - 0.28) / 0.6) : 1, a = (i / 10) * 6.28 + last;
      if (k > 0 && k < 1) spark(c, 195 + Math.cos(a) * (90 + k * 130), 430 + Math.sin(a) * (80 + k * 120), 16 * (1 - k), i % 2 ? W : GO, a);
    }
    const n = Math.round(REWARD[lv] * go(t, OPEN + 0.35, 0.9));
    if (o > 0.3) at(c, 195, 200, 0, go(t, OPEN + 0.25, 0.5, 'back') || 0.01, () => (text(c, `+${n}`, 0, 0, 78, { w: 800, f: GO }), text(c, 'points', 0, 34, 22, { w: 600 })));
    else {
      at(c, 195, 190, 0, last ? mix(1.4, 1, go(t, last + 0.28, 0.35)) : 1, () => text(c, RANK[lv], 0, 0, 44, { w: 800 }));
      text(c, lv < 3 ? 'Tap to make it better' : 'Tap to open it', 195, 226, 18, { w: 500, f: 'rgb(255 255 255 / .75)' });
      TAPS.forEach((_, i) => oval(c, 171 + i * 24, 596, 7, 7, i < TAPS.length - lv ? W : 'rgb(255 255 255 / .25)'));
    }
    if (hit) (c.beginPath(), c.arc(195, 430, 20 + u * 260, 0, 7), (c.lineWidth = 5), (c.strokeStyle = `rgb(255 255 255 / ${0.7 - u * 2.4})`), c.stroke());
    const peek = act([{ t: 0.2, d: 0.5, e: 'back', to: { all: [0, 0, 0, 1, 1] } }, { t: OPEN, d: 0.3, e: 'back', to: { eyes: 'star', mouth: 'laugh', all: [0, -40, 0, 0.97, 1.05] } }], t, { ...SIT, all: [0, 460, 0, 1, 1], look: [-12, -8] });
    put(c, 312, 728, 0.2, alive(peek, t));
    if (t > OPEN) button(c, 'Take them', t, OPEN + 1.2, 'rgb(255 255 255 / .2)');
  },
};

// ---------- up through the clouds ----------
const HERO = (c: Ctx, f = 0) => scarf(452, 372, T, 78 + Math.sin(f * 7) * 16)(c);
const score: Scene = {
  name: 'Your Python score',
  len: 7,
  draw(c, t) {
    sky(c, '#3B1F86', '#F472B6');
    const rush = 1 - go(t, 2.1, 0.8, 'io');
    for (let i = 0; i < 9; i++) {
      const sp = 260 + rnd(i) * 420, y = ((rnd(i + 5) * 1100 + t * (sp * rush + 14)) % 1100) - 120;
      cloud(c, rnd(i + 11) * 440 - 20, y, 0.45 + rnd(i + 2) * 0.55, `rgb(255 255 255 / ${(0.14 + rnd(i) * 0.3) * (0.3 + 0.7 * rush)})`);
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
    if (t > 2.1) cloud(c, 195, 462, 1.05 * go(t, 2.4, 0.5, 'back') || 0.01, 'rgb(255 255 255 / .92)');
    put(c, 195, 440, 0.33, alive(p, t, 0.4), { neck: (d) => HERO(d, t), shadow: false });
    if (t > 2.9) {
      const v = Math.round(12 * go(t, 3.1, 0.8));
      at(c, 195, 0, 0, 1, () => {
        text(c, 'Your Python score', 0, 592, 22, { w: 650 });
        at(c, 0, 676, 0, go(t, 3, 0.6, 'back') || 0.01, () => text(c, String(v), 0, 0, 92, { w: 800 }));
        text(c, 'It goes up as you finish lessons.', 0, 712, 17, { w: 500, f: 'rgb(255 255 255 / .9)' });
      });
      confetti(c, 195, 300, t - 3.8, 50, 360);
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
    const p = act([{ t: 0, d: 0.5, to: { look: [0, 14] } }, { t: 1.6, d: 0.2, e: 'out', to: { all: [0, 0, 0, 1.1, 0.86] } }, { t: 1.8, d: 0.6, e: 'spring', to: { all: [0, -26, 0, 1, 1.02], eyes: 'star', mouth: 'laugh', blush: 1 } }], t);
    confetti(c, 195, 300, t - 1.7, 60, 420);
    put(c, 195, 396, 0.3, alive(p, t));
    text(c, done > 0.3 ? 'Quest complete!' : 'Daily quest', 195, 462, 30, { w: 750 });
    panel(c, 24, 500, 342, 128, done > 0.3 ? '#2A2110' : card, done > 0.3 ? GO : edge);
    text(c, 'Get 5 in a row right', 46, 540, 18, { a: 'left', w: 600 });
    fill(c, rr(46, 562, 226, 22, 11), '#38383D');
    fill(c, rr(46, 562, Math.max(22, 226 * mix(0.8, 1, k)), 22, 11), GO);
    fill(c, rr(54, 566, Math.max(8, 226 * mix(0.8, 1, k) - 18), 5, 3), 'rgb(255 255 255 / .45)');
    text(c, k >= 1 ? '5 / 5' : '4 / 5', 159, 608, 14, { w: 600, f: mute });
    const wig = t > 2.1 ? Math.sin(t * 22) * 0.09 * Math.max(0, Math.sin(t * 2.6)) : 0;
    glow(c, 320, 562, 60, GO, 0.5 * done);
    at(c, 320, 596, wig, 0.27 * (1 + 0.15 * done), () => chest(c, 3, 0));
    button(c, 'Open the chest', t, 2.1);
  },
};

// ---------- a different picture for each day of the week ----------
type Pic = { f: [string, string]; name: string; draw: (c: Ctx, t: number) => void };
const P = (o: Partial<Pose>): Pose => ({ ...SIT, ...o });
const small = (c: Ctx, p: Pose, e?: Extras, x = 0, y = 78, s = 0.165) => put(c, x, y, s, p, e);
export const DAYS: Pic[] = [
  { name: 'The spark', f: ['#7C3AED', '#C084FC'], draw: (c, t) => (small(c, alive(P({ eyes: 'sparkle', mouth: 'smile', look: [10, 6], blush: 1 }), t), {}, -22), flame(c, 56, 70, 0.62, t, 0, 0.6)) },
  { name: 'Marshmallows', f: ['#0F766E', '#5EEAD4'], draw: (c, t) => { flame(c, -52, 72, 0.7, t, 0, 0.6); small(c, alive(P({ eyes: 'happy', mouth: 'smile', tail: act([{ t: 0, d: 0.01, to: { tail: reach(760, 470, 14) } }], 1).tail }), t, 0.5), { hat: marshmallows }, 26); } },
  { name: 'Off the rails', f: ['#BE185D', '#FDA4AF'], draw: (c, t) => at(c, Math.sin(t * 5) * 4, Math.abs(Math.sin(t * 9)) * -4, -0.13, 1, () => { flame(c, -74, 66, 0.5, t, 0, 0.6); small(c, alive(P({ eyes: 'wide', mouth: 'laugh' }), t), { neck: (d) => scarf(452, 372, SK, 70 + Math.sin(t * 8) * 14)(d) }, 8); both(c, rr(-52, 74, 124, 11, 5), GO, 3); for (const x of [-32, 52]) oval(c, x, 90, 8, 8, W, 0, 3); }) },
  { name: 'Too cool', f: ['#1D4ED8', '#7DD3FC'], draw: (c, t) => (oval(c, 46, -46, 26, 26, '#FDE68A'), small(c, alive(P({ mouth: 'side', head: [451, 392, 0.09, 1] }), t), { hat: shades }), flame(c, -68, 74, 0.4, t, 0, 0.6)) },
  { name: 'Sleepover', f: ['#1E1B4B', '#6366F1'], draw: (c, t) => { for (let i = 0; i < 9; i++) oval(c, rnd(i) * 180 - 90, rnd(i + 3) * 100 - 92, 1.6, 1.6, W); small(c, alive(P({ eyes: 'shut', mouth: 'sleep', head: [451, 392, 0.16, 1] }), t, 0.6), { hat: nightcap }, -16); flame(c, 62, 74, 0.45 + Math.sin(t * 1.6) * 0.02, t * 0.4, 3, 0.6); } },
  { name: 'On the mic', f: ['#A21CAF', '#F0ABFC'], draw: (c, t) => { fill(c, 'M-30,-110 L30,-110 L96,96 L-96,96 Z', 'rgb(255 255 255 / .16)'); small(c, alive(P({ eyes: 'shut', mouth: 'laugh', head: [451, 392, Math.sin(t * 5) * 0.12, 1] }), t), { hat: phones }, -6); line(c, 'M52,82 V8', 6, K); oval(c, 52, 0, 10, 13, '#D4D4D8', 0, 3); } },
  { name: 'King of the week', f: ['#B45309', '#FDE68A'], draw: (c, t) => { rays(c, 0, 0, t, W, 0.13); small(c, alive(P({ eyes: 'happy', mouth: 'big', blush: 1 }), t), { hat: crown }); for (const [x, h] of [[-66, 0], [66, 2]]) flame(c, x, 78, 0.45, t + x, h, 0.6); } },
];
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
  ['Snowboarder', P({ mouth: 'big' }), { hat: goggles, neck: scarf(452, 372, SK) }],
  ['Cosy', P({ mouth: 'grin', blush: 0.8 }), { hat: beanie(), neck: scarf(452, 372) }],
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
    fill(c, 'M0,330 C90,286 160,300 230,322 C290,340 340,316 390,300 V844 H0 Z', '#E9E0FF');
    fill(c, 'M0,366 C120,326 250,372 390,340 V844 H0 Z', '#fff');
    text(c, 'Snow days', 195, 92, 36, { w: 800 });
    text(c, 'Finish lessons to find pieces', 195, 120, 16, { w: 500, f: 'rgb(255 255 255 / .8)' });
    const lit: Extras = { front: (d) => lights(d, 'M210,626 C330,690 560,690 690,620 M196,790 C330,866 560,866 706,776', t, LIGHTS) };
    [[2, 80, 372, 0.19], [5, 195, 384, 0.24], [3, 312, 372, 0.19]].forEach(([k, x, y, s], i) => {
      const [, p, e] = COSTUMES[k], hop = act([{ t: 0.15 + i * 0.16, d: 0.7, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }], t, { ...p, all: [0, 200, 0, 0.3, 0.3] });
      if (t > 0.15 + i * 0.16) put(c, x, y, s, alive(hop, t + i), k === 5 ? lit : e);
    });
    fill(c, rr(16, 404, 358, 344, 24), BG);
    COSTUMES.forEach(([name, p, e], k) => {
      const x = 75 + (k % 3) * 120, y = 478 + Math.floor(k / 3) * 162, got = k < 3, a = go(t, 0.9 + k * 0.09, 0.4, 'back');
      if (a <= 0) return;
      at(c, x, y, 0, a, () => {
        both(c, rr(-52, -58, 104, 104, 18), got ? ['#BE185D', '#1D4ED8', '#7C3AED'][k] : card, 2, got ? 'rgb(255 255 255 / .2)' : edge);
        c.save(), c.beginPath(), c.roundRect(-51, -57, 102, 102, 17), c.clip();
        if (!got) c.globalAlpha *= 0.28;
        put(c, 0, 44, 0.095, alive(p, t + k), k === 5 ? lit : e), c.restore();
        text(c, name, 0, 65, 14, { w: 600, f: got ? W : mute });
        const n = got ? 4 : k === 3 ? 2 : 0;
        for (let q = 0; q < 4; q++) fill(c, rr(-34 + q * 18, 74, 14, 5, 2.5), q < n ? GO : '#38383D');
      });
    });
    snow(c, VW, VH, t);
    button(c, 'Find a piece', t, 1.8);
  },
};

// ---------- the streak page and friends ----------
const streak: Scene = {
  name: 'Your streak',
  len: 3,
  draw(c, t) {
    wash(c, BG);
    text(c, 'Streak', 195, 58, 18, { w: 650 });
    glow(c, 300, 140, 150, '#F97316', 0.3);
    text(c, String(Math.round(6 * go(t, 0.1, 0.7))), 30, 160, 84, { a: 'left', w: 800, f: GO });
    text(c, 'day streak', 32, 192, 21, { a: 'left', w: 650, f: GO });
    put(c, 262, 206, 0.145, alive(act([{ t: 0.3, d: 0.5, e: 'back', to: { eyes: 'happy', mouth: 'smile', blush: 1 } }], t), t));
    flame(c, 344, 204, 0.72, t, 0, 0.5);
    [['6', 'days practised'], ['1', 'freeze ready']].forEach(([n, s], i) => (panel(c, 24 + i * 174, 228, 168, 62), text(c, n, 42 + i * 174, 268, 26, { a: 'left', w: 750, f: i ? SK : GO }), text(c, s, 66 + i * 174, 266, 14.5, { a: 'left', w: 500, f: mute })));
    text(c, 'December', 26, 330, 19, { a: 'left', w: 650 });
    panel(c, 24, 346, 342, 262);
    'SMTWTFS'.split('').forEach((d, i) => text(c, d, 57 + i * 46, 374, 13, { w: 600, f: '#7a7a82' }));
    const k = go(t, 0.5, 0.8, 'io');
    fill(c, rr(57 - 17, 498, 17 * 2 + 46 * 2 * k, 34, 17), 'rgb(251 191 36 / .25)');
    fill(c, rr(57 + 46 * 3 - 17, 460, (46 * 3 + 34) * clamp(k * 1.4), 34, 17), 'rgb(251 191 36 / .25)');
    for (let d = 1; d <= 31; d++) {
      const p = d + 1, x = 57 + (p % 7) * 46, y = 401 + Math.floor(p / 7) * 38, on = d === 22;
      if (on) oval(c, x, y + 38 - 38, 17, 17, GO);
      if (d === 28) flame(c, x, y + 15, 0.27, t, 1, 0);
      text(c, String(d), x, y + 5, 14.5, { w: on ? 750 : 500, f: on ? K : d < 23 ? '#d4d4d4' : '#6b6b72' });
    }
    text(c, 'Next goal', 26, 646, 19, { a: 'left', w: 650 });
    fill(c, rr(70, 678, 250, 16, 8), '#2B2B2E'), fill(c, rr(70, 678, 250 * 0.83 * go(t, 0.7, 0.8), 16, 8), GO);
    at(c, 46, 686, 0, 0.42, () => tile(c, '3', 90, card, W)), at(c, 344, 686, Math.sin(t * 3) * 0.05, 0.42, () => tile(c, '7', 90, GO));
  },
};
const friends: Scene = {
  name: 'Friend streaks',
  len: 3.4,
  draw(c, t) {
    wash(c, BG);
    glow(c, 195, 360, 300, TD, 0.25);
    const u = t % 3.4, hit = clamp((u - 0.9) / 0.18), back = go(u, 1.25, 0.5, 'back'), x = 100 - ease.in(hit) * 8 + back * 8, face: Partial<Pose> = u > 0.9 && u < 2.6 ? { eyes: 'happy', mouth: 'laugh', blush: 1 } : { eyes: 'open', mouth: 'grin' };
    const tail = act([{ t: 0.35, d: 0.4, e: 'back', to: { tail: reach(850, 600, 18) } }, { t: 0.9, d: 0.12, e: 'in', to: { tail: reach(806, 440, 18) } }, { t: 1.25, d: 0.6, to: { tail: SIT.tail } }], u).tail;
    for (const s of [1, -1]) at(c, 195, 0, 0, [s, 1], () => at(c, -x - 6, 0, 0, 1, () => put(c, 0, 470, 0.27, alive(P({ ...face, tail, head: [451, 392, 0.05, 1], look: [9, 0] }), t + (s < 0 ? 1.3 : 0), 0.7), s < 0 ? { hat: beanie(SK, BE), tailFront: true } : { tailFront: true })));
    if (hit === 1 && u < 1.5) for (let i = 0; i < 9; i++) spark(c, 195 + Math.cos(i * 0.7) * (u - 1) * 190, 336 + Math.sin(i * 0.7) * (u - 1) * 190, 15 * (1.5 - u) * 2, i % 2 ? GO : W);
    at(c, 195, 250 - go(u, 1.05, 0.5, 'back') * 20, 0, 1 + 0.18 * go(u, 1.05, 0.4, 'spring') * (1 - go(u, 2.4, 0.4)), () => flame(c, 0, 0, 0.85, t, 1, 0.5));
    text(c, 'Keep a streak together', 195, 558, 28, { w: 750 });
    text(c, 'Pick a friend. If you both do a little', 195, 594, 17, { w: 450, f: mute });
    text(c, 'Python today, the flame grows.', 195, 618, 17, { w: 450, f: mute });
    button(c, 'Invite a friend', t, 0.4);
  },
};
export const ALL: Record<string, Scene> = { path, ...SCENES, goal, chest: chestScene, score, ladder, quest, week, winter, streak, friends };
export { bubble, heart, notebook, tick, SIT };
