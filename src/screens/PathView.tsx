// The path: the whole course as one road of stepping stones, unit by unit, in teaching order. The next stone glows
// and has its Start button open; any other stone can be tapped to jump to it (nothing is locked). Each unit ends on a
// review stone that runs every Quick check question in the topic.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowDown, ArrowUp, Check, Flame, ListChecks, Play, RotateCcw, Star } from 'lucide-react';
import { isPerfect } from '../loop/quizScore';
import type { Concept, ConceptId, Progress } from '../types';
import { lessonArt, topicArt, uiArt } from '../curriculum/art';
import { Week } from '../ui/Week';
import { Pip } from '../ui/Pip';
import { PipClip } from '../ui/PipClip';
import { PART_MINUTES, PART_NAMES, PARTS, partsDone } from '../loop/bites';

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
  daily?: { streak: number; doneToday: boolean; week: { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[]; /** the part of the lesson that is next (1 to 4) and that lesson's title */ part: number; lesson: string; /** whole days since they last did anything */ away: number; onOpen: () => void };
  /** Open a lesson whole, from its first step. */
  onFull?: (id: ConceptId, index: number) => void;
  /** Their name, for Pip. */
  name?: string;
  review?: number;
  onReview?: () => void;
  starred?: number;
  onStarred?: () => void;
}

// One colour per unit, from our own tags, so scrolling the course changes colour the way the units change.
const TINTS = ['var(--tag-violet)', 'var(--tag-blue)', 'var(--tag-pink)', 'var(--tag-green)'];
// How far each stone sits off the centre line, in rem: one slow S per unit.
const SWAY = [0, 2.6, 4.2, 2.6, 0, -2.6, -4.2, -2.6];
const short = (c: Concept) => c.title.replace(' and objects', '');

type StoneState = 'done' | 'started' | 'open';

/** The ring round the glowing stone: one piece per part of the lesson, filled as they are finished. */
function Ring({ filled }: { filled: number }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const part = c / PARTS;
  return (
    <svg viewBox="0 0 104 104" className="pointer-events-none absolute -inset-[0.6rem] size-[calc(100%+1.2rem)] -rotate-90" aria-hidden="true">
      {Array.from({ length: PARTS }, (_, i) => (
        <circle
          key={i}
          cx="52"
          cy="52"
          r={r}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          stroke={i < filled ? 'var(--unit)' : 'var(--line-strong)'}
          strokeDasharray={`${part - 10} ${c - part + 10}`}
          strokeDashoffset={-(i * part + 5)}
        />
      ))}
    </svg>
  );
}

/** What Pip says when you tap him. All true. */
const PIP_FACTS = [
  'Python is named after Monty Python, not after me. I try not to take it personally.',
  'Type “import this” into Python and it prints a poem.',
  'Python counts from 0. So do I, but mostly because I have no fingers.',
  '"ha" * 3 gives you "hahaha". That’s real Python.',
  'my_list[-1] is the last item. Handy when you live at the tail end.',
  'pip is also the command that installs Python packages. Great name.',
  'Everybody gets error messages. Read the last line first, it’s the useful one.',
];

