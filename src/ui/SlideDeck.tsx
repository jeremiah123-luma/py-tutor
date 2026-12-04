// The Learn step as slides: just the idea, in big words. No editor, no terminal.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, MessageCircle } from 'lucide-react';
import { Button } from './primitives';
import { LessonArt } from './LessonArt';
import { Halo } from './Halo';
import type { LessonArt as Art } from '../curriculum/art';

/**
 * A lesson's Learn text as slides. Written as one slide per line, it is used exactly as written (each lesson is a
 * short sequence: why it exists, a picture from everyday life, the picture mapped onto the code, the catch, then the
 * zyBook's own words). Older one-paragraph text is split a sentence per slide, merging very short ones.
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

// Code-looking words get set in mono so they stand out: open(), f.read(), __init__, self.name, "w", d[key] = value.
// A whole {...} or [...] literal is one chip (with its `name = ` if it has one), so {"Ahmad": 1} isn't cut into
// pieces around its quoted keys, and an f-string like f"Pay ${cost}" is one chip too.
export const CODE = /(\bf"[^"\n]{0,40}"|\bf'[^'\n]{0,40}'|(?:\b\w+ = )?\{[^{}\n]{0,60}\}|(?:\b\w+ = )?(?<![\w\]])\[[^[\]\n]{0,60}\]|`[^`]+`|"[^"\s]{1,12}"|'[^'\s]{1,12}'|\b[\w.]*\w\((?:[^()]|\([^()]*\)){0,40}\)|\b\w+\[[^\]]{1,20}\](?:\s*=\s*(?:\d+(?:\.\d+)?|"[^"]{0,20}"|'[^']{0,20}'|\w+))?|\b\w+\.\w+\b|\b__\w+__\b|\bself\b|\bdel\b|\bin\b(?= operator)|\bdict\b)/g;

function rich(text: string): ReactNode[] {
  const parts = text.split(CODE);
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
}) {
  const slides = useMemo(() => toSlides(text), [text]);
  const clampTo = (n: number) => Math.max(0, Math.min(slides.length - 1, Math.floor(n) || 0));
  const [i, setI] = useState(() => clampTo(start));
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion();
  const last = i === slides.length - 1;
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

  const go = (d: number) => {
    if (d > 0 && last) return onDone();
    setDir(d);
    setI((n) => Math.max(0, Math.min(slides.length - 1, n + d)));
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, textarea, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <section aria-label="Lesson slides" className="relative isolate flex flex-1 flex-col overflow-hidden">
      {/* bands of colour flowing round a dark stage with a lit rim */}
      <Halo className="-z-10" />
      {/* on a laptop the art takes its own column beside the words, so it can never sit behind them or the buttons */}
      <div className="relative mx-auto flex w-full max-w-6xl flex-1 items-center gap-8 px-9 py-12 md:px-16">
      <div className="relative z-10 flex min-w-0 flex-1 flex-col justify-center">
        <p className={`text-sm font-medium tracking-wide text-accent uppercase ${art ? 'max-lg:pr-28' : ''}`}>{eyebrow}</p>
        <h2 className={`mt-2 text-lg text-ink-2 md:text-xl ${art ? 'max-lg:pr-28' : ''}`}>{title}</h2>

        <div className="relative mt-8 min-h-[12rem] md:min-h-[14rem]">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.p
              key={i}
              custom={dir}
              className="max-w-[26ch] text-[2rem] leading-[1.18] font-semibold tracking-[-0.03em] text-ink md:text-[2.75rem]"
              initial={reduce ? false : { opacity: 0, x: dir * 40, filter: 'blur(6px)' }}
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              exit={reduce ? undefined : { opacity: 0, x: dir * -40, filter: 'blur(6px)' }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              {rich(slides[i])}
            </motion.p>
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
        <Button variant="ghost" className="mt-5 self-center" onClick={onAsk} icon={<MessageCircle className="size-4" strokeWidth={1.75} />}>
          Ask a question
        </Button>
      </div>
      {art && <LessonArt art={art} beat={i} />}
      </div>
    </section>
  );
}
