// Extra practice: the open-ended sets (src/curriculum/extra-practice.ts). Pick a set to open its page: the trace
// questions run on the practice exam screen with no clock, the write-it problems open as Try it problems. The best
// trace score per set and the code that passed are kept on this device.
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { ExtraSet } from '../curriculum/extra-practice';
import { Button } from '../ui/primitives';
import { TopBar } from '../ui/TopBar';
import { Masthead } from '../ui/Masthead';
import { uiArt } from '../curriculum/art';

export type ExtraBest = Record<string, { right: number; total: number }>;

const EASE = [0.16, 1, 0.3, 1] as const;

export function ExtraPracticeScreen({ sets, best, inProgress, written, onOpen, onExit }: { sets: ExtraSet[]; best: ExtraBest; inProgress: (id: string) => boolean; /** How many of a set's write-it problems have passed. */ written: (id: string) => number; onOpen: (id: string) => void; onExit: () => void }) {
  const reduce = useReducedMotion();
  const rise = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, delay: 0.05 + i * 0.06, ease: EASE } });
  const total = sets.reduce((n, s) => n + s.short.length + s.coding.length, 0);
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 bg-paper [transform:translateZ(0)] md:bg-paper/90 md:backdrop-blur-md">
        <TopBar
          crumbs={['Extra practice']}
          onHome={onExit}
          right={
            <Button variant="ghost" size="sm" onClick={onExit} icon={<ArrowLeft className="size-4" strokeWidth={2} />} aria-label="Back to home">
              <span className="hidden sm:inline">Home</span>
            </Button>
          }
        />
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 md:px-8 md:pt-12 xl:max-w-3xl xl:pt-16">
        <motion.div {...rise(0)}>
          <Masthead title="Extra practice" kicker={`${total} questions in ${sets.length} sets`} art={uiArt('target')}>
            For when you want more. Say what the code prints, or write it yourself and let the tests check it.
          </Masthead>
        </motion.div>
        <ul className="mt-8 flex flex-col gap-3" aria-label="Sets">
          {sets.map((s, i) => {
            const b = best[s.id];
            const done = written(s.id);
            const allWritten = done === s.coding.length;
            const perfect = b && b.right === b.total;
            return (
              <motion.li key={s.id} {...rise(2 + i)}>
                <button
                  onClick={() => onOpen(s.id)}
                  className={`lift press group flex w-full items-center gap-4 rounded-2xl border bg-surface p-5 text-left border-line hover:border-tag-pink/60`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-md font-semibold tracking-[-0.02em]">{s.title}</span>
                      <span className="tnum text-sm text-ink-3">
                        {s.short.length ? (s.coding.length ? `${s.short.length} to read + ${s.coding.length} to write` : `${s.short.length} ${s.short.every((q) => q.kind !== 'predict') ? 'questions' : 'to read'}`) : `${s.coding.length} to write`}
                      </span>
                    </span>
                    <span className="mt-1.5 block text-[0.9375rem] text-ink-2">{s.blurb}</span>
                    <span className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                      {s.short.length > 0 &&
                        (inProgress(s.id) ? (
                          <span className="text-accent">{s.short.every((q) => q.kind === 'predict') ? 'Reading code' : 'Questions'}: in progress</span>
                        ) : b ? (
                          <span className={perfect ? 'flex items-center gap-1.5 text-ok' : 'text-ink-2'}>
                            {perfect && <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />}
                            {s.short.every((q) => q.kind === 'predict') ? 'Reading code' : 'Questions'} best: {b.right} of {b.total}
                          </span>
                        ) : (
                          <span className="text-ink-3">{s.short.every((q) => q.kind === 'predict') ? 'Reading code' : 'Questions'}: not tried yet</span>
                        ))}
                      {s.coding.length > 0 && (
                        <span className={allWritten ? 'flex items-center gap-1.5 text-ok' : done ? 'text-ink-2' : 'text-ink-3'}>
                          {allWritten && <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />}
                          Written: {done} of {s.coding.length}
                        </span>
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
