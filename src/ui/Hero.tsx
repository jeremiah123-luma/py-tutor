// The Home hero: the >_ mascot says hi, the headline, the tagline, two numbers that matter, and your next lesson as a
// big card. Built to scale past CS 100: everything course-specific comes from `course`; with no course (a learner on
// their own) there's no countdown and the tagline is the student-to-student line.
//
// The numbers are set in MatrixType Display (dot matrix, CC0, from dafont; public/fonts) so they read as part of the
// page's halftone dots. The clock's digits roll as they change, and the lessons are a strip of one tick each.
// Inspired by memorabl.es: "Sliced Numeral Clock" (Daniel Maarleveld, each digit rebuilds itself as the next),
// "Prismatic Countdown" (davidope), and born.com's live counter (s.engineering).
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Aurora } from './Aurora';
import { Mascot } from './Mascot';

const EASE = [0.16, 1, 0.3, 1] as const;

export interface CourseContext {
  /** "CS 100" */
  name: string;
  /** When the exam is: shown as a countdown. */
  examAt?: Date;
}

export interface NextLessonInfo {
  topic: string;
  title: string;
  /** 1-based place in its topic, and the topic's size */
  n: number;
  of: number;
  art?: { object: string; glyph: string } | null;
  started: boolean;
  onGo: () => void;
}

export interface HeroProps {
  greeting: string;
  headline: string;
  course: CourseContext | null;
  next: NextLessonInfo;
  /** every lesson in course order: done or not, and which one is next */
  lessons: { done: boolean; next: boolean }[];
}

/** The tagline follows the learner: a class gets "your class", anyone else gets the student-to-student line. */
const taglineFor = (c: CourseContext | null) => (c ? 'Taught just like your class, just better ;)' : 'Python, taught by a student who just learned it ;)');

function useRise() {
  const reduce = useReducedMotion();
  return (i: number, y = 16) =>
    reduce ? {} : { initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: 0.08 + i * 0.09, ease: EASE } };
}

/** Time left to a real moment, ticking every second. */
function useCountdown(at?: Date) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [at]);
  if (!at) return null;
  const s = Math.max(0, Math.floor((at.getTime() - now) / 1000));
  const pad = (x: number) => String(x).padStart(2, '0');
  return { d: Math.floor(s / 86400), clock: `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}` };
}

