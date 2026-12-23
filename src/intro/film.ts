// The intro as one film: a terminal line snaps into the logo, the logo becomes the app, one tiny program goes through
// the whole loop (guess, write, hint, pass), and the finished lesson turns into a stone on the path.
// film(c, W, H, t) draws the moment t (seconds) at any size. Nothing is remembered between frames.
import { act, alive, clamp, go, mix, reach, SIT, type Ctx, type Pose } from '../pip/rig';
import { put } from '../pip/scenes';
import { chest, confetti, loadChest } from '../pip/props';

// Everything big lands on a beat: 120 a minute, counted from 0.75 (…2.75 logo, 4.75 app, 6.75 write, 8.25 it breaks,
// 9.75 the fix, 10.25 check, 11.25 path, 13.25 front page).
export const AT = { on: 0.25, py: 0.4, ver: 0.9, line: 1.1, enter: 2.39, pip: 2.98, duck: 4.55, app: 4.75, guess: 5.0, tap: 6.0, write: 6.75, wrong: 8.25, hint: 8.45, fix: 9.75, check: 10.25, path: 11.25, front: 13.25, end: 14.4 };
const C = { black: '#111111', white: '#F5F5F5', violet: '#A78BFA', lilac: '#C4B5FD', pink: '#F9A8D4', sky: '#93C5FD', peri: '#A5B4FC', blush: '#FBCFE8', ok: '#4ADE80', err: '#F87171', dim: '#8C8C8C' };
const SANS = '"Geist Variable", Geist, system-ui, sans-serif', MONO = '"Geist Mono Variable", Menlo, monospace';
export const io = (x: number) => ((x = clamp(x)), x < 0.5 ? 8 * x ** 4 : 1 - (-2 * x + 2) ** 4 / 2);
export const out = (x: number) => 1 - (1 - clamp(x)) ** 4;
export const span = (t: number, a: number, len: number) => clamp((t - a) / len);
let U = 1; // canvas shadows ignore scaling, so they are sized from the picture here
const img: Record<string, HTMLImageElement> = {};
const ART = ['logo', 'beads', 'box', 'gear', 'key', 'folder', 'star', 'dice', 'fork', 'link', 'eye', 'copies'];
export const ready = () => Promise.all([Promise.resolve(loadChest()), document.fonts.load(`700 60px ${SANS}`), document.fonts.load(`600 60px ${MONO}`), document.fonts.load(`500 30px ${SANS}`), document.fonts.load(`500 30px ${MONO}`),
  ...ART.map((n) => new Promise<void>((ok) => { const i = (img[n] = new Image()); i.onload = i.onerror = () => ok(); i.src = `/art/o-${n}.webp`; }))]);

const T = (c: Ctx, s: string, x: number, y: number, size: number, f: string, o: { mono?: boolean; w?: number; a?: CanvasTextAlign; ls?: number } = {}) => {
  c.font = `${o.w ?? 600} ${size}px ${o.mono ? MONO : SANS}`; c.textAlign = o.a ?? 'left'; c.textBaseline = 'middle'; c.letterSpacing = `${(o.ls ?? 0) * size}px`; c.fillStyle = f; c.fillText(s, x, y); const w = c.measureText(s).width; c.letterSpacing = '0px'; return w;
};
const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, f?: string | CanvasGradient, s?: string, lw = 1.5) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); if (f) (c.fillStyle = f), c.fill(); if (s) (c.strokeStyle = s), (c.lineWidth = lw), c.stroke(); };
const alpha = (c: Ctx, a: number, f: () => void) => { if (a <= 0.003) return; c.save(); c.globalAlpha *= clamp(a); f(); c.restore(); };
const near = (c: Ctx, x: number, y: number, s: number | [number, number], f: () => void, r = 0) => { c.save(); c.translate(x, y); if (r) c.rotate(r); Array.isArray(s) ? c.scale(s[0], s[1]) : c.scale(s, s); f(); c.restore(); };
const art = (c: Ctx, n: string, x: number, y: number, s: number) => { const i = img[n]; if (!i?.naturalWidth) return; const k = s / Math.max(i.naturalWidth, i.naturalHeight); c.drawImage(i, x - (i.naturalWidth * k) / 2, y - (i.naturalHeight * k) / 2, i.naturalWidth * k, i.naturalHeight * k); };

