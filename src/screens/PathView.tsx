// The path: the whole course as one road of stepping stones, unit by unit, in teaching order. The next stone glows
// and has its Start button open; any other stone can be tapped to jump to it (nothing is locked). Each unit ends on a
// review stone that runs every Quick check question in the topic.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUp, Check, ChevronDown, ListChecks, Play, Star } from 'lucide-react';
import { isPerfect } from '../loop/quizScore';
import type { Concept, ConceptId, Progress } from '../types';
import { lessonArt, topicArt, uiArt } from '../curriculum/art';
import { toast } from 'sonner';
import { TopPip } from '../pip/TopPip';
import { Today, type TodayInfo } from '../ui/Today';
import { PART_MINUTES, PART_NAMES, PARTS, partsDone } from '../loop/bites';

export interface PathViewProps {
  concepts: Concept[];
  progress: Progress;
  /** The lesson Continue opens: the glowing stone. */
  next?: { concept: ConceptId; index: number };
  onLesson: (id: ConceptId, index: number) => void;
  /** Every Quick check question in one topic: the unit's review stone. */
  onPractice?: (id: ConceptId) => void;
  today?: TodayInfo;
  /** Units whose chest has been opened, and opening one. */
  opened?: ConceptId[];
  onChest?: (id: ConceptId) => void;
  /** Open a lesson whole, from its first step. */
  onFull?: (id: ConceptId, index: number) => void;
  review?: number;
  onReview?: () => void;
  starred?: number;
  onStarred?: () => void;
}

// Where Pip stands: beside the third stone of every unit, on the side the stones leave free.
const PIP_AT = 2;
const FACTS = [
  'Python is named after Monty Python, the comedy group, not the snake. I’m fine with it.',
  'Type “import this” into Python and it prints a poem.',
  'Python counts from 0, so the first item in a list is number 0.',
  '"ha" * 3 gives you "hahaha". That’s real Python.',
  'my_list[-1] is the last item. Counting backwards starts at -1.',
  '“pip” is also the command that installs Python packages. Great name.',
  'Everybody gets error messages. Read the last line first, it’s the useful one.',
];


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
          stroke={i < filled ? 'var(--accent)' : 'var(--line-strong)'}
          strokeDasharray={`${part - 10} ${c - part + 10}`}
          strokeDashoffset={-(i * part + 5)}
        />
      ))}
    </svg>
  );
}

