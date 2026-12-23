// Pip in the small places: one drawing for each screen he turns up on, about 260 by 232, with what he is doing there.
// Each has a reason to be on its screen; the list is in BRAND.md. t is seconds since it opened.
import type { Draw } from '../moments/draw';
import { act, alive, at, bend, both, clamp, curve, ease, face, fill, friend, GO, GD, go, K, line, mix, oval, reach, SIT, SK, star, T, TD, W, type Ctx, type Pose } from './rig';
import { glow, keyboard, rnd, rr, spark, text } from './props';
import { KB, put, typing } from './scenes';

const G = 218, S = 0.2, INK = 3;
const pose = (o: Partial<Pose>): Pose => ({ ...SIT, ...o });
const fade = (c: Ctx, a: number, f: () => void) => {
  if (a <= 0.004) return;
  c.save(), (c.globalAlpha *= clamp(a)), f(), c.restore();
};
const shade = (c: Ctx, x: number, r: number) => oval(c, x, G + 1, r, 3.4, 'rgb(0 0 0 / .18)');

/** The idea has landed: the bulb over his head comes on. */
const bulb: Draw = (c, t) => {
  const on = go(t, 0.7, 0.35, 'back'), lit = t > 0.7, y = 37 + Math.sin(t * 1.8) * 1.5;
  if (lit) {
    glow(c, 118, y, 48, '#FDE047', 0.85 * clamp(on));
    for (let i = 0; i < 7; i++) {
      const a = Math.PI + (i / 6) * Math.PI, r = 25 + Math.sin(t * 4 + i) * 1.2;
      line(c, `M${118 + Math.cos(a) * r},${y + Math.sin(a) * r} L${118 + Math.cos(a) * (r + 6 * clamp(on))},${y + Math.sin(a) * (r + 6 * clamp(on))}`, 3, GD);
    }
  }
  at(c, 118, y, 0, 1, () => {
    both(c, 'M-7,13 C-7,8 -15,5 -15,-4 A15,15 0 1 1 15,-4 C15,5 7,8 7,13 Z', lit ? '#FDE68A' : '#EFEAFB', INK);
    line(c, 'M-4,10 L-5,-1 L0,3 L5,-1 L4,10', 2, lit ? GD : '#B9AED6');
    both(c, rr(-7, 13, 14, 9, 3), '#C9C2DD', INK);
  });
  const p = act([{ t: 0.65, d: 0.14, e: 'out', to: { all: [0, 0, 0, 1.07, 0.92], eyes: 'wide', mouth: 'o' } }, { t: 0.8, d: 0.35, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }, { t: 1.2, d: 0.3, to: { eyes: 'sparkle', mouth: 'smile', blush: 1 } }], t, pose({ look: [0, -13], mouth: 'side' }));
  put(c, 118, G, 0.186, alive(p, t));
};

/** A perfect Quick check: three stars arrive over his head, one after another. (Going round it, they looked dizzy.) */
const perfect: Draw = (c, t) => {
  [[74, 46, 13, -0.22], [118, 27, 18, 0], [162, 46, 13, 0.22]].forEach(([x, y, r, a], i) => {
    const k = go(t, 0.25 + i * 0.2, 0.4, 'back'), u = t - 0.35 - i * 0.2;
    if (k <= 0) return;
    glow(c, x!, y!, r! * 2.1, '#FDE047', 0.55 * clamp(k));
    at(c, x!, y! + Math.sin(t * 2.4 + i) * 1.6, a! + Math.sin(t * 1.9 + i) * 0.05, k, () => both(c, star(r!, 0.5), GO, INK));
    if (u > 0 && u < 0.5) for (let j = 0; j < 6; j++) spark(c, x! + Math.cos(j * 1.05) * (r! + 18 * u * 2), y! + Math.sin(j * 1.05) * (r! + 18 * u * 2), (0.5 - u) * 10, GO, j);
  });
  const p = act([{ t: 0.85, d: 0.25, e: 'out', to: { all: [0, -70, 0, 0.96, 1.05], eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(870, 430, 14) } }, { t: 1.1, d: 0.2, e: 'in', to: { all: [0, 0, 0, 1.06, 0.93] } }, { t: 1.3, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }], t, pose({ look: [0, -13], mouth: 'o' }));
  put(c, 118, G, 0.186, alive(p, t));
};

