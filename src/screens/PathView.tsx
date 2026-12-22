// The path: the whole course as one road of stepping stones, unit by unit, in teaching order. The next stone glows
// and has its Start button open; any other stone can be tapped to jump to it (nothing is locked). Each unit ends on a
// review stone that runs every Quick check question in the topic.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUp, Check, Flame, ListChecks, Play, RotateCcw, Star } from 'lucide-react';
import { isPerfect } from '../loop/quizScore';
import type { Concept, ConceptId, LoopStep, Progress } from '../types';
import { lessonArt, topicArt, uiArt } from '../curriculum/art';
import { Week } from './DailyScreen';

export interface PathViewProps {
  concepts: Concept[];
  progress: Progress;
  /** The lesson Continue opens: the glowing stone. */
  next?: { concept: ConceptId; index: number };
  /** "Start: variables" or "Continue: ...", the glowing stone's button. */
  continueLabel?: string;
  onLesson: (id: ConceptId, index: number) => void;
  /** Every Quick check question in one topic: the unit's review stone. */
  onPractice?: (id: ConceptId) => void;
  daily?: { streak: number; doneToday: boolean; started: boolean; week: { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[]; onOpen: () => void };
  review?: number;
  onReview?: () => void;
  starred?: number;
  onStarred?: () => void;
}

// One colour per unit, from our own tags, so scrolling the course changes colour the way the units change.
const TINTS = ['var(--tag-violet)', 'var(--tag-blue)', 'var(--tag-pink)', 'var(--tag-green)'];
// How far each stone sits off the centre line, in rem: one slow S per unit.
const SWAY = [0, 2.6, 4.2, 2.6, 0, -2.6, -4.2, -2.6];
// Where a lesson is, as a count of the ring's six parts.
const RING: Partial<Record<LoopStep, number>> = { define: 0, example: 1, walkthrough: 2, talkthrough: 3, feedback: 3, doit: 4, check: 4, mastered: 5, quiz: 5 };
const short = (c: Concept) => c.title.replace(' and objects', '');

type StoneState = 'done' | 'started' | 'open';

/** The six-part ring round the glowing stone: how far into the lesson they are. */
function Ring({ filled }: { filled: number }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const part = c / 6;
  return (
    <svg viewBox="0 0 104 104" className="pointer-events-none absolute -inset-[0.6rem] size-[calc(100%+1.2rem)] -rotate-90" aria-hidden="true">
      {Array.from({ length: 6 }, (_, i) => (
        <circle
          key={i}
          cx="52"
          cy="52"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          stroke={i < filled ? 'var(--unit)' : 'var(--line-strong)'}
          strokeDasharray={`${part - 9} ${c - part + 9}`}
          strokeDashoffset={-(i * part + 4.5)}
        />
      ))}
    </svg>
  );
}

export function PathView(p: PathViewProps) {
  const { progress } = p;
  const currentKey = p.next ? `${p.next.concept}/${p.next.index}` : '';
  // The stone whose card is open. Starts on the glowing one; null = they closed it.
  const [open, setOpen] = useState<string | null>(currentKey);
  const currentRef = useRef<HTMLLIElement | null>(null);
  // Where the glowing stone is when it's off screen, for the button that brings it back.
  const [away, setAway] = useState<'above' | 'below' | null>(null);

  // Coming back to Home lands on the stone they're at, not the top of the course. Saved progress can arrive a moment
  // after the page does, so this follows the glowing stone, and only moves a page that hasn't been scrolled yet.
  useEffect(() => {
    setOpen(currentKey);
    // The opening splash holds the page still for a couple of seconds, so keep trying until it takes.
    let tries = 0;
    const t = setInterval(() => {
      const el = currentRef.current;
      if (!el || window.scrollY > 40 || ++tries > 16) return clearInterval(t);
      const r = el.getBoundingClientRect();
      // already in the top part of the screen (a new student's first stone): leave the page where it is
      if (r.top <= window.innerHeight * 0.62) return clearInterval(t);
      window.scrollTo({ top: window.scrollY + r.top - window.innerHeight * 0.38 });
    }, 250);
    return () => clearInterval(t);
  }, [currentKey]);

  useEffect(() => {
    const el = currentRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setAway(e.isIntersecting ? null : e.boundingClientRect.top < 0 ? 'above' : 'below'), { rootMargin: '-120px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [currentKey]);

  const state = (c: Concept, subskill: string): StoneState => {
    const s = progress.concepts[c.id]?.[subskill];
    return s?.mastered ? 'done' : s && s.attempts > 0 ? 'started' : progress.taught?.[`${c.id}/${subskill}`] ? 'started' : 'open';
  };
  const ringFor = (c: Concept, subskill: string) => {
    const spot = progress.spots?.[c.id]?.subskill === subskill ? progress.spots[c.id]!.step : progress.last?.concept === c.id && progress.last.subskill === subskill ? progress.last.step : undefined;
    return spot ? (RING[spot] ?? 0) : 0;
  };

  const d = p.daily;
  return (
    <main className="mx-auto grid w-full max-w-[62rem] grid-cols-1 gap-x-12 px-4 pb-32 lg:grid-cols-[minmax(0,34rem)_19rem] lg:justify-center">
      <aside className="flex flex-col gap-2.5 pt-5 lg:sticky lg:top-[calc(7rem+env(safe-area-inset-top))] lg:order-last lg:self-start lg:pt-6" aria-label="Today">
        {d && (
          <button
            data-tour="home-daily"
            onClick={d.onOpen}
            className="lift press flex w-full flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line bg-surface p-4 text-left hover:border-line-strong"
          >
            <Flame className={`size-8 shrink-0 ${d.doneToday ? 'text-fix' : 'text-ink-3'}`} strokeWidth={1.75} aria-hidden="true" />
            <span className="min-w-[11rem] flex-1">
              <span className="block text-md font-semibold">{d.doneToday ? 'Done for today' : d.started ? 'Finish today’s 3 minutes' : 'Today’s 3 minutes'}</span>
              <span className="block text-sm text-ink-2">{d.streak > 0 ? `${d.streak}-day streak` : '2 questions, 1 new idea, 1 bit of code'}</span>
            </span>
            <Week week={d.week} />
          </button>
        )}
        {(!!p.review || !!p.starred) && (
          <div className="flex flex-wrap gap-2.5">
            {!!p.review && (
              <button onClick={p.onReview} className="lift press flex flex-1 items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3 text-left text-[0.9375rem] hover:border-line-strong">
                <RotateCcw className="size-4 shrink-0 text-accent" strokeWidth={2} aria-hidden="true" />
                <span>
                  Review <span className="tnum font-semibold">{p.review}</span> {p.review === 1 ? 'question' : 'questions'} you missed or starred
                </span>
              </button>
            )}
            {!!p.starred && (
              <button onClick={p.onStarred} className="lift press flex flex-1 items-center gap-2.5 rounded-2xl border border-line bg-surface px-4 py-3 text-left text-[0.9375rem] hover:border-line-strong">
                <Star className="size-4 shrink-0 text-[#facc15]" strokeWidth={1.75} fill="currentColor" aria-hidden="true" />
                <span>
                  <span className="tnum font-semibold">{p.starred}</span> starred to redo
                </span>
              </button>
            )}
          </div>
        )}
      </aside>

      <div className="min-w-0">
        <h1 className="sr-only">Your path through Python</h1>
        {p.concepts.map((c, u) => {
          const tint = TINTS[u % TINTS.length];
          const flip = u % 2 ? -1 : 1;
          const done = c.lessons.filter((l) => state(c, l.subskill) === 'done').length;
          const perfect = c.lessons.filter((l) => isPerfect(progress.quiz?.[c.id]?.[l.subskill])).length;
          const art = topicArt(c.id);
          return (
            <section key={c.id} aria-labelledby={`unit-${c.id}`} style={{ '--unit': tint } as CSSProperties}>
              <div className="path-banner-wrap sticky top-[calc(6.25rem+env(safe-area-inset-top)+1px)] z-10 pt-3 pb-3">
                <div data-tour={u === 0 ? 'home-lessons' : undefined} className="path-banner ht-host flex items-center gap-3 rounded-2xl px-4 py-3.5">
                  <span className="halftone halftone-corner" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold tracking-[0.08em] text-[var(--unit)] uppercase">
                      Unit {u + 1} <span className="tnum text-ink-3">· {done}/{c.lessons.length}</span>
                    </p>
                    <h2 id={`unit-${c.id}`} className="text-[1.0625rem] leading-tight font-semibold tracking-[-0.02em] sm:text-lg">
                      {short(c)}
                    </h2>
                  </div>
                  {p.onPractice && (
                    <button
                      onClick={() => p.onPractice!(c.id)}
                      aria-label={`Practice questions: ${short(c)}`}
                      className="press flex h-10 shrink-0 items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--unit)_40%,transparent)] bg-paper/60 px-3 text-sm font-medium hover:bg-paper max-sm:w-10 max-sm:justify-center max-sm:px-0"
                    >
                      <ListChecks className="size-4 text-[var(--unit)]" strokeWidth={2} aria-hidden="true" />
                      <span className="max-sm:sr-only">Practice</span>
                    </button>
                  )}
                </div>
              </div>

              <ol className="relative flex flex-col items-center gap-5 pt-5 pb-10" aria-label={`${short(c)}: lessons`}>
                {art && (
                  <img
                    src={art}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={`path-art pointer-events-none absolute bottom-10 w-24 object-contain sm:w-32 ${flip > 0 ? 'right-1 sm:right-6' : 'left-1 sm:left-6'}`}
                  />
                )}
                {c.lessons.map((l, i) => {
                  const key = `${c.id}/${i}`;
                  const st = state(c, l.subskill);
                  const current = key === currentKey;
                  const isOpen = open === key;
                  const x = SWAY[i % SWAY.length] * flip;
                  const pic = lessonArt(c.id, l.subskill)?.object;
                  const star = isPerfect(progress.quiz?.[c.id]?.[l.subskill]);
                  const label = current ? (p.continueLabel ?? `Start: ${l.title}`) : `${st === 'done' ? 'Review' : st === 'started' ? 'Continue' : 'Jump to'} this lesson: ${l.title}`;
                  return (
                    <li key={l.subskill} ref={current ? currentRef : undefined} className="flex w-full flex-col items-center">
                      <div style={{ transform: `translateX(${x}rem)` }} className="relative">
                        <button
                          type="button"
                          onClick={() => setOpen(isOpen ? null : key)}
                          aria-expanded={isOpen}
                          aria-label={`${l.title}${st === 'done' ? ', mastered' : st === 'started' ? ', started' : ''}${current ? ', next up' : ''}`}
                          className={`stone stone-${st} ${current ? 'stone-current' : ''}`}
                        >
                          {current && <Ring filled={ringFor(c, l.subskill)} />}
                          {pic ? <img src={pic} alt="" aria-hidden="true" draggable={false} className="stone-pic" /> : <span className="tnum text-lg font-semibold">{i + 1}</span>}
                          {st === 'done' && (
                            <span className="stone-badge" aria-hidden="true">
                              {star ? <Star className="size-3" strokeWidth={2} fill="currentColor" /> : <Check className="size-3" strokeWidth={3.5} />}
                            </span>
                          )}
                        </button>
                      </div>
                      {isOpen && (
                        <div className="path-card mt-4 w-full max-w-[21rem]" style={{ '--tip': `${x}rem` } as CSSProperties}>
                          <p className="text-xs font-medium text-ink-3">
                            Lesson {i + 1} of {c.lessons.length}
                            {st === 'done' ? ' · mastered' : st === 'started' ? ' · started' : ''}
                            {star ? ' · perfect Quick check' : ''}
                          </p>
                          <p className="mt-0.5 text-md font-semibold tracking-[-0.02em]">{l.title}</p>
                          <button
                            type="button"
                            data-tour={current ? 'home-continue' : undefined}
                            onClick={() => (current && p.next ? p.onLesson(p.next.concept, p.next.index) : p.onLesson(c.id, i))}
                            aria-label={label}
                            className="chunky mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[0.9375rem] font-semibold"
                          >
                            <Play className="size-4" strokeWidth={2} fill="currentColor" aria-hidden="true" />
                            {current ? (/^Continue/.test(label) ? 'Continue' : 'Start') : st === 'done' ? 'Review' : st === 'started' ? 'Continue' : 'Jump here'}
                          </button>
                        </div>
                      )}
                    </li>
                  );
                })}
                {p.onPractice && (
                  <li className="flex w-full flex-col items-center pt-1">
                    <button
                      type="button"
                      onClick={() => p.onPractice!(c.id)}
                      aria-label={`Unit review: ${short(c)}, ${perfect} of ${c.lessons.length} perfect`}
                      className={`stone stone-review ${perfect === c.lessons.length ? 'stone-done' : 'stone-open'}`}
                    >
                      <img src={uiArt('trophy')!} alt="" aria-hidden="true" draggable={false} className="stone-pic" />
                    </button>
                    <p className="mt-3 text-sm font-medium">Unit review</p>
                    <p className="tnum text-xs text-ink-3">
                      {perfect}/{c.lessons.length} perfect
                    </p>
                  </li>
                )}
              </ol>
            </section>
          );
        })}
        <p className="pt-2 pb-6 text-center text-sm text-ink-3">That’s the whole course. More practice is under Extra practice.</p>
      </div>

      {away && (
        <button
          type="button"
          onClick={() => currentRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })}
          aria-label="Back to your next lesson"
          className="chunky fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-20 grid size-12 place-items-center rounded-2xl"
        >
          {away === 'above' ? <ArrowUp className="size-5" strokeWidth={2.25} aria-hidden="true" /> : <ArrowDown className="size-5" strokeWidth={2.25} aria-hidden="true" />}
        </button>
      )}
    </main>
  );
}
