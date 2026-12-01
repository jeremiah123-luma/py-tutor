import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import { Check } from 'lucide-react';
import type { LoopStep } from '../types';

/** The learner-facing phases of the loop. Engine steps fold into these. */
export const PHASES = [
  { id: 'learn', label: 'Learn', steps: ['define'] },
  { id: 'example', label: 'Example', steps: ['example'] },
  { id: 'walk', label: 'Line by line', steps: ['walkthrough'] },
  { id: 'talk', label: 'Talk it through', steps: ['talkthrough', 'feedback'] },
  { id: 'try', label: 'Try it', steps: ['doit', 'check', 'mastered'] },
  { id: 'quiz', label: 'Quick check', steps: ['quiz'] },
] as const;

/** The step row for a lesson: Quick check only when the lesson has questions. */
export function phasesFor(hasQuiz: boolean) {
  return hasQuiz ? PHASES : PHASES.filter((p) => p.id !== 'quiz');
}

export function phaseIndex(step: LoopStep, phases: readonly (typeof PHASES)[number][] = PHASES): number {
  return phases.findIndex((p) => (p.steps as readonly string[]).includes(step));
}

export type JumpTarget = 'define' | 'example' | 'walkthrough' | 'talkthrough' | 'doit' | 'quiz';
const TARGET: Record<string, JumpTarget> = { learn: 'define', example: 'example', walk: 'walkthrough', talk: 'talkthrough', try: 'doit', quiz: 'quiz' };

