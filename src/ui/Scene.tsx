// Draws one step of a lesson's picture on a bright stage: values drop into boxes, cells light up, pairs slide in.
import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ArrowRight, Check, Pause, Play, X } from 'lucide-react';
import type { SceneStep, Shape } from '../curriculum/scenes';

const SPRING = { type: 'spring', duration: 0.5, bounce: 0.28 } as const;

/** A value that falls into its place; the old one pops out of the way. */
function Value({ v, className = '' }: { v: string; className?: string }) {
  return (
    <span className="relative grid place-items-center">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={v} initial={{ opacity: 0, y: -26, scale: 0.7 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.4, transition: { duration: 0.14 } }} transition={SPRING} className={className}>
          {v}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

const Name = ({ children }: { children: ReactNode }) => <span className="scene-name">{children}</span>;

/** "a", "a" → "a0", "a1": the same value keeps its key when it moves, so sorting slides it across. */
function keyed(v: string[]): { v: string; key: string }[] {
  const seen: Record<string, number> = {};
  return v.map((x) => ({ v: x, key: `${x}#${(seen[x] = (seen[x] ?? -1) + 1)}` }));
}

function Drawn({ s }: { s: Shape }) {
  switch (s.k) {
    case 'box':
      return (
        <div className="scene-box">
          <Name>{s.name}</Name>
          <span className={`scene-well ${s.v.length > 12 ? 'scene-well-long' : ''}`}>
            <Value v={s.v} />
          </span>
        </div>
      );
    case 'row':
      return (
        <div className="flex max-w-full flex-col items-center gap-2">
          <Name>{s.name}</Name>
          <div className="flex max-w-full flex-wrap justify-center gap-1">
            {s.v.length === 0 && <span className="scene-cell scene-empty px-6">empty</span>}
            <AnimatePresence mode="popLayout" initial={false}>
              {keyed(s.v).map((c, i) => (
                <motion.span key={c.key} layout initial={{ opacity: 0, y: -22, scale: 0.6 }} animate={{ opacity: 1, y: s.lit.includes(i) ? -5 : 0, scale: 1 }} exit={{ opacity: 0, y: -24, scale: 0.6 }} transition={SPRING} className="flex flex-col items-center gap-0.5">
                  <span className={`scene-cell ${s.str ? 'scene-cell-char' : ''} ${s.lit.includes(i) ? 'scene-lit' : ''}`}>{c.v}</span>
                  {s.idx && <span className="tnum font-code text-[0.6875rem] font-semibold opacity-70">{i}</span>}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </div>
      );
    case 'dict':
      return (
        <div className="flex flex-col items-center gap-1">
          <Name>{s.name}</Name>
          <div className="flex min-w-36 flex-col gap-1.5">
            {s.v.length === 0 && <span className="scene-cell scene-empty px-6">empty</span>}
            <AnimatePresence mode="popLayout" initial={false}>
              {s.v.map(([k, v], i) => (
                <motion.div key={k} layout initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={SPRING} className="flex items-stretch">
                  <span className={`scene-cell scene-key ${s.lit.includes(i) ? 'scene-lit' : ''}`}>{k}</span>
                  <span className={`scene-cell scene-val flex-1 ${s.lit.includes(i) ? 'scene-lit' : ''}`}>
                    <Value v={v} />
                  </span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      );
    case 'ask':
      return (
        <div className="scene-ask">
          <span className="font-code">{s.q}</span>
          <motion.span key={String(s.yes)} initial={{ scale: 0.3, rotate: s.yes ? -20 : 20 }} animate={{ scale: 1, rotate: 0 }} transition={SPRING} className={`scene-answer ${s.yes ? 'scene-yes' : 'scene-no'}`}>
            {s.yes ? <Check className="size-4" strokeWidth={3.5} aria-hidden="true" /> : <X className="size-4" strokeWidth={3.5} aria-hidden="true" />}
            {s.yes ? 'True' : 'False'}
          </motion.span>
        </div>
      );
    case 'fn':
      return (
        <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
          <motion.span key={`in${s.in}`} initial={{ opacity: 0, x: -26 }} animate={{ opacity: 1, x: 0 }} transition={SPRING} className={`scene-cell ${s.idle ? 'scene-empty' : ''}`}>
            {s.in}
          </motion.span>
          <ArrowRight className="size-4 shrink-0" strokeWidth={3} aria-label="goes into" />
          <motion.span key={`fn${s.name}${s.in}`} animate={{ rotate: [0, -3, 3, -2, 0], scale: [1, 1.07, 1] }} transition={{ duration: 0.55, delay: 0.25 }} className="scene-machine">
            {s.name}
          </motion.span>
          <ArrowRight className="size-4 shrink-0" strokeWidth={3} aria-label="gives back" />
          <motion.span key={`out${s.in}${s.out}`} initial={{ opacity: 0, x: -20, scale: 0.6 }} animate={{ opacity: 1, x: 0, scale: 1 }} transition={{ ...SPRING, delay: 0.6 }} className={`scene-cell ${s.idle ? 'scene-empty' : 'scene-lit'}`}>
            {s.out}
          </motion.span>
        </div>
      );
    case 'file':
      return (
        <div className="flex flex-col items-center gap-1">
          <Name>{s.name}</Name>
          <div className={`scene-paper ${s.v ? '' : 'scene-gone'}`}>
            {!s.v ? (
              <span className="block py-2 text-center font-semibold">no such file</span>
            ) : s.v.length === 0 ? (
              <span className="block py-2 text-center opacity-60">blank</span>
            ) : (
              <AnimatePresence initial={false}>
                {s.v.map((l, i) => (
                  <motion.span key={`${i}${l}`} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={SPRING} className={`block rounded px-1.5 ${s.lit.includes(i) ? 'scene-line-lit' : ''}`}>
                    {l}
                  </motion.span>
                ))}
              </AnimatePresence>
            )}
          </div>
        </div>
      );
    case 'obj':
      return (
        <div className="scene-obj">
          <p className="flex items-baseline justify-between gap-3 px-2.5 py-1">
            <span className="font-code text-sm font-bold">{s.name}</span>
            <span className="text-xs font-semibold opacity-70">{s.cls ? `a ${s.cls}` : 'blank form'}</span>
          </p>
          <div className="scene-obj-body">
            {s.v.map(([k, v], i) => (
              <div key={k} className={`flex items-center justify-between gap-3 rounded-md px-2 py-0.5 ${s.lit.includes(i) ? 'scene-line-lit' : ''}`}>
                <span className="opacity-75">.{k}</span>
                <span className="font-semibold">
                  <Value v={v} />
                </span>
              </div>
            ))}
          </div>
        </div>
      );
  }
}

const shapeKey = (s: Shape, i: number) => (s.k === 'ask' ? `ask${s.q}` : s.k === 'fn' ? `fn${i}` : `${s.k}${s.name}`);

/** The stage for one step: the code on top, the picture under it, what it printed at the bottom. */
export function SceneStage({ step, className = '' }: { step: SceneStep; className?: string }) {
  return (
    <MotionConfig reducedMotion="user">
      <div className={`scene ht-host ${className}`}>
        <span className="halftone halftone-corner" aria-hidden="true" />
        <pre className="scene-code">{step.code}</pre>
        <div className="scene-floor">
          <AnimatePresence mode="popLayout" initial={false}>
            {step.show.map((s, i) => (
              <motion.div key={shapeKey(s, i)} layout="position" initial={{ opacity: 0, scale: 0.8, y: 14 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.12 } }} transition={SPRING} className={s.k === 'row' && s.wide ? 'w-full' : 'max-w-full'}>
                <Drawn s={s} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        {step.err && (
          <motion.p key={step.err} initial={{ x: 0 }} animate={{ x: [0, -7, 7, -4, 0] }} transition={{ duration: 0.4 }} className="scene-err">
            {step.err}
          </motion.p>
        )}
        {step.out !== undefined && (
          <motion.pre key={step.code + step.out} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.2 }} className="scene-out" aria-label="Prints">
            {step.out}
          </motion.pre>
        )}
      </div>
    </MotionConfig>
  );
}

/** Dots for the steps; tap one to go back and see it again. */
export function SceneDots({ n, at, onAt }: { n: number; at: number; onAt: (i: number) => void }) {
  return (
    <div className="flex justify-center" role="group" aria-label="Steps of the picture">
      {Array.from({ length: n }, (_, i) => (
        <button key={i} type="button" onClick={() => onAt(i)} aria-label={`Step ${i + 1} of ${n}`} aria-current={i === at ? 'step' : undefined} className="grid h-8 min-w-7 place-items-center">
          <span className={`h-2 rounded-full transition-[width,background-color] duration-200 ${i === at ? 'w-6 bg-accent' : 'w-2 bg-line-strong'}`} />
        </button>
      ))}
    </div>
  );
}

/** The picture playing by itself, beside the lesson's words. */
export function ScenePlayer({ steps }: { steps: SceneStep[] }) {
  const [at, setAt] = useState(0);
  const [on, setOn] = useState(() => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (!on) return;
    // long enough to read the line under it
    const t = setTimeout(() => setAt((a) => (a + 1) % steps.length), 2400 + steps[at].say.length * 38);
    return () => clearTimeout(t);
  }, [on, at, steps]);
  return (
    <figure className="scene-player w-full" aria-label="The idea, acted out">
      <SceneStage step={steps[at]} />
      <figcaption className="mt-4 min-h-[3.1em] text-center text-base leading-snug text-balance text-ink-2">{steps[at].say}</figcaption>
      {/* read out only when they step through it themselves: playing on its own it would never stop talking */}
      <p role="status" className="sr-only">{on ? '' : steps[at].say}</p>
      <div className="mt-1 flex items-center justify-center gap-1">
        <button type="button" onClick={() => setOn((o) => !o)} aria-label={on ? 'Pause the picture' : 'Play the picture'} className="press grid size-9 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink">
          {on ? <Pause className="size-4" strokeWidth={2.25} aria-hidden="true" /> : <Play className="size-4" strokeWidth={2.25} aria-hidden="true" />}
        </button>
        <SceneDots
          n={steps.length}
          at={at}
          onAt={(i) => {
            setOn(false);
            setAt(i);
          }}
        />
      </div>
    </figure>
  );
}
