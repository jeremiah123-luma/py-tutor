// The pictures in the big moments. t is seconds since the screen opened; u is seconds since the student ran the code
// (below 0 until they do). Nothing here is needed to understand the screen: the words say it all.
import { act, alive, at, both, curve, clamp, ease, fill, friend, GO, go, H, line, LIP, lower, MASK, mix, oval, reach, SIT, skull, SK, SNOWY, T, tube, star, upper, W, type Ctx, type Extras, type Key, type Pose } from '../pip/rig';
import { beanie, chest, cloud, cloudFront, coin, confetti, flame, FLAMES, glow, gradcap, keyboard, nightcap, propeller, rnd, rr, scarf, spark, text } from '../pip/props';
import { KB, onKey, put as place, typing } from '../pip/scenes';
import { worn } from '../pip/hats';
import { day, DAYS } from '../pip/scenes2';

export type Draw = (c: Ctx, t: number, u: number) => void;
const fade = (c: Ctx, a: number, f: () => void) => {
  if (a <= 0.004) return;
  c.save(), (c.globalAlpha *= clamp(a)), f(), c.restore();
};
/** Pip, in whatever the student has him wearing, unless the picture has its own hat for him. */
const put = (c: Ctx, x: number, y: number, s: number, p: Pose, e?: Extras) => place(c, x, y, s, p, { ...e, hat: e?.hat ?? worn(performance.now() / 1000) });
const pose = (o: Partial<Pose>): Pose => ({ ...SIT, ...o });
/** Sparks thrown out from one point. */
const burst = (c: Ctx, x: number, y: number, u: number, n: number, far: number) => {
  for (let i = 0; i < n; i++) {
    const a = rnd(i) * 6.28, v = far * (0.35 + rnd(i + 9) * 0.65), k = clamp(u / (0.55 + rnd(i + 5) * 0.5));
    if (k > 0 && k < 1) spark(c, x + Math.cos(a) * v * ease.out(k), y + Math.sin(a) * v * ease.out(k) + k * k * 40, (1 - k) * (6 + rnd(i + 2) * 10), [GO, '#F97316', '#8B5CF6', T][i % 4], a);
  }
};

// ---------- streak += 1 ---------- 390 by 280
const KEYS: [number, number][] = [[1, 4], [0, 5], [1, 6], [0, 4], [1, 5], [0, 5]];
/** He types while the code runs, and the flame catches on the second line. */
export const lit: Draw = (c, t, u) => {
  const LIGHT = 0.75, f = go(u, LIGHT, 0.75, 'spring'), on = u > LIGHT;
  oval(c, 104, 262, 62, 7, 'rgb(23 17 31 / .16)');
  if (on) glow(c, 104, 178, 102, '#FB923C', 0.7 * f);
  for (const [r, x] of [[0.2, 0], [-0.2, 0]] as const) at(c, 104 + x, 252, r, 1, () => (both(c, rr(-50, -10, 100, 20, 10), '#8A5A2B', 4), oval(c, r > 0 ? 42 : -42, 0, 5, 7, '#D9A05B', 0, 3)));
  if (on) flame(c, 104, 250, Math.max(0.01, 1.42 * f), t, 0, 0.4);
  else {
    const p = 0.5 + 0.5 * Math.sin(t * 3);
    glow(c, 104, 234, 26 + p * 8, '#F97316', 0.75), oval(c, 104, 238, 6 + p * 1.5, 5 + p, '#FDE68A');
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.35 + i / 3) % 1;
      fade(c, Math.sin(k * Math.PI) * 0.5, () => line(c, `M${104 + Math.sin(k * 5 + i) * 5},${222 - k * 44} q5,-6 0,-12`, 3.5, '#8a7a99'));
    }
  }
  burst(c, 104, 190, u - LIGHT, 30, 170);
  const press = typing(u, KEYS, 0, 0.13);
  let p = act(
    [
      { t: 0.02, d: 0.1, to: { look: [0, 13] } },
      { t: LIGHT, d: 0.14, to: { eyes: 'wide', mouth: 'o', look: [-13, 2], head: [451, 392, -0.08, 1] } },
      { t: LIGHT + 0.5, d: 0.14, e: 'out', to: { all: [0, 0, 0, 1.09, 0.88] } },
      { t: LIGHT + 0.64, d: 0.26, e: 'out', to: { all: [0, -120, 0, 0.95, 1.07], eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(860, 430, 14) } },
      { t: LIGHT + 0.9, d: 0.22, e: 'in', to: { all: [0, 0, 0, 1.07, 0.92] } },
      { t: LIGHT + 1.12, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } },
      { t: LIGHT + 1.8, d: 0.4, to: { eyes: 'sparkle', mouth: 'smile', look: [-9, 0] } },
    ],
    u, pose({ tail: onKey([1, 5], 30), look: u < 0 ? [-10, 6] : [0, 13], mouth: 'grin', head: [451, 396, 0.03, 1] }),
  );
  if (press) p = { ...p, tail: press.tail };
  put(c, 262, 248, 0.262, alive(p, t, press ? 0.25 : 0.7), { tailFront: true, front: (d) => at(d, KB.x, KB.y, 0, KB.s, () => keyboard(d, press?.key)) });
};