function ground(c: Ctx, W: number, H: number, t: number, dark: boolean) {
  if (dark) (c.fillStyle = C.black); else { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#F4E8F7'); g.addColorStop(1, '#F7DCEE'); c.fillStyle = g; }
  c.fillRect(0, 0, W, H);
  const f = dark ? ['rgb(167 139 250 / .5)', 'rgb(249 168 212 / .28)', 'rgb(147 197 253 / .3)', 'rgb(196 181 253 / .2)'] : ['rgb(165 180 252 / .95)', 'rgb(249 168 212 / .85)', 'rgb(196 181 253 / .95)', 'rgb(147 197 253 / .8)'], R = Math.max(W, H);
  ([[0.12, 0.1, 0.55], [0.95, 0.5, 0.5], [0.62, 1.02, 0.55], [0.2, 0.98, 0.42]] as const).forEach(([x, y, r], i) => {
    const X = W * x + Math.sin(t * 0.7 + i * 2) * R * 0.05, Y = H * y + Math.cos(t * 0.6 + i) * R * 0.04, g = c.createRadialGradient(X, Y, 0, X, Y, R * r); g.addColorStop(0, f[i]!); g.addColorStop(1, f[i]!.replace(/\/ [\d.]+\)/, '/ 0)')); c.fillStyle = g; c.fillRect(0, 0, W, H);
  });
}

/** A headline whose words rise out of a mask one after another, and leave the same way. */
function head(c: Ctx, W: number, y: number, size: number, s: string, t: number, a: number, z: number) {
  if (t < a || t > z + 0.25) return;
  const ws = s.split(' '); c.font = `700 ${size}px ${SANS}`; c.letterSpacing = `${-0.05 * size}px`;
  const max = W * 0.92, sp = c.measureText(' ').width + size * 0.02, rows: { w: string; x: number; n: number }[][] = [[]]; let x = 0;
  ws.forEach((w, n) => { const l = c.measureText(w).width; if (x && x + l > max) rows.push([]), (x = 0); rows[rows.length - 1]!.push({ w, x, n }); x += l + sp; });
  rows.forEach((r, j) => {
    const e = r[r.length - 1]!; c.font = `700 ${size}px ${SANS}`; c.letterSpacing = `${-0.05 * size}px`; const wide = e.x + c.measureText(e.w).width, Y = y + (j - (rows.length - 1) / 2) * size * 1.04;
    c.save(); c.beginPath(); c.rect(0, Y - size * 0.62, W, size * 1.26); c.clip();
    r.forEach(({ w, x, n }) => { const i = out(span(t, a + n * 0.045, 0.42)), o = io(span(t, z + n * 0.015, 0.2)); T(c, w, (W - wide) / 2 + x, Y + (1 - i) * size * 1.25 - o * size * 1.25, size, C.black, { w: 700, ls: -0.05 }); });
    c.restore();
  });
  c.letterSpacing = '0px';
}

