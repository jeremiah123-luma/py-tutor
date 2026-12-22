// The Learn step as slides: just the idea, in big words. No editor, no terminal.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { codeSpans } from './codeSpans';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Button } from './primitives';
import { LessonArt } from './LessonArt';
import { Halo } from './Halo';
import type { LessonArt as Art } from '../curriculum/art';
import type { Term } from '../curriculum/glossary';

/**
 * A lesson's Learn text as slides. Written as one slide per line, it is used exactly as written (each lesson is a
 * short sequence: why it exists, a picture from everyday life, the picture mapped onto the code, the catch, then the
 * official wording). Older one-paragraph text is split a sentence per slide, merging very short ones.
 */
export function toSlides(text: string): string[] {
  if (text.includes('\n')) {
    const lines = text.split('\n').map((s) => s.trim()).filter(Boolean);
    if (lines.length) return lines;
  }
  const sentences = text
    // a new sentence can also start with code (dict[key], del, self, __init__), so don't require a capital
    .split(/(?<=[.!?])\s+(?=[A-Za-z_"'(])/)
    .map((s) => s.trim())
    .filter(Boolean);
  const out: string[] = [];
  for (const s of sentences) {
    // merge very short pieces, but never into a slide that would get too long to fit a phone screen
    if (out.length && (out[out.length - 1].length < 45 || s.length < 30) && out[out.length - 1].length + s.length < 150) out[out.length - 1] += ' ' + s;
    else out.push(s);
  }
  return out.length ? out : [text];
}

// Code inside the sentence is set in mono so it stands out: see codeSpans.ts for how it is found.
export { CODE } from './codeSpans';

export function rich(text: string): ReactNode[] {
  const parts = codeSpans(text);
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <code key={i} className="mx-0.5 rounded-md bg-accent/15 px-1.5 py-0.5 font-code text-[0.82em] font-medium text-accent-hover">
        {p.replace(/^`|`$/g, '')}
      </code>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

export function SlideDeck({
  eyebrow,
  title,
  text,
  onDone,
  onAsk,
  start = 0,
  onSlide,
  art,
  tutor,
  onCloseAsk,
  terms,
}: {
  eyebrow: string;
  title: string;
  text: string;
  onDone: () => void;
  onAsk: () => void;
  /** the slide he stopped on last time */
  start?: number;
  /** told every time the slide changes, so the place can be saved */
  onSlide?: (i: number) => void;
  /** the lesson's picture: a chrome object and a code glyph */
  art?: Art | null;
  /** the tutor chat, when he has opened it: it takes the picture's place inside the stage */
  tutor?: ReactNode;
  onCloseAsk?: () => void;
  /** for each slide, the words it uses without explaining them: each gets a pill under the slide */
  terms?: Term[][];
}) {
  const slides = useMemo(() => toSlides(text), [text]);
  const clampTo = (n: number) => Math.max(0, Math.min(slides.length - 1, Math.floor(n) || 0));
  const [i, setI] = useState(() => clampTo(start));
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const last = i === slides.length - 1;
  // the whole lesson on one page, for someone who reads faster than they click; remembered for every lesson
  const [all, setAll] = useState(() => {
    try {
      return localStorage.getItem('py-tutor.learn') === 'all';
    } catch {
      return false;
    }
  });
  const deck = useRef<HTMLElement>(null);
  const readAll = (on: boolean) => {
    setAll(on);
    // the button sits under the words: without this a phone lands half-way down the other view
    requestAnimationFrame(() => deck.current?.scrollIntoView({ block: 'start' }));
    try {
      localStorage.setItem('py-tutor.learn', on ? 'all' : 'slides');
    } catch {
      /* storage blocked: it lasts until the page closes */
    }
  };
  // a new lesson starts at its own saved slide (0 unless he had stopped part-way through it)
  const shown = useRef(text);
  useEffect(() => {
    if (shown.current === text) return;
    shown.current = text;
    setI(clampTo(start));
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  const tell = useRef(onSlide);
  tell.current = onSlide;
  useEffect(() => tell.current?.(i), [i]);

  // On a phone the tutor opens under the slide: bring it into view (on a laptop it is already beside the words).
  const tutorCard = useRef<HTMLElement>(null);
  const open = !!tutor;
  useEffect(() => {
    if (open && window.matchMedia('(max-width: 1023px)').matches) tutorCard.current?.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
  }, [open, reduce]);

  const go = (d: number) => {
    if (d > 0 && last) return onDone();
    setDir(d);
    setI((n) => Math.max(0, Math.min(slides.length - 1, n + d)));
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (all || t.closest('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <section ref={deck} aria-label="Lesson slides" className="relative isolate flex flex-1 flex-col overflow-hidden">
      {/* bands of colour flowing round a dark stage with a lit rim */}
      <Halo className="-z-10" />
      {/* on a laptop the art takes its own column beside the words, so it can never sit behind them or the buttons */}
      <div className={`relative mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-9 py-12 md:px-16 lg:flex-row ${all ? 'lg:my-9 lg:min-h-0 lg:items-start lg:overflow-y-auto lg:py-4' : 'lg:items-center'}`}>
      <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-center">
        <p className={`text-sm font-medium tracking-wide text-accent uppercase ${art ? 'max-lg:pr-28' : ''}`}>{eyebrow}</p>
        <h2 className={`mt-2 text-lg text-ink-2 md:text-xl ${art ? 'max-lg:pr-28' : ''}`}>{title}</h2>

        {all ? (
          <>
            <ol className="mt-6 flex max-w-[40rem] flex-col gap-4">
              {slides.map((line, k) => (
                <li key={k}>
                  <p className="text-lg leading-relaxed text-ink">{rich(line)}</p>
                  {terms?.[k]?.map((t) => (
                    <p key={t.term} className="term-pill mt-3 max-w-[34rem]">
                      <span className="term-word">{t.term}</span>
                      <span>{rich(t.means)}</span>
                    </p>
                  ))}
                </li>
              ))}
            </ol>
            <Button variant="primary" size="lg" className="mt-10 self-start" onClick={onDone} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
              Show me an example
            </Button>
          </>
        ) : (
          <>
        <div className="relative mt-8 min-h-[12rem] md:min-h-[14rem]">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={i}
              custom={dir}
              initial={reduce ? false : { opacity: 0, x: dir * 40, filter: 'blur(6px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={reduce ? undefined : { opacity: 0, x: dir * -40, filter: 'blur(6px)' }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <p className="max-w-[26ch] text-[2rem] leading-[1.18] font-semibold tracking-[-0.03em] text-ink md:text-[2.75rem]">{rich(slides[i])}</p>
              {/* a word this slide uses without saying what it is: its meaning, right under the sentence */}
              {terms?.[i]?.map((t) => (
                <p key={t.term} className="term-pill mt-6 max-w-[34rem]">
                  <span className="term-word">{t.term}</span>
                  <span>{rich(t.means)}</span>
                </p>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Back on the left, Next on the right, the slide dots between them (above them on a phone) */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
          <Button variant="ghost" onClick={() => go(-1)} disabled={i === 0} icon={<ArrowLeft className="size-4" strokeWidth={2} />}>
            Back
          </Button>
          <div className="order-first flex w-full items-center justify-center sm:order-none sm:w-auto" aria-label={`Slide ${i + 1} of ${slides.length}`}>
            {slides.map((_, k) => (
              <button
                key={k}
                onClick={() => {
                  setDir(k > i ? 1 : -1);
                  setI(k);
                }}
                aria-label={`Slide ${k + 1}`}
                aria-current={k === i ? 'step' : undefined}
                className="group grid h-8 place-items-center px-[3px]"
              >
                <span className={`block h-1.5 rounded-full transition-all duration-300 ${k === i ? 'w-6 bg-ink' : 'w-1.5 bg-line-strong group-hover:bg-ink-3'}`} />
              </button>
            ))}
          </div>
          <Button variant="primary" size="lg" onClick={() => go(1)} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
            {last ? 'Show me an example' : 'Next'}
          </Button>
        </div>
          </>
        )}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <Button variant="ghost" size="sm" onClick={() => readAll(!all)}>
            {all ? 'One idea at a time' : 'Read it all on one page'}
          </Button>
          {!all && !last && (
            <Button variant="ghost" size="sm" onClick={onDone}>
              Skip to the example
            </Button>
          )}
        </div>
        {/* the button keeps its place while the tutor is open, so nothing under the slide jumps */}
        <Button variant="ghost" className={`mt-5 self-center transition-opacity duration-150 ${tutor ? 'pointer-events-none opacity-0 max-lg:hidden' : ''}`} tabIndex={tutor ? -1 : undefined} aria-hidden={tutor ? true : undefined} onClick={onAsk} icon={<img src="/art/o-logo.webp" alt="" aria-hidden="true" draggable={false} className="h-5 w-auto" />}>
          Ask the tutor
        </Button>
      </div>
      {/* The picture and the tutor share one spot: opening the tutor swaps the picture for the chat, closing it
          brings the picture back. The chat rises from where the picture was; leaving is quicker than arriving. */}
      <AnimatePresence mode="popLayout" initial={false}>
        {tutor ? (
          <motion.aside
            ref={tutorCard}
            key="tutor"
            aria-label="Ask the tutor"
            className="tutor-card relative z-10 flex h-[26rem] w-full flex-none flex-col overflow-hidden rounded-3xl lg:h-[min(34rem,calc(100dvh-16rem))] lg:w-[24rem] xl:w-[26rem]"
            initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(12px) scale(0.97)', filter: 'blur(6px)' }}
            animate={{ opacity: 1, transform: 'translateY(0px) scale(1)', filter: 'blur(0px)' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(6px) scale(0.98)', filter: 'blur(4px)' }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          >
            <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
              <p className="flex items-center gap-2 text-sm font-medium text-ink">
                <img src="/art/o-logo.webp" alt="" aria-hidden="true" draggable={false} className="h-5 w-auto" />
                Ask the tutor
              </p>
              <button type="button" onClick={onCloseAsk} aria-label="Close" className="press grid size-8 place-items-center rounded-full text-ink-3 hover:bg-surface-2 hover:text-ink">
                <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col">{tutor}</div>
          </motion.aside>
        ) : art ? (
          <motion.div
            key="art"
            className="max-lg:contents"
            initial={reduce ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96)' }}
            animate={{ opacity: 1, transform: 'scale(1)' }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96)', filter: 'blur(6px)' }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
          >
            <LessonArt art={art} beat={i} />
          </motion.div>
        ) : null}
      </AnimatePresence>
      </div>
    </section>
  );
}