// ---------- for day in range(n): ---------- 390 by 300
export const COUNT_LEN = 1.7;
/** n flames laid out in weeks where that fits. */
export function spots(n: number): { x: number; y: number; s: number }[] {
  const cols = n <= 7 ? n : n <= 14 ? 7 : n <= 50 ? 10 : 20, rows = Math.ceil(n / cols), cell = Math.min(n <= 3 ? 104 : 86, 366 / cols, 150 / rows);
  return Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / cols), wide = Math.min(cols, n - row * cols);
    return { x: 195 + ((i % cols) - (wide - 1) / 2) * cell, y: 84 + (row - (rows - 1) / 2) * cell * 1.02 + cell * 0.4, s: cell / 142 };
  });
}
/** The loop runs: one flame a pass, and Pip counts with it. Then only the days already done stay lit. */
export const aim = (n: number, have: number): Draw => (c, t, u) => {
  const all = spots(n), each = COUNT_LEN / n, at0 = u < 0 ? -1 : Math.min(n - 1, Math.floor(u / each)), over = u - COUNT_LEN - 0.5, rest = clamp(over / 0.5), hue = n <= 3 ? 0 : n <= 7 ? 1 : n <= 14 ? 2 : 3;
  all.forEach(({ x, y, s }, i) => {
    const k = u < 0 ? 0 : go(u, i * each, 0.4, 'back'), mine = i < have, a = mine ? 1 : mix(k > 0 ? 1 : 0.24, 0.24, rest);
    fade(c, a, () => flame(c, x, y, s * (mine || k <= 0 ? 1 : mix(0.6, 1, k)) * (1 + 0.16 * Math.sin(clamp((u - i * each) / 0.35) * Math.PI)), n > 20 ? 0 : t + i, hue, 0));
  });
  if (over > -0.5) confetti(c, 195, 84, over + 0.5, 46, 340);
  const beat = u >= 0 && at0 < n - 1 ? Math.abs(Math.sin((u / each) * Math.PI)) : 0, win = u > COUNT_LEN;
  const p = act([{ t: COUNT_LEN, d: 0.22, e: 'out', to: { all: [0, -70, 0, 0.96, 1.06], eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(870, 420, 14) } }, { t: COUNT_LEN + 0.24, d: 0.2, e: 'in', to: { all: [0, 0, 0, 1.06, 0.93] } }, { t: COUNT_LEN + 0.46, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }, { t: COUNT_LEN + 1.4, d: 0.3, to: { eyes: 'sparkle', mouth: 'smile' } }], u, pose({ look: [2, -13], mouth: u >= 0 ? 'big' : 'grin' }));
  if (!win) p.all = [0, -beat * 16, 0, 1, 1];
  put(c, 112, 262, 0.112, alive(p, t));
  both(c, rr(186, 196, 148, 46, 14), '#161616', 0.01, '#161616');
  text(c, `day = ${u < 0 ? '…' : at0}`, 260, 226, 19, { mono: true, w: 600, f: u >= 0 && !win ? '#FCD34D' : '#F5F5F5', ls: 0 });
};