/* ---------- 1. the terminal line that turns into the logo ---------- */
const LINE = 'import py_tutor', TICK = LINE.split('').reduce<number[]>((a, ch, i) => [...a, (a[i - 1] ?? AT.line) + (i ? [0.055, 0.075, 0.062, 0.09, 0.058][i % 5]! + (ch === 'p' && i > 5 ? 0.12 : 0) : 0)], []);
function wordmark(c: Ctx, size: number, word = 1) {
  // the row as it stands at rest: chrome mark, then the name. Drawn with its middle at 0,0.
  c.font = `700 ${size}px ${SANS}`; c.letterSpacing = `${-0.05 * size}px`; const w = c.measureText('py-tutor').width; c.letterSpacing = '0px';
  const m = size * 1.42, gap = size * 0.16, x = -(m + gap + w) / 2; return { x, m, gap, w, draw: (f: string) => { art(c, 'logo', x + m / 2, size * 0.02, m); alpha(c, word, () => T(c, 'py-tutor', x + m + gap, 0, size, f, { w: 700, ls: -0.05 })); } };
}
function terminal(c: Ctx, W: number, H: number, t: number) {
  const F = Math.min(H * 0.082, W / 13.5), cw = F * 0.6, L = 4 + LINE.length, x0 = W / 2 - (L * cw) / 2, y0 = H / 2, k = t - AT.enter;
  const old = 1 - span(k, 0, 0.1);
  alpha(c, old, () => {
    if (t > AT.on + 0.1) {
      T(c, '$ ', x0, y0 - F * 2.9, F, C.dim, { mono: true }); const n = Math.floor(clamp((t - AT.py) / 0.38) * 6); T(c, 'python'.slice(0, n), x0 + cw * 2, y0 - F * 2.9, F, C.white, { mono: true });
      if (t < AT.ver) (c.fillStyle = C.white), c.fillRect(x0 + cw * (2 + n) + F * 0.06, y0 - F * 3.42, F * 0.55, F);
    }
    if (t > AT.ver) T(c, 'Python 3.14.2', x0, y0 - F * 1.45, F, C.dim, { mono: true });
  });
  if (t < AT.ver) return;
  if (k < 0) {
    T(c, '>>>', x0, y0, F, C.pink, { mono: true }); const n = TICK.filter((q) => q <= t).length; T(c, LINE.slice(0, n), x0 + cw * 4, y0, F, C.white, { mono: true });
    const last = TICK[TICK.length - 1]!; if (t < last + 0.12 || (t * 2.4) % 1 < 0.6) (c.fillStyle = C.white), c.fillRect(x0 + cw * (4 + n) + F * 0.06, y0 - F * 0.52, F * 0.55, F);
    return;
  }
  // Enter. The arrows close into one, "import" is swallowed, the underscore jumps out of the name and lands beside the
  // arrow, and as it lands the plain marks flash into the chrome logo.
  const S = Math.min(H * 0.17, W * 0.115), g = wordmark(c, S), q = io(k / 0.36), land = 0.36;
  if (k < land) {
    const gx = W / 2 + g.x + g.m * 0.3;
    for (let i = 0; i < 3; i++) near(c, mix(x0 + cw * (i + 0.5), gx, q), y0, mix(1, 2.1 * (S / F) * 0.62, q), () => T(c, '>', 0, 0, F, C.pink, { mono: true, a: 'center', w: 700 }));
    alpha(c, 1 - q * 1.6, () => near(c, mix(x0 + cw * 7, gx + S * 0.6, q), y0, [1 - q * 0.9, 1], () => T(c, 'import', 0, 0, F, C.white, { mono: true, a: 'center' })));
    c.font = `700 ${S}px ${SANS}`; c.letterSpacing = `${-0.05 * S}px`; const nx = W / 2 + g.x + g.m + g.gap, pre = c.measureText('py').width, dash = c.measureText('py-').width; c.letterSpacing = '0px'; const sc = mix(F / S, 1, q);
    near(c, mix(x0 + cw * 11, nx, q), y0, sc, () => T(c, 'py', 0, 0, S, C.white, { w: 700, ls: -0.05 }));
    near(c, mix(x0 + cw * 14, nx + dash, q), y0, sc, () => T(c, 'tutor', 0, 0, S, C.white, { w: 700, ls: -0.05 }));
    alpha(c, (q - 0.5) * 2, () => near(c, nx + pre, y0, [clamp((q - 0.5) * 2), 1], () => T(c, '-', 0, 0, S, C.white, { w: 700, ls: -0.05 })));
    near(c, mix(x0 + cw * 13.5, W / 2 + g.x + g.m * 0.76, q), y0 + F * 0.42 - Math.sin(q * Math.PI) * H * 0.17 + q * S * 0.1, mix(1, 1.5, q), () => box(c, -cw / 2, -F * 0.05, cw, F * 0.12, F * 0.05, C.white), -q * Math.PI * 2);
    return;
  }
  const u = k - land, hit = 1 + 0.16 * Math.exp(-u * 9) * Math.cos(u * 24);
  near(c, W / 2, y0, hit, () => g.draw(C.white));
  if (u < 0.5) { const r = out(u / 0.5); alpha(c, (1 - r) * 0.8, () => { for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + 0.2; near(c, W / 2 + g.x + g.m / 2 + Math.cos(a) * S * (0.75 + r * 0.9), y0 + Math.sin(a) * S * (0.75 + r * 0.9), 1, () => box(c, 0, -S * 0.018, S * 0.24 * (1 - r) + 1, S * 0.036, 9, [C.pink, C.violet, C.sky][i % 3]), a); } }); }
}
function peek(c: Ctx, W: number, floor: number, t: number, H: number) {
  if (t < AT.pip || t > AT.duck + 0.3) return;
  const s = Math.min(H * 0.00098, W * 0.0011), up = go(t, AT.pip, 0.42, 'back'), dn = io(span(t, AT.duck, 0.28)), happy = t > AT.pip + 0.55, x = W / 2 + Math.min(W * 0.28, H * 0.43);
  const p: Pose = { ...SIT, eyes: happy ? 'happy' : 'open', mouth: happy ? 'laugh' : 'smile', blush: happy ? 1 : 0.4, tail: SIT.tail };
  put(c, x, floor + 470 * s + (1 - up + dn) * 460 * s, s, alive(p, t, 0.5));
}

