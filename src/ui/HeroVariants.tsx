// Home hero variations, to pick one (?hero=b|c|d|e). Same words everywhere: the greeting, the headline, the
// tagline he chose, and the three facts. Fonts: Geist and Geist Mono, plus Bristol (felt-pen handwriting, OFL) and
// MatrixType Display (dot matrix, CC0), both from dafont, in public/fonts.
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Aurora } from './Aurora';
import { Mascot } from './Mascot';

const EASE = [0.16, 1, 0.3, 1] as const;

export interface HeroProps {
  greeting: string;
  headline: string;
  tagline: string;
  days: number;
  lessons: number;
}

const daysText = (d: number) => (d === 0 ? 'The final is today' : `${d} day${d === 1 ? '' : 's'} to the final`);

function useRise() {
  const reduce = useReducedMotion();
  return (i: number, y = 16) =>
    reduce ? {} : { initial: { opacity: 0, y }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: 0.08 + i * 0.09, ease: EASE } };
}

/** The tagline, written out by hand: it appears left to right like ink. */
function Handwritten({ text, className = '', delay = 0.55 }: { text: string; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      className={`font-hand inline-block ${className}`}
      initial={reduce ? false : { clipPath: 'inset(-20% 100% -20% 0)' }}
      animate={{ clipPath: 'inset(-20% 0% -20% 0)' }}
      transition={{ duration: 1.1, delay, ease: [0.45, 0, 0.2, 1] }}
    >
      {text}
    </motion.span>
  );
}

/** One quiet line of facts in place of the pills. */
function Facts({ days, lessons, className = '' }: { days: number; lessons: number; className?: string }) {
  return (
    <p className={`font-code text-[0.8125rem] tracking-[0.02em] text-[#3a3340] ${className}`}>
      {daysText(days)} <span className="mx-1.5 opacity-40">/</span> {lessons} lessons <span className="mx-1.5 opacity-40">/</span> Built from your zyBook
    </p>
  );
}

/** B: a margin note. Left-aligned, the greeting typed like the >_ prompt, the tagline handwritten with an arrow. */
export function HeroMargin(p: HeroProps) {
  const rise = useRise();
  const reduce = useReducedMotion();
  return (
    <Aurora className="px-4 pt-14 pb-32 md:pt-20 md:pb-36">
      <div className="mx-auto max-w-4xl md:px-6">
        <motion.p {...rise(0)} className="font-code text-sm text-[#3a3340]">
          <span className="mr-2 font-semibold text-[#111]">&gt;_</span>
          {p.greeting}
          <span className="caret ml-1 inline-block h-[1.05em] w-[0.55em] translate-y-[0.18em] bg-[#111]/70" aria-hidden="true" />
        </motion.p>
        <motion.h1 {...rise(1, 24)} className="mt-3 font-voice text-[3.5rem] leading-[0.92] font-semibold tracking-[-0.055em] md:text-[7rem]">
          {p.headline}
        </motion.h1>
        <div className="relative mt-4 md:mt-5 md:ml-[38%]">
          {/* a pen line curling up toward the headline */}
          <motion.svg viewBox="0 0 120 60" className="absolute -top-2 -left-32 hidden h-14 w-28 md:block" aria-hidden="true" fill="none">
            <motion.path
              d="M114 34 C 84 40, 46 34, 26 10 M26 10 L 24 24 M26 10 L 40 14"
              stroke="#111"
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={reduce ? false : { pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7, delay: 1.3, ease: EASE }}
            />
          </motion.svg>
          <Handwritten text={p.tagline} className="-rotate-2 text-[2rem] leading-none text-[#111] md:text-[2.75rem]" />
        </div>
        <motion.div {...rise(4)}>
          <Facts days={p.days} lessons={p.lessons} className="mt-8 md:mt-10" />
        </motion.div>
      </div>
    </Aurora>
  );
}

