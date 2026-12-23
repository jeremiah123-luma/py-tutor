import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'motion/react';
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
  const reduce = useReducedMotion();
  // On a phone the steps don't fit; slide the row so the current one is always in view.
  // Back at the first step (a new lesson has opened) it is simply there: a tap on a row still sliding gets lost.
  useEffect(() => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>('[aria-current="step"]');
    if (!list || !el) return;
    const lr = list.getBoundingClientRect();
    const er = el.getBoundingClientRect();
    const target = list.scrollLeft + (er.left - lr.left) - (lr.width - er.width) / 2;
    list.scrollTo({ left: Math.max(0, target), behavior: current === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
          <ol className="step-bar relative isolate flex w-max items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.045] p-1">
            {PHASES.map((p, i) => {
              // ticked only if he was actually on it (jumping ahead doesn't count earlier steps as done)
              const done = i < current && (!seen || (p.steps as readonly string[]).some((s) => seen.includes(s as LoopStep)));
              const now = i === current;
              return (
                <li key={p.id} className="relative shrink-0">
                  {/* The selected step's dark inset. It slides to the new step and keeps its round ends on the way
                      (a layout animation corrects the corners as it changes width). Tabs are switched often, so it is
                      one short, calm move: no stretch, no bounce. */}
                  {now && (
                    <motion.span
                      layoutId="step-pill"
                      className="step-lens-rest pointer-events-none absolute inset-0 -z-10 rounded-full"
                      style={{ borderRadius: 9999 }}
                      transition={reduce ? { duration: 0 } : { type: 'tween', duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
                      aria-hidden="true"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onJump?.(TARGET[p.id])}
                    disabled={!onJump}
                    aria-current={now ? 'step' : undefined}
                    title={now ? undefined : `Go to ${p.label}`}
                    className={`press flex h-9 items-center gap-1.5 rounded-full px-3 text-[0.9375rem] font-medium whitespace-nowrap transition-colors duration-200 hover:text-ink disabled:cursor-default ${now ? 'text-ink' : done ? 'text-ink-2' : 'text-ink-3'}`}
                  >
                    {done ? (
                      <span className="grid size-5 place-items-center">
                        <Check className="size-4 text-ok" strokeWidth={2.25} aria-label="done" />
                      </span>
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