/* ---------- 2. the app, and one tiny program ---------- */
const TINT: [RegExp, string][] = [[/^"[^"]*"?/, '#86EFAC'], [/^(def|return)\b/, '#C4B5FD'], [/^(print|laugh)\b/, '#93C5FD'], [/^\d+/, '#FCD34D'], [/^[\s\S]/, '#F5F5F5']];
function code(c: Ctx, s: string, x: number, y: number, F: number) { let r = s; while (r) for (const [re, f] of TINT) { const m = r.match(re); if (m) { x += T(c, m[0], x, y, F, f, { mono: true, w: 500 }); r = r.slice(m[0].length); break; } } return x; }
const CW = 780, CH = 400;
const tap = (c: Ctx, x: number, y: number, t: number, a: number) => { const k = (t - a + 0.16) / 0.55; if (k > 0 && k < 1) alpha(c, 1 - k, () => { c.beginPath(); c.arc(x, y, 8 + out(k) * 46, 0, 7); c.lineWidth = 5 * (1 - k); c.strokeStyle = '#fff'; c.stroke(); }); };
function bubble(c: Ctx, x: number, y: number, w: number, rows: string[], t: number, a: number, z: number) {
  const k = go(t, a, 0.4, 'back') * (1 - io(span(t, z, 0.18))); if (k <= 0.01) return; const h = rows.length * 32 + 32; let left = Math.floor((t - a - 0.12) * 62);
  near(c, x + w - 46, y + h + 16, k, () => { c.translate(-(w - 46), -h - 16); c.save(); c.shadowColor = 'rgb(46 16 101 / .35)'; c.shadowBlur = 36 * U; c.shadowOffsetY = 14 * U; box(c, 0, 0, w, h, 22, '#fff'); c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w - 78, h - 2); c.lineTo(w - 42, h + 18); c.lineTo(w - 46, h - 2); c.fill(); rows.forEach((r, i) => { if (left > 0) T(c, r.slice(0, left), 24, 33 + i * 32, 23, C.black, { w: 600, ls: -0.015 }); left -= r.length; }); });
}
function card(c: Ctx, t: number) {
  const L = -CW / 2, Y = -CH / 2;
  c.save(); c.shadowColor = 'rgb(46 16 101 / .5)'; c.shadowBlur = 70 * U; c.shadowOffsetY = 34 * U; box(c, L, Y, CW, CH, 26, '#151515'); c.restore(); box(c, L, Y, CW, CH, 26, undefined, '#363636'); c.fillStyle = '#2A2A2A'; c.fillRect(L, Y + 62, CW, 1.5);
  // the three parts of a lesson
  [AT.tap, AT.fix + 0.1, AT.check + 0.5].forEach((a, i) => { box(c, L + CW - 228 + i * 68, Y + 28, 58, 7, 4, '#333'); const k = out(span(t, a, 0.3)); if (k > 0) box(c, L + CW - 228 + i * 68, Y + 28, 58 * k, 7, 4, C.violet); });
  const X = L + 42;
  // guess
  const g = 1 - io(span(t, AT.write - 0.1, 0.2));
  alpha(c, g * span(t, AT.guess, 0.15), () => {
    code(c, 'print("ha" * 3)'.slice(0, Math.floor(span(t, AT.guess, 0.3) * 15)), X, Y + 142, 46);
    ['ha3', 'hahaha', 'an error'].forEach((s, i) => {
      const k = go(t, AT.guess + 0.3 + i * 0.07, 0.35, 'back'), w = 220, x = X + i * 238, on = i === 1 && t > AT.tap, push = i === 1 ? 1 - 0.06 * Math.sin(clamp((t - AT.tap + 0.09) / 0.2) * Math.PI) : 1; if (k <= 0) return;
      near(c, x + w / 2, Y + 278, k * push, () => { box(c, -w / 2, -42, w, 84, 18, on ? '#163523' : '#222', on ? C.ok : '#3A3A3A', on ? 3 : 1.5); T(c, s, 0, 1, 30, on ? C.ok : i !== 1 && t > AT.tap ? '#666' : C.white, { a: 'center', mono: i < 2, w: 600 }); });
    });
    tap(c, X + 238 + 110, Y + 278, t, AT.tap);
  });
  // write
  const w = span(t, AT.write + 0.05, 0.12), F = 40, y1 = Y + 124, y2 = Y + 182;
  alpha(c, w, () => {
    const A = 'def laugh(n):', B0 = '    return "ha" ', n = Math.floor(span(t, AT.write + 0.12, 1.02) * (A.length + B0.length + 3)), fixed = t > AT.fix + 0.12;
    const e1 = code(c, A.slice(0, n), X, y1, F); let e2 = X; const b = (B0 + (fixed ? '* n' : '+ n')).slice(0, Math.max(0, n - A.length)), sx = X + (F * 0.6) * B0.length;
    const bad = t > AT.wrong && !fixed; if (bad) { const k = out(span(t, AT.wrong, 0.2)); box(c, L + 14, y2 - 30, (CW - 28) * k, 60, 10, 'rgb(248 113 113 / .13)'); }
    const pop = fixed ? 1 + 0.5 * Math.exp(-(t - AT.fix - 0.12) * 9) : 1;
    if (t > AT.fix - 0.12 && t < AT.fix + 0.75) alpha(c, 1 - span(t, AT.fix + 0.45, 0.3), () => box(c, sx - 5, y2 - 27, F * 0.6 + 10, 54, 8, 'rgb(167 139 250 / .38)'));
    e2 = code(c, b.slice(0, B0.length), X, y2, F); if (b.length > B0.length) { near(c, sx + F * 0.3, y2, pop, () => T(c, b[B0.length]!, 0, 0, F, fixed ? C.ok : bad ? C.err : C.white, { mono: true, a: 'center', w: fixed ? 700 : 500 })); if (b.length > B0.length + 1) code(c, b.slice(B0.length + 1), sx + F * 0.6, y2, F); e2 = X + F * 0.6 * b.length; }
    if (n <= A.length + B0.length + 3 && t < AT.wrong) { const s = n > A.length; c.fillStyle = C.violet; c.fillRect((s ? e2 : e1) + 3, (s ? y2 : y1) - 24, 4, 48); }
    // what Python says
    alpha(c, out(span(t, AT.wrong + 0.06, 0.2)) * (1 - span(t, AT.fix, 0.12)), () => { T(c, 'TypeError', X, Y + 268, 25, C.err, { mono: true, w: 600 }); T(c, 'can only concatenate str (not "int") to str', X, Y + 304, 21, '#B9A0A0', { mono: true, w: 500 }); });
    // the tests
    const r = out(span(t, AT.fix + 0.2, 0.25));
    alpha(c, r, () => {
      const p = 1 - 0.07 * Math.sin(clamp((t - AT.check + 0.09) / 0.2) * Math.PI), done = 1 - span(t, AT.check + 0.12, 0.12);
      alpha(c, done, () => near(c, X + 130, Y + 300 + (1 - r) * 20, p, () => { box(c, -130, -34, 260, 68, 16, C.white); T(c, 'Check my code', 0, 1, 27, C.black, { a: 'center', w: 650, ls: -0.02 }); })); tap(c, X + 130, Y + 300, t, AT.check);
      ['laugh(1)', 'laugh(3)', 'laugh(0)'].forEach((s, i) => { const k = go(t, AT.check + 0.2 + i * 0.11, 0.32, 'back'); if (k <= 0) return; near(c, X + 110 + i * 238, Y + 300, k, () => { box(c, -110, -38, 220, 76, 17, '#163523', C.ok, 2.5); c.strokeStyle = C.ok; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-84, 1); c.lineTo(-74, 11); c.lineTo(-56, -11); c.stroke(); T(c, s, -34, 1, 25, C.white, { mono: true, w: 500 }); }); });
    });
  });
}