/** C: a countdown board. The days left as big dot-matrix numerals; the words beside them. */
export function HeroCountdown(p: HeroProps) {
  const rise = useRise();
  return (
    <Aurora className="px-4 pt-12 pb-32 md:pt-16 md:pb-36">
      <div className="mx-auto grid max-w-4xl items-center gap-6 md:grid-cols-[auto_1fr] md:gap-12 md:px-6">
        <motion.div {...rise(0, 20)} className="flex items-end gap-3 md:block">
          <p className="font-dots text-[6.5rem] leading-[0.8] text-[#111] md:text-[13rem]" aria-label={daysText(p.days)}>
            {String(p.days).padStart(2, '0')}
          </p>
          <p className="font-code text-[0.8125rem] leading-tight text-[#3a3340] md:mt-3">
            days to
            <br />
            the final
          </p>
        </motion.div>
        <div>
          <motion.p {...rise(1)} className="text-[0.9375rem] font-medium text-[#3a3340]">
            {p.greeting}
          </motion.p>
          <motion.h1 {...rise(2, 24)} className="mt-1 font-voice text-[3.25rem] leading-[0.95] font-semibold tracking-[-0.05em] md:text-[5.25rem]">
            {p.headline}
          </motion.h1>
          <motion.p {...rise(3)} className="mt-4 text-md text-[#3a3340]">
            {p.tagline}
          </motion.p>
          <motion.p {...rise(4)} className="mt-6 font-code text-[0.8125rem] text-[#3a3340]">
            {p.lessons} lessons <span className="mx-1.5 opacity-40">/</span> Built from your zyBook
          </motion.p>
        </div>
      </div>
    </Aurora>
  );
}

/** D: the highlighter. Centred, a marker stroke drawn under the headline, the tagline handwritten under it. */
export function HeroHighlight(p: HeroProps) {
  const rise = useRise();
  const reduce = useReducedMotion();
  const words = p.headline.split(' ');
  const last = words.pop()!;
  return (
    <Aurora className="px-5 pt-14 pb-32 text-center md:pt-20 md:pb-36">
      <motion.p {...rise(0)} className="text-[0.9375rem] font-medium text-[#3a3340] md:text-base">
        {p.greeting}
      </motion.p>
      <motion.h1 {...rise(1, 24)} className="mt-2 font-voice text-[3.25rem] leading-[1] font-semibold tracking-[-0.05em] md:text-[5.5rem]">
        {words.join(' ')}{' '}
        <span className="relative inline-block">
          <motion.span
            className="absolute inset-x-[-0.12em] bottom-[0.08em] -z-10 h-[0.42em] origin-left rounded-[0.2em] bg-[#F9A8D4]"
            style={{ rotate: '-1.5deg' }}
            initial={reduce ? false : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.55, delay: 0.75, ease: [0.45, 0, 0.2, 1] }}
            aria-hidden="true"
          />
          {last}
        </span>
      </motion.h1>
      <div className="mt-4">
        <Handwritten text={p.tagline} className="text-[1.875rem] leading-none text-[#111] md:text-[2.5rem]" delay={1.05} />
      </div>
      <motion.div {...rise(5)}>
        <Facts days={p.days} lessons={p.lessons} className="mt-8" />
      </motion.div>
    </Aurora>
  );
}

/** E: the terminal. The whole hero reads like the >_ logo's prompt; the headline stays big Geist. */
export function HeroTerminal(p: HeroProps) {
  const rise = useRise();
  return (
    <Aurora className="px-4 pt-14 pb-32 md:pt-20 md:pb-36">
      <div className="mx-auto max-w-4xl font-code text-[0.9375rem] text-[#3a3340] md:px-6">
        <motion.p {...rise(0)}>
          <span className="font-semibold text-[#111]">&gt;_</span> {p.greeting}
        </motion.p>
        <motion.h1 {...rise(1, 24)} className="my-3 font-voice text-[3.5rem] leading-[0.95] font-semibold tracking-[-0.055em] text-[#111] md:text-[6.5rem]">
          {p.headline}
        </motion.h1>
        <motion.p {...rise(2)} className="text-base md:text-md">
          <span className="text-[#111]/45"># </span>
          {p.tagline}
        </motion.p>
        <motion.ul {...rise(3)} className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-[0.8125rem]">
          <li>
            <span className="text-[#111]/45">days_left =</span> {p.days}
          </li>
          <li>
            <span className="text-[#111]/45">lessons =</span> {p.lessons}
          </li>
          <li>
            <span className="text-[#111]/45">source =</span> "your zyBook"
          </li>
        </motion.ul>
      </div>
    </Aurora>
  );
}

/** Which variation the URL asks for (?hero=b|c|d|e); none is the current hero. */
export function heroVariant(): 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'i' | 'j' | null {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('hero');
  return v === 'b' || v === 'c' || v === 'd' || v === 'e' || v === 'f' || v === 'g' || v === 'h' || v === 'i' || v === 'j' ? v : null;
}

// ---------------------------------------------------------------------------------------------------------------
// Round 2 (?hero=f|g|h|i): built to scale past CS 100. Everything course-specific comes from `course`; with no
// course (?as=general) each hero still stands on its own: your next lesson, your progress, no exam, no zyBook.