// ---------- chest.open() ---------- 390 by 290
export const chestUp = (level: number): Draw => (c, t, u) => {
  const OPEN = 0.55, o = go(u, OPEN, 0.55, 'back'), rattle = u > 0 && u < OPEN ? Math.sin(u * 62) * 5 * (u / OPEN) : 0, idle = u < 0 ? Math.max(0, Math.sin(t * 1.5) - 0.86) * 7 : 0;
  // he waits behind the card and only turns up once it is open
  const up = u - OPEN - 0.35;
  const x = 195 - 19 * o;
  glow(c, x, 150, 138, [H, SK, '#A78BFA', T][level]!, 0.5 + o * 0.3);
  oval(c, x + 2, 276, 122, 9, 'rgb(23 17 31 / .16)');
  at(c, x + rattle, 278, Math.sin(t * 30) * 0.02 * idle, [1 + rattle * 0.004, 1 - Math.abs(rattle) * 0.006], () => chest(c, level, o, 268));
  if (o > 0) {
    glow(c, 176, 160, 90, '#FDE68A', 0.8 * (1 - go(u, OPEN + 0.5, 1.4)));
    for (let i = 0; i < 16 + level * 6; i++) {
      const q = u - OPEN - rnd(i) * 0.4, a = -Math.PI / 2 + (rnd(i + 3) - 0.5) * 1.4, v = 330 + rnd(i + 8) * 250, y = 168 + Math.sin(a) * v * q + 560 * q * q;
      if (q > 0 && y < 300) coin(c, 176 + Math.cos(a) * v * q * 0.7, y, (10 + rnd(i) * 6) * clamp((1.6 - q) * 4), q * 9 + i);
    }
  }
  if (up > 0 && up < 2.7) {
    const p = act([{ t: 0, d: 0.45, e: 'back', to: { all: [0, 0, 0, 1, 1] } }, { t: 0.45, d: 0.15, to: { mouth: 'laugh', blush: 1 } }, { t: 1.95, d: 0.16, e: 'out', to: { all: [0, -26, 0, 0.98, 1.04] } }, { t: 2.11, d: 0.34, e: 'in', to: { all: [0, 700, 0, 1, 1] } }], up, pose({ eyes: 'star', mouth: 'o', look: [-10, 0], all: [0, 700, 0, 1, 1], head: [451, 392, 0.1, 1] }));
    put(c, 336, 400, 0.262, alive(p, t, 0.5), { shadow: false });
  }
};

// ---------- a new version of you ---------- 390 by 290
export const lift: Draw = (c, t) => {
  for (const [x, y, s, v] of [[72, 60, 0.3, 9], [322, 38, 0.28, 12], [318, 186, 0.3, 7]] as const) fade(c, 0.75, () => cloud(c, x + Math.sin(t * 0.3 + x) * v, y, s, { light: '#ffffff', dark: '#E5D8FB' }));
  confetti(c, 195, 120, t - 0.95, 50, 360);
  const keys: Key[] = [{ t: 0.1, d: 0.85, e: 'back', to: { all: [0, 0, 0, 1, 1], eyes: 'happy', mouth: 'laugh', blush: 1 } }, { t: 1.7, d: 0.4, to: { eyes: 'sparkle', mouth: 'smile' } }];
  const p = act(keys, t, pose({ all: [0, 1100, 0, 0.86, 1.2], mouth: 'grin', tail: reach(850, 430, 16) }));
  const bob = Math.sin(t * 1.9) * 5 * go(t, 1, 0.6), y = 226 + p.all[1] * 0.236 + bob;
  p.all = [0, 0, Math.sin(t * 1.3) * 0.03, p.all[3], p.all[4]];
  cloud(c, 195, y + 9, 0.62, { ink: true });
  put(c, 195, y, 0.236, alive(p, t, 0.4), { shadow: false, hat: propeller(t) });
  cloudFront(c, 195, y, 0.62);
};

