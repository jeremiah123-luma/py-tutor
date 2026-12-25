// A short lesson: part 1 or part 3 of a lesson, about five minutes. On a laptop each screen is two halves, the words (and
// anything to tap) on the left and the code or the moving picture on the right; on a phone they stack. A miss is amber,
// never red, costs nothing, and comes back once at the end of the part.
import { Fragment, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Settling, useSettling } from '../ui/settle';
import { notLoaded } from '../runtime/runner';
import { PipSpot } from '../pip/PipSpot';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Check, Flame, Home, Keyboard, LayoutGrid, MessageCircle, Play, RotateCw, Star, Target, X } from 'lucide-react';
import type { Concept, DrillQuestion, Lesson, RunResult, WalkNote } from '../types';
import { checkShort, isTerms, orderCode, orderFor, PART_NAMES, PARTS, planPart, tilesFor, tilesText, WRITE_PART, type BiteItem, type Order, type PartKept, type PartScore } from '../loop/bites';
import { askTutor, CapError } from '../loop/api';
import { practiceHelp, type Turn } from '../loop/practiceHelp';
import { cheerFor } from '../ui/cheer';
import { Aurora } from '../ui/Aurora';
import { CodeEditor } from '../ui/CodeEditor';
import { arrowKeys, useHeadingFocus } from '../ui/focus';
import { FilePreview } from '../ui/FilePreview';
import { Halo } from '../ui/Halo';
import { LessonArt } from '../ui/LessonArt';
import { Button, Spinner } from '../ui/primitives';
import { useMarks } from '../ui/marks';
import { Pip, type PipPose } from '../ui/Pip';
import { SideTutor } from '../ui/SideTutor';
import { rich } from '../ui/SlideDeck';
import { toSlides } from '../ui/slides';
import { Week } from '../ui/Week';
import { nextMilestone, PTS } from '../loop/points';
import { SnowRow, YourCode } from '../moments/YourCode';
import { lessonArt, type LessonArt as Art } from '../curriculum/art';
import { sceneFor } from '../curriculum/scenes';
import { termsBySlide, type Term } from '../curriculum/glossary';
import { guessFor, STOPS } from '../curriculum/guesses';
import { ScenePlayer } from '../ui/Scene';