export interface CourseContext {
  /** "CS 100" */
  name: string;
  /** When the exam is: shown as a countdown. */
  examAt?: Date;
  /** "your zyBook" */
  source?: string;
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

export interface HeroPlusProps {
  greeting: string;
  headline: string;
  course: CourseContext | null;
  next: NextLessonInfo;
  /** every lesson in course order: done, started, or neither; which one is next */
  lessons: { done: boolean; tried: boolean; next: boolean; topic: string }[];
}

/** The tagline follows the learner: a class gets "your class", anyone else gets the student-to-student line. */
const taglineFor = (c: CourseContext | null) => (c ? 'Taught just like your class, just better ;)' : 'Python, taught by a student who just learned it ;)');

/** A countdown that ticks every second, to a real moment. */
function useCountdown(at?: Date) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [at]);
  if (!at) return null;
  const s = Math.max(0, Math.floor((at.getTime() - now) / 1000));
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const pad = (x: number) => String(x).padStart(2, '0');
  return { d, text: `${d}d ${pad(h)}:${pad(m)}:${pad(sec)}` };
}

function CourseLine({ course, total, className = '' }: { course: CourseContext | null; total: number; className?: string }) {
  return (
    <p className={`font-code text-[0.8125rem] tracking-[0.02em] text-[#3a3340] ${className}`}>
      {course ? (
        <>
          {course.name} <span className="mx-1.5 opacity-40">/</span> {total} lessons
          {course.source && (
            <>
              {' '}
              <span className="mx-1.5 opacity-40">/</span> Built from {course.source}
            </>
          )}
        </>
      ) : (
        <>
          {total} lessons <span className="mx-1.5 opacity-40">/</span> From print() to classes <span className="mx-1.5 opacity-40">/</span> Free
        </>
      )}
    </p>
  );
}

/** The next lesson as a big, real card: its chrome art, where it sits in its topic, and the way in. */
function NextCard({ next }: { next: NextLessonInfo }) {
  return (
    <button
      type="button"
      onClick={next.onGo}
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
        {next.started ? 'Continue' : 'Start'}
        <span className="text-ink/50">· 6 steps</span>
        <span className="ml-auto grid size-10 place-items-center rounded-full bg-ink text-[#111] transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true">
          →
        </span>
      </span>
    </button>
  );
}

/** F: the product is the hero. The headline on the left; your actual next lesson, big, on the right. */
export function HeroNext(p: HeroPlusProps) {
  const rise = useRise();
  const total = p.lessons.length;
  const done = p.lessons.filter((l) => l.done).length;
  return (
    <Aurora className="px-4 pt-12 pb-32 md:pt-16 md:pb-36">
      <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-[1fr_minmax(0,24rem)] md:gap-10 md:px-6">
        <div>
          <motion.p {...rise(0)} className="text-[0.9375rem] font-medium text-[#3a3340]">
            {p.greeting}
          </motion.p>
          <motion.h1 {...rise(1, 24)} className="mt-2 font-voice text-[3.5rem] leading-[0.95] font-medium tracking-[-0.055em] md:text-[5.5rem]">
            {p.headline}
          </motion.h1>
          <motion.p {...rise(2)} className="mt-4 max-w-[30ch] text-md text-[#3a3340]">
            {taglineFor(p.course)}
          </motion.p>
          <motion.p {...rise(3)} className="mt-6 font-code text-[0.8125rem] text-[#3a3340]">
            {done} of {total} lessons done
          </motion.p>
          <motion.div {...rise(4)}>
            <CourseLine course={p.course} total={total} className="mt-1.5 opacity-80" />
          </motion.div>
        </div>
        <motion.div {...rise(2, 32)}>
          <NextCard next={p.next} />
        </motion.div>
      </div>
    </Aurora>
  );
}