// ---------- a big number of days ---------- 390 by 270
export const days = (n: number): Draw => (c, t) => {
  const f = go(t, 0.15, 0.8, 'spring'), hue = n < 7 ? 0 : n < 14 ? 1 : n < 30 ? 2 : 3;
  glow(c, 108, 150, 108, FLAMES[hue]![1], 0.6 * f);
  oval(c, 108, 258, 58, 7, 'rgb(23 17 31 / .16)');
  flame(c, 108, 250, Math.max(0.01, 1.78 * f), t, hue, 0.3, String(n));
  burst(c, 108, 150, t - 0.3, 34, 210);
  const p = act([{ t: 0.55, d: 0.16, e: 'out', to: { all: [0, 0, 0, 1.08, 0.88] } }, { t: 0.71, d: 0.27, e: 'out', to: { all: [0, -130, 0, 0.95, 1.07], eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(860, 430, 14) } }, { t: 0.98, d: 0.22, e: 'in', to: { all: [0, 0, 0, 1.07, 0.92] } }, { t: 1.2, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }, { t: 2, d: 0.4, to: { eyes: 'star', mouth: 'big' } }], t, pose({ look: [-13, -2] }));
  put(c, 266, 258, 0.228, alive(p, t));
};

// ---------- the day's picture ---------- 390 by 270
export const picture = (n: number): Draw => (c, t) => {
  const i = clamp(n - 1, 0, 6), flip = go(t, 0.45, 0.7, 'back'), s = Math.cos(flip * Math.PI);
  glow(c, 195, 135, 135, DAYS[i]!.f[1], 0.55 * flip);
  oval(c, 195, 262, 86 * Math.max(0.25, Math.abs(s)), 6, 'rgb(23 17 31 / .16)');
  at(c, 195, 134, Math.sin(t * 1.2) * 0.012, [Math.max(0.03, Math.abs(s)), 1], () => (flip > 0.5 ? day(c, i, t, 236) : (fill(c, rr(-118, -118, 236, 236, 42), '#161616'), text(c, '?', 0, 32, 92, { w: 800, f: H }))));
};
export const thumb = (i: number): Draw => (c, t) => (c.translate(40, 40), day(c, i, t, 80));

// ---------- the snow Pip ---------- 390 by 300
const COALS: [number, number][] = [[352, 318], [384, 342], [420, 356], [482, 356], [518, 342], [550, 318]];
/** His nose: a real carrot, stuck in a little to one side. */
const carrot = (c: Ctx) => at(c, 436, 265, 0.02, 1, () => {
  both(c, 'M-2,-25 C30,-27 82,-8 108,3 C114,6 113,13 106,13 C76,21 28,30 0,25 C-17,21 -18,-21 -2,-25 Z', '#F97316', 11);
  fill(c, 'M4,-17 C34,-17 66,-7 88,1 C62,-1 30,-5 3,-6 C-4,-8 -3,-16 4,-17 Z', '#FDBA74');
  for (const d of ['M27,21 C31,15 31,10 29,6', 'M50,-13 C54,-8 54,-3 52,1', 'M70,14 C73,10 73,7 71,4']) line(c, d, 5, '#C2410C');
});
/** Snow at three distances: the far flakes small, slow and faint, the near ones big and soft. Each one falls and sways.
 *  at: where the flakes come down, for the ones in front of a face that must stay clear. */
