// What every big moment is made of: the light screen, the picture, and a small program the student runs.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from 'motion/react';
import { Play } from 'lucide-react';
import { Aurora } from '../ui/Aurora';
import type { Draw } from './draw';
import './moments.css';

/** A picture that moves. ran: when the code was run (performance.now()), or nothing yet. */
export function Stage({ draw, w = 390, h, ran, frozen, className = '' }: { draw: Draw; w?: number; h: number; ran?: number; /** never moves, whatever the settings */ frozen?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ draw, ran });
  live.current = { draw, ran };
  const calm = useReducedMotion(), still = calm || frozen;
  useEffect(() => {
    const cv = ref.current!, c = cv.getContext('2d')!, from = performance.now();
    let id = 0, on = true;
    const paint = (now: number) => {
      const wide = cv.clientWidth, k = Math.min(2, window.devicePixelRatio || 1), W = Math.round(wide * k), H = Math.round((wide * h * k) / w);
      if (!W) return;
      if (cv.width !== W || cv.height !== H) (cv.width = W), (cv.height = H);
      c.setTransform(W / w, 0, 0, W / w, 0, 0);
      c.clearRect(0, 0, w, h);
      c.save();
      // with motion turned off it is one still picture: before, and after
      live.current.draw(c, still ? 5 : (now - from) / 1000, live.current.ran === undefined ? -1 : still ? 9 : (now - live.current.ran) / 1000);
      c.restore();
    };
    const loop = (now: number) => {
      if (on) paint(now);
      id = requestAnimationFrame(loop);
    };
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(([e]) => (on = e!.isIntersecting), { rootMargin: '60px' });
    io?.observe(cv);
    // a still picture is drawn a few times a second, so its fonts and pictures turn up when they have loaded
    if (still) id = window.setInterval(() => on && paint(performance.now()), 250);
    else id = requestAnimationFrame(loop);
    paint(performance.now());
    return () => (io?.disconnect(), still ? clearInterval(id) : cancelAnimationFrame(id));
  }, [h, w, still]);
  return <canvas ref={ref} aria-hidden="true" className={`mo-stage ${className}`} style={{ aspectRatio: `${w} / ${h}` }} />;
}

const TINT = /(#.*$)|("[^"]*"?|f"[^"]*"?)|\b(def|for|in|if|elif|else|return|while|not|class|import|try|except|and|or|True|False|None)\b|\b(print|range|input|int|str|len|open|abs|self)\b|\b(\d+)\b/g;
/** One line of Python in the editor's colours. */
export function tint(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  let i = 0;
  for (const m of s.matchAll(TINT)) {
    if (m.index > i) out.push(s.slice(i, m.index));
    const kind = m[1] ? 'comment' : m[2] ? 'string' : m[3] ? 'keyword' : m[4] ? 'func' : 'number';
    out.push(<span key={m.index} style={{ color: `var(--syn-${kind})` }}>{m[0]}</span>);
    i = m.index + m[0].length;
  }
  out.push(s.slice(i));
  return out;
}

/** Runs a few lines one after another. at: the line running now (0-based), -1 before, lines.length when finished. */
export function useRun(ms: number[]) {
  const still = useReducedMotion();
  const [at, setAt] = useState(-1);
  const [ran, setRan] = useState<number>();
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const run = useCallback(() => {
    if (ran !== undefined) return;
    setRan(performance.now());
    if (still) return setAt(ms.length);
    setAt(0);
    let sum = 0;
    ms.forEach((m, i) => timers.current.push(window.setTimeout(() => setAt(i + 1), (sum += m))));
  }, [ran, still, ms]);
  return { at, ran, run, done: at >= ms.length };
}

/** The program. slot: something drawn in place of a line's text, such as a number that can be changed. */
export function Program({ lines, at, out, children }: { lines: ReactNode[]; at: number; /** what it printed */ out?: string; children?: ReactNode }) {
  return (
    <div className="mo-card">
      <ol className="mo-code">
        {lines.map((l, i) => (
          <li key={i} className={i === at ? 'on' : i < at ? 'ran' : ''}>
            <span aria-hidden="true">{i + 1}</span>
            <code>{typeof l === 'string' ? tint(l) : l}</code>
          </li>
        ))}
      </ol>
      {out !== undefined && (
        <p className={`mo-out ${at >= lines.length ? 'on' : ''}`} aria-hidden={at < lines.length}>
          <span className="sr-only">It printed: </span>
          {at >= lines.length ? out : ' '}
        </p>
      )}
      {children}
    </div>
  );
}

export function Moment({ children, label }: { children: ReactNode; label: string }) {
  return (
    <Aurora full className="moment">
      <main aria-label={label} className="mo-body">
        {children}
      </main>
    </Aurora>
  );
}

/** Title and one line under it. They can change once the code has run, and a screen reader hears that. */
export const Say = ({ title, sub }: { title: ReactNode; sub?: ReactNode }) => (
  <div role="status" className="mo-say">
    <h1>{title}</h1>
    {sub && <p>{sub}</p>}
  </div>
);

/** The one big button. It keeps the keyboard's focus as its words change, so Enter runs and then goes on. */
export function Go({ label, onClick, run, wait }: { label: string; onClick: () => void; run?: boolean; wait?: boolean }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <button ref={ref} type="button" aria-disabled={wait} onClick={() => !wait && onClick()} className={`sun-go mo-go ${run ? 'mo-run' : ''}`}>
      {run && <Play className="size-4" strokeWidth={2} fill="currentColor" aria-hidden="true" />}
      {label}
    </button>
  );
}
export const Quiet = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button type="button" onClick={onClick} className="mo-quiet">
    {label}
  </button>
);
