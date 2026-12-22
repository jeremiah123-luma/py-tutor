// The playable storyboard of Pip's moments. Built into one HTML file by scripts/pip-storyboard.mjs.
import { at } from '../src/pip/rig';
import { grey } from '../src/pip/path';
import { loadChest } from '../src/pip/props';
import { VH, VW } from '../src/pip/scenes';
import { ALL } from '../src/pip/scenes2';
import { stars, stone, TOP } from '../src/pip/top';

loadChest();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seen = new Set<Element>();
const io = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target))), { threshold: 0.25 });
const plays: ((dt: number) => void)[] = [];
function fit(cv: HTMLCanvasElement, w: number) {
  const k = Math.min(2, devicePixelRatio || 1) * (cv.clientWidth / w || 1), n = Math.round(w * k);
  if (cv.width !== n) (cv.width = n), (cv.height = Math.round((n * +cv.dataset.h!) / w));
  const c = cv.getContext('2d')!;
  c.setTransform(cv.width / w, 0, 0, cv.width / w, 0, 0);
  return c;
}
for (const fig of document.querySelectorAll<HTMLElement>('[data-scene]')) {
  const s = ALL[fig.dataset.scene!], cv = fig.querySelector('canvas')!, again = fig.querySelector('button')!;
  cv.dataset.h = String(VH);
  let t = calm ? s.len : 0, held = -1, left = 0;
  const start = () => ((t = 0), (held = -1), (left = 0));
  const press = () => {
    if (held >= 0) (left = held + 1), (t = s.holds![held][2]), (held = -1), (cv.style.touchAction = '');
  };
  again.onclick = start;
  if (s.holds) {
    let y = 0;
    cv.style.cursor = 'pointer';
    cv.onpointerdown = (e) => (y = e.clientY);
    cv.onpointerup = (e) => (fig.dataset.scene === 'ignite' && e.pointerType === 'touch' && y - e.clientY < 12 ? undefined : press());
    cv.tabIndex = 0;
    cv.onkeydown = (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), press());
  }
  io.observe(cv);
  let first = true;
  plays.push((dt) => {
    if (!seen.has(cv)) return;
    if (first) (first = false), calm || start();
    if (!calm || held >= 0 || s.holds) t += dt;
    const h = s.holds?.[left];
    if (h && t >= h[0] && !calm) {
      held = left;
      if (fig.dataset.scene === 'ignite') cv.style.touchAction = 'none';
      if (t >= h[1]) t -= h[1] - h[0];
    }
    s.draw(fit(cv, VW), t);
  });
}
const names: Record<string, string> = { basics: 'Variables', 'strings-lists': 'Strings and lists', branching: 'if and else', 'for-loops': 'for loops', functions: 'Functions', 'str-methods': 'String methods', 'while-loops': 'while loops', files: 'Files', dictionaries: 'Dictionaries', classes: 'Classes', exceptions: 'Errors', asleep: 'You were away' };
const box = document.querySelector('#units')!;
Object.keys(TOP).forEach((k, i) => {
  const f = document.createElement('figure'), cv = document.createElement('canvas'), p = document.createElement('figcaption');
  let on = true;
  (cv.dataset.h = '920'), (p.textContent = names[k]), (cv.tabIndex = 0), (cv.style.cursor = 'pointer');
  cv.onclick = () => (on = !on);
  cv.onkeydown = (e) => e.key === 'Enter' && (on = !on);
  f.append(cv, p), box.append(f), io.observe(cv);
  let t = i;
  plays.push((dt) => {
    if (!seen.has(cv)) return;
    if (!calm) t += dt;
    const c = fit(cv, 700), draw = (d: CanvasRenderingContext2D) => at(d, 350, 420, 0, 1, () => (stone(d), TOP[k](d, t), stars(d, on ? (k === 'asleep' ? 2 : (i % 3) + 1) : 0, t)));
    c.clearRect(0, 0, 700, 920);
    if (on) draw(c);
    else grey(c, 0, 0, 700, 920, draw);
  });
});
let last = performance.now();
const cost: number[] = ((window as unknown as Record<string, unknown>).cost = []) as number[];
const frame = (n: number) => {
  const dt = Math.min(0.05, (n - last) / 1000), a = performance.now();
  last = n;
  for (const p of plays) p(dt);
  cost.push(performance.now() - a);
  requestAnimationFrame(frame);
};
void document.fonts.ready.then(() => requestAnimationFrame(frame));