/** His code just passed, so he is still typing, fast enough to make sparks. */
const KEYS: [number, number][] = [[1, 4], [0, 5], [1, 6], [0, 4], [1, 5], [0, 3], [1, 7], [0, 5]];
const works: Draw = (c, t) => {
  const each = 0.12, press = typing(t % (KEYS.length * each), KEYS, 0, each);
  const p = pose({ eyes: 'happy', mouth: 'laugh', blush: 1, ...(press ? { tail: press.tail } : {}) });
  put(c, 118, G - 12, S, alive({ ...p, head: [451, 392 + Math.abs(Math.sin(t * 13)) * 7, Math.sin(t * 6.5) * 0.03, 1] }, t, 0.2), { tailFront: true, front: (d) => at(d, KB.x, KB.y, 0, KB.s, () => keyboard(d, press?.key)) });
  for (let i = 0; i < 12; i++) {
    const k = (t * 1.5 + rnd(i)) % 1, right = i % 2, a = right ? -0.15 - rnd(i + 5) * 0.75 : Math.PI + 0.15 + rnd(i + 5) * 0.75, v = 18 + rnd(i + 9) * 26;
    spark(c, 118 + (right ? 62 : -62) + Math.cos(a) * v * k, 184 + Math.sin(a) * v * k, (1 - k) * 7, [GO, T, SK][i % 3], a);
  }
};

/** Keeping an alarm clock balanced on his head. It rings now and then. */
const bell: Draw = (c, t) => {
  const cyc = t % 3.2, ring = cyc > 1.1 && cyc < 2.1, shake = ring ? Math.sin(t * 62) * 0.07 : Math.sin(t * 1.7) * 0.03;
  const clock = (d: Ctx) => at(d, 451, 112, shake, 1, () => {
    line(d, 'M-44,-14 L-62,4 M44,-14 L62,4', 17);
    for (const s of [1, -1]) at(d, 0, -78, 0, [s, 1], () => (line(d, 'M46,-62 L56,-78', 14), at(d, 60, -76, 0.72, 1, () => both(d, 'M-36,8 C-36,-34 36,-34 36,8 Z', TD, 11))));
    line(d, 'M0,-150 V-166', 13), oval(d, 0, -170, 13, 11, GO, 0, 9);
    oval(d, 0, -78, 76, 76, T, 0, 12), oval(d, 0, -78, 54, 54, W, 0, 7);
    line(d, 'M0,-78 V-110 M0,-78 L22,-66', 10), oval(d, 0, -78, 7, 7, K);
  });
  const p = pose({ eyes: ring ? 'wide' : 'open', mouth: ring ? 'o' : 'grin', look: [0, -13], blush: 0.7 });
  put(c, 118, G, S * 0.94, alive(p, t, 0.6), { hat: clock });
  if (ring) for (const s of [1, -1]) for (const r of [0, 1]) line(c, `M${118 + s * (32 + r * 9)},${36 - r * 5} Q${118 + s * (38 + r * 10)},${46} ${118 + s * (32 + r * 9)},${56 + r * 5}`, 3, '#A78BFA');
};