/* ---------- 3. the path ---------- */
const ICON = ['beads', 'box', 'dice', 'fork', 'gear', 'key', 'folder', 'copies', 'link'];
const stone = (i: number): [number, number] => [Math.sin(i * 0.95) * 165, -i * 172];
function disc(c: Ctx, x: number, y: number, r: number, lit: number, icon?: string, pop = 1) {
  near(c, x, y, pop, () => {
    c.save(); c.shadowColor = 'rgb(46 16 101 / .42)'; c.shadowBlur = 30 * U; c.shadowOffsetY = 18 * U; c.beginPath(); c.ellipse(0, r * 0.17, r, r, 0, 0, 7); c.fillStyle = lit > 0.5 ? '#5B34C9' : '#0C0C0D'; c.fill(); c.restore();
    c.beginPath(); c.arc(0, 0, r, 0, 7); const g = c.createRadialGradient(-r * 0.2, -r * 0.6, 0, 0, 0, r * 1.2); g.addColorStop(0, '#3B3B3F'); g.addColorStop(1, '#202023'); c.fillStyle = g; c.fill();
    alpha(c, lit, () => { c.beginPath(); c.arc(0, 0, r, 0, 7); const h = c.createLinearGradient(0, -r, 0, r); h.addColorStop(0, '#A78BFA'); h.addColorStop(1, '#8B5CF6'); c.fillStyle = h; c.fill(); });
    if (icon) art(c, icon, 0, 0, r * 1.05);
  });
}