/** G: a live countdown (only when there's a deadline) over a two-tone headline: the line in ink, the tagline muted. */
export function HeroLive(p: HeroPlusProps) {
  const rise = useRise();
  const cd = useCountdown(p.course?.examAt);
  return (
    <Aurora className="px-4 pt-14 pb-32 md:pt-20 md:pb-36">
      <div className="mx-auto max-w-4xl md:px-6">
        <motion.p {...rise(0)} className="text-[0.9375rem] font-medium text-[#3a3340]">
          {p.greeting}
        </motion.p>
        <motion.h1 {...rise(1, 24)} className="mt-3 max-w-[22ch] font-voice text-[2.5rem] leading-[1.02] font-medium tracking-[-0.045em] md:text-[3.75rem]">
          {p.headline} <span className="text-[#5b4b82]/70">{taglineFor(p.course)}</span>
        </motion.h1>
        <motion.div {...rise(3)} className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" onClick={p.next.onGo} className="press inline-flex h-12 items-center gap-2 rounded-full bg-[#111] px-5 text-[0.9375rem] font-medium text-ink">
            {p.next.started ? 'Continue' : 'Start'}: {p.next.title.charAt(0).toLowerCase() + p.next.title.slice(1)} →
          </button>
          {cd && p.course ? (
            <span className="font-code text-[0.8125rem] text-[#3a3340]">
              <span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-[#F472B6] align-middle" aria-hidden="true" />
              {p.course.name} final in <span className="tnum font-semibold text-[#111]">{cd.text}</span>
            </span>
          ) : (
            <span className="font-code text-[0.8125rem] text-[#3a3340]">6 steps, Learn to Quick check</span>
          )}
        </motion.div>
      </div>
    </Aurora>
  );
}

/** H: a live terminal. The session types itself out: the greeting, then your next lesson, like the >_ logo talking. */
export function HeroTerminalLive(p: HeroPlusProps) {
  const rise = useRise();
  const reduce = useReducedMotion();
  const cd = useCountdown(p.course?.examAt);
  const lines = [
    { t: '$ python3 study.py', dim: true },
    { t: p.greeting },
    { t: '>>> next_lesson()', dim: true },
    { t: `'${p.next.title}'  # ${p.next.topic}, ${p.next.n} of ${p.next.of}` },
    ...(cd && p.course ? [{ t: '>>> days_to_final', dim: true }, { t: String(cd.d) }] : []),
  ];
  const full = lines.map((l) => l.t).join('\n');
  const [shown, setShown] = useState(reduce ? full.length : 0);
  useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setShown((n) => (n >= full.length ? n : n + 2)), 22);
    return () => window.clearInterval(t);
  }, [full.length, reduce]);
  let left = shown;
  return (
    <Aurora className="px-4 pt-12 pb-32 md:pt-16 md:pb-36">
      <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-[1fr_minmax(0,26rem)] md:gap-10 md:px-6">
        <div>
          <motion.h1 {...rise(0, 24)} className="font-voice text-[3.5rem] leading-[0.95] font-medium tracking-[-0.055em] md:text-[5.25rem]">
            {p.headline}
          </motion.h1>
          <motion.p {...rise(1)} className="mt-4 max-w-[30ch] text-md text-[#3a3340]">
            {taglineFor(p.course)}
          </motion.p>
          <motion.div {...rise(2)} className="mt-7">
            <button type="button" onClick={p.next.onGo} className="press inline-flex h-12 items-center gap-2 rounded-full bg-[#111] px-5 text-[0.9375rem] font-medium text-ink">
              {p.next.started ? 'Continue' : 'Start'} →
            </button>
          </motion.div>
          <motion.div {...rise(3)}>
            <CourseLine course={p.course} total={p.lessons.length} className="mt-6" />
          </motion.div>
        </div>
        <motion.div {...rise(1, 32)} className="overflow-hidden rounded-2xl bg-[#111] shadow-[0_30px_80px_-24px_rgb(29_21_48/0.55)]" aria-label="Your study session">
          <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-3" aria-hidden="true">
            <span className="size-2.5 rounded-full bg-[#F9A8D4]" />
            <span className="size-2.5 rounded-full bg-[#C4B5FD]" />
            <span className="size-2.5 rounded-full bg-[#93C5FD]" />
            <span className="ml-3 font-code text-xs text-white/40">py-tutor — study.py</span>
          </div>
          <pre className="min-h-[13.5rem] px-5 py-4 font-code text-[13px] leading-[1.75] whitespace-pre-wrap text-[#F5F5F5]">
            {lines.map((l, k) => {
              const take = Math.max(0, Math.min(l.t.length, left));
              left -= l.t.length + 1;
              if (take === 0 && left < 0) return null;
              return (
                <span key={k} className={`block ${l.dim ? 'text-[#C4B5FD]' : ''}`}>
                  {l.t.slice(0, take)}
                  {take < l.t.length && <span className="caret ml-0.5 inline-block h-[1.05em] w-[0.5em] translate-y-[0.18em] bg-white/70" />}
                </span>
              );
            })}
            {shown >= full.length && <span className="caret inline-block h-[1.05em] w-[0.5em] translate-y-[0.18em] bg-white/70" aria-hidden="true" />}
          </pre>
        </motion.div>
      </div>
    </Aurora>
  );
}