/** Straight up on his own side, so two of them never cross. */
const up = (x: number, y: number) => bend([640, 810], [x - 6, 842], [x - 4, mix(810, y, 0.45)], [x, y], 50, 16);
/** Two snakes, one high five. 340 wide */
const five: Draw = (c, t) => {
  const cyc = t % 2.6, hit = cyc < 0.45 ? ease.in(cyc / 0.45) : 1 - ease.io(clamp((cyc - 1.1) / 0.9)), hold = cyc > 0.45 && cyc < 1.3;
  const one = (f: number) => {
    const p = pose({ tail: up(mix(790, 834, hit), mix(590, 400, hit)), eyes: hold ? 'happy' : 'open', mouth: hold ? 'laugh' : 'grin', blush: 1, look: [10, -3], all: [0, hold ? -Math.sin(((cyc - 0.45) / 0.85) * Math.PI) * 30 : 0, 0, 1, 1] });
    put(c, 92, G, S, alive(p, t + f, 0.35));
  };
  one(0);
  friend(() => at(c, 340, 0, 0, [-1, 1], () => one(0)));
  const u = cyc - 0.45;
  if (u > 0) for (let i = 0; i < 12; i++) {
    const k = clamp(u / 0.7), a = (i / 12) * 6.28;
    if (k < 1) spark(c, 170 + Math.cos(a) * (9 + 30 * ease.out(k)), 108 + Math.sin(a) * (9 + 30 * ease.out(k)), (1 - k) * 8, [GO, T, SK, '#8B5CF6'][i % 4], a);
  }
};

/** Holding out a name tag, with their name on it as they type. 290 wide */
export const tag = (name: string): Draw => (c, t) => {
  const p = pose({ tail: reach(900, 640, 14), mouth: name ? 'smile' : 'grin', eyes: name ? 'sparkle' : 'open', look: [12, 4], blush: name ? 1 : 0.5 });
  put(c, 96, G, S, alive(p, t, 0.6));
  at(c, 216, 128 + Math.sin(t * 2) * 1.5, 0.05, 1, () => {
    both(c, rr(-56, -36, 112, 72, 11), W, INK);
    c.save(), c.clip(rr(-56, -36, 112, 72, 11)), fill(c, 'M-56,-36 H56 V-12 H-56 Z', '#8B5CF6'), c.restore();
    line(c, rr(-56, -36, 112, 72, 11), INK);
    text(c, 'my name is', 0, -20, 12, { f: W, w: 650 });
    const s = name.trim();
    let size = 24;
    c.font = `700 ${size}px 'Geist Variable',Geist,system-ui,sans-serif`;
    const wide = c.measureText(s).width;
    if (wide > 94) size = Math.max(9, (size * 94) / wide);
    if (s) text(c, s.length > 22 ? `${s.slice(0, 21)}…` : s, 0, 12 + size * 0.34, size, { f: K, w: 700 });
    else if (t % 1 < 0.55) line(c, 'M-34,2 V22', 3, '#8B5CF6');
    if (!s) line(c, 'M-34,27 H34', 2, '#CFC6E6');
  });
};

const key = (c: Ctx) => {
  both(c, 'M-5,14 H5 V74 H-5 Z M5,50 H18 V59 H5 Z M5,64 H15 V73 H5 Z', GO, INK);
  fill(c, 'M-3.5,16 H3.5 V72 H-3.5 Z', GO);
  c.beginPath(), c.arc(0, 0, 14, 0, 7), (c.lineWidth = 13), (c.strokeStyle = K), c.stroke(), (c.lineWidth = 7.5), (c.strokeStyle = GO), c.stroke();
};
/** The recovery code: he is minding a gold key. */
const keep: Draw = (c, t) => {
  put(c, 100, G, S, alive(pose({ tail: reach(900, 520, 14), eyes: 'sparkle', mouth: 'smile', look: [12, -2], blush: 1 }), t, 0.5));
  at(c, 192, 84 + Math.sin(t * 2.2) * 2, Math.sin(t * 1.6) * 0.06, 1, () => key(c));
  const k = (t % 2.4) / 0.6;
  if (k < 1) spark(c, 203, 74, Math.sin(k * Math.PI) * 10, W, k);
};