/** What Pip says on the card under the stone they are on. */
function pipLine(d: PathViewProps['daily'], name: string | undefined, fresh: boolean): string {
  const who = name ? `, ${name}` : '';
  if (!d) return `Ready${who}?`;
  if (d.doneToday) return d.streak > 1 ? `${d.streak} days in a row${who}. Want one more part?` : `That’s today done${who}. Want one more part?`;
  if (fresh) return `Hi${who}! I’m Pip. Your first lesson takes about 3 minutes.`;
  if (d.away >= 2) return `You’re back${who}! Let’s pick up where you stopped.`;
  if (d.streak > 0) return `Day ${d.streak + 1}${who}? About 3 minutes keeps your streak.`;
  return `Ready${who}? This part takes about 3 minutes.`;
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
      // a unit's first stone sits under Pip's clip: go just past the clip, so the header never cuts it in half
      const clip = el.closest('section')?.querySelector('.path-clip')?.getBoundingClientRect();
      const banner = el.closest('section')?.querySelector('.path-banner')?.getBoundingClientRect().height ?? 0;
      const pinned = 112 + banner; // the two bars and the unit's header
      const by = r.top - window.innerHeight * 0.38;
      const cut = clip && clip.top - by < pinned && clip.bottom - by > pinned - 24;
      window.scrollTo({ top: window.scrollY + (cut ? clip.bottom + 12 - pinned : by) });
      // it took: stop here, or someone who goes straight back to the top would be pulled down again
      if (window.scrollY > 40) clearInterval(t);
    }, 250);
    // and never pull the page away from someone who has already started moving it
    const stop = () => clearInterval(t);
    const moves = ['wheel', 'touchmove', 'keydown'] as const;
    moves.forEach((m) => window.addEventListener(m, stop, { passive: true, once: true }));
    return () => {
      stop();
      moves.forEach((m) => window.removeEventListener(m, stop));
    };
  }, [currentKey]);

  useEffect(() => {
    const el = currentRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setAway(e.isIntersecting ? null : e.boundingClientRect.top < 0 ? 'above' : 'below'), { rootMargin: '-120px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [currentKey]);

  // The unit under the pinned header sets the colour behind the whole path.
  const [sky, setSky] = useState(0);
  useEffect(() => {
    let raf = 0;
    const look = () => {
      raf = 0;
      const line = window.innerHeight * 0.45;
      let on = 0;
      document.querySelectorAll('[data-unit]').forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) on = i;
      });
      setSky(on);
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(look);
    };
    look();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  // Tap Pip and he tells you something true about Python, a different one each time.
  const [said, setSaid] = useState(-1);

  const state = (c: Concept, subskill: string): StoneState => {
    const s = progress.concepts[c.id]?.[subskill];
    const parts = partsDone(progress, c.id, subskill);
    return parts >= PARTS ? 'done' : parts > 0 || (s && s.attempts > 0) || progress.taught?.[`${c.id}/${subskill}`] ? 'started' : 'open';
  };
  const first = p.name?.trim().split(/\s+/)[0];
  const fresh = !progress.updatedAt;

  const d = p.daily;
  return (
    <main style={{ '--sky': TINTS[sky % TINTS.length] } as CSSProperties} className="path-sky mx-auto grid w-full max-w-[62rem] grid-cols-1 gap-x-12 px-4 pb-32 lg:grid-cols-[minmax(0,34rem)_19rem] lg:justify-center">
      <aside className="flex flex-col gap-2.5 pt-5 lg:sticky lg:top-[calc(7rem+env(safe-area-inset-top))] lg:order-last lg:self-start lg:pt-6" aria-label="Today">
        {d && (
          <button
            data-tour="home-daily"
            onClick={d.onOpen}
            className="lift press flex w-full flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-line bg-surface p-4 text-left hover:border-line-strong"
          >
            <Flame className={`size-8 shrink-0 ${d.doneToday ? 'text-fix' : 'text-ink-3'}`} strokeWidth={1.75} aria-hidden="true" />
            <span className="min-w-[11rem] flex-1">
              <span className="block text-md font-semibold">{d.doneToday ? 'Today counts. Nice!' : 'Today: about 3 minutes'}</span>
              <span className="block text-sm text-ink-2">
                {d.streak > 0 ? `${d.streak}-day streak · ` : ''}
                {d.doneToday ? 'Next: ' : ''}
                {d.lesson}, part {d.part} of {PARTS}
              </span>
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
            <section key={c.id} data-unit aria-labelledby={`unit-${c.id}`} style={{ '--unit': tint } as CSSProperties}>
              <div className={`path-banner-wrap ${u === sky ? 'is-on' : ''} sticky top-[calc(6.25rem+env(safe-area-inset-top)+1px)] z-10 pt-3 pb-3`}>
                <div data-tour={u === 0 ? 'home-lessons' : undefined} className="path-banner ht-host flex items-center gap-3 rounded-2xl px-4 py-3.5">
                  <span className="halftone halftone-corner" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold tracking-[0.08em] uppercase">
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

              <PipClip concept={c.id} lazy className="path-clip" />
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
                  const parts = partsDone(progress, c.id, l.subskill);
                  const label = current ? (p.continueLabel ?? `Start: ${l.title}`) : `${st === 'done' ? 'Review' : st === 'started' ? 'Continue' : 'Jump to'} this lesson: ${l.title}`;
                  return (
                    <li key={l.subskill} ref={current ? currentRef : undefined} className="flex w-full flex-col items-center">
                      <div style={{ transform: `translateX(${x}rem)` }} className="relative">
                        <button
                          type="button"
                          onClick={() => setOpen(isOpen ? null : key)}
                          aria-expanded={isOpen}
                          aria-label={`${l.title}${st === 'done' ? ', done' : st === 'started' ? `, ${parts} of ${PARTS} parts done` : ''}${current ? ', next up' : ''}`}
                          className={`stone stone-${st} ${current ? 'stone-current' : ''}`}
                        >
                          {current && <Ring filled={parts} />}
                          {pic ? <img src={pic} alt="" aria-hidden="true" draggable={false} className="stone-pic" /> : <span className="tnum text-lg font-semibold">{i + 1}</span>}
                          {st === 'done' && (
                            <span className="stone-badge" aria-hidden="true">
                              {star ? <Star className="size-3" strokeWidth={2} fill="currentColor" /> : <Check className="size-3" strokeWidth={3.5} />}
                            </span>
                          )}
                        </button>
                        {current && (
                          <button
                            type="button"
                            aria-label="Tap Pip"
                            onClick={() => {
                              setSaid((n) => n + 1);
                              setOpen(key);
                            }}
                            className={`pip-tap absolute bottom-0 rounded-2xl ${x > 0 ? 'right-full mr-3' : 'left-full ml-3'}`}
                          >
                            {/* asleep if you've been away: a tap wakes him up */}
                            <Pip key={said} mood={said >= 0 ? 'cheer' : d?.away && d.away >= 2 && !d.doneToday ? 'sleep' : d?.doneToday ? 'idle' : 'wave'} size={84} />
                          </button>
                        )}
                      </div>
                      {!isOpen && (
                        <p aria-hidden="true" style={{ transform: `translateX(${x}rem)` }} className={`mt-2.5 max-w-[10.5rem] text-center text-sm leading-snug text-balance ${st === 'open' ? 'text-ink-2' : 'font-medium text-ink'}`}>
                          {l.title}
                        </p>
                      )}
                      {isOpen && (
                        <div className="path-card mt-4 w-full max-w-[21rem]" style={{ '--tip': `${x}rem` } as CSSProperties}>
                          {current && <p className="fun mb-2 text-base leading-snug font-medium text-[var(--unit)]">{said >= 0 ? PIP_FACTS[said % PIP_FACTS.length] : pipLine(d, first, fresh)}</p>}
                          <p className="text-xs font-medium text-ink-3">
                            Lesson {i + 1} of {c.lessons.length}
                            {st === 'done' ? ' · done' : ''}
                            {star ? ' · perfect Quick check' : ''}
                          </p>
                          <p className="mt-0.5 text-md font-semibold tracking-[-0.02em]">{l.title}</p>
                          {st !== 'done' && (
                            <>
                              <ol className="mt-2.5 flex gap-1.5" aria-label={`${parts} of ${PARTS} parts done`}>
                                {PART_NAMES.map((n, k) => (
                                  <li key={n} className={`h-1.5 flex-1 rounded-full ${k < parts ? 'bg-[var(--unit)]' : 'bg-line-strong'}`} />
                                ))}
                              </ol>
                              <p className="mt-2 text-sm text-ink-2">
                                Part {parts + 1} of {PARTS}: <span className="font-medium text-ink">{PART_NAMES[parts]}</span> <span className="text-ink-3">· {PART_MINUTES[parts]}</span>
                              </p>
                            </>
                          )}
                          <button
                            type="button"
                            data-tour={current ? 'home-continue' : undefined}
                            onClick={() => (current && p.next ? p.onLesson(p.next.concept, p.next.index) : p.onLesson(c.id, i))}
                            aria-label={label}
                            className="chunky mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[0.9375rem] font-semibold"
                          >
                            <Play className="size-4" strokeWidth={2} fill="currentColor" aria-hidden="true" />
                            {st === 'done' ? 'Review' : st === 'started' ? 'Continue' : current ? 'Start' : 'Jump here'}
                          </button>
                          {st !== 'done' && p.onFull && (
                            <button type="button" onClick={() => p.onFull!(c.id, i)} className="press mt-1.5 flex h-10 w-full items-center justify-center rounded-xl text-sm font-medium text-ink-2 hover:bg-surface-2 hover:text-ink">
                              Open the whole lesson
                            </button>
                          )}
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
                      aria-label={`Unit review: ${short(c)}${perfect ? `, ${perfect} of ${c.lessons.length} quick checks perfect` : ''}`}
                      className={`stone stone-review ${perfect === c.lessons.length ? 'stone-done' : 'stone-open'}`}
                    >
                      <img src={uiArt('trophy')!} alt="" aria-hidden="true" draggable={false} className="stone-pic" />
                    </button>
                    <p className="mt-3 text-sm font-medium">Unit review</p>
                    <p className="tnum text-xs text-ink-2">
                      {perfect ? `${perfect} of ${c.lessons.length} quick checks perfect` : 'Every question in this unit'}
                    </p>
                  </li>
                )}
              </ol>
            </section>
          );
        })}
        <p className="pt-2 pb-6 text-center text-sm text-ink-2">That’s the whole course. More practice is under Extra practice.</p>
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
