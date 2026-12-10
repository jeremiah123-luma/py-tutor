// Final practice: the open-ended sets (src/curriculum/final-practice.ts). Pick a set; it runs on the practice exam
// screen with no clock and with hints. The best score per set is kept on this device.
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { FinalSet } from '../curriculum/final-practice';
import { Button } from '../ui/primitives';
import { TopBar } from '../ui/TopBar';

export type FinalBest = Record<string, { right: number; total: number }>;

const EASE = [0.16, 1, 0.3, 1] as const;

export function FinalPracticeScreen({ sets, best, inProgress, onOpen, onExit }: { sets: FinalSet[]; best: FinalBest; inProgress: (id: string) => boolean; onOpen: (id: string) => void; onExit: () => void }) {
  const reduce = useReducedMotion();
  const rise = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, delay: 0.05 + i * 0.06, ease: EASE } });
  const total = sets.reduce((n, s) => n + s.short.length + s.coding.length, 0);
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 bg-paper [transform:translateZ(0)] md:bg-paper/90 md:backdrop-blur-md">
        <TopBar
          crumbs={['Final practice']}
          onHome={onExit}
          right={
            <Button variant="ghost" size="sm" onClick={onExit} icon={<ArrowLeft className="size-4" strokeWidth={2} />} aria-label="Back to home">
              <span className="hidden sm:inline">Home</span>
            </Button>
          }
        />
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 md:px-8 md:pt-12 xl:max-w-3xl xl:pt-16">
        <motion.p {...rise(0)} className="text-sm text-ink-3">
          {total} questions in {sets.length} sets
        </motion.p>
        <motion.h1 {...rise(0)} className="mt-1 font-voice text-2xl font-medium tracking-[-0.02em] md:text-3xl">
          Final practice
        </motion.h1>
        <motion.p {...rise(1)} className="mt-3 max-w-[60ch] text-[0.9375rem] text-ink-2">
          Built from her practice final and her three practice exams. Every answer is typed: say exactly what the code prints, or write the function and let the tests check it. Ints, floats and strings in every set.
        </motion.p>
        <ul className="mt-8 flex flex-col gap-3" aria-label="Sets">
          {sets.map((s, i) => {
            const b = best[s.id];
            const n = s.short.length + s.coding.length;
            const perfect = b && b.right === b.total;
            return (
              <motion.li key={s.id} {...rise(2 + i)}>
                <button
                  onClick={() => onOpen(s.id)}
                  className="lift press group flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-5 text-left hover:border-line-strong"
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-md font-semibold tracking-[-0.02em]">{s.title}</span>
                      <span className="tnum text-sm text-ink-3">
                        {s.short.length} trace + {s.coding.length} write
                      </span>
                    </span>
                    <span className="mt-1.5 block text-[0.9375rem] text-ink-2">{s.blurb}</span>
                    <span className="mt-2.5 flex items-center gap-1.5 text-sm">
                      {inProgress(s.id) ? (
                        <span className="text-accent">In progress: pick up where you stopped</span>
                      ) : b ? (
                        <span className={perfect ? 'flex items-center gap-1.5 text-ok' : 'text-ink-2'}>
                          {perfect && <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />}
                          Best: {b.right} of {b.total}
                        </span>
                      ) : (
                        <span className="text-ink-3">{n} questions, not tried yet</span>
                      )}
                    </span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-ink-2 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={2} aria-hidden="true" />
                </button>
              </motion.li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