/** Looking for it with a torch. The light finds a key on the floor. 300 wide */
const search: Draw = (c, t) => {
  const a = 0.66 + Math.sin(t * 1.1) * 0.28, x = 172, y = 122, found = a > 0.78;
  at(c, x, y, a, 1, () => {
    const g = c.createLinearGradient(0, 0, 138, 0);
    g.addColorStop(0, 'rgb(253 224 71 / .9)'), g.addColorStop(1, 'rgb(253 224 71 / 0)'), fill(c, 'M20,-9 L138,-38 V38 L20,9 Z', g);
  });
  at(c, 236, 209, 1.45, 0.5, () => fade(c, found ? 1 : 0.4, () => key(c)));
  put(c, 88, G, S, alive(pose({ tail: reach(850, 440, 14), eyes: found ? 'sparkle' : 'open', mouth: found ? 'smile' : 'o', look: [13, mix(-4, 12, clamp((a - 0.38) / 0.56))], blush: found ? 1 : 0.3 }), t, 0.3));
  at(c, x, y, a, 1, () => (both(c, rr(-24, -7, 32, 14, 4), '#4C3A82', INK), both(c, 'M8,-7 L22,-12 V12 L8,7 Z', SK, INK), oval(c, -8, -2, 3, 2.4, T)));
};

/** Their note is on its way: a paper plane he has just let go of. 290 wide */
const sent: Draw = (c, t) => {
  const P0 = [178, 122], P1 = [200, 178], P2 = [240, 156], P3 = [254, 50], k = go(t, 0.35, 1.3, 'io');
  const on = (q: number) => [0, 1].map((i) => (1 - q) ** 3 * P0[i]! + 3 * (1 - q) ** 2 * q * P1[i]! + 3 * (1 - q) * q * q * P2[i]! + q ** 3 * P3[i]!) as [number, number];
  for (let q = 0.05; q < k - 0.1; q += 0.075) oval(c, ...on(q), 1.9, 1.9, '#A78BFA');
  const [x, y] = on(k), [bx, by] = on(Math.max(0, k - 0.02)), turn = k > 0.02 ? Math.atan2(y - by, x - bx) : -0.4;
  put(c, 92, G, S, alive(act([{ t: 0.1, d: 0.25, e: 'out', to: { tail: reach(880, 420, 14) } }, { t: 0.7, d: 0.4, to: { eyes: 'sparkle', mouth: 'smile', blush: 1, look: [12, -9] } }], t, pose({ tail: reach(850, 560, 14), look: [12, 0] })), t, 0.6));
  at(c, x, y + (k >= 1 ? Math.sin(t * 2.4) * 2.5 : 0), turn, 1.05, () => (both(c, 'M24,0 L-20,-17 L-11,0 Z', W, INK), both(c, 'M24,0 L-20,15 L-11,0 Z', '#DDD3FA', INK)));
};

/** Out of charge for today, and so is he. 270 wide */
const NOD = curve([[452, 690, 92], [452, 626, 88], [450, 566, 70], [446, 508, 63]]);
const empty: Draw = (c, t) => {
  put(c, 92, G, S, alive(pose({ eyes: 'shut', mouth: 'sleep', spine: NOD, head: [446, 508 + Math.sin(t * 1.5) * 7, 0.1, 1] }), t, 0.5));
  shade(c, 218, 24);
  both(c, rr(208, 134, 20, 10, 3), '#C9C2DD', INK), both(c, rr(197, 142, 42, 75, 9), '#F7F4FF', INK);
  fade(c, 0.45 + 0.55 * Math.sin(t * 2.6) ** 2, () => fill(c, rr(202, 203, 32, 9, 3), '#EF4444'));
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.3 + i / 3) % 1;
    fade(c, Math.sin(k * Math.PI), () => text(c, 'z', 132 + k * 26 + Math.sin(k * 7) * 3, 92 - k * 48, 13 + k * 9, { f: '#8B5CF6', w: 800 }));
  }
};