/** I: the whole course at a glance. Every lesson is a cell: done is filled, tried is half, the next one pulses. */
export function HeroMap(p: HeroPlusProps) {
  const rise = useRise();
  const reduce = useReducedMotion();
  const total = p.lessons.length;
  const done = p.lessons.filter((l) => l.done).length;
  const cd = useCountdown(p.course?.examAt);
  return (
    <Aurora className="px-4 pt-12 pb-32 md:pt-16 md:pb-36">
      <div className="mx-auto max-w-4xl md:px-6">
        <motion.p {...rise(0)} className="text-[0.9375rem] font-medium text-[#3a3340]">
          {p.greeting}
        </motion.p>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <motion.h1 {...rise(1, 24)} className="font-voice text-[3.5rem] leading-[0.95] font-medium tracking-[-0.055em] md:text-[5.25rem]">
            {p.headline}
          </motion.h1>
          <motion.p {...rise(2)} className="pb-2 font-code text-[0.8125rem] text-[#3a3340] md:text-right">
            <span className="tnum text-[1.75rem] font-semibold text-[#111]">{done}</span> / {total} lessons
            {cd && p.course && (
              <span className="block">
                {cd.d} days to the {p.course.name} final
              </span>
            )}
          </motion.p>
        </div>
        <motion.p {...rise(3)} className="mt-3 text-md text-[#3a3340]">
          {taglineFor(p.course)}
        </motion.p>
        {/* the course, one cell per lesson, in order; a gap between topics */}
        <div className="mt-7 flex flex-wrap gap-[5px]" aria-label={`${done} of ${total} lessons done`}>
          {p.lessons.map((l, k) => {
            const gap = k > 0 && p.lessons[k - 1].topic !== l.topic;
            return (
              <motion.span
                key={k}
                title={l.topic}
                className={`size-3.5 rounded-[4px] md:size-4 ${gap ? 'ml-2' : ''} ${l.done ? 'bg-[#111]' : l.tried ? 'bg-[#111]/35' : 'bg-white/55'} ${l.next ? 'ring-2 ring-[#111] ring-offset-2 ring-offset-transparent' : ''}`}
                initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                animate={l.next && !reduce ? { opacity: 1, scale: [1, 1.25, 1] } : { opacity: 1, scale: 1 }}
                transition={l.next && !reduce ? { duration: 1.6, repeat: Infinity, delay: 0.6 + k * 0.008 } : { duration: 0.4, delay: 0.3 + k * 0.008, ease: EASE }}
              />
            );
          })}
        </div>
        <motion.div {...rise(5)} className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
          <button type="button" onClick={p.next.onGo} className="press inline-flex h-11 items-center gap-2 rounded-full bg-[#111] px-5 text-[0.9375rem] font-medium text-ink">
            {p.next.started ? 'Continue' : 'Start'}: {p.next.title.charAt(0).toLowerCase() + p.next.title.slice(1)} →
          </button>
          {p.course?.source && <span className="font-code text-[0.8125rem] text-[#3a3340]">Built from {p.course.source}</span>}
        </motion.div>
      </div>
    </Aurora>
  );
}

/** J: F with a face. The >_ mascot types its prompt, turns ^_^ and says hi; your next lesson is the card; a class
 * with an exam gets the live countdown. */
export function HeroMascot(p: HeroPlusProps) {
  const rise = useRise();
  const cd = useCountdown(p.course?.examAt);
  const total = p.lessons.length;
  const done = p.lessons.filter((l) => l.done).length;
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
          <motion.div {...rise(3)} className="mt-6 space-y-1.5 font-code text-[0.8125rem] text-[#3a3340]">
            {cd && p.course && (
              <p>
                <span className="mr-2 inline-block size-2 animate-pulse rounded-full bg-[#F472B6] align-middle" aria-hidden="true" />
                {p.course.name} final in <span className="tnum font-semibold text-[#111]">{cd.text}</span>
              </p>
            )}
            <p>
              {done} of {total} lessons done
            </p>
          </motion.div>
        </div>
        <motion.div {...rise(2, 32)}>
          <NextCard next={p.next} />
        </motion.div>
      </div>
    </Aurora>
  );
}

/** ?as=general previews the heroes for someone learning Python on their own (no class, no exam). */
export const previewGeneral = () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('as') === 'general';
