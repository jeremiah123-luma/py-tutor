// One Final practice set: its trace questions (they run on the practice exam screen, no clock) and its write-it
// problems, each of which opens as a Try it problem (editor, Run, Check, Visualize, the tutor).
import { ArrowLeft, ArrowRight, Check, Star } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import type { FinalSet } from '../curriculum/final-practice';
import { Button } from '../ui/primitives';
import { TopBar } from '../ui/TopBar';

const EASE = [0.16, 1, 0.3, 1] as const;

export interface FinalSetProblem {
  /** The number that opens it as a Try it problem. */
  more: number;
  title: string;
  topic: string;
  passed: boolean;
  starred: boolean;
}

export function FinalSetScreen({
  set,
  problems,
  best,
  traceInProgress,
  onTrace,
  onProblem,
  onBack,
  onHome,
}: {
  set: FinalSet;
  problems: FinalSetProblem[];
  best?: { right: number; total: number };
  traceInProgress: boolean;
  onTrace: () => void;
  onProblem: (more: number) => void;
  onBack: () => void;
  onHome: () => void;
}) {
  const reduce = useReducedMotion();
  const rise = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.55, delay: 0.05 + i * 0.05, ease: EASE } });
  const done = problems.filter((p) => p.passed).length;
  const allChoice = set.short.length > 0 && set.short.every((q) => q.kind !== 'predict');
  const perfect = best && best.right === best.total;
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 bg-paper [transform:translateZ(0)] md:bg-paper/90 md:backdrop-blur-md">
        <TopBar
          crumbs={['Final practice', set.title]}
          onHome={onHome}
          right={
            <Button variant="ghost" size="sm" onClick={onBack} icon={<ArrowLeft className="size-4" strokeWidth={2} />} aria-label="All sets">
              <span className="hidden sm:inline">All sets</span>
            </Button>
          }
        />
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 md:px-8 md:pt-12 xl:max-w-3xl xl:pt-16">
        <motion.p {...rise(0)} className="text-sm text-ink-3">
          {set.short.length ? (problems.length ? `${set.short.length} to trace, ${problems.length} to write` : `${set.short.length} ${allChoice ? 'questions' : 'to trace'}`) : `${problems.length} to write`}
        </motion.p>
        <motion.h1 {...rise(0)} className="mt-1 font-voice text-2xl font-medium tracking-[-0.02em] md:text-3xl">
          {set.title}
        </motion.h1>
        <motion.p {...rise(1)} className="mt-3 max-w-[60ch] text-[0.9375rem] text-ink-2">
          {set.blurb}
        </motion.p>
        {set.official && (
          <motion.div {...rise(2)} className="mt-5 max-w-[60ch] rounded-2xl border border-accent/40 bg-surface p-4 text-[0.9375rem] text-ink-2">
            <p>
              <span className="font-semibold text-ink">These are the real ones.</span> They are the five written questions, 37 to 41, on her practice final: the Canvas quiz “CS 100 Final Exam Practice Questions”. The wording is hers, copied
              word for word. Questions 37 and 41 have a Part A and a Part B, and each part is checked on its own here.
            </p>
            <p className="mt-2 text-sm text-ink-3">The tests, the hints and the one-line notes under each question are py-tutor’s, not hers.</p>
          </motion.div>
        )}

        {set.short.length > 0 && (
          <motion.section {...rise(2)} className="mt-9" aria-labelledby="final-trace">
            <h2 id="final-trace" className="text-sm font-medium text-ink-3">
              {allChoice ? 'Questions' : 'Trace it'}
            </h2>
            <button onClick={onTrace} className="lift press group mt-3 flex w-full items-center gap-4 rounded-2xl border border-line bg-surface p-5 text-left hover:border-line-strong">
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="text-md font-semibold tracking-[-0.02em]">{allChoice ? 'Pick the answer' : 'What does this print?'}</span>
                  <span className="tnum text-sm text-ink-3">{set.short.length} questions</span>
                </span>
                <span className="mt-1.5 block text-[0.9375rem] text-ink-2">{allChoice ? 'Multiple choice, like the exam. No clock, and you see why after each answer.' : 'Type exactly what the code prints. No clock, and you see why after each answer.'}</span>
                <span className="mt-2.5 flex items-center gap-1.5 text-sm">
                  {traceInProgress ? (
                    <span className="text-accent">In progress: pick up where you stopped</span>
                  ) : best ? (
                    <span className={perfect ? 'flex items-center gap-1.5 text-ok' : 'text-ink-2'}>
                      {perfect && <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />}
                      Best: {best.right} of {best.total}
                    </span>
                  ) : (
                    <span className="text-ink-3">Not tried yet</span>
                  )}
                </span>
              </span>
              <ArrowRight className="size-5 shrink-0 text-ink-2 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={2} aria-hidden="true" />
            </button>
          </motion.section>
        )}

        {problems.length > 0 && (<motion.section {...rise(3)} className="mt-9" aria-labelledby="final-write">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <h2 id="final-write" className="text-sm font-medium text-ink-3">
              Write it
            </h2>
            <p className={`tnum text-sm ${done === problems.length ? 'text-ok' : 'text-ink-3'}`}>
              {done} of {problems.length} passed
            </p>
          </div>
          <p className="mt-1.5 max-w-[60ch] text-sm text-ink-2">Each one opens as a Try it: write it, Run it, Check it against the tests, and Visualize it.</p>
          <ol className="mt-3 flex flex-col gap-2" aria-label="Write it problems">
            {problems.map((p, i) => (
              <motion.li key={p.more} {...rise(4 + i)}>
                <button
                  onClick={() => onProblem(p.more)}
                  className="lift press group flex w-full items-center gap-3.5 rounded-2xl border border-line bg-surface px-4 py-3.5 text-left hover:border-line-strong"
                >
                  <span
                    className={`tnum flex size-8 shrink-0 items-center justify-center rounded-full border text-sm font-medium ${p.passed ? 'border-ok/50 text-ok' : 'border-line-strong text-ink-2'}`}
                    aria-hidden="true"
                  >
                    {p.passed ? <Check className="size-4" strokeWidth={2.5} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[0.9375rem] font-semibold tracking-[-0.01em]">{p.title}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-sm text-ink-3">
                      <span>{p.topic}</span>
                      <span className={p.passed ? 'text-ok' : ''}>{p.passed ? 'Passed' : 'Not passed yet'}</span>
                      {p.starred && (
                        <span className="inline-flex items-center gap-1 text-[#facc15]">
                          <Star className="size-3.5" strokeWidth={1.75} fill="currentColor" aria-hidden="true" />
                          Starred to redo
                        </span>
                      )}
                    </span>
                  </span>
                  <ArrowRight className="size-5 shrink-0 text-ink-2 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={2} aria-hidden="true" />
                </button>
              </motion.li>
            ))}
          </ol>
        </motion.section>)}
      </main>
    </div>
  );
}