/** The line has come apart, and he has one end of it. 290 wide */
const unplugged: Draw = (c, t) => {
  const right = Math.sin(t * 1.1) > 0, wire = (d: string) => (line(c, d, 10), line(c, d, 4.5, '#5B8DEF'));
  wire('M-8,216 C30,216 4,150 26,148'), wire('M298,216 C262,216 288,150 262,148');
  put(c, 140, G, S, alive(pose({ tail: reach(860, 640, 14), eyes: 'open', mouth: 'side', look: [right ? 13 : -13, 5] }), t, 0.5));
  at(c, 46, 148, 0, 1, () => (both(c, rr(-20, -14, 32, 28, 7), '#EDE6FF', INK), line(c, 'M12,-5 H4 M12,5 H4', 3.6)));
  at(c, 236, 148, 0, 1, () => (line(c, 'M-14,-6 H-25 M-14,6 H-25', 7.5), line(c, 'M-14,-6 H-25 M-14,6 H-25', 3.4, '#D9D3EA'), both(c, rr(-14, -14, 34, 28, 7), GO, INK)));
  if (t % 1.7 < 0.28) for (const x of [66, 203]) line(c, `M${x},138 l4,-8 M${x + 1},148 h7 M${x},158 l4,8`, 2.6, GD);
};

/** One line at a time, through a big magnifying glass. */
const loupe: Draw = (c, t) => {
  const x = 524 + Math.sin(t * 0.9) * 14, y = 214, look: [number, number] = [Math.sin(t * 0.9) * 9, 4];
  const p = pose({ tail: reach(724, 452, 15), mouth: 'grin', look, blush: 0.6 });
  put(c, 104, G, S, alive({ ...p, eyes: 'open' }, t, 0), {
    tailFront: true,
    hat: (d) => {
      line(d, `M${x + 62},${y + 74} L${x + 178},${y + 218}`, 44), line(d, `M${x + 62},${y + 74} L${x + 178},${y + 218}`, 22, TD);
      d.save(), d.beginPath(), d.arc(x, y, 98, 0, 7), d.clip();
      fill(d, 'M0,0 H1000 V600 H0 Z', '#C9B6FF');
      at(d, x, y, 0, 1.62, () => (d.translate(-532, -y), face(d, { ...p, lid: 0, mouth: 'none' })));
      d.restore();
      d.beginPath(), d.arc(x, y, 98, 0, 7), (d.lineWidth = 34), (d.strokeStyle = K), d.stroke(), (d.lineWidth = 15), (d.strokeStyle = GO), d.stroke();
      line(d, `M${x - 62},${y - 34} Q${x - 50},${y - 60} ${x - 24},${y - 70}`, 12, 'rgb(255 255 255 / .85)');
    },
  });
};

/** A good score on the practice test. */
const diploma: Draw = (c, t) => {
  const hop = Math.abs(Math.sin(t * 3)) * 22;
  put(c, 104, G, S, alive({ ...pose({ tail: reach(860, 420, 15), eyes: 'happy', mouth: 'laugh', blush: 1 }), all: [0, -hop, 0, 1, 1] }, t, 0.6), {
    hold: (d, x, y) => at(d, x, y - 18, -0.28 + Math.sin(t * 3) * 0.07, 1, () => {
      both(d, rr(-104, -34, 208, 68, 16), '#FFF6DF', 13), oval(d, 100, 0, 17, 34, '#F0DDB0', 0, 11), line(d, 'M-78,-12 H-34 M34,-12 H70', 6, '#E3CE9B');
      both(d, 'M-15,-36 H15 V36 H-15 Z', TD, 9), both(d, 'M-4,8 L-34,74 L-8,64 L4,84 L16,64 L40,72 L8,8 Z', TD, 9), oval(d, 2, 4, 21, 21, T, 0, 9);
    }),
  });
};

