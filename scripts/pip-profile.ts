// The playable storyboard of the profile page. Built into one HTML file by scripts/pip-profile.mjs.
import { alive, at, friend, SIT, type Ctx, type Extras, type Pose } from '../src/pip/rig';
import { beanie, bow, chef, crown, glasses, gradcap, hardhat, phones, propeller, shades, sleuth, tophat } from '../src/pip/props';
import { grey } from '../src/pip/path';
import { put } from '../src/pip/scenes';
import { day } from '../src/pip/scenes2';
import { stars, stone, TOP } from '../src/pip/top';

type Hat = (c: Ctx) => void;
const HATS: Record<string, (t: number) => Hat> = {
  beanie: () => beanie(), bow: () => bow, shades: () => shades, phones: () => phones, chef: () => chef, tophat: () => tophat, propeller: (t) => propeller(t),
  glasses: () => glasses, sleuth: () => sleuth, gradcap: () => gradcap, hardhat: () => hardhat, crown: () => crown,
};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new Set<Element>();
const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))), { rootMargin: '80px' });

/** Where a hat really is on the drawing board, so each one can fill its tile. */
const boxes = new Map<string, [number, number, number, number]>();
function boxOf(k: string) {
  if (boxes.has(k)) return boxes.get(k)!;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 300;
  const c = cv.getContext('2d')!;
  c.scale(0.3, 0.3), c.translate(50, 250), HATS[k](0)(c);
  const d = c.getImageData(0, 0, 300, 300).data;
  let [x0, y0, x1, y1] = [300, 300, 0, 0];
  for (let i = 3; i < d.length; i += 4) if (d[i] > 40) { const q = (i - 3) / 4, x = q % 300, y = (q / 300) | 0; (x0 = Math.min(x0, x)), (x1 = Math.max(x1, x)), (y0 = Math.min(y0, y)), (y1 = Math.max(y1, y)); }
  const b: [number, number, number, number] = [x0 / 0.3 - 50, y0 / 0.3 - 250, x1 / 0.3 - 50, y1 / 0.3 - 250];
  boxes.set(k, b);
  return b;
}
let hopAt = -9;
const draw: Record<string, (c: Ctx, w: number, h: number, t: number, arg: string, el: HTMLElement) => void> = {
  // sitting at the bottom of the header, his coil running off the edge of it
  pip(c, w, h, t, arg, el) {
    const hat = el.closest<HTMLElement>('[data-hat]')?.dataset.hat || arg, u = t - hopAt, s = h / 1060;
    const hop = u > 0 && u < 0.5 ? Math.sin((u / 0.5) * Math.PI) : 0;
    const p: Pose = { ...SIT, eyes: hop ? 'happy' : 'open', mouth: hop || arg === 'big' ? 'big' : 'grin', blush: 0.7, all: [0, -hop * 46, 0, 1 - hop * 0.02, 1 + hop * 0.03] };
    put(c, w / 2, h + 60 * s, s, alive(p, t, 0.6), { shadow: false, ...(HATS[hat] ? { hat: HATS[hat](t) } : {}) } as Extras);
  },
  unit(c, w, _h, t, k, el) {
    const s = w / 700, f = (d: Ctx) => at(d, 350, 420, 0, 1, () => (stone(d), TOP[k](d, t), stars(d, +(el.dataset.stars ?? 0), t)));
    c.scale(s, s);
    if (el.dataset.off) grey(c, 0, 0, 700, 920, f);
    else f(c);
  },
  day(c, w, h, t, i) {
    c.translate(w / 2, h / 2), day(c, +i, t, w - 2);
  },
  hat(c, w, h, t, k) {
    const [x0, y0, x1, y1] = boxOf(k), s = Math.min((w * 0.68) / (x1 - x0), (h * 0.62) / (y1 - y0));
    c.translate(w / 2, h / 2), c.scale(s, s), c.translate(-(x0 + x1) / 2, -(y0 + y1) / 2), HATS[k](t)(c);
  },
  friend(c, w, h, t) {
    friend(() => put(c, w / 2, h * 2.02, h / 480, alive({ ...SIT, mouth: 'grin', blush: 0.6 }, t, 0.4), { shadow: false }));
  },
};
const items = [...document.querySelectorAll<HTMLCanvasElement>('canvas[data-draw]')].map((cv, i) => ({ cv, kind: cv.dataset.draw!.split(':'), at: i * 0.7 }));
items.forEach((q) => io.observe(q.cv));

// ---------- the parts that answer a tap ----------
document.querySelectorAll<HTMLElement>('[data-run]').forEach((b) => (b.onclick = () => {
  const out = b.closest('.prog')!.querySelector<HTMLElement>('.out')!;
  out.hidden = false;
  out.classList.remove('in'), void out.offsetWidth, out.classList.add('in');
}));
document.querySelectorAll<HTMLElement>('[data-wear]').forEach((b) => (b.onclick = () => {
  const box = b.closest<HTMLElement>('[data-hat]')!, note = box.querySelector<HTMLElement>('.note')!;
  if (b.dataset.locked) return void (note.textContent = b.dataset.locked);
  const off = box.dataset.hat === b.dataset.wear;
  box.dataset.hat = off ? '' : b.dataset.wear!;
  box.querySelectorAll('[data-wear]').forEach((q) => q.setAttribute('aria-pressed', String(q === b && !off)));
  note.textContent = off ? 'Tap one to put it on.' : b.dataset.why!;
  hopAt = clock;
}));

let last = performance.now(), clock = calm ? 1 : 0;
const cost: number[] = ((window as unknown as Record<string, unknown>).cost = []) as number[];
const frame = (n: number) => {
  const a = performance.now();
  if (!calm) clock += Math.min(0.05, (n - last) / 1000);
  last = n;
  for (const { cv, kind, at: o } of items) {
    if (!seen.has(cv) || !cv.clientWidth) continue;
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) (cv.width = Math.round(w * k)), (cv.height = Math.round(h * k));
    const c = cv.getContext('2d')!;
    c.setTransform(k, 0, 0, k, 0, 0), c.clearRect(0, 0, w, h);
    c.save(), draw[kind[0]](c, w, h, kind[0] === 'pip' ? clock : clock + o, kind[1] ?? '', cv), c.restore();
  }
  cost.push(performance.now() - a);
  requestAnimationFrame(frame);
};
void document.fonts.ready.then(() => requestAnimationFrame(frame));