export interface BiteProps {
  concept: Concept;
  lesson: Lesson;
  part: number;
  /** what Pip calls them */
  name?: string;
  /** all six Quick check questions were right first time (shown when the last part ends) */
  perfect?: boolean;
  questions: DrillQuestion[];
  /** one missed or starred question from earlier, asked first */
  warmup?: DrillQuestion;
  /** how far in they were when they last left this part */
  startAt?: number;
  /** their score, time and misses from then */
  kept?: PartKept;
  streak: number;
  /** today already counted before this part */
  doneToday: boolean;
  week: { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[];
  /** what this part earned, and how today's quest and the bank of streak freezes stand now */
  earned: { pts: number; quest?: { title: string; have: number; of: number; justDone: boolean }};
  /** the last part: what they wrote in this lesson, and running it */
  mine?: { code: string; run: () => Promise<RunResult> };
  /** Snow days: the piece this part added, and how many there are now */
  snow?: { n: number; added: boolean; onOpen: () => void };
  /** files the lesson's example reads */
  files?: Record<string, string>;
  run: (code: string, files?: Record<string, string>) => Promise<RunResult>;
  onAt: (at: number, kept: PartKept) => void;
  /** the last screen of the part was reached */
  onDone: (score: PartScore) => void;
  /** on to the next part: Try it after part 1, the next lesson after the last */
  onNext: () => void;
  onExit: () => void;
  /** trying it out before making an account: no tutor chat, and the last screen leads to signing up */
  /** that was the last lesson there is */
  end?: boolean;
  guest?: boolean;
}

type Verdict = { right: boolean; title: string; body: ReactNode; again?: boolean; /** a guess: a miss is no miss */ guess?: boolean };

const EASE = [0.16, 1, 0.3, 1] as const;

export function BiteScreen(p: BiteProps) {
  const { lesson, part } = p;
  const reduce = useReducedMotion();
  const marks = useMarks();
  const first = useMemo(() => planPart(lesson, p.questions, part, p.warmup, sceneFor(p.concept.id, lesson.subskill), guessFor(p.concept.id, lesson.subskill)), [lesson, p.concept.id, p.questions, part, p.warmup]);
  // questions that were missed, asked once more at the end
  const [again, setAgain] = useState<BiteItem[]>(() => (p.kept?.again ?? []).flatMap((id) => p.questions.filter((q) => q.id === id).map((q) => ({ kind: 'question' as const, q, again: true }))));
  const items = useMemo(() => [...first, ...again], [first, again]);
  const [at, setAt] = useState(() => Math.min(Math.max(0, p.startAt ?? 0), items.length - 1));
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [streakRun, setStreakRun] = useState(0);
  const score = useRef({ firstTry: p.kept?.firstTry ?? 0, of: p.kept?.of ?? 0, start: Date.now() - (p.kept?.seconds ?? 0) * 1000, clean: p.kept?.clean ?? ([] as string[]) });
  const [done, setDone] = useState<PartScore | null>(null);
  const item = items[at];
  // a word a line uses without saying what it is: its meaning goes right under that line (once per topic)
  const terms = useMemo(() => {
    const slides = toSlides(lesson.define), i = p.concept.lessons.findIndex((l) => l.subskill === lesson.subskill);
    const found = termsBySlide(p.concept.id, slides, p.concept.lessons.slice(0, Math.max(0, i)).flatMap((l) => toSlides(l.define)));
    return new Map(slides.map((t, k) => [t, found[k]!]));
  }, [lesson, p.concept]);
  const screen = useHeadingFocus<HTMLElement>(at);

  const settling = useSettling(`${at}:${verdict ? 1 : 0}`);

  const next = () => {
    setVerdict(null);
    const n = at + 1;
    const s: PartScore = { firstTry: score.current.firstTry, of: score.current.of, clean: score.current.clean, seconds: Math.round((Date.now() - score.current.start) / 1000) };
    if (n >= items.length) {
      setDone(s);
      p.onDone(s);
    } else {
      setAt(n);
      p.onAt(n, { ...s, again: again.flatMap((x) => (x.kind === 'question' ? [x.q.id] : [])) });
    }
    window.scrollTo(0, 0);
  };

  // The screen before can be read again as long as it is one to read: nothing answered is ever asked twice.
  const before = items[at - 1];
  const canGoBack = !verdict && (before?.kind === 'learn' || before?.kind === 'read');

  /** A question or the ordering was checked. */
  const judge = (right: boolean, body: ReactNode, q?: DrillQuestion, firstGo = true) => {
    const second = item?.kind === 'question' && !!item.again;
    if (!second && firstGo) {
      score.current.of++;
      if (right) score.current.firstTry++;
      if (right && q && item?.kind === 'question' && !item.warmup) score.current.clean.push(q.id);
    }
    // saved as soon as it is answered, so a reload can't wipe a miss (or ask the same question over)
    const missed = !right && !!q && !second && item?.kind === 'question' && !item.warmup;
    if ((right || q) && (at + 1 < items.length || missed)) {
      const left = again.flatMap((x) => (x.kind === 'question' ? [x.q.id] : []));
      p.onAt(at + 1, { firstTry: score.current.firstTry, of: score.current.of, clean: score.current.clean, seconds: Math.round((Date.now() - score.current.start) / 1000), again: missed && !left.includes(q!.id) ? [...left, q!.id] : left });
    }
    const run = right ? streakRun + 1 : 0;
    setStreakRun(run);
    if (!right && q && !second && item?.kind === 'question' && !item.warmup) setAgain((a) => (a.some((x) => x.kind === 'question' && x.q.id === q.id) ? a : [...a, { kind: 'question', q, again: true }]));
    setVerdict({ right, title: right ? cheerFor(q?.id ?? lesson.subskill, run, second || !firstGo).text : 'Not quite', body, again: !right && !!q && !second });
  };

  // ---------- the tutor, one chat per screen ----------
  const [tutorOpen, setTutorOpen] = useState(false);
  const [chats, setChats] = useState<Record<number, { turns: Turn[]; busy: boolean; error?: string }>>({});
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => () => ctrl.current?.abort(), []);
  const answered = useRef<Record<number, string | number>>({});
  const ask = async (said: string, asked = said) => {
    if (!item) return;
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    const id = at;
    const before = chats[id]?.turns ?? [];
    const turns: Turn[] = [...before, { role: 'learner', text: said }];
    const show = (text: string, busy: boolean, error?: string) => setChats((x) => ({ ...x, [id]: { turns: [...turns, { role: 'tutor', text }], busy, error } }));
    show('', true);
    let last = '';
    const where = { concept: p.concept.id, subskill: lesson.subskill };
    const onText = (t: string) => {
      last = t;
      if (!c.signal.aborted) show(t, true);
    };
    let error: string | null = null;
    if (item.kind === 'question') {
      const given = answered.current[id];
      error = await practiceHelp(where, given === undefined ? { kind: 'short', q: item.q, mode: 'ask', given: asked } : { kind: 'short', q: item.q, mode: 'after', given, asked }, before, onText, c.signal);
    } else {
      const about =
        item.kind === 'learn'
          ? `[I am reading this in the lesson "${lesson.title}"] ${item.texts.join(' ')}${item.scene ? `\n[The moving picture beside it]\n${item.scene.map((x) => `${x.code}  # ${x.say}`).join('\n')}` : item.about === 'syntax' ? `\n[The example beside it]\n${lesson.example}` : ''}`
          : item.kind === 'guess'
            ? `[I am guessing what this prints, before the lesson has taught it. ${answered.current[id] === undefined ? 'Do not tell me the answer.' : `The answer is already on my screen: ${item.g.right}.`}]\n${item.g.code}`
            : item.kind === 'read'
            ? `[I am reading the lesson's example]\n${lesson.example}\nThe lines I am on: ${item.notes.map((n) => n.line).join(', ')}`
            : `[I am putting the lines of the lesson's example back in order. Do not give me the order.]\n${lesson.example}`;
      let all = '';
      try {
        const res = await askTutor({ kind: 'ask', concept: where.concept, subskill: where.subskill, step: item.kind === 'learn' ? 'define' : 'example', learnerText: `${about}\nMy question: ${asked}`.slice(0, 1900), history: before }, (d) => onText((all += d)), c.signal);
        last = res.text;
      } catch (e) {
        if ((e as Error).name !== 'AbortError') error = e instanceof CapError ? 'You’ve used today’s AI help. It resets tomorrow.' : 'I can’t connect just now. Check your connection and try again.';
      }
    }
    if (c.signal.aborted) return setChats((x) => (x[id]?.busy ? { ...x, [id]: { ...x[id]!, busy: false } } : x));
    show(error ?? last, false, error ?? undefined);
  };
  const chat = chats[at];
  const saidAlready = new Set(chat?.turns.filter((t) => t.role === 'learner').map((t) => t.text));
  const chips = (
    item?.kind === 'question'
      ? answered.current[at] === undefined
        ? [{ label: 'Give me a nudge', asked: '' }]
        : [{ label: 'Walk me through it', asked: 'Walk me through this code one line at a time, and show how it gets its output.' }]
      : item?.kind === 'learn'
        ? [
            { label: 'Say it another way', asked: 'Say this idea another way, with a different everyday picture. Two or three sentences.' },
            { label: 'Show me an example', asked: 'Show me one tiny code example of this idea, three lines at most, and say what it prints.' },
          ]
        : item?.kind === 'read'
          ? [{ label: 'Explain these lines', asked: 'Explain the lines I am on in plain words, one at a time.' }]
          : item?.kind === 'guess'
          ? answered.current[at] === undefined
            ? [{ label: 'Give me a nudge', asked: 'Give me one nudge, not the answer.' }]
            : [{ label: 'Why is that?', asked: 'Why does it print that? Two or three sentences.' }]
          : [{ label: 'Give me a nudge', asked: 'Give me one nudge about which line has to come first and why. Do not give me the whole order.' }]
  )
    .filter((c) => !saidAlready.has(c.label))
    .map((c) => ({ label: c.label, go: () => void ask(c.label, c.asked) }));

  const total = items.length;

  if (done) return <PartDone p={p} score={done} />;
  if (!item) return null;

