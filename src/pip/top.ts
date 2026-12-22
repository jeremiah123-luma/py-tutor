// Pip on the path, seen from above on his round stone: one little act per unit, saying what the unit teaches.
import { above, at, BE, both, clamp, ease, fill, friend, GD, GO, H, K, line, oval, S, SK, star, T, TD, W, type Ctx } from './rig';
import { chef, coin, glasses, hardhat, phones, rr, text, tile } from './props';

type Act = (c: Ctx, t: number) => void;
const loop = (t: number, len: number) => (t % len) / len;
/** the grey-dark stone every other stop on the path is made of */
export function stone(c: Ctx, f = '#2B2B2E', edge = '#19191B') {
  oval(c, 0, 116, 330, 238, edge);
  oval(c, 0, 84, 330, 238, f);
  oval(c, 0, 84, 296, 210, 'rgb(255 255 255 / .035)');
}
const basics: Act = (c, t) => {
  const k = loop(t, 3.2), drop = ease.in(clamp((k - 0.25) / 0.22)), up = k > 0.62 ? ease.back(clamp((k - 0.62) / 0.2)) : 0;
  above(c, {
    t, look: [0, k < 0.55 ? 8 : -7], mouth: k > 0.45 && k < 0.8 ? 'big' : 'grin',
    over: () => {
      at(c, 0, 262, 0, 1, () => {
        both(c, 'M-92,-52 L-64,-92 H64 L92,-52 Z', '#4B2E12', 11);
        if (up < 1) at(c, 0, -190 + drop * 128, Math.sin(t * 2) * 0.12 * (1 - drop), 1, () => k < 0.5 && tile(c, '5', 78, GO));
        both(c, rr(-96, -54, 192, 104, 14), '#D9A05B', 12);
        fill(c, rr(-90, 12, 180, 32, 10), '#B87A3A');
        both(c, rr(-44, -34, 88, 66, 14), W, 8);
        text(c, k > 0.5 ? '5' : 'x', 0, 15, 50 + (up > 0 && up < 1 ? 16 * (1 - up) : 0), { mono: true, w: 700, f: K, ls: 0 });
      });
    },
  });
};
const strings: Act = (c, t) => {
  const word = ['p', 'y', 't', 'h', 'o', 'n'];
  above(c, {
    t, look: [Math.sin(t * 1.4) * 8, 9], mouth: 'grin',
    over: () => {
      line(c, 'M-262,150 C-190,300 190,300 262,150', 9);
      line(c, 'M-262,150 C-190,300 190,300 262,150', 3, H);
      word.forEach((l, i) => {
        const u = (i + 0.75) / 6.5, x = -262 + u * 524, y = 150 + 4 * u * (1 - u) * 112, hop = Math.max(0, Math.sin(t * 3.2 - i * 0.75)) ** 6;
        at(c, x, y + 8 - hop * 26, (u - 0.5) * -0.7, 1 + hop * 0.08, () => tile(c, l, 72, [GO, T, SK][i % 3]));
      });
    },
  });
};
const branching: Act = (c, t) => {
  const k = Math.sin(t * 1.5), left = k < 0;
  above(c, {
    t, look: [k * 14, 4], tilt: k * 0.13, mouth: 'side', brows: 6,
    over: () => at(c, 0, 318, 0, 1.3, () => {
      both(c, rr(-13, -124, 26, 134, 9), '#8A5A2B', 10);
      for (const s of [-1, 1]) at(c, 0, s < 0 ? -90 : -36, 0, [s * (left === s < 0 ? 1.08 : 1), left === s < 0 ? 1.08 : 1], () => both(c, 'M-20,-25 H112 L144,0 L112,25 H-20 Z', left === s < 0 ? GO : BE, 9));
      text(c, 'if', -62, -78, 36, { mono: true, w: 700, f: K, ls: 0 });
      text(c, 'else', 56, -25, 33, { mono: true, w: 700, f: K, ls: -0.04 });
    }),
  });
};
const loops: Act = (c, t) => {
  above(c, {
    t, eyes: 'shut', mouth: 'smile', tilt: Math.sin(t * 5) * 0.09, hat: phones,
    under: () => {
      oval(c, 0, 84, 318, 228, '#17131F', 0, 10);
      for (const r of [0.95, 0.88]) (c.beginPath(), c.ellipse(0, 84, 318 * r, 228 * r, 0, 0, 7), (c.lineWidth = 3), (c.strokeStyle = '#3A3150'), c.stroke());
      at(c, 0, 84, 0, [1, 0.72], () => {
        for (const o of [0, Math.PI]) (c.beginPath(), c.arc(0, 0, 300, t * 2.4 + o, t * 2.4 + o + 0.5), (c.lineWidth = 16), (c.strokeStyle = 'rgb(255 255 255 / .28)'), c.stroke());
      });
    },
  });
};
const functions: Act = (c, t) => {
  const a = t * 5;
  above(c, {
    t, look: [Math.cos(a) * 5, 10], mouth: 'grin', hat: chef,
    over: () => at(c, 0, 272, 0, 1, () => {
      oval(c, 0, -34, 112, 40, '#F9A8D4', 0, 11);
      oval(c, Math.cos(a) * 34, -34 + Math.sin(a) * 9, 48, 15, '#FBCFE8');
      at(c, Math.cos(a) * 44, -40 + Math.sin(a) * 11, 0.34 + Math.cos(a) * 0.12, 1, () => (line(c, 'M0,0 V-104', 24), line(c, 'M0,0 V-104', 9, '#D9A05B')));
      both(c, 'M-116,-34 C-108,44 -60,66 0,66 C60,66 108,44 116,-34 C70,18 -70,18 -116,-34 Z', SK, 11);
      text(c, 'def', 0, 50, 34, { mono: true, w: 700, f: K, ls: 0 });
    }),
  });
};
const methods: Act = (c, t) => {
  const k = loop(t, 2.6), big = k > 0.45, pop = big ? ease.spring(clamp((k - 0.45) / 0.4)) : 1;
  above(c, {
    t, look: [9, 7], mouth: big ? 'big' : 'grin', eyes: big && k < 0.8 ? 'happy' : 'open',
    over: () => {
      at(c, 150, 238, 0, big ? 0.7 + 0.5 * pop : 0.72, () => tile(c, big ? 'A' : 'a', 128, big ? GO : W));
      at(c, -96, 262, -0.9 + Math.sin(clamp(k / 0.45) * Math.PI * 2) * 0.34, 1, () => {
        line(c, 'M0,60 V-80', 30), line(c, 'M0,60 V-80', 14, '#3B2A66'), line(c, 'M0,-58 V-80', 14, W);
        at(c, 0, -104, t * 1.6, 1, () => both(c, star(38), GO, 9));
      });
      if (big) for (let i = 0; i < 7; i++) {
        const r = 70 + (k - 0.45) * 230, a = (i / 7) * 6.28;
        c.globalAlpha = clamp(1.6 - (k - 0.45) * 3.4);
        at(c, 150 + Math.cos(a) * r, 238 + Math.sin(a) * r * 0.8, a, 1, () => fill(c, star(17, 0.3, 4), [T, SK, GO][i % 3]));
        c.globalAlpha = 1;
      }
    },
  });
};
const whiles: Act = (c, t) => {
  const a = t * 2.1;
  above(c, {
    t, turn: a, look: [Math.cos(a + 0.35) * 15, Math.sin(a + 0.35) * 12], mouth: 'o', eyes: 'wide', tilt: Math.cos(a + 0.35) * 0.12,
    under: () => {
      // two arrows chasing each other round the stone: the loop itself
      for (const o of [0, Math.PI]) {
        const e = a + o, x = Math.cos(e) * 312, y = 80 + Math.sin(e) * 224, dir = Math.atan2(Math.cos(e) * 224, -Math.sin(e) * 312);
        for (const [w, f] of [[40, K], [20, SK]] as const) (c.beginPath(), c.ellipse(0, 80, 312, 224, 0, e - 2.35, e - 0.06), (c.lineCap = 'round'), (c.lineWidth = w), (c.strokeStyle = f), c.stroke());
        at(c, x, y, dir, 1, () => both(c, 'M-24,-40 L42,0 L-24,40 Z', SK, 12));
      }
    },
  });
};
const files: Act = (c, t) => {
  const k = loop(t, 3), f = clamp((k - 0.6) / 0.3);
  above(c, {
    t, look: [Math.sin(t * 2.6) * 11, 14], mouth: 'grin', hat: glasses,
    over: () => at(c, 0, 280, 0, 1, () => {
      both(c, 'M0,-52 C-50,-84 -124,-82 -164,-62 V48 C-124,28 -50,26 0,56 C50,26 124,28 164,48 V-62 C124,-82 50,-84 0,-52 Z', '#FFF7FB', 11);
      line(c, 'M0,-50 V54', 6);
      line(c, 'M-132,-38 C-100,-48 -60,-48 -30,-34 M-132,-8 C-100,-18 -60,-18 -30,-4 M30,-34 C60,-48 100,-48 132,-38 M30,-4 C60,-18 100,-18 116,-13', 7, H);
      if (f > 0 && f < 1) at(c, 0, 0, 0, [Math.cos(f * Math.PI), 1], () => both(c, `M0,-52 C50,${-84 - 20 * Math.sin(f * 3.14)} 124,-90 164,-70 V40 C124,20 50,20 0,56 Z`, W, 9));
    }),
  });
};
const dicts: Act = (c, t) => {
  above(c, {
    t, look: [0, 10], mouth: 'smile', from: 0.9,
    over: () => at(c, 0, 138, Math.sin(t * 1.9) * 0.06, 0.8, () => {
      [[-1.02, T, 1.3], [1.02, SK, 2.6], [0, GO, 0]].forEach(([a, f, o]) => {
        const x = Math.sin(a as number) * 84, y = 20 + Math.cos(a as number) * 84;
        at(c, x, y, -(a as number) * 0.8 + Math.sin(t * 3 + (o as number)) * 0.1, 1.18, () => {
          both(c, 'M-14,28 H14 V128 H-14 Z', f as string, 10);
          both(c, 'M14,74 H42 V94 H14 M14,106 H36 V126 H14', f as string, 9);
          c.beginPath(), c.arc(0, 12, 38, 0, 7), c.arc(0, 0, 15, 0, 7, true);
          (c.fillStyle = f as string), c.fill('evenodd'), (c.lineWidth = 10), (c.strokeStyle = K), c.stroke();
        });
      });
      for (const [w, f] of [[30, K], [13, '#DDE3EC']] as const) (c.beginPath(), c.arc(0, 20, 84, -0.35, Math.PI + 0.35), (c.lineCap = 'round'), (c.lineWidth = w), (c.strokeStyle = f), c.stroke());
    }),
  });
};
const classes: Act = (c, t) => {
  above(c, {
    t, look: [Math.sin(t * 1.3) * 13, 10], mouth: 'big', blush: 0.7, from: -0.9,
    under: () => at(c, 0, 92, 0, 1, () => {
      c.save(), c.beginPath(), c.ellipse(0, 0, 316, 226, 0, 0, 7), c.clip();
      (c.fillStyle = '#1D4ED8'), c.fillRect(-330, -240, 660, 480);
      for (let i = -8; i < 9; i++) line(c, `M${i * 42},-240 V240 M-330,${i * 34} H330`, 2.5, 'rgb(219 234 254 / .35)');
      c.restore();
    }),
    over: () => {
      // two made from the same plan: whole little snakes, not cut-off heads
      for (const s of [-1, 1]) at(c, s * 206, 214 - Math.abs(Math.sin(t * 3.4 + s)) * 16, 0, 0.4, () => {
        const kid = () => above(c, { t: t + s, eyes: s < 0 ? 'happy' : 'open', mouth: 'grin', blush: 0.8 });
        if (s < 0) friend(kid);
        else kid();
      });
    },
  });
};
const errors: Act = (c, t) => {
  const k = loop(t, 2.8), fall = clamp(k / 0.4), hold = k > 0.4, sag = hold ? Math.exp(-(k - 0.4) * 12) * 30 * Math.cos((k - 0.4) * 42) : 0;
  above(c, {
    t, look: [hold ? 0 : 14 - fall * 14, hold ? 12 : -14 + fall * 26], mouth: hold ? 'big' : 'o', eyes: hold ? 'open' : 'wide', hat: hardhat,
    over: () => {
      at(c, 0, 226, 0, 1, () => {
        // a hoop with a bag of net under it; the error drops in from the side, past his face
        const bag = `M-138,0 C-128,${116 + sag} 128,${116 + sag} 138,0 Z`;
        oval(c, 0, 0, 138, 34, 'rgb(30 16 56 / .55)');
        if (k < 0.93) at(c, hold ? 0 : 250 * (1 - fall) ** 0.8, hold ? 30 + sag * 0.6 : 26 - (1 - fall) * 300 - Math.sin(fall * Math.PI) * 60, hold ? -0.14 : 3 - k * 7.8, 1 - clamp((k - 0.83) / 0.1), () => tile(c, '!', 96, '#F87171'));
        fill(c, bag, 'rgb(233 224 255 / .16)');
        c.save(), c.clip(new Path2D(bag));
        for (let i = -9; i < 10; i++) line(c, `M${i * 32 - 70},-10 L${i * 32 + 70},130 M${i * 32 + 70},-10 L${i * 32 - 70},130`, 5, '#E9E0FF');
        c.restore();
        line(c, bag, 9);
        for (const [w, f] of [[25, K], [11, GD]] as const) (c.beginPath(), c.ellipse(0, 0, 138, 34, 0, 0, 7), (c.lineWidth = w), (c.strokeStyle = f), c.stroke());
      });
    },
  });
};
const asleep: Act = (c, t) => {
  above(c, { t, eyes: 'shut', mouth: 'sleep', tilt: 0.2 });
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.32 + i / 3) % 1;
    c.globalAlpha = Math.sin(k * Math.PI);
    at(c, 190 + k * 90, -130 - k * 150, 0.15, 0.6 + k * 0.7, () => (line(c, 'M-26,-28 H26 L-26,28 H26', 22), line(c, 'M-26,-28 H26 L-26,28 H26', 11, H)));
    c.globalAlpha = 1;
  }
};
export const TOP: Record<string, Act> = { basics, 'strings-lists': strings, branching, 'for-loops': loops, functions, 'str-methods': methods, 'while-loops': whiles, files, dictionaries: dicts, classes, exceptions: errors, asleep };
export function stars(c: Ctx, n: number, t: number) {
  for (const i of [0, 1, 2]) at(c, (i - 1) * 132, 402 + (i === 1 ? 26 : 0), (i - 1) * -0.16, 1 + (i < n ? Math.max(0, Math.sin(t * 2 - i)) * 0.05 : 0), () => both(c, star(52, 0.55), i < n ? GO : '#2B2B2E', 14, i < n ? GO : '#2B2B2E'));
}
export { S, TD, coin };