/** Not there yet: he hops on a big retry key, it sinks under him, and its arrow goes round. */
const again: Draw = (c, t) => {
  const X = 130, u = (t % 2.8) - 0.6, jump = u > 0 && u < 0.5 ? Math.sin((u / 0.5) * Math.PI) : 0, v = u - 0.5;
  const down = v < 0 ? 0 : v < 0.07 ? v / 0.07 : clamp(1 - (v - 0.2) / 0.22), turn = go(v, 0, 0.8) * Math.PI * 2, top = G - 74 + down * 13;
  shade(c, X, 76);
  // the key: a skirt that stays put, and a cap that sinks into it
  both(c, rr(X - 68, G - 56, 136, 56, 17), '#5B34C9', INK);
  both(c, rr(X - 68, top, 136, 58, 17), '#FFFFFF', INK);
  at(c, X, top + 34, turn, 1, () => {
    const a = -Math.PI / 2 + 0.3, r = 14;
    c.beginPath(), c.arc(0, 0, r, a + 0.62, a + Math.PI * 2 - 0.42), (c.lineWidth = 6), (c.lineCap = 'round'), (c.strokeStyle = '#7C3AED'), c.stroke();
    at(c, Math.cos(a - 0.42) * r, Math.sin(a - 0.42) * r, a - 0.42 + Math.PI / 2, 1, () => both(c, 'M-1,-9 L12.5,0 L-1,9 Z', '#7C3AED', 2.5, '#7C3AED'));
  });
  const flat = v > 0 && v < 0.3 ? Math.sin((v / 0.3) * Math.PI) * 0.07 : 0;
  put(c, X, top + 5, 0.142, alive(pose({ all: [0, -jump * 150, 0, 1 + flat, 1 - flat], eyes: v > 0.05 && v < 1.2 ? 'happy' : 'open', mouth: v > 0.05 && v < 1.2 ? 'laugh' : 'smile', blush: 1 }), t, 0.3));
};

/** An extra set is finished: the last block goes on the tower. 290 wide */
const tower: Draw = (c, t) => {
  const DROP = 0.9, u = go(t, DROP, 0.28, 'in'), up = go(t, DROP + 0.3, 0.5), X = 230;
  shade(c, X, 28);
  const block = (s: string, f: string) => (both(c, rr(-18.5, -18.5, 37, 37, 8), f, INK), text(c, s, 0, 5, 15, { mono: true, w: 800, f: K, ls: 0.06 }));
  put(c, 92, G, S, alive(act([{ t: DROP + 0.3, d: 0.4, to: { eyes: 'happy', mouth: 'laugh', blush: 1, all: [0, -34, 0, 1, 1] } }, { t: DROP + 0.7, d: 0.4, e: 'spring', to: { all: [0, 0, 0, 1, 1] } }, { t: DROP + 1.6, d: 0.3, to: { eyes: 'sparkle', mouth: 'smile' } }], t, pose({ tail: reach(1070, mix(270, 210, up), 14), look: [13, -5], mouth: 'o' })), t, 0.25));
  [['[]', '#93C5FD'], ['()', '#F9A8D4']].forEach(([q, f], i) => at(c, X + (i ? 2 : 0), G - 19 - i * 38, i ? 0.03 : 0, 1, () => block(q!, f!)));
  at(c, X - 1, mix(82, G - 95, u), mix(-0.14, -0.02, u), 1, () => block('{}', '#FDE68A'));
  if (t > DROP + 0.28 && t < DROP + 0.8) for (let i = 0; i < 8; i++) {
    const k = (t - DROP - 0.28) / 0.52, a = (i / 8) * 6.28;
    spark(c, X + Math.cos(a) * 36 * k, G - 95 + Math.sin(a) * 36 * k, (1 - k) * 8, GO, a);
  }
};

export const SPOTS = { bulb, perfect, works, bell, five, tag: tag(''), keep, search, sent, empty, unplugged, loupe, diploma, again, tower };
export type SpotId = keyof typeof SPOTS;
/** How wide each one is; they are all 232 tall. */
export const WIDE: Partial<Record<SpotId, number>> = { five: 340, tag: 290, search: 300, sent: 290, empty: 270, unplugged: 290, tower: 290 };