export function StepTrack({
  step,
  compact,
  onJump,
  seen,
  hasQuiz = true,
}: {
  step: LoopStep;
  compact?: boolean;
  onJump?: (t: JumpTarget) => void;
  seen?: LoopStep[];
  hasQuiz?: boolean;
}) {
  const PHASES = phasesFor(hasQuiz);
  const current = phaseIndex(step, PHASES);
  const listRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLOListElement>(null);
  const lensRef = useRef<HTMLSpanElement>(null);
  useGlassLens(barRef, lensRef, current);
  // On a phone the steps don't fit; slide the row so the current one is always in view.
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!list || !el) return;
    const lr = list.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const target = list.scrollLeft + (er.left - lr.left) - (lr.width - er.width) / 2;
    list.scrollTo({ left: Math.max(0, target), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [current]);
  const pct = Math.min(100, ((current + (step === 'mastered' ? 1 : 0.5)) / PHASES.length) * 100);
  return (
    <nav aria-label="Lesson progress" className="w-full">
      {compact ? (
        <p className="text-sm text-ink-2">
          <span className="font-medium text-ink">{step === 'mastered' ? 'Mastered' : PHASES[current].label}</span>
          <span className="tnum text-ink-3">
            {' '}
            · step {Math.min(current + 1, PHASES.length)} of {PHASES.length}
          </span>
        </p>
      ) : (
        // The row scrolls sideways on a phone; the bar inside it is the glass pill the steps sit in.
        <div ref={listRef} className="overflow-x-auto overscroll-x-contain px-2 py-1.5 [scrollbar-width:none]">
          <ol ref={barRef} className="step-bar relative isolate flex w-max items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.045] p-1 will-change-transform">
            {/* The selected step's pill. At rest it is a dark inset; on a switch it lifts into a glass lens, slides, and settles (see useGlassLens). */}
            <span ref={lensRef} className="step-lens pointer-events-none absolute top-1 bottom-1 left-0 -z-10 rounded-full will-change-transform" aria-hidden="true">
              <span className="step-lens-rest absolute inset-0 rounded-full" />
              <span className="step-lens-glass absolute inset-0 rounded-full opacity-0" />
            </span>
            {PHASES.map((p, i) => {
              // ticked only if he was actually on it (jumping ahead doesn't count earlier steps as done)
              const done = i < current && (!seen || (p.steps as readonly string[]).some((s) => seen.includes(s as LoopStep)));
              const now = i === current;
              return (
                <li key={p.id} className="relative shrink-0">
                  <button
                    type="button"
                    onClick={() => onJump?.(TARGET[p.id])}
                    disabled={!onJump}
                    aria-current={now ? 'step' : undefined}
                    title={now ? undefined : `Go to ${p.label}`}
                    className={`press flex h-9 items-center gap-1.5 rounded-full px-3 text-[0.9375rem] whitespace-nowrap transition-colors duration-200 hover:text-ink disabled:cursor-default ${now ? 'font-medium text-ink' : done ? 'text-ink-2' : 'text-ink-3'}`}
                  >
                    {done ? (
                      <Check className="size-4 text-ok" strokeWidth={2.25} aria-label="done" />
                    ) : (
                      <span className={`tnum grid size-5 place-items-center rounded-full text-xs transition-colors duration-200 ${now ? 'bg-ink text-paper' : 'bg-surface-2 text-ink-3'}`} aria-hidden="true">
                        {i + 1}
                      </span>
                    )}
                    {p.label}
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <div className={`mt-2 h-0.5 w-full rounded-full bg-line ${compact ? '' : 'hidden'}`} aria-hidden="true">
        <div className="h-full rounded-full bg-accent transition-[width] duration-[240ms] ease-out" style={{ width: `${pct}%` }} />
      </div>
    </nav>
  );
}

/**
 * The selected step's pill, moved the way a glass tab bar moves it. At rest it is a dark inset under the step. On a
 * switch it lifts into a brighter lens that is a little bigger than the bar, slides across with a stretch and a
 * small overshoot, then shrinks back into the dark inset on the new step, while the whole bar swells slightly and
 * the step it lands on is magnified for a moment. Only transform and opacity move. With reduced motion it just
 * appears on the new step.
 */
function useGlassLens(bar: RefObject<HTMLElement | null>, lens: RefObject<HTMLElement | null>, current: number) {
  const prev = useRef<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const b = bar.current, l = lens.current;
    const target = b?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!b || !l || !target) return;
    const to = { x: target.offsetLeft + (target.offsetParent === b ? 0 : (target.offsetParent as HTMLElement).offsetLeft), w: target.offsetWidth };
    const from = prev.current;
    prev.current = to;
    const place = (cx: number, w: number, sy = 1) => `translate3d(${cx - to.w / 2}px,0,0) scale(${w / to.w},${sy})`;
    l.style.width = `${to.w}px`;
    l.style.transform = place(to.x + to.w / 2, to.w);
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!from || (from.x === to.x && from.w === to.w) || reduce || !l.animate) return;

    const c0 = from.x + from.w / 2, c1 = to.x + to.w / 2;
    const dir = Math.sign(c1 - c0);
    const dist = Math.abs(c1 - c0);
    const over = Math.min(10, dist * 0.06) * dir; // a small overshoot, like a drop of water arriving
    const D = 560;
    const spring = 'cubic-bezier(0.32, 0.72, 0, 1)';
    for (const a of [...l.getAnimations({ subtree: true }), ...b.getAnimations(), ...target.getAnimations()]) a.cancel();
    // lift (0 to 0.14), travel (to 0.6, stretched along the way), settle (to 1)
    l.animate(
      [
        { transform: place(c0, from.w, 1), easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
        { transform: place(c0, from.w * 1.08, 1.26), offset: 0.14, easing: spring },
        { transform: place(c0 + (c1 - c0) * 0.55, Math.max(from.w, to.w) * 1.22, 1.2), offset: 0.38, easing: 'linear' },
        { transform: place(c1 + over, to.w * 1.1, 1.26), offset: 0.6, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
        { transform: place(c1, to.w, 1) },
      ],
      { duration: D },
    );
    const fade = { duration: D, fill: 'none' as const };
    l.querySelector('.step-lens-glass')?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.62 }, { opacity: 0 }], fade);
    l.querySelector('.step-lens-rest')?.animate([{ opacity: 1 }, { opacity: 0, offset: 0.12 }, { opacity: 0, offset: 0.62 }, { opacity: 1 }], fade);
    // the bar swells a touch while the lens is in the air
    b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.022, 1.05)', offset: 0.3 }, { transform: 'scale(1.016, 1.035)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: D, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    // what the lens lands on is magnified for a moment
    target.animate([{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: 0.3 }, { transform: 'scale(1.09)', offset: 0.62 }, { transform: 'scale(1)' }], { duration: D, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  }, [bar, lens, current]);
  // the labels can change width (fonts loading, a tick replacing a number): keep the pill on its step
  useEffect(() => {
    const b = bar.current, l = lens.current;
    if (!b || !l || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const t = b.querySelector<HTMLElement>('[aria-current="step"]');
      if (!t || l.getAnimations().length) return;
      const x = t.offsetLeft + (t.offsetParent === b ? 0 : (t.offsetParent as HTMLElement).offsetLeft);
      prev.current = { x, w: t.offsetWidth };
      l.style.width = `${t.offsetWidth}px`;
      l.style.transform = `translate3d(${x}px,0,0)`;
    });
    ro.observe(b);
    return () => ro.disconnect();
  }, [bar, lens]);
}