/** view: how much of the picture's height can be seen through the glass, so Pip peeks over its edge and not below it. */
export function film(c: Ctx, W: number, H: number, t: number, view = H) {
  c.clearRect(0, 0, W, H); const tall = H > W, S = tall ? W / 850 : Math.min(W / 1280, H / 720);
  U = S;
  // grounds: clear glass, then night as the logo lands, then the pastel aurora as the app opens
  if (t > AT.enter + 0.3 && t < AT.app + 0.45) alpha(c, out(span(t, AT.enter + 0.3, 0.3)), () => ground(c, W, H, t, true));
  if (t > AT.app) alpha(c, t > AT.app + 0.45 ? 1 : out(span(t, AT.app + 0.06, 0.26)), () => ground(c, W, H, t, false));
  if (t < AT.app) { terminal(c, W, H, t); peek(c, W, Math.min(H, H / 2 + view * (tall ? 0.49 : 0.525)), t, H); return; }
  const hy = tall ? H * 0.2 : H * 0.135, hs = tall ? W * 0.115 : Math.min(H * 0.105, W * 0.066);
  // the card, with a camera that leans in on whatever matters
  const cy = tall ? H * 0.52 : H * 0.575, gone = io(span(t, AT.path - 0.02, 0.5));
  const K: [number, number, number, number][] = [[AT.app, 1, 0, 0], [AT.write + 0.05, 1, 0, 0], [AT.write + 0.55, 1.07, 0, 14], [AT.wrong, 1.07, 0, 14], [AT.wrong + 0.45, 1.0, 0, 0], [AT.fix - 0.1, 1.0, 0, 0], [AT.fix + 0.3, 1.05, 0, 8], [AT.check + 0.1, 1.05, 0, 8], [AT.check + 0.5, 1, 0, 0], [99, 1, 0, 0]];
  let cam = K[0]!; for (let i = 0; i < K.length - 1; i++) if (t >= K[i]![0]) { const q = io((t - K[i]![0]) / (K[i + 1]![0] - K[i]![0])); cam = K[i]!.map((v, j) => mix(v, K[i + 1]![j]!, q)) as typeof cam; }
  const path = t > AT.path;
  if (path) {
    // the finished lesson lands as the first stone, and the camera climbs from it
    const climb = io(span(t, AT.path + 0.35, 1.55)) * 4.15, z = S * (tall ? 1.12 : 0.92), base = tall ? H * 0.62 : H * 0.7, off = (i: number) => { const [x, y] = stone(i); return [W / 2 + (x - stone(0)[0]) * z, base + (y + climb * 172 - 0) * z] as const; };
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    const top = tall ? H * 0.26 : H * 0.235, clear = (y: number) => clamp((y - top) / (70 * z)); // stones melt away before they reach the headline
    alpha(c, out(span(t, AT.path + 0.2, 0.3)), () => { c.save(); c.beginPath(); c.rect(0, top + 40 * z, W, H); c.clip(); c.beginPath(); for (let i = 0; i <= 90; i++) { const [x, y] = off(i / 10 - 1); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.strokeStyle = 'rgb(17 17 17 / .16)'; c.lineWidth = 12 * z; c.setLineDash([2, 26 * z]); c.lineCap = 'round'; c.stroke(); c.setLineDash([]); c.restore(); });
    for (let i = 8; i >= 1; i--) { const [x, y] = off(i), k = go(t, AT.path + 0.22 + i * 0.09, 0.45, 'back'), lit = i < 5 ? out((climb - i + 0.35) / 0.3) : 0; if (k <= 0 || clear(y) <= 0) continue; c.save(); c.globalAlpha *= clear(y); if (i === 5) { const o = span(t, AT.path + 1.55, 0.35); near(c, x, y, k * z, () => { if (o > 0) alpha(c, o * 0.75, () => { const g = c.createRadialGradient(0, -20, 0, 0, -20, 190); g.addColorStop(0, '#FFE9A8'); g.addColorStop(1, 'rgb(255 233 168 / 0)'); c.fillStyle = g; c.fillRect(-190, -210, 380, 380); }); c.translate(0, 74); chest(c, 1, o, 210); }); } else disc(c, x, y, 66 * z, lit, ICON[i], k * (1 + 0.13 * Math.sin(clamp((climb - i + 0.35) / 0.6) * Math.PI))); c.restore(); }
    const [x, y] = off(0); if (gone >= 1) disc(c, x, y, 66 * z, 1, ICON[0], 1 + 0.18 * Math.exp(-(t - AT.path - 0.48) * 8) * Math.cos((t - AT.path - 0.48) * 20));
    const cf = t - AT.path - 1.65; if (cf > 0) { const [cx, cyy] = off(5); c.save(); c.translate(cx, cyy); c.scale(z, z); confetti(c, 0, -30, cf, 46, 420); c.restore(); }
    c.restore();
  }
  if (gone < 1) {
    const z = S * (tall ? 1 + (cam[1] - 1) * 0.4 : cam[1]), base = tall ? H * 0.62 : H * 0.7, r = 66 * S * (tall ? 1.12 : 0.92);
    const x = W / 2 + cam[2] * S, y = mix(cy + cam[3] * S, base, gone);
    if (gone > 0) { const w = mix(CW * z, r * 2, gone), h = mix(CH * z, r * 2, gone); if (gone < 0.35) alpha(c, 1 - gone / 0.35, () => near(c, x, y, [w / CW, h / CH], () => card(c, t))); alpha(c, gone / 0.3, () => { const f = c.createLinearGradient(0, y - h / 2, 0, y + h / 2); f.addColorStop(0, '#A78BFA'); f.addColorStop(1, '#8B5CF6'); box(c, x - w / 2, y - h / 2, w, h, mix(26 * z, r, gone), gone < 0.3 ? '#1b1b1d' : f); alpha(c, (gone - 0.6) / 0.4, () => art(c, ICON[0]!, x, y, r * 1.05)); }); }
    else {
      // it grows out of the wordmark, which shrinks up to become the name on the app's own bar
      const o = io(span(t, AT.app, 0.42)), S0 = Math.min(H * 0.17, W * 0.115), s1 = 25;
      // first a dark bar behind the name, then the whole window; the name rides along in its corner
      const bar = out(span(t, AT.app, 0.14)), g = wordmark(c, 100), w = mix(Math.max(0.86, (-2 * g.x * (S0 / 100) + 90 * z) / (CW * z)), 1, o), h = mix(Math.max(0.42, (S0 * 1.75) / (CH * z)), 1, o), my = mix(H / 2, y, o); if (o < 1) { alpha(c, bar, () => { c.save(); c.shadowColor = 'rgb(46 16 101 / .5)'; c.shadowBlur = 70 * U; c.shadowOffsetY = 34 * U; box(c, x - (CW / 2) * z * w, my - (CH / 2) * z * h, CW * z * w, CH * z * h, 26 * z, '#151515'); c.restore(); }); } else near(c, x, y, z, () => card(c, t));
      const k = mix(S0 / 100, (s1 / 100) * z, o), tx = x + (-CW / 2 + 26) * z * w - g.x * (s1 / 100) * z, ty = my + (-CH / 2 + 32) * z * h; near(c, mix(W / 2, tx, o), mix(H / 2, ty, o), k, () => g.draw(C.white));
    }
    // Pip leans in from the side with a hint, and is delighted when it works
    const pin = go(t, AT.hint, 0.45, 'back') * (1 - io(span(t, AT.path - 0.1, 0.25)));
    if (pin > 0.01) {
      const s = 0.44 * S * (tall ? 1.15 : 1), ok = t > AT.check + 0.45, px = tall ? W * 0.76 : W / 2 + 452 * S, py = tall ? cy + 665 * S : cy + 332 * S, p: Pose = act([{ t: AT.check + 0.4, d: 0.28, to: { eyes: 'happy', mouth: 'laugh', blush: 1, tail: reach(tall ? 770 : 800, 470, 15) } }], t, { ...SIT, mouth: 'smile', eyes: 'open', look: [-14, -4] });
      const hop = ok ? Math.abs(Math.sin((t - AT.check - 0.45) * 9)) * 26 * S * Math.exp(-(t - AT.check - 0.45) * 2.5) : 0;
      put(c, px, py + (1 - pin) * 420 * S - hop, s, alive(p, t, 0.6));
      near(c, tall ? px - 520 * S : px - 372 * S, tall ? py - 392 * S : py - 512 * S, S * (tall ? 1.1 : 1), () => bubble(c, 0, 0, 366, ['n is a number. Which', 'sign repeats a string?'], t, AT.hint + 0.22, AT.fix + 0.05));
    }
  }
  head(c, W, hy, hs, 'Guess first.', t, AT.guess - 0.1, AT.write - 0.12);
  head(c, W, hy, hs, 'Then write it yourself.', t, AT.write + 0.03, AT.wrong - 0.05);
  head(c, W, hy, hs, 'Pip gives hints, not answers.', t, AT.wrong + 0.12, AT.fix + 0.1);
  head(c, W, hy, hs, 'You make it pass.', t, AT.fix + 0.26, AT.path - 0.12);
  if (path) { const hh = tall ? H * 0.187 : H * 0.135; head(c, W, hh, hs, '74 short lessons, one path.', t, AT.path + 0.18, AT.front - 0.05); }
}