  return (
    <div className={`bite-ground flex min-h-dvh flex-col lg:h-dvh ${tutorOpen ? 'bite-chatting' : ''}`}>
      <header className="sticky top-0 z-20 flex items-center gap-3 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 lg:gap-5 lg:px-5">
        <button type="button" onClick={p.onExit} aria-label="Leave this part" className="press grid size-10 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink">
          <X className="size-5" strokeWidth={2} aria-hidden="true" />
        </button>
        {canGoBack && (
          <button type="button" onClick={() => { setAt(at - 1); window.scrollTo(0, 0); }} aria-label="Read the last screen again" title="Read the last screen again" className="press -ml-2 grid size-10 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-surface-2 hover:text-ink">
            <ArrowLeft className="size-5" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
        <p className="hidden min-w-0 shrink-0 truncate text-[0.9375rem] lg:block lg:max-w-[24rem]">
          <span className="font-medium">{lesson.title}</span> <span className="text-ink-3">· {PART_NAMES[part - 1]}</span>
        </p>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={`Part ${part} of ${PARTS}`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={at}>
          <motion.div className="bite-bar h-full rounded-full" initial={false} animate={{ width: `${Math.max(4, ((at + (verdict?.right ? 1 : 0)) / total) * 100)}%` }} transition={{ duration: reduce ? 0 : 0.45, ease: EASE }} />
        </div>
        {/* a guess never counts, so anyone can pass it; someone only trying the app out can pass any question */}
        {!verdict && (item.kind === 'guess' || (p.guest && (item.kind === 'question' || item.kind === 'order'))) && (
          <button type="button" aria-disabled={settling || undefined} onClick={() => !settling && next()} className="press h-10 shrink-0 rounded-lg px-3 text-[0.9375rem] font-medium text-ink-2 hover:bg-surface-2 hover:text-ink">
            Skip<span className="sr-only"> this question</span>
          </button>
        )}
        {!p.guest && (
          <button type="button" onClick={() => setTutorOpen((o) => !o)} aria-label="Ask Pip" aria-expanded={tutorOpen} className="press flex h-10 shrink-0 items-center gap-2 rounded-lg px-2 text-[0.9375rem] text-ink-2 hover:bg-surface-2 hover:text-ink">
            <MessageCircle className="size-[1.125rem]" strokeWidth={1.75} aria-hidden="true" />
            <span className="max-lg:hidden">Ask Pip</span>
          </button>
        )}
      </header>

      <Settling.Provider value={settling}>
      <main key={at} ref={screen} className="flex min-h-0 flex-1 flex-col">
          {item.kind === 'guess' && (
            <TakeGuess
              item={item}
              lesson={lesson}
              name={p.name}
              locked={!!verdict}
              onCheck={(given) => {
                const right = given === item.g.right;
                answered.current[at] = given;
                setVerdict({
                  right,
                  guess: true,
                  title: right ? 'Good guess!' : 'Now you’ll remember it',
                  body: (
                    <>
                      {!right && (item.g.right === STOPS ? 'It stops with an error. ' : <>It prints <span className="font-semibold text-ink">{item.g.right}</span>. </>)}
                      {rich(item.g.why)}
                    </>
                  ),
                });
              }}
            />
          )}
          {item.kind === 'learn' && <Learn item={item} terms={terms} lesson={lesson} art={lessonArt(p.concept.id, lesson.subskill)} files={p.files} run={p.run} onNext={next} />}
          {item.kind === 'read' && <Read lesson={lesson} notes={item.notes} files={p.files} onNext={next} />}
          {item.kind === 'question' && (
            <Question
              item={item}
              art={lessonArt(p.concept.id, lesson.subskill)}
              locked={!!verdict}
              onCheck={(given) => {
                const right = checkShort(item.q, given);
                answered.current[at] = given;
                marks?.answered(item.q.id, right);
                judge(
                  right,
                  <>
                    {!right && item.q.kind === 'predict' && (
                      <>
                        {wrongLine(String(given), String(item.q.answer))}It prints <Out text={String(item.q.answer)} />
                      </>
                    )}
                    {!right && item.q.kind !== 'predict' && (
                      <>
                        The answer is <span className="font-medium text-ink">{item.q.choices?.[Number(item.q.answer)]}</span>.{' '}
                      </>
                    )}
                    {rich(item.q.explain)}
                  </>,
                  item.q,
                );
              }}
            />
          )}
          {item.kind === 'order' && <OrderIt lesson={lesson} files={p.files} run={p.run} locked={!!verdict?.right} judged={!!verdict} onJudge={(right, body, firstGo) => judge(right, body, undefined, firstGo)} onSkip={next} />}
      </main>
      </Settling.Provider>

      <AnimatePresence>
        {verdict && (
          <motion.div
            key="sheet"
            role="status"
            data-correct={verdict.right}
            initial={reduce ? { opacity: 0 } : { y: '100%' }}
            animate={reduce ? { opacity: 1 } : { y: 0 }}
            exit={reduce ? { opacity: 0 } : { y: '100%' }}
            transition={{ type: 'spring', duration: 0.42, bounce: 0.18 }}
            className={`bite-sheet sticky bottom-0 z-10 border-t px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:px-8 lg:pt-5 ${verdict.right ? 'border-ok/30 bg-nail-bg' : 'border-fix/30 bg-fix-bg'}`}
          >
            <div className="mx-auto flex w-full max-w-[40rem] flex-col gap-4 lg:max-w-none lg:flex-row lg:items-center lg:gap-6">
              <div className="flex min-w-0 flex-1 items-start gap-4">
                {verdict.right && streakRun >= 3 && streakRun % 2 === 1 && <Pip pose={streakRun % 4 === 3 ? 'cheer' : 'proud'} size={92} className="-my-1 shrink-0" />}
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className={`text-xl leading-tight font-semibold tracking-[-0.02em] ${verdict.right ? 'text-ok' : 'text-fix'}`}>{verdict.title}</span>
                    {verdict.right && streakRun >= 2 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-ok/15 px-2.5 py-0.5 text-sm font-medium text-ok">
                        <Flame className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
                        <span>
                          <span className="tnum">{streakRun}</span> in a row
                        </span>
                      </span>
                    )}
                  </p>
                  <div className="mt-1.5 max-w-[80ch] text-[0.9375rem] leading-relaxed text-ink-2">
                    {verdict.body}
                    {verdict.again && ' It comes back once more at the end.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                autoFocus
                aria-disabled={settling || undefined}
                onClick={() => (settling ? undefined : verdict.right || item.kind !== 'order' ? next() : setVerdict(null))}
                className="chunky flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-lg px-8 text-base font-semibold lg:w-auto lg:min-w-[13rem]"
              >
                {verdict.guess ? 'Show me how it works' : verdict.right ? 'Continue' : item.kind === 'order' ? 'Try again' : 'Got it'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {tutorOpen && (
        <SideTutor
          key={at}
          about={item.kind === 'question' || item.kind === 'guess' ? 'this question' : item.kind === 'order' ? 'the lines' : lesson.title}
          turns={chat?.turns ?? []}
          busy={!!chat?.busy}
          error={chat?.error}
          chips={chips}
          onClose={() => setTutorOpen(false)}
          onSend={(text) => void ask(text)}
        />
      )}
    </div>
  );
}

/** What a program printed, inside a sentence: one line stays in it, several get a block of their own. */
function Out({ text }: { text: string }) {
  return text.includes('\n') ? (
    <pre className="my-2 w-fit max-w-full overflow-x-auto rounded-lg bg-black/30 px-3 py-2 font-code text-[0.86em] leading-relaxed whitespace-pre-wrap text-ink">{text}</pre>
  ) : (
    <>
      <code className="rounded bg-black/30 px-1.5 py-0.5 font-code text-[0.86em] whitespace-pre-wrap">{text}</code>.{' '}
    </>
  );
}

/** The button every screen ends on, pinned to the bottom so it is always under the thumb. */
function Foot({ children, onClick, disabled, label }: { children?: ReactNode; onClick: () => void; disabled?: boolean; label: string }) {
  const wait = useContext(Settling);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== 'Enter' || disabled || wait || e.metaKey || e.ctrlKey || (t && (t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON'))) return;
      e.preventDefault();
      onClick();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClick, disabled, wait]);
  return (
    <div className="bite-foot sticky bottom-0 z-10 px-5 pt-3 pb-[calc(0.875rem+env(safe-area-inset-bottom))] lg:px-8">
      <div className="mx-auto flex w-full max-w-[40rem] flex-col gap-2 lg:max-w-none lg:flex-row lg:items-center lg:justify-end lg:gap-4">
        {children}
        <button type="button" onClick={() => !wait && onClick()} disabled={disabled} aria-disabled={wait || undefined} className="chunky flex h-12 w-full items-center justify-center gap-2 rounded-lg px-8 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-35 lg:w-auto lg:min-w-[13rem]">
          {label}
          {label === 'Continue' && <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

/**
 * One screen of a part. On a laptop: `head` over `answers` on the left, `stage` filling the right. On a phone they stack
 * in the order head, stage, answers, so the code is read before anything is tapped.
 */
function Split({ head, stage, answers, bare }: { head: ReactNode; stage: ReactNode; answers?: ReactNode; /** the stage is only decoration: leave it off a phone */ bare?: boolean }) {
  return (
    <div className={`bite-split ${answers ? 'has-answers' : ''}`}>
      <div className="bite-head">{head}</div>
      <div className={`bite-stage ${bare ? 'bite-stage-bare' : ''}`}>{stage}</div>
      {answers && <div className="bite-answers">{answers}</div>}
    </div>
  );
}

function Title({ pose, over, children, sub }: { /** only where he has something to do: a guess, a second look */ pose?: PipPose; over?: ReactNode; children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      {pose && <Pip pose={pose} size={96} className="-mt-1 shrink-0 max-lg:size-[4.75rem] max-lg:object-contain" />}
      <div className="min-w-0">
        {over && <p className="mb-1 text-sm font-medium text-accent">{over}</p>}
        <h1 className="font-voice text-[1.5rem] leading-[1.15] lg:text-[2.125rem]">{children}</h1>
        {sub && <p className="mt-2 text-[0.9375rem] text-ink-2 lg:text-base">{sub}</p>}
      </div>
    </div>
  );
}

/** Code on the stage. Short programs are set large; long ones keep the editor's own size. */
function StageCode({ code, label, highlight }: { code: string; label: string; highlight?: number[] }) {
  const lines = code.replace(/\s+$/, '').split('\n');
  const size = lines.length <= 5 && Math.max(...lines.map((l) => l.length)) <= 30 ? 'code-xl' : lines.length <= 9 && Math.max(...lines.map((l) => l.length)) <= 38 ? 'code-lg' : lines.length <= 16 ? 'code-md' : '';
  return (
    <div className={`${size} overflow-hidden rounded-xl border border-line-strong bg-code-bg`}>
      <CodeEditor value={code.replace(/\s+$/, '')} readOnly label={label} minHeight="0" highlightLines={highlight} focus={!!highlight} />
    </div>
  );
}

/** Our lit stage with the lesson's chrome picture, for a screen that is only words. */
const ArtStage = ({ art, beat }: { art: Art | null; beat: number }) => (
  <div className="bite-art">
    <Halo />
    {art && <LessonArt art={art} beat={beat} />}
  </div>
);

/** The first screen of a lesson: a small program, and what they think it does. A tap is the whole answer. */
function TakeGuess({ item, lesson, name, locked, onCheck }: { item: Extract<BiteItem, { kind: 'guess' }>; lesson: Lesson; name?: string; locked: boolean; onCheck: (given: string) => void }) {
  const { g, choices } = item;
  const [pick, setPick] = useState<number | null>(null);
  const choose = (k: number) => {
    if (locked || pick !== null) return;
    setPick(k);
    onCheck(choices[k]!);
  };
  const latest = useRef(choose);
  latest.current = choose;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key) - 1;
      const t = e.target as HTMLElement | null;
      if (!e.metaKey && !e.ctrlKey && t?.tagName !== 'TEXTAREA' && t?.tagName !== 'INPUT' && Number.isInteger(k) && k >= 0 && k < choices.length) latest.current(k);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [choices]);
  return (
    <Split
      head={
        <Title pose="think" over={lesson.title} sub="You haven’t learned it yet, so nothing counts here.">
          Take a guess{name ? `, ${name}` : ''}. What does this print?
        </Title>
      }
      stage={
        <>
          <FilePreview files={g.files} caption="The file:" ends />
          <StageCode code={g.code} label="Question code" />
        </>
      }
      answers={
        <ul className="flex flex-col gap-3" role="list" aria-label="Answers">
          {choices.map((c, k) => {
            const right = locked && c === g.right;
            const mine = locked && pick === k && !right;
            return (
              <li key={c}>
                <button type="button" disabled={locked} onClick={() => choose(k)} className={`bite-option press whitespace-pre-wrap ${right ? 'is-right' : mine ? 'is-miss' : ''} ${locked && !right && !mine ? 'opacity-35' : ''}`}>
                  <Key n={k + 1} />
                  <span className="min-w-0 flex-1">{c}</span>
                </button>
              </li>
            );
          })}
        </ul>
      }
    />
  );
}

/** The number key that picks this answer, on a computer. */
const Key = ({ n }: { n: number }) => (
  <kbd className="tnum grid size-7 shrink-0 place-items-center rounded-md border border-line-strong font-ui text-sm font-medium text-ink-3 max-lg:hidden" aria-hidden="true">
    {n}
  </kbd>
);

const ABOUT = { idea: 'The idea', syntax: 'How you write it', catch: 'Watch out' } as const;

/** A few lines of the lesson, beside the picture that acts them out, the example ready to run, or the lesson's art. */
/** What a word means, under the line that uses it. */
function Meaning({ of }: { of?: Term[] }) {
  return of?.map((t) => (
    <p key={t.term} className="term-pill">
      <span className="term-word">{t.term}</span>
      <span>{rich(t.means)}</span>
    </p>
  ));
}

function Learn({ item, terms, lesson, art, files, run, onNext }: { item: Extract<BiteItem, { kind: 'learn' }>; terms: Map<string, Term[]>; lesson: Lesson; art: Art | null; files?: Record<string, string>; run: BiteProps['run']; onNext: () => void }) {
  const [lead, ...rest] = item.texts;
  const idea = item.about === 'idea';
  return (
    <>
      <Split
        bare={item.about === 'catch'}
        head={
          <>
            {idea ? (
              <p className="text-sm font-medium text-accent">{lesson.title}</p>
            ) : (
              <h1 className="text-sm font-medium text-accent">{item.texts.every(isTerms) ? 'What it’s called' : ABOUT[item.about]}</h1>
            )}
            {idea ? (
              <>
                <h1 className="font-voice text-[1.5rem] leading-[1.22] font-medium text-pretty lg:text-[2.25rem] lg:leading-[1.18]">{rich(lead!)}</h1>
                <Meaning of={terms.get(lead!)} />
                {rest.map((t) => (
                  <Fragment key={t}>
                    <p className="text-[1.0625rem] leading-relaxed text-pretty text-ink-2 lg:text-xl lg:leading-relaxed">{rich(t)}</p>
                    <Meaning of={terms.get(t)} />
                  </Fragment>
                ))}
              </>
            ) : (
              <ul className="flex flex-col gap-4 lg:gap-7" role="list">
                {item.texts.map((t) => (
                  <li key={t} className="border-l-2 border-accent/50 pl-4 text-[1.0625rem] leading-[1.55] text-pretty lg:pl-6 lg:text-xl lg:leading-relaxed">
                    {rich(t)}
                    {!!terms.get(t)?.length && <div className="mt-3"><Meaning of={terms.get(t)} /></div>}
                  </li>
                ))}
              </ul>
            )}
          </>
        }
        stage={item.scene ? <ScenePlayer steps={item.scene} /> : item.about === 'syntax' ? <RunIt code={lesson.example} files={files} run={run} /> : <ArtStage art={art} beat={item.texts.length} />}
      />
      <Foot onClick={onNext} label="Continue" />
    </>
  );
}

/** The lesson's example with a Run button: it really runs, and what it printed appears under it. */
function RunIt({ code, files, run }: { code: string; files?: Record<string, string>; run: BiteProps['run'] }) {
  const [got, setGot] = useState<RunResult | 'busy' | null>(null);
  const printed = useRef<HTMLDivElement>(null);
  const go = () => {
    setGot('busy');
    void run(code, files).then((r) => {
      setGot(r);
      // on a phone it lands under the Continue bar: bring it into view
      requestAnimationFrame(() => printed.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    });
  };
  const done = got && got !== 'busy' ? got : null;
  return (
    <>
      <FilePreview files={files} caption="The file it reads:" />
      <StageCode code={code} label="Example code" />
      <div ref={printed} className="flex min-h-[6.5rem] scroll-mb-28 flex-col items-start gap-3">
        <Button onClick={go} disabled={got === 'busy'} icon={got === 'busy' ? <Spinner /> : done ? <RotateCw className="size-4" strokeWidth={2} /> : <Play className="size-4 text-ok" strokeWidth={2} fill="currentColor" />}>
          {got === 'busy' ? 'Running…' : done ? 'Run it again' : 'Run it'}
        </Button>
        {done && (
          <pre role="status" aria-label="What it printed" className={`w-full overflow-auto rounded-xl border border-line px-4 py-3 font-code text-[0.9375rem] leading-relaxed whitespace-pre-wrap animate-[stage-in_220ms_var(--ease-out)] ${done.error ? 'bg-err-bg text-err' : 'bg-code-bg text-ink'}`}>
            {[done.stdout.trimEnd(), done.error ? (done.error.friendly ?? done.error.message) : ''].filter(Boolean).join('\n') || 'It ran. Nothing was printed.'}
          </pre>
        )}
      </div>
    </>
  );
}

function Read({ lesson, notes, files, onNext }: { lesson: Lesson; notes: WalkNote[]; files?: Record<string, string>; onNext: () => void }) {
  return (
    <>
      <Split
        head={
          <Title over={lesson.title}>
            Read it a line at a time
          </Title>
        }
        stage={
          <>
            <FilePreview files={files} caption="The file it reads:" />
            <StageCode code={lesson.example} label="Example code" highlight={notes.map((n) => n.line)} />
          </>
        }
        answers={
          <ul className="flex flex-col divide-y divide-line" role="list">
            {notes.map((n) => (
              <li key={n.line} className="flex gap-4 py-3.5 first:pt-0">
                <span className="tnum mt-0.5 grid size-7 shrink-0 place-items-center rounded-md bg-hl font-code text-sm font-semibold text-accent" aria-label={`Line ${n.line}`}>
                  {n.line}
                </span>
                <p className="text-base leading-relaxed lg:text-[1.0625rem] lg:leading-relaxed">{rich(n.text)}</p>
              </li>
            ))}
          </ul>
        }
      />
      <Foot onClick={onNext} label="Continue" />
    </>
  );
}

/** Which printed line to look at again, when there is more than one. */
function wrongLine(given: string, answer: string): string {
  const want = answer.split('\n');
  if (want.length < 2) return '';
  const got = given.trim().split('\n');
  const off = want.flatMap((w, i) => ((got[i] ?? '').trim() === w.trim() ? [] : [i + 1]));
  return off.length === 1 ? `Line ${off[0]} is the one that’s off. ` : '';
}

/** A tile or line that was pressed is gone from where it was: move on to `next`, or to Check once everything is placed. */
function keepFocus(box: HTMLElement | null, next: string) {
  requestAnimationFrame(() => {
    if (document.activeElement && document.activeElement !== document.body && !(document.activeElement as HTMLButtonElement).disabled) return;
    (box?.querySelector<HTMLElement>(next) ?? document.querySelector<HTMLElement>('.bite-foot .chunky:not(:disabled)'))?.focus({ preventScroll: true });
  });
}

const KIND = { predict: 'What does this print?', choice: 'Pick one', 'spot-bug': 'Find the bug' } as const;

/** Someone who would rather type than use the tiles keeps typing in the next question too. */
const TYPES = 'py-tutor.type-answers';
const likesTyping = () => {
  try {
    return localStorage.getItem(TYPES) === '1';
  } catch {
    return false;
  }
};

function Question({ item, art, locked, onCheck }: { item: Extract<BiteItem, { kind: 'question' }>; art: Art | null; locked: boolean; onCheck: (given: string | number) => void }) {
  const { q } = item;
  const tiles = useMemo(() => tilesFor(q), [q]);
  const [typing, setTyping] = useState(likesTyping);
  const switchTo = (on: boolean) => {
    setTyping(on);
    try {
      localStorage.setItem(TYPES, on ? '1' : '0');
    } catch {
      /* it still switches for this question */
    }
  };
  const [pick, setPick] = useState<number | null>(null);
  const [text, setText] = useState('');
  // tiles: which bank tile sits in which row
  const [rows, setRows] = useState<number[][]>(() => Array.from({ length: tiles?.rows ?? 1 }, () => []));
  const [row, setRow] = useState(0);
  const useTiles = q.kind === 'predict' && !!tiles && !typing;
  const used = new Set(rows.flat());
  const filled = rows.every((r) => r.length > 0);
  const oneEach = !!tiles && !String(q.answer).includes(' ');
  const given: string | number | null = q.kind !== 'predict' ? pick : useTiles ? (filled ? tilesText(rows.map((r) => r.map((i) => tiles!.bank[i]))) : null) : text.trim() ? text : null;

  // what just moved, for a screen reader; and focus goes to the next thing to press, never nowhere
  const [said, setSaid] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const takeBack = (i: number) => {
    setRows((rs) => rs.map((x) => x.filter((j) => j !== i)));
    setSaid(`${tiles!.bank[i]} taken back.`);
    keepFocus(box.current, `[data-tile="${i}"]`);
  };

  /** Put a tile on the chosen line. One word a line: the next empty line is chosen for them. */
  const place = (i: number) => {
    const now = rows.map((x, ri) => (ri === row ? [...x, i] : x));
    setRows(now);
    const empty = now.findIndex((x) => !x.length);
    if (oneEach && empty >= 0) setRow(empty);
    setSaid(`${tiles!.bank[i]} is on line ${row + 1}.${now.every((x) => x.length) ? ' Every line has something on it.' : oneEach && empty >= 0 ? ` Now line ${empty + 1}.` : ''}`);
    keepFocus(box.current, '[data-tile]:not(:disabled)');
  };

  // number keys pick a choice
  useEffect(() => {
    if (locked || q.kind === 'predict' || !q.choices) return;
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key) - 1;
      if (!e.metaKey && !e.ctrlKey && Number.isInteger(k) && k >= 0 && k < q.choices!.length) setPick(k);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [locked, q]);

  return (
    <>
      <Split
        bare={!q.code && !Object.keys(q.files ?? {}).length}
        head={
          <Title pose={item.again ? 'oops' : undefined} over={item.again ? 'One more look' : item.warmup ? 'From before' : undefined}>
            {q.prompt.trim() || KIND[q.kind]}
          </Title>
        }
        stage={
          q.code || Object.keys(q.files ?? {}).length ? (
            <>
              <FilePreview files={q.files} caption="The file it reads:" ends />
              {q.code && <StageCode code={q.code} label="Question code" />}
            </>
          ) : (
            <ArtStage art={art} beat={1} />
          )
        }
        answers={
          <>
        {q.kind !== 'predict' && (
          <ul className="flex flex-col gap-3" role="radiogroup" aria-label="Answers" onKeyDown={arrowKeys}>
            {q.choices!.map((c, k) => {
              const right = locked && Number(q.answer) === k;
              const wrong = locked && pick === k && !right;
              return (
                <li key={k}>
                  <button type="button" role="radio" aria-checked={pick === k} disabled={locked} onClick={() => setPick(k)} className={`bite-option press ${right ? 'is-right' : wrong ? 'is-miss' : pick === k ? 'bite-picked' : ''} ${locked && !right && !wrong ? 'opacity-35' : ''}`}>
                    <Key n={k + 1} />
                    <span className="min-w-0 flex-1">{c}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {useTiles && (
          <div ref={box} className="flex flex-col gap-4">
            <p role="status" className="sr-only">{said}</p>
            {rows.length > 1 && <p className="-mb-1.5 text-sm text-ink-2">It prints {rows.length} lines. Tap a line, then the words that go on it.</p>}
            <div className="flex flex-col gap-1.5" aria-label="Your answer">
              {rows.map((r, ri) => (
                <button
                  key={ri}
                  type="button"
                  onClick={() => setRow(ri)}
                  disabled={locked}
                  aria-current={ri === row && rows.length > 1 ? 'true' : undefined}
                  aria-label={`Printed line ${ri + 1}${r.length ? `: ${r.map((i) => tiles!.bank[i]).join(' ')}` : ', empty'}`}
                  className={`flex min-h-[3.25rem] w-full flex-wrap items-center gap-2 rounded-xl border border-dashed px-3 py-2 text-left ${ri === row && !locked && rows.length > 1 ? 'border-[var(--unit)]' : 'border-line-strong'}`}
                >
                  {rows.length > 1 && <span className="tnum shrink-0 text-xs text-ink-3">Line {ri + 1}</span>}
                  {r.map((i) => (
                    <span
                      key={i}
                      role="button"
                      tabIndex={locked ? -1 : 0}
                      aria-label={`Take back ${tiles!.bank[i]}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!locked) takeBack(i);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          if (!locked) takeBack(i);
                        }
                      }}
                      className="bite-tile bite-tile-on"
                    >
                      {tiles!.bank[i]}
                    </span>
                  ))}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2.5 max-lg:justify-center" aria-label="Tiles">
              {tiles!.bank.map((w, i) => (
                <button
                  key={i}
                  type="button"
                  data-tile={i}
                  disabled={locked || used.has(i)}
                  onClick={() => place(i)}
                  className={`bite-tile press ${used.has(i) ? 'bite-tile-used' : ''}`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
        )}

        {q.kind === 'predict' && !useTiles && (
          <div className="flex flex-col gap-2">
            <label htmlFor={`bite-${q.id}`} className="text-sm text-ink-2">
              Type exactly what it prints
            </label>
            <textarea
              id={`bite-${q.id}`}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={locked}
              rows={String(q.answer).includes('\n') ? 3 : 2}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              className="w-full rounded-xl border border-line-strong bg-surface p-3.5 font-code text-base focus-visible:border-[var(--unit)] focus-visible:outline-none"
            />
          </div>
        )}
          </>
        }
      />
      {!locked && (
        <Foot onClick={() => given !== null && onCheck(given)} disabled={given === null} label="Check">
          {q.kind === 'predict' && tiles && (
            <button type="button" onClick={() => switchTo(!typing)} className="press mx-auto flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm text-ink-2 hover:text-ink lg:mx-0">
              {typing ? <LayoutGrid className="size-4" strokeWidth={1.75} aria-hidden="true" /> : <Keyboard className="size-4" strokeWidth={1.75} aria-hidden="true" />}
              {typing ? 'Use the tiles' : 'Type it instead'}
            </button>
          )}
        </Foot>
      )}
    </>
  );
}

const sameFiles = (a: Record<string, string>, b: Record<string, string>) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

function OrderIt({
  lesson,
  files,
  run,
  locked,
  judged,
  onJudge,
  onSkip,
}: {
  lesson: Lesson;
  files?: Record<string, string>;
  run: BiteProps['run'];
  locked: boolean;
  /** its result is on screen: the Check button steps aside */
  judged: boolean;
  onJudge: (right: boolean, body: ReactNode, firstGo: boolean) => void;
  onSkip: () => void;
}) {
  const order = useMemo(() => orderFor(lesson) as Order, [lesson]);
  // what the example does when it is in the right order: the target
  const [want, setWant] = useState<RunResult | null>(null);
  // a line taken back leaves its place open, and the next line tapped goes there: swapping two lines is four taps
  const [slots, setSlots] = useState<(number | null)[]>([]);
  const placed = slots.filter((i) => i !== null);
  const gap = slots.indexOf(null);
  const at = gap < 0 ? slots.length : gap;
  const takeBack = (i: number) =>
    setSlots((x) => {
      const next = x.map((j) => (j === i ? null : j));
      while (next.length && next.at(-1) === null) next.pop();
      return next;
    });
  const place = (i: number) =>
    setSlots((x) => {
      const free = x.indexOf(null);
      return free < 0 ? [...x, i] : x.map((j, k) => (k === free ? i : j));
    });
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState('');
  const list = useRef<HTMLUListElement>(null);
  const tries = useRef(0);
  // Python didn't download: say so, and try again when the connection is back or they ask
  const [stuck, setStuck] = useState(false);
  const [go, setGo] = useState(0);
  useEffect(() => {
    if (!stuck) return;
    const again = () => setGo((n) => n + 1);
    window.addEventListener('online', again);
    return () => window.removeEventListener('online', again);
  }, [stuck]);
  useEffect(() => {
    let live = true;
    setStuck(false);
    void run(orderCode(order, order.answer), files).then((r) => {
      if (!live) return;
      // an example that can't run here has nothing to check against: move on, never a dead end
      if (notLoaded(r)) setStuck(true);
      else if (r.error || r.timedOut) onSkip();
      else setWant(r);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order, go]);
  const full = placed.length === order.pieces.length;
  const check = async () => {
    if (!want || busy) return;
    setBusy(true);
    const r = await run(orderCode(order, placed.map((i) => order.pieces[i])), files);
    setBusy(false);
    if (notLoaded(r)) return setStuck(true);
    const firstGo = tries.current === 0;
    tries.current++;
    const right = !r.error && !r.timedOut && r.stdout === want.stdout && sameFiles(r.files, want.files);
    // these lines have no numbers on screen, so show the line itself
    const stoppedAt = r.error?.line ? orderCode(order, placed.map((i) => order.pieces[i])).split('\n')[r.error.line - 1]?.trim() : '';
    onJudge(
      right,
      right ? (
        'It runs, and it does exactly what the example does.'
      ) : r.error ? (
        <>
          Python stopped{stoppedAt ? <> at <Out text={stoppedAt} /></> : '. '}<span className="text-ink">{(r.error.friendly ?? r.error.message).replace(/^Line \d+ /, 'That line ')}</span>
        </>
      ) : (
        <>
          It ran, but it printed {r.stdout.trim() ? <Out text={r.stdout.trim()} /> : 'nothing.'}
        </>
      ),
      firstGo,
    );
  };
  const out = want?.stdout.trim();
  return (
    <>
      <Split
        head={
          <>
          <p role="status" className="sr-only">{said}</p>
          <Title over={lesson.title} sub={out ? undefined : want ? 'It should run with no error, the way the example did.' : stuck ? 'Python didn’t load. Check your connection, then try again.' : 'Getting Python ready…'}>
            Put the lines back in order
          </Title>
          </>
        }
        stage={
          <>
            <div className="overflow-hidden rounded-xl border border-line-strong bg-code-bg" aria-label="Your program">
              {order.before.length > 0 && <pre className="border-b border-line px-4 py-3 font-code text-[0.9375rem] leading-relaxed whitespace-pre-wrap text-ink-2">{order.before.join('\n')}</pre>}
              <ol className="flex min-h-[3.5rem] flex-col gap-2 p-2.5">
                {slots.map((i, k) => i === null ? (
                  <li key={`gap-${k}`} className="rounded-lg border border-dashed border-line-strong px-3 py-2.5 text-center text-sm text-ink-3">{k === gap ? 'The next line goes here' : <span className="sr-only">Empty</span>}{k !== gap && <span aria-hidden="true">&nbsp;</span>}</li>
                ) : (
                  <li key={i}>
                    <button type="button" disabled={locked} onClick={() => { takeBack(i); setSaid('Taken back.'); requestAnimationFrame(() => keepFocus(list.current, `[data-line="${i}"]`)); }} aria-label={`Take back: ${order.pieces[i].trim()}`} className="bite-line bite-line-on press">
                      {order.pieces[i]}
                    </button>
                  </li>
                ))}
                {!full && gap < 0 && <li className="rounded-lg border border-dashed border-line-strong px-3 py-2.5 text-center text-sm text-ink-3">{placed.length ? 'then what?' : 'Tap a line to put it here'}</li>}
              </ol>
            </div>
            {out && (
              <div>
                <p className="mb-1.5 text-sm text-ink-2">It should print:</p>
                <pre className="max-h-72 overflow-auto rounded-xl border border-line bg-code-bg px-4 py-3 font-code text-[0.9375rem] leading-relaxed whitespace-pre-wrap ">{out}</pre>
              </div>
            )}
          </>
        }
        answers={
          full ? (
            <p className="text-base text-ink-2">{locked ? 'That’s the whole program.' : 'All in. Check it, or tap a line in the program to take it back.'}</p>
          ) : (
            <ul ref={list} className="flex flex-col gap-2.5" role="list" aria-label="Lines to place">
              {order.pieces.map((piece, i) =>
                placed.includes(i) ? null : (
                  <li key={i}>
                    <button type="button" data-line={i} onClick={() => { place(i); setSaid(`Line ${at + 1} is ${piece.trim()}.${placed.length + 1 === order.pieces.length ? ' That’s all of them.' : ''}`); keepFocus(list.current, '[data-line]'); }} className="bite-line press">
                      {piece}
                    </button>
                  </li>
                ),
              )}
            </ul>
          )
        }
      />
      {!locked && !judged && (
        <Foot onClick={() => (stuck ? setGo((n) => n + 1) : void check())} disabled={stuck ? false : !full || !want || busy} label={stuck ? 'Try again' : busy ? 'Running…' : 'Check'}>
          {tries.current >= 2 && (
            <button type="button" onClick={() => setSlots(order.answer.map((a) => order.pieces.indexOf(a)))} className="press mx-auto h-10 rounded-lg px-3 text-sm text-ink-2 hover:text-ink lg:mx-0">
              Show me the order
            </button>
          )}
        </Foot>
      )}
    </>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function PartDone({ p, score }: { p: BiteProps; score: PartScore }) {
  const reduce = useReducedMotion();
  const finished = p.part >= PARTS;
  const grew = !p.doneToday;
  const who = p.name ? `, ${p.name}` : '';
  const nextBig = nextMilestone(p.streak);
  // Enter goes on, but the page stays at the top: a plain autoFocus scrolled Pip off a phone's screen
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    go.current?.focus({ preventScroll: true });
  }, []);
  const q = p.earned.quest;
  // a day that just counted: the streak shows yesterday's number for a beat, then ticks up
  const [ticked, setTicked] = useState(!grew || !!reduce);
  useEffect(() => {
    if (ticked) return;
    const t = setTimeout(() => setTicked(true), 900);
    return () => clearTimeout(t);
  }, [ticked]);
  const pop = (i: number) => ({ initial: reduce ? false : ({ y: 16, opacity: 0 } as const), animate: { y: 0, opacity: 1 }, transition: { delay: 0.2 + i * 0.09, duration: 0.45, ease: EASE } });
  return (
    <Aurora full className="bite-done grid min-h-dvh place-items-center px-5 py-6">
      <div className="mx-auto flex w-full max-w-[27rem] flex-col items-center gap-4 text-center lg:max-w-[30rem] lg:gap-6">
        <motion.div initial={reduce ? false : { scale: 0.6, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: 'spring', duration: 0.7, bounce: 0.4 }}>
          {p.part === 1 || (finished && p.perfect) ? (
            <PipSpot id={finished ? 'perfect' : 'bulb'} size={finished && p.mine ? 150 : 180} className="bite-done-spot" />
          ) : (
            <Pip pose={finished ? 'win' : 'proud'} size={finished && p.mine ? 140 : 168} className="bite-done-pip" />
          )}
        </motion.div>
        <div role="status">
          <p className="text-[0.9375rem] font-medium text-[#231c2a]">{p.lesson.title}</p>
          <h1 className="mt-1 font-voice text-[2.5rem] leading-[1.04] lg:text-[3.25rem]">{finished ? `Lesson done${who}!` : p.part === 1 ? (score.of ? `You get it${who}!` : `That’s part one${who}!`) : `Part ${p.part} of ${PARTS} done`}</h1>
          {finished && p.perfect && (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#111] px-3 py-1 text-sm font-medium text-[#fcd34d]">
              <Star className="size-4" strokeWidth={2} fill="currentColor" aria-hidden="true" /> Perfect Quick check
            </p>
          )}
        </div>
        <motion.div {...pop(0)} className="sun-card w-full rounded-2xl p-4">
          <dl className="grid grid-cols-3 gap-2">
            {[
              { v: `+${p.earned.pts}`, k: 'points' },
              score.of ? { v: `${score.firstTry} of ${score.of}`, k: 'first try' } : { v: clock(score.seconds), k: 'time' },
              { v: <span key={String(ticked)} className={ticked && grew ? 'inline-block animate-[bite-pop_420ms_var(--ease-out)]' : 'inline-block'}>{ticked ? p.streak : Math.max(0, p.streak - 1)}</span>, k: 'day streak', flame: true },
            ].map((s) => (
              <div key={s.k} className="flex flex-col-reverse px-1 py-1">
                <dt className="text-sm text-ink-2">{s.k}</dt>
                <dd className="tnum flex items-center justify-center gap-1 text-2xl font-semibold tracking-[-0.03em]">
                  {s.flame && <Flame className={`size-5 transition-colors duration-300 ${ticked ? 'text-fix' : 'text-ink-3'}`} strokeWidth={2.25} aria-hidden="true" />}
                  {s.v}
                </dd>
              </div>
            ))}
          </dl>
          {finished && p.mine ? (
            <div className="mt-3">
              <YourCode {...p.mine} />
            </div>
          ) : (
            <div className="mt-4 flex justify-center border-t border-line pt-4">
              <Week week={p.week} />
            </div>
          )}
          {q && !(finished && p.mine && q.have >= q.of && !q.justDone) && (
            <div className="mt-4 border-t border-line pt-4 text-left">
              <p className="flex items-center gap-2 text-[0.9375rem]">
                {q.have >= q.of ? <Check className="size-4 shrink-0 text-ok" strokeWidth={3} aria-hidden="true" /> : <Target className="size-4 shrink-0 text-accent" strokeWidth={2.25} aria-hidden="true" />}
                <span className="min-w-0 flex-1 font-medium">{q.justDone ? `Daily quest done, +${PTS.quest} points` : q.have >= q.of ? 'Daily quest done' : `Daily quest: ${q.title.charAt(0).toLowerCase()}${q.title.slice(1)}`}</span>
                {q.have < q.of && (
                  <span className="tnum text-ink-2">
                    {q.have} of {q.of}
                  </span>
                )}
              </p>
              {q.have < q.of && (
                <span className="bar mt-2.5" aria-hidden="true">
                  <i style={{ width: `${(q.have / q.of) * 100}%` }} />
                </span>
              )}
            </div>
          )}
        </motion.div>
        {p.snow ? (
          <SnowRow {...p.snow} />
        ) : (
          grew && <p className="text-[0.9375rem] text-[#231c2a]">{p.streak <= 2 || !nextBig ? 'One part a day keeps it going. One missed day a week is forgiven.' : `${nextBig - p.streak === 1 ? '1 more day' : `${nextBig - p.streak} more days`} to a ${nextBig}-day streak.`}</p>
        )}
        <motion.div {...pop(1)} className={`flex w-full flex-col gap-2 ${p.guest ? '' : 'bite-done-go'}`}>
          <button ref={go} type="button" onClick={p.onNext} className="sun-go flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-xl text-base font-semibold">
            <Play className="size-4" strokeWidth={2} fill="currentColor" aria-hidden="true" />
            {p.guest ? 'Save my streak' : finished ? (p.end ? 'Continue' : 'Next lesson') : p.part + 1 === WRITE_PART ? 'Now write it yourself' : `Next part: ${PART_NAMES[p.part]}`}
          </button>
          {p.guest && <p className="mt-1 text-[0.9375rem] text-[#231c2a]">Make a free account and pick up right here, on any device.</p>}
          <button type="button" onClick={p.onExit} className="press flex h-12 w-full items-center justify-center gap-2 rounded-xl text-[0.9375rem] font-medium hover:bg-black/10">
            {p.guest ? (
              'Not yet, show me another lesson'
            ) : (
              <>
                <Home className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Back to my path</span>
              </>
            )}
          </button>
        </motion.div>
      </div>
    </Aurora>
  );
}