function fall(c: Ctx, w: number, h: number, t: number, far: number, n: number, k = 1, cols?: number[]) {
  const [r, v, sway, a] = [[1.3, 20, 5, 0.6], [2.5, 38, 9, 0.85], [4.8, 66, 15, 0.92]][far]!;
  for (let i = 0; i < n; i++) {
    const q = i * 7 + far * 131, s = r! * (0.75 + rnd(q) * 0.6) * k, high = h + 24;
    const y = ((rnd(q + 3) * high + t * v! * k * (0.8 + rnd(q + 5) * 0.45)) % high) - 12, x = (cols?.[i] ?? ((i + rnd(q + 1)) / n) * w) + Math.sin(t * (0.7 + rnd(q + 2) * 0.7) + q) * sway! * k;
    if (far < 2) oval(c, x, y, s, s, `rgb(255 255 255 / ${a})`);
    else {
      const g = c.createRadialGradient(x, y, s * 0.55, x, y, s * 1.35);
      g.addColorStop(0, `rgb(255 255 255 / ${a})`), g.addColorStop(1, 'rgb(255 255 255 / 0)'), oval(c, x, y, s * 1.35, s * 1.35, g as unknown as string);
    }
  }
}
/** The snow Pip with his first n pieces, the last one still arriving (k from 0 to 1). */
export function snowPip(c: Ctx, n: number, k = 1) {
  const drop = (i: number, f: () => void) => {
    if (n < i) return;
    const q = n === i ? k : 1, e = ease.in(clamp(q / 0.55)), sq = q < 0.55 ? 0 : Math.sin(clamp((q - 0.55) / 0.45) * Math.PI) * 0.07;
    if (q > 0) at(c, 452, 905 - (1 - e) * 1500, 0, [1 + sq, 1 - sq], () => (c.translate(-452, -905), f()));
  };
  friend(() => {
    drop(1, () => (tube(c, SIT.tail, { belly: [0.3, 1], tip: true }), lower(c)));
    drop(2, () => upper(c));
    drop(3, () => (c.save(), c.clip(new Path2D(MASK)), tube(c, SIT.spine, { belly: [-0.62, 0.62] }), c.restore(), line(c, LIP, 7)));
    if (n >= 8) drop(8, () => scarf(451, 462)(c));
    drop(4, () => skull(c));
  }, SNOWY);
  drop(5, () => [370, 532].forEach((x) => (oval(c, x, 214, 30, 32, '#2B2140', 0, 8), oval(c, x - 9, 202, 8, 9, '#fff'))));
  drop(7, () => COALS.forEach(([x, y]) => oval(c, x, y - 12, 11, 10, '#2B2140')));
  drop(6, () => carrot(c));
  drop(9, () => beanie('#8B5CF6', '#FFFFFF')(c));
}
export const snowScene = (n: number): Draw => (c, t) => {
  const g = c.createLinearGradient(0, 0, 0, 300);
  g.addColorStop(0, '#3B2A7E'), g.addColorStop(0.62, '#8B6FD6'), g.addColorStop(1, '#F1B6D8');
  (c.fillStyle = g), c.fillRect(0, 0, 390, 300);
  fall(c, 390, 300, t, 0, 34);
  fill(c, 'M0,206 C70,176 130,190 196,200 C270,210 330,178 390,192 V300 H0 Z', '#CFC4F3');
  fall(c, 390, 300, t, 1, 20);
  fall(c, 390, 300, t + 7, 2, 7);
  fill(c, 'M0,238 C90,212 170,222 236,228 C300,234 350,216 390,222 V300 H0 Z', '#F4F1FF');
  const k = n ? clamp((t - 0.5) / 0.9) : 1, land = t > 1 && t < 1.5;
  // before the first piece: a faint idea of what he will be
  if (n) oval(c, 160, 270, 74, 7, `rgb(76 59 140 / ${0.25 * (n > 1 ? 1 : k)})`);
  fade(c, n ? 1 : 0.2, () => at(c, 160 - 452 * 0.246, 270 - 905 * 0.246, 0, 0.246, () => snowPip(c, n || 9, k)));
  if (n && t > 1) for (let i = 0; i < 12; i++) {
    const q = clamp((t - 1) / 0.6), a = Math.PI + (i / 11) * Math.PI;
    if (q < 1) oval(c, 160 + Math.cos(a) * q * 90, 262 + Math.sin(a) * q * 40, 5 * (1 - q), 5 * (1 - q), '#fff');
  }
  const p = act([{ t: 0.4, d: 0.3, to: { look: [-10, -12], mouth: 'o' } }, { t: 1.05, d: 0.2, e: 'out', to: { all: [0, -80, 0, 0.96, 1.06], eyes: 'happy', mouth: 'laugh', blush: 1, look: [-12, 0] } }, { t: 1.27, d: 0.2, e: 'in', to: { all: [0, 0, 0, 1.06, 0.93] } }, { t: 1.48, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }, { t: 2.2, d: 0.3, to: { eyes: 'open', mouth: 'grin', look: [-9, 0] } }], n ? t : 0, pose({ look: [-10, 0] }));
  put(c, 306, 284, 0.15, alive(p, t), { hat: beanie(), neck: scarf(451, 462, SK) });
  if (land) glow(c, 160, 250, 60, W, 0.4);
  fall(c, 390, 300, t, 2, 6, 1, [20, 62, 86, 226, 246, 372]);
};