/** Text whose characters roll up into place when they change, like a split-flap board (each digit on its own). */
function Rolling({ text, className = '' }: { text: string; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={`inline-flex ${className}`} aria-hidden="true">
      {text.split('').map((ch, i) => (
        <span key={i} className="relative inline-block overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={ch}
              className="inline-block"
              initial={reduce ? false : { y: '-100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? undefined : { y: '100%', opacity: 0 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

/** One tick per lesson: done ones solid, the next one violet. */
function LessonStrip({ lessons }: { lessons: HeroProps['lessons'] }) {
  const reduce = useReducedMotion();
  return (
    <span className="mt-3 flex h-4 max-w-[340px] items-end gap-[2px]" aria-hidden="true">
      {lessons.map((l, i) => (
        <motion.span
          key={i}
          className={`block max-w-[3px] min-w-px flex-1 origin-bottom rounded-full ${l.done ? 'h-4 bg-[#111]' : l.next ? 'h-4 bg-[#7C3AED]' : 'h-2.5 bg-[#111]/18'}`}
          initial={reduce ? false : { scaleY: 0 }}
          animate={{ scaleY: 1 }}
          transition={{ duration: 0.5, delay: 0.5 + i * 0.008, ease: EASE }}
        />
      ))}
    </span>
  );
}

const BIG = 'font-dots text-[3.25rem] leading-[0.8] text-[#111] md:text-[3.75rem]';
const LABEL = 'text-[0.9375rem] font-medium text-[#3a3340]';

/** The two numbers: days to the exam (with the clock rolling under it) and lessons done (with the strip). */
function Numbers({ course, lessons }: { course: CourseContext | null; lessons: HeroProps['lessons'] }) {
  const cd = useCountdown(course?.examAt);
  const done = lessons.filter((l) => l.done).length;
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-stretch sm:gap-7">
      {cd && course && (
        <>
          <div className="shrink-0" role="timer" aria-label={`${cd.d} days to the ${course.name} final`}>
            <p className="flex items-end gap-2.5">
              <span className={BIG}>{cd.d}</span>
              <span className={`${LABEL} leading-tight`}>
                day{cd.d === 1 ? '' : 's'} to the
                <br />
                {course.name} final
              </span>
            </p>
            <p className="tnum mt-3 text-[0.9375rem] font-semibold tracking-[-0.01em] text-[#111]">
              <span className="mr-1.5 font-medium text-[#3a3340]">and</span>
              <Rolling text={cd.clock} />
            </p>
          </div>
          <span className="hidden w-px bg-[#111]/15 sm:block" aria-hidden="true" />
        </>
      )}
      <div className="min-w-0 sm:flex-1" aria-label={`${done} of ${lessons.length} lessons done`}>
        <p className="flex items-end gap-2.5" aria-hidden="true">
          <span className={BIG}>{done}</span>
          <span className={`${LABEL} leading-tight`}>
            of {lessons.length}
            <br />
            lessons done
          </span>
        </p>
        <LessonStrip lessons={lessons} />
      </div>
    </div>
  );
}

/** The next lesson as a big, real card: its chrome art, where it sits in its topic, and the way in. */
function NextCard({ next }: { next: NextLessonInfo }) {
  const verb = next.started ? 'Continue' : 'Start';
  return (
    <button
      type="button"
      onClick={next.onGo}
      data-tour="home-continue"
      aria-label={`${verb}: ${next.title}`}
      className="lift press group relative flex w-full flex-col overflow-hidden rounded-[28px] bg-[#111] p-6 text-left text-ink shadow-[0_30px_80px_-24px_rgb(29_21_48/0.55)] md:p-7"
    >
      <span className="halftone halftone-corner" aria-hidden="true" />
      {next.art && (
        <img src={next.art.object} alt="" aria-hidden="true" draggable={false} className="topic-art pointer-events-none absolute top-4 right-4 w-24 group-hover:-translate-y-1 md:w-28" />
      )}
      <span className="text-sm font-medium tracking-wide text-[#C4B5FD] uppercase">{next.started ? 'Pick up where you left off' : 'Start here'}</span>
      <span className="mt-20 max-w-[18ch] text-[1.625rem] leading-[1.1] font-semibold tracking-[-0.03em] md:mt-24 md:text-[2rem]">{next.title}</span>
      <span className="mt-3 text-[0.9375rem] text-ink/60">
        {next.topic} · lesson {next.n} of {next.of}
      </span>
      <span className="mt-5 h-1 w-full overflow-hidden rounded-full bg-ink/10" aria-hidden="true">
        <span className="block h-full origin-left rounded-full bg-[#C4B5FD]" style={{ transform: `scaleX(${(next.n - 1) / next.of})` }} />
      </span>
      <span className="mt-5 flex items-center gap-2 text-[0.9375rem] font-medium">
        {verb}
        <span className="text-ink/50">· 6 steps</span>
        <span className="ml-auto grid size-10 place-items-center rounded-full bg-ink text-[#111] transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">
          →
        </span>
      </span>
    </button>
  );
}

export function Hero(p: HeroProps) {
  const rise = useRise();
  return (
    <Aurora className="px-4 pt-10 pb-32 md:pt-14 md:pb-36">
      <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-[1fr_minmax(0,24rem)] md:gap-10 md:px-6">
        <div>
          <motion.div {...rise(0)} className="flex items-end gap-3">
            <Mascot size={64} />
            <span className="relative mb-2 rounded-2xl rounded-bl-md bg-[#111] px-4 py-2.5 text-[0.9375rem] font-medium text-ink shadow-[0_10px_30px_-12px_rgb(29_21_48/0.6)]">
              {p.greeting}
            </span>
          </motion.div>
          <motion.h1 {...rise(1, 24)} className="mt-6 font-voice text-[3.5rem] leading-[0.95] font-medium tracking-[-0.055em] md:text-[5.5rem]">
            {p.headline}
          </motion.h1>
          <motion.p {...rise(2)} className="mt-4 max-w-[30ch] text-md text-[#3a3340]">
            {taglineFor(p.course)}
          </motion.p>
          <motion.div {...rise(3)} className="mt-8">
            <Numbers course={p.course} lessons={p.lessons} />
          </motion.div>
        </div>
        <motion.div {...rise(2, 32)}>
          <NextCard next={p.next} />
        </motion.div>
      </div>
    </Aurora>
  );
}

/** ?as=general shows Home as someone learning Python on their own (no class, no exam). */
export const previewGeneral = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('as') === 'general';