export function PathView(p: PathViewProps) {
  const { progress } = p;
  const currentKey = p.next ? `${p.next.concept}/${p.next.index}` : '';
  // The stone whose card is open: none until one is tapped, since Continue is at the top of the page.
  const [open, setOpen] = useState<string | null>(null);
  const currentRef = useRef<HTMLLIElement | null>(null);
  // Where the glowing stone is when it's off screen, for the button that brings it back.
  // a stone low on the screen opens its card below the fold: bring the card into view
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) card.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [open]);
  const [away, setAway] = useState(false);

  // The path opens on the unit they are in. The units before it fold to a line each, and open when tapped.
  const at = Math.max(0, p.concepts.findIndex((c) => c.id === p.next?.concept));
  const [unfolded, setUnfolded] = useState<ConceptId[]>([]);
  // Two or more of them share one line until it is tapped, so the unit they are in stays near the top.
  const [past, setPast] = useState(false);
  const behind = p.concepts.slice(0, at), bundled = at > 1 && !past;
  const fact = useRef(0);
  const asleep = (p.today?.away ?? 0) >= 2 && !p.today?.doneToday;

  useEffect(() => {
    const el = currentRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 200), { rootMargin: '-120px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [currentKey]);

  const state = (c: Concept, subskill: string): StoneState => {
    const s = progress.concepts[c.id]?.[subskill];
    const parts = partsDone(progress, c.id, subskill);
    return parts >= PARTS ? 'done' : parts > 0 || (s && s.attempts > 0) || progress.taught?.[`${c.id}/${subskill}`] ? 'started' : 'open';
  };
  return (
    <div className="mx-auto mt-3 grid w-full max-w-4xl grid-cols-1 gap-x-10 gap-y-2 lg:mt-8 lg:gap-y-6 lg:grid-cols-[minmax(0,1fr)_17.5rem]">
      {p.today && <Today t={p.today} fresh={!progress.updatedAt} review={p.review} onReview={p.onReview} starred={p.starred} onStarred={p.onStarred} />}

      <div className="min-w-0">
        <h2 className="sr-only">Your path through Python</h2>
        {bundled && (
          <button type="button" onClick={() => setPast(true)} className="press mb-2.5 flex h-14 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-left hover:border-line-strong">
            <span className="flex -space-x-1" aria-hidden="true">
              {behind.slice(-3).map((c) => (
                <img key={c.id} src={topicArt(c.id)!} alt="" draggable={false} className="size-7 object-contain" />
              ))}
            </span>
            <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-medium">
              Units 1 to {at}
            </span>
            <span className="tnum text-sm text-ok">
              {behind.reduce((n, c) => n + c.lessons.filter((l) => state(c, l.subskill) === 'done').length, 0)}/{behind.reduce((n, c) => n + c.lessons.length, 0)}
            </span>
            <ChevronDown className="size-4 text-ink-3" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
        {p.concepts.map((c, u) => {
          if (bundled && u < at) return null;
          const flip = u % 2 ? -1 : 1;
          const done = c.lessons.filter((l) => state(c, l.subskill) === 'done').length;
          const perfect = c.lessons.filter((l) => isPerfect(progress.quiz?.[c.id]?.[l.subskill])).length;
          const art = topicArt(c.id);
          if (u < at && !unfolded.includes(c.id))
            return (
              <button key={c.id} type="button" onClick={() => setUnfolded((x) => [...x, c.id])} aria-label={`Show unit ${u + 1}: ${short(c)}`} className="press mb-2.5 flex h-14 w-full items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-left hover:border-line-strong">
                {art && <img src={art} alt="" aria-hidden="true" draggable={false} className="size-7 object-contain" />}
                <span className="min-w-0 flex-1 truncate text-[0.9375rem] font-medium">{short(c)}</span>
                <span className={`tnum text-sm ${done === c.lessons.length ? 'text-ok' : 'text-ink-3'}`}>
                  {done}/{c.lessons.length}
                </span>
                <ChevronDown className="size-4 text-ink-3" strokeWidth={2} aria-hidden="true" />
              </button>
            );
          const chest = p.opened?.includes(c.id) ? 'open' : done === c.lessons.length ? 'ready' : 'shut';
          return (
            <section key={c.id} data-unit aria-labelledby={`unit-${c.id}`}>
              <div className="path-banner-wrap sticky top-[calc(6.25rem+env(safe-area-inset-top)+1px)] z-10 py-3">
                <div data-tour={u === at ? 'home-lessons' : undefined} className="path-banner ht-host flex items-center gap-3 rounded-2xl px-4 py-3.5">
                  <span className="halftone halftone-corner" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink-2">
                      Unit {u + 1} <span className="tnum text-ink-3">· {done} of {c.lessons.length} done</span>
                    </p>
                    <h3 id={`unit-${c.id}`} className="text-md leading-tight font-semibold tracking-[-0.02em] sm:text-lg">
                      {short(c)}
                    </h3>
                  </div>
                  {p.onPractice && (
                    <button
                      onClick={() => p.onPractice!(c.id)}
                      aria-label={`Practice questions: ${short(c)}`}
                      className="press flex h-10 shrink-0 items-center gap-2 rounded-lg border border-line-strong bg-surface-2 px-3 text-sm font-medium hover:border-ink-3 max-sm:w-10 max-sm:justify-center max-sm:px-0"
                    >
                      <ListChecks className="size-4 text-accent" strokeWidth={2} aria-hidden="true" />
                      <span className="max-sm:sr-only">Practice</span>
                    </button>
                  )}
                </div>
              </div>

              <ol className="relative flex flex-col items-center gap-5 pt-5 pb-10" aria-label={`${short(c)}: lessons`}>
                {c.lessons.map((l, i) => {
                  const key = `${c.id}/${i}`;
                  const st = state(c, l.subskill);
                  const current = key === currentKey;
                  const isOpen = open === key;
                  const x = SWAY[i % SWAY.length] * flip;
                  const pic = lessonArt(c.id, l.subskill)?.object;
                  const star = isPerfect(progress.quiz?.[c.id]?.[l.subskill]);
                  const parts = partsDone(progress, c.id, l.subskill);
                  const label = `${current ? (st === 'open' ? 'Start' : 'Continue') : st === 'done' ? 'Review' : st === 'started' ? 'Continue' : 'Jump to'} this lesson: ${l.title}`;
                  return (
                    <li key={l.subskill} ref={current ? currentRef : undefined} className="relative flex w-full flex-col items-center">
                      {i === PIP_AT &&
                        (u > at ? (
                          <span className={`path-pip path-pip-later ${flip > 0 ? 'left-0 sm:left-2' : 'right-0 sm:right-2'} ${isOpen ? 'path-pip-off' : ''}`}>
                            <TopPip id={c.id} stars={0} later />
                          </span>
                        ) : (
                          <button type="button" aria-label="Tap Pip for a fact" onClick={() => toast(FACTS[fact.current++ % FACTS.length])} className={`path-pip press ${flip > 0 ? 'left-0 sm:left-2' : 'right-0 sm:right-2'} ${isOpen ? 'path-pip-off' : ''}`}>
                            <TopPip id={u === at && asleep ? 'asleep' : c.id} stars={perfect === c.lessons.length ? 3 : done === c.lessons.length ? 2 : done * 2 >= c.lessons.length ? 1 : 0} />
                          </button>
                        ))}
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
                      </div>
                      {!isOpen && (
                        <p aria-hidden="true" style={{ transform: `translateX(${x}rem)` }} className={`mt-2.5 max-w-[10.5rem] text-center text-sm leading-snug text-balance ${current ? 'font-semibold text-ink' : st === 'open' ? 'text-ink-2' : 'text-ink'}`}>
                          {l.title}
                        </p>
                      )}
                      {isOpen && (
                        <div ref={card} className="path-card mt-4 w-full max-w-[21rem] scroll-my-6" style={{ '--tip': `${x}rem` } as CSSProperties}>
                          <p className="text-sm text-ink-3">
                            Lesson {i + 1} of {c.lessons.length}
                            {st === 'done' ? ' · done' : ''}
                            {star ? ' · perfect Quick check' : ''}
                          </p>
                          <p className="mt-0.5 text-md font-semibold tracking-[-0.02em]">{l.title}</p>
                          {st !== 'done' && (
                            <>
                              <ol className="mt-2.5 flex gap-1.5" aria-label={`${parts} of ${PARTS} parts done`}>
                                {PART_NAMES.map((n, k) => (
                                  <li key={n} className={`h-1.5 flex-1 rounded-full ${k < parts ? 'bg-accent' : 'bg-line-strong'}`} />
                                ))}
                              </ol>
                              <p className="mt-2 text-sm text-ink-2">
                                Part {parts + 1} of {PARTS}: <span className="font-medium text-ink">{PART_NAMES[parts]}</span> <span className="text-ink-3">· {PART_MINUTES[parts]}</span>
                              </p>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => (current && p.next ? p.onLesson(p.next.concept, p.next.index) : p.onLesson(c.id, i))}
                            aria-label={label}
                            className="chunky mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[0.9375rem] font-semibold"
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
                    <p className="tnum text-sm text-ink-2">
                      {perfect ? `${perfect} of ${c.lessons.length} quick checks perfect` : 'Every question in this unit'}
                    </p>
                  </li>
                )}
                {p.onChest && (
                  <li className="flex w-full flex-col items-center pt-2">
                    <button type="button" disabled={chest !== 'ready'} onClick={() => p.onChest!(c.id)} aria-label={chest === 'open' ? `${short(c)} chest, opened` : chest === 'ready' ? `Open the ${short(c)} chest` : `${short(c)} chest: finish all ${c.lessons.length} lessons to open it`} className={`chest chest-${chest}`}>
                      <img src={uiArt(chest === 'open' ? 'chestopen' : 'chest')!} alt="" aria-hidden="true" draggable={false} loading="lazy" />
                    </button>
                    <p className="mt-1 text-sm text-ink-2">{chest === 'open' ? 'Opened' : chest === 'ready' ? 'Ready to open' : `Opens when all ${c.lessons.length} lessons are done`}</p>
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
          className="chunky fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-20 grid size-12 place-items-center rounded-xl"
        >
          <ArrowUp className="size-5" strokeWidth={2.25} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