/** The same, very small: no scenery, only him. */
export const snowMini = (n: number): Draw => (c, t) => {
  const g = c.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, '#4A369A'), g.addColorStop(1, '#A78BDD'), (c.fillStyle = g), c.fillRect(0, 0, 64, 64);
  fill(c, 'M0,50 C16,44 44,46 64,50 V64 H0 Z', '#F4F1FF');
  at(c, 31 - 452 * 0.055, 58 - 905 * 0.055, 0, 0.055, () => (fade(c, n ? 1 : 0.25, () => snowPip(c, n || 9, 1))));
  fall(c, 64, 64, t, 2, 5, 0.36, [6, 14, 47, 53, 60]);
};

// ---------- freezes -= 1 ---------- 390 by 280
/** Cracks in the ice, each one from the edge inwards. */
const CRACKS: [number, number][][] = [[[-70, -112], [-42, -102], [-34, -78], [-10, -66]], [[50, -60], [32, -66], [22, -46], [2, -52], [-12, -34]], [[8, -150], [14, -126], [-4, -112], [6, -90], [-10, -66]], [[-42, 0], [-34, -24], [-12, -34], [-10, -66]]];
export const THAW = 1.25;
/** The flame has been kept in ice since the day they missed. Spending the freeze lets it out, still burning. */
export const thaw = (n: number): Draw => (c, t, u) => {
  const out = u > THAW, f = go(u, THAW, 0.75, 'spring'), hue = n < 7 ? 0 : n < 14 ? 1 : n < 30 ? 2 : 3, shake = u > 0.5 && !out ? Math.sin(u * 58) * 2.6 * clamp((u - 0.5) / 0.7) : 0;
  oval(c, 104, 262, 66, 7, 'rgb(23 17 31 / .16)');
  if (out) {
    // what is left of the ice
    fade(c, 0.9, () => oval(c, 104, 260, 74 * go(u, THAW, 0.5), 8 * go(u, THAW, 0.5), '#BFDBFE'));
    glow(c, 104, 172, 106, FLAMES[hue]![1], 0.65 * f);
    flame(c, 104, 252, mix(1.02, 1.5, f), t, hue, 0.4, u > THAW + 0.45 ? String(n) : '');
    for (let i = 0; i < 13; i++) {
      const q = u - THAW, a = -Math.PI * (0.06 + (i / 12) * 0.88), v = 120 + rnd(i + 4) * 130, x = 104 + (rnd(i + 7) - 0.5) * 80 + Math.cos(a) * v * q, y = 176 + (rnd(i + 2) - 0.5) * 100 + Math.sin(a) * v * q + 520 * q * q, r = 7 + rnd(i + 5) * 9;
      if (y < 272) at(c, x, y, q * (rnd(i) - 0.5) * 14, 1, () => both(c, `M${-r},${r * 0.5} L${-r * 0.3},${-r} L${r},${-r * 0.35} L${r * 0.45},${r * 0.9} Z`, i % 3 ? '#DBEAFE' : '#93C5FD', 3));
    }
    burst(c, 104, 180, u - THAW, 22, 170);
  } else at(c, 104 + shake, 256, 0, 1, () => {
    flame(c, -8, -14, 1.02, 0, hue, 0.4);
    const g = c.createLinearGradient(-70, -150, 50, 0);
    g.addColorStop(0, 'rgb(239 246 255 / .74)'), g.addColorStop(0.5, 'rgb(147 197 253 / .42)'), g.addColorStop(1, 'rgb(96 165 250 / .62)');
    both(c, 'M50,-150 L78,-174 V-24 L50,0 Z', 'rgb(96 150 235 / .8)', 5);
    both(c, 'M-70,-150 L-42,-174 H78 L50,-150 Z', 'rgb(248 251 255 / .92)', 5);
    both(c, 'M-70,-150 H50 V0 H-70 Z', g, 5);
    line(c, 'M-55,-130 V-90', 8, 'rgb(255 255 255 / .92)'), line(c, 'M-55,-72 V-67', 8, 'rgb(255 255 255 / .92)'), line(c, 'M22,-18 H34', 6, 'rgb(255 255 255 / .8)');
    CRACKS.forEach((k, i) => {
      const p = clamp((u - 0.5 - i * 0.16) / 0.22) * (k.length - 1);
      if (p <= 0) return;
      let d = `M${k[0]}`;
      for (let j = 1; j < k.length; j++) {
        const q = clamp(p - j + 1), [ax, ay] = k[j - 1]!, [bx, by] = k[j]!;
        if (q > 0) d += ` L${mix(ax, bx, q)},${mix(ay, by, q)}`;
      }
      line(c, d, 6, '#fff'), line(c, d, 2.5, '#5B7FC7');
    });
  });
  const p = act(
    [
      { t: 0.5, d: 0.2, to: { eyes: 'wide', head: [447, 396, -0.06, 1] } },
      { t: THAW, d: 0.14, e: 'out', to: { all: [0, 0, 0, 1.09, 0.88] } },
      { t: THAW + 0.14, d: 0.26, e: 'out', to: { all: [0, -120, 0, 0.95, 1.07], eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(860, 430, 14) } },
      { t: THAW + 0.4, d: 0.22, e: 'in', to: { all: [0, 0, 0, 1.07, 0.92] } },
      { t: THAW + 0.62, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } },
      { t: THAW + 1.4, d: 0.4, to: { eyes: 'sparkle', mouth: 'smile', look: [-9, 0], head: [451, 392, 0, 1] } },
    ],
    u, pose({ look: [-13, 2], mouth: 'o' }),
  );
  put(c, 266, 258, 0.24, alive(p, t, out ? 0.7 : 0.4));
};

