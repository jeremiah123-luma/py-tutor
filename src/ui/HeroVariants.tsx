// Home hero variations, to pick one (?hero=b|c|d|e). Same words everywhere: the greeting, the headline, the
// tagline he chose, and the three facts. Fonts: Geist and Geist Mono, plus Bristol (felt-pen handwriting, OFL) and
// MatrixType Display (dot matrix, CC0), both from dafont, in public/fonts.
import { motion, useReducedMotion } from 'motion/react';
import { Aurora } from './Aurora';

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
export function heroVariant(): 'b' | 'c' | 'd' | 'e' | null {
  if (typeof window === 'undefined') return null;
  const v = new URLSearchParams(window.location.search).get('hero');
  return v === 'b' || v === 'c' || v === 'd' || v === 'e' ? v : null;
}