// ---------- pip.wake_up() ---------- 390 by 290
export const WAKE = 1.35;
const NOD = curve([[452, 690, 92], [452, 626, 88], [450, 566, 70], [446, 508, 63]]);
/** Asleep through the night in the window. The loop ends, the sun comes up and his nightcap flies off. */
export const wakeUp: Draw = (c, t, u) => {
  const up = u > WAKE, sun = go(u, WAKE, 1, 'out'), X = 195, Y = 136, R = 124;
  c.save();
  const disc = new Path2D();
  disc.arc(X, Y, R, 0, 7), c.clip(disc);
  const sky = (a: string, b: string) => {
    const g = c.createLinearGradient(0, Y - R, 0, Y + R);
    return g.addColorStop(0, a), g.addColorStop(1, b), g;
  };
  c.fillStyle = sky('#1E1B4B', '#4C46A8'), c.fillRect(X - R, Y - R, R * 2, R * 2);
  for (let i = 0; i < 16; i++) fade(c, 0.45 + 0.4 * Math.sin(t * 1.6 + i * 2), () => oval(c, X - R + rnd(i) * R * 2, Y - R + rnd(i + 20) * 150, 1.1 + rnd(i + 3) * 1.1, 1.1 + rnd(i + 3) * 1.1, W));
  at(c, X - 62, Y - 58 + sun * 60, -0.35, 1, () => fill(c, 'M10,-24 C-16,-22 -26,8 -10,22 C0,31 18,28 24,16 C6,20 -8,2 10,-24 Z', '#FDE68A'));
  fade(c, sun, () => ((c.fillStyle = sky('#7DD3FC', '#FEF3C7')), c.fillRect(X - R, Y - R, R * 2, R * 2)));
  if (sun > 0) glow(c, X + 82, Y + 74 - sun * 122, 70, '#FDE047', 0.8 * sun), oval(c, X + 82, Y + 74 - sun * 122, 21, 21, GO);
  c.restore();
  const p = act(
    [
      { t: WAKE, d: 0.2, e: 'out', to: { eyes: 'wide', mouth: 'o', all: [0, 0, 0, 1.08, 0.9] } },
      { t: WAKE + 0.16, d: 0.34, e: 'back', to: { spine: SIT.spine, head: [451, 392, 0, 1], all: [0, -90, 0, 0.95, 1.07] } },
      { t: WAKE + 0.5, d: 0.2, e: 'in', to: { all: [0, 0, 0, 1.07, 0.92] } },
      { t: WAKE + 0.7, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } },
      { t: WAKE + 1.1, d: 0.3, to: { eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(870, 420, 14) } },
      { t: WAKE + 2.3, d: 0.4, to: { eyes: 'sparkle', mouth: 'smile', tail: SIT.tail } },
    ],
    u, pose({ eyes: 'shut', mouth: 'sleep', spine: NOD, head: [446, 508 + Math.sin(t * 1.5) * 7, 0.13, 1] }),
  );
  put(c, X, 268, 0.27, up ? alive(p, t, 0.7) : p, { hat: up ? undefined : nightcap });
  if (!up) for (let i = 0; i < 3; i++) {
    const k = (t * 0.3 + i / 3) % 1;
    fade(c, Math.sin(k * Math.PI), () => text(c, 'z', 264 + k * 22 + Math.sin(k * 6 + i) * 4, 112 - k * 50, 15 + k * 15, { w: 800, f: '#E0E7FF' }));
  }
  // up and over his head, then down behind the code
  const q = u - WAKE;
  if (up && q < 1.5) at(c, X - q * 128, 94 - q * 320 + q * q * 400, 0.13 - q * 4.4, 0.27, () => (c.translate(-451, -110), nightcap(c)));
};

// ---------- the whole course ---------- 390 by 290
/** One star for each unit, lit left to right. Then the cap goes up, and he is standing where it lands. */
export const grad = (units: number): Draw => (c, t, u) => {
  const TOSS = 1.5, X = 195, Y = 276, z = 0.215, air = clamp((u - TOSS) / 1.25), flying = u > TOSS && air < 1;
  glow(c, X, 180, 150, '#A78BFA', 0.55);
  for (let i = 0; i < units; i++) {
    const a = mix(200, 340, i / Math.max(1, units - 1)) * (Math.PI / 180), k = u < 0 ? 0 : go(u, 0.1 + i * 0.1, 0.45, 'back'), on = k > 0;
    at(c, X + Math.cos(a) * 172, 216 + Math.sin(a) * 172, Math.sin(t * 1.4 + i) * 0.08, on ? mix(0.5, 1, k) : 1, () => (on ? both(c, star(16, 0.52), GO, 3.5) : (fill(c, star(16, 0.52), 'rgb(23 17 31 / .13)'))));
  }
  const p = act(
    [
      { t: 0.1, d: 0.3, to: { look: [0, -13], mouth: 'o' } },
      { t: TOSS - 0.16, d: 0.16, e: 'out', to: { all: [0, 0, 0, 1.09, 0.88] } },
      { t: TOSS, d: 0.26, e: 'out', to: { all: [0, -70, 0, 0.95, 1.07], eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(870, 420, 14) } },
      { t: TOSS + 0.26, d: 0.22, e: 'in', to: { all: [0, 0, 0, 1.06, 0.93] } },
      { t: TOSS + 0.48, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } },
      { t: TOSS + 1.25, d: 0.1, e: 'out', to: { all: [0, 0, 0, 1.05, 0.95] } },
      { t: TOSS + 1.35, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1], eyes: 'star', mouth: 'big' } },
    ],
    u, pose({}),
  );
  const cap = (d: Ctx) => gradcap(d);
  put(c, X, Y, z, alive(p, t, 0.6), { hat: flying ? () => undefined : cap });
  if (flying) at(c, X + Math.sin(air * Math.PI) * 6, Y - (905 - 110) * z - Math.sin(air * Math.PI) * 74, air * Math.PI * 2, z, () => (c.translate(-451, -110), cap(c)));
  confetti(c, X, 56, u - TOSS - 0.1, 70, 380);
};
