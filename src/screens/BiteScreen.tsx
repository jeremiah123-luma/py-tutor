// A short lesson: one of a lesson's first three parts, about three minutes. One thing per screen, a bar on top that
// fills, taps instead of typing where it can, and Pip reacting to every answer. A miss is amber, never red, costs
// nothing, and comes back once at the end of the part.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, Check, Flame, Home, Keyboard, LayoutGrid, Play, Star, X } from 'lucide-react';
import type { Concept, ConceptId, DrillQuestion, Lesson, RunResult } from '../types';
import { checkShort, orderCode, orderFor, PART_NAMES, PARTS, planPart, tilesFor, tilesText, WRITE_PART, type BiteItem, type Order, type PartKept, type PartScore } from '../loop/bites';
import { askTutor, CapError } from '../loop/api';
import { practiceHelp, type Turn } from '../loop/practiceHelp';
import { cheerFor } from '../ui/cheer';
import { CodeEditor } from '../ui/CodeEditor';
import { FilePreview } from '../ui/FilePreview';
import { useMarks } from '../ui/marks';
import { Pip, PipFace } from '../ui/Pip';
import { PipClip } from '../ui/PipClip';
import { SideTutor } from '../ui/SideTutor';
import { rich } from '../ui/SlideDeck';
import { Week } from '../ui/Week';
import { lessonArt } from '../curriculum/art';
import { sceneFor, type SceneStep } from '../curriculum/scenes';
import { SceneDots, SceneStage } from '../ui/Scene';

export interface BiteProps {
  concept: Concept;
  lesson: Lesson;
  part: number;
  /** the unit's colour on the path */
  tint: string;
  /** what Pip calls them */
  name?: string;
  /** all six Quick check questions were right first time (shown when part 4 ends) */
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
  /** files the lesson's example reads */
  files?: Record<string, string>;
  run: (code: string, files?: Record<string, string>) => Promise<RunResult>;
  onAt: (at: number, kept: PartKept) => void;
  /** the last screen of the part was reached */
  onDone: (score: PartScore) => void;
  /** on to the next part: Try it after part 1, the next lesson after part 4 */
  onNext: () => void;
  onExit: () => void;
  /** trying it out before making an account: no tutor chat, and the last screen leads to signing up */
  guest?: boolean;
}

type Verdict = { right: boolean; title: string; body: ReactNode; again?: boolean };

const EASE = [0.16, 1, 0.3, 1] as const;

export function BiteScreen(p: BiteProps) {
  const { lesson, part } = p;
  const reduce = useReducedMotion();
  const marks = useMarks();
  const first = useMemo(() => planPart(lesson, p.questions, part, p.warmup, sceneFor(p.concept.id, lesson.subskill)), [lesson, p.concept.id, p.questions, part, p.warmup]);
  // questions that were missed, asked once more at the end
  const [again, setAgain] = useState<BiteItem[]>(() => (p.kept?.again ?? []).flatMap((id) => p.questions.filter((q) => q.id === id).map((q) => ({ kind: 'question' as const, q, again: true }))));
  const items = useMemo(() => [...first, ...again], [first, again]);
  const [at, setAt] = useState(() => Math.min(Math.max(0, p.startAt ?? 0), items.length - 1));
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [streakRun, setStreakRun] = useState(0);
  const score = useRef({ firstTry: p.kept?.firstTry ?? 0, of: p.kept?.of ?? 0, start: Date.now() - (p.kept?.seconds ?? 0) * 1000, clean: p.kept?.clean ?? ([] as string[]) });
  const [done, setDone] = useState<PartScore | null>(null);
  const item = items[at];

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

  /** A question or the ordering was checked. */
  const judge = (right: boolean, body: ReactNode, q?: DrillQuestion, firstGo = true) => {
    const second = item?.kind === 'question' && !!item.again;
    if (!second && firstGo) {
      score.current.of++;
      if (right) score.current.firstTry++;
      if (right && q && item?.kind === 'question' && !item.warmup) score.current.clean.push(q.id);
    }
    const run = right ? streakRun + 1 : 0;
    setStreakRun(run);
    if (!right && q && !second && item?.kind === 'question' && !item.warmup) setAgain((a) => (a.some((x) => x.kind === 'question' && x.q.id === q.id) ? a : [...a, { kind: 'question', q, again: true }]));
    setVerdict({ right, title: right ? cheerFor(q?.id ?? lesson.subskill, run, second).text : 'Not quite', body, again: !right && !!q && !second });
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
        item.kind === 'idea'
          ? `[I am reading this in the lesson "${lesson.title}"] ${item.text}`
          : item.kind === 'scene'
            ? `[I am watching the lesson's picture, step by step]\n${item.steps.map((s) => `${s.code}  # ${s.say}`).join('\n')}`
            : item.kind === 'read'
            ? `[I am reading the lesson's example]\n${lesson.example}\nThe lines I am on: ${item.notes.map((n) => n.line).join(', ')}`
            : `[I am putting the lines of the lesson's example back in order. Do not give me the order.]\n${lesson.example}`;
      let all = '';
      try {
        const res = await askTutor({ kind: 'ask', concept: where.concept, subskill: where.subskill, step: item.kind === 'idea' ? 'define' : 'example', learnerText: `${about}\nMy question: ${asked}`.slice(0, 1900), history: before }, (d) => onText((all += d)), c.signal);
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
      : item?.kind === 'idea' || item?.kind === 'scene'
        ? [
            { label: 'Say it another way', asked: 'Say this idea another way, with a different everyday picture. Two or three sentences.' },
            { label: 'Show me an example', asked: 'Show me one tiny code example of this idea, three lines at most, and say what it prints.' },
          ]
        : item?.kind === 'read'
          ? [{ label: 'Explain these lines', asked: 'Explain the lines I am on in plain words, one at a time.' }]
          : [{ label: 'Give me a nudge', asked: 'Give me one nudge about which line has to come first and why. Do not give me the whole order.' }]
  )
    .filter((c) => !saidAlready.has(c.label))
    .map((c) => ({ label: c.label, go: () => void ask(c.label, c.asked) }));

  const total = items.length;
  const style = { '--unit': p.tint } as CSSProperties;

  if (done) return <PartDone p={p} score={done} style={style} />;
  if (!item) return null;

  return (
    <div className="bite-ground flex min-h-dvh flex-col" style={style}>
      <header className="sticky top-0 z-20 flex items-center gap-3 px-4 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3">
        <button type="button" onClick={p.onExit} aria-label="Leave this part" className="press grid size-10 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink">
          <X className="size-5" strokeWidth={2} aria-hidden="true" />
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={`Part ${part} of ${PARTS}`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={at}>
          <motion.div className="bite-bar h-full rounded-full" initial={false} animate={{ width: `${Math.max(4, ((at + (verdict?.right ? 1 : 0)) / total) * 100)}%` }} transition={{ duration: reduce ? 0 : 0.45, ease: EASE }} />
        </div>
        {!p.guest && (
        <button type="button" onClick={() => setTutorOpen((o) => !o)} aria-label="Ask Pip" aria-expanded={tutorOpen} className="press grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink">
          <PipFace size={30} />
        </button>
        )}
      </header>

      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={at}
          initial={reduce ? false : { opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? undefined : { opacity: 0, x: -28 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-2 pb-40"
        >
          {item.kind === 'idea' && <Idea text={item.text} lesson={lesson} art={lessonArt(p.concept.id, lesson.subskill)?.object} clip={at === 0 && part === 1 && lesson === p.concept.lessons[0] ? p.concept.id : undefined} first={at === 0 && part === 1} name={PART_NAMES[part - 1]} onNext={next} />}
          {item.kind === 'scene' && <Watch steps={item.steps} onNext={next} />}
          {item.kind === 'read' && <Read lesson={lesson} notes={item.notes} files={p.files} onNext={next} />}
          {item.kind === 'question' && (
            <Question
              item={item}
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
                        {wrongLine(String(given), String(item.q.answer))}It prints <code className="rounded bg-black/30 px-1.5 py-0.5 font-code text-[0.86em] whitespace-pre-wrap">{String(item.q.answer)}</code>.{' '}
                      </>
                    )}
                    {!right && item.q.kind !== 'predict' && (
                      <>
                        The answer is <span className="font-medium text-ink">{item.q.choices?.[Number(item.q.answer)]}</span>.{' '}
                      </>
                    )}
                    {item.q.explain}
                  </>,
                  item.q,
                );
              }}
            />
          )}
          {item.kind === 'order' && <OrderIt lesson={lesson} files={p.files} run={p.run} locked={!!verdict?.right} onJudge={(right, body, firstGo) => judge(right, body, undefined, firstGo)} onSkip={next} />}
        </motion.main>
      </AnimatePresence>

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
            className={`fixed inset-x-0 bottom-0 z-30 border-t px-5 pt-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] ${verdict.right ? 'border-ok/30 bg-nail-bg' : 'border-fix/30 bg-fix-bg'}`}
          >
            <div className="mx-auto flex w-full max-w-xl flex-col gap-3">
              <div className="flex items-end gap-3">
                <Pip mood={verdict.right ? 'cheer' : 'oops'} size={76} className="-mt-12 shrink-0" />
                <div className="min-w-0 flex-1 pb-1">
                  <p className={`fun text-xl leading-tight font-semibold ${verdict.right ? 'text-ok' : 'text-fix'}`}>{verdict.title}</p>
                  {verdict.right && streakRun >= 2 && (
                    <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-ok/15 px-2.5 py-0.5 text-xs font-semibold text-ok">
                      <Flame className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
                      <span className="tnum">{streakRun}</span> in a row
                    </p>
                  )}
                </div>
              </div>
              <p className="text-[0.9375rem] leading-relaxed text-ink-2">{verdict.body}</p>
              {verdict.again && <p className="text-sm text-ink-3">It comes back once more at the end.</p>}
              <button
                type="button"
                autoFocus
                onClick={verdict.right || item.kind !== 'order' ? next : () => setVerdict(null)}
                className="chunky flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold"
                style={{ '--unit': verdict.right ? 'var(--ok)' : 'var(--fix)' } as CSSProperties}
              >
                {verdict.right ? 'Continue' : item.kind === 'order' ? 'Try again' : 'Got it'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {tutorOpen && (
        <SideTutor
          key={at}
          about={item.kind === 'question' ? 'this question' : item.kind === 'order' ? 'the lines' : lesson.title}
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

/** The button every screen ends on, pinned to the bottom so it is always under the thumb. */
function Foot({ children, onClick, disabled, label }: { children?: ReactNode; onClick: () => void; disabled?: boolean; label: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== 'Enter' || disabled || e.metaKey || e.ctrlKey || (t && (t.tagName === 'TEXTAREA' || t.tagName === 'BUTTON'))) return;
      e.preventDefault();
      onClick();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClick, disabled]);
  return (
    <div className="fixed inset-x-0 bottom-0 bite-foot z-10 px-5 pt-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-2">
        {children}
        <button type="button" onClick={onClick} disabled={disabled} className="chunky flex h-12 w-full items-center justify-center gap-2 rounded-xl text-base font-semibold disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none">
          {label}
          {label === 'Continue' && <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

function Idea({ text, lesson, art, clip, first, name, onNext }: { text: string; lesson: Lesson; /** the lesson's object */ art?: string; /** a unit opens on Pip acting it out */ clip?: ConceptId; first: boolean; name: string; onNext: () => void }) {
  return (
    <>
      <div className={`flex flex-1 flex-col justify-center ${clip ? 'gap-4 py-2' : 'gap-6 py-6'}`}>
        <p className="fun text-center text-base font-semibold text-ink-2">{first ? lesson.title : name}</p>
        {clip && <PipClip concept={clip} className="-mt-2" />}
        <div className={`bubble ${clip ? 'bubble-up' : ''}`}>
          <p className="font-voice text-[1.375rem] leading-[1.35] font-medium tracking-[-0.01em] text-pretty sm:text-[1.75rem]">{rich(text)}</p>
        </div>
        {!clip && (
          <div className="flex items-end justify-between gap-3 px-3">
            <Pip mood={first ? 'wave' : 'talk'} size={148} className="shrink-0" />
            {art && <img src={art} alt="" draggable={false} width={132} height={132} className="idea-art mb-4 size-[8.25rem] object-contain" />}
          </div>
        )}
      </div>
      <Foot onClick={onNext} label="Continue" />
    </>
  );
}

function Read({ lesson, notes, files, onNext }: { lesson: Lesson; notes: BiteItem extends infer T ? (T extends { kind: 'read'; notes: infer N } ? N : never) : never; files?: Record<string, string>; onNext: () => void }) {
  return (
    <>
      <div className="flex flex-col gap-4 py-4">
        <div className="flex items-end gap-3">
          <Pip mood="think" size={64} className="shrink-0" />
          <h1 className="pb-1 font-voice text-xl font-medium tracking-[-0.01em]">Read it a line at a time</h1>
        </div>
        <FilePreview files={files} caption="The file it reads:" />
        <div className="overflow-hidden rounded-xl border border-line bg-code-bg">
          <CodeEditor value={lesson.example} readOnly label="Example code" minHeight="0" highlightLines={notes.map((n) => n.line)} focus />
        </div>
        <ul className="flex flex-col gap-2.5" role="list">
          {notes.map((n) => (
            <li key={n.line} className="flex gap-3 rounded-xl border border-line bg-surface px-4 py-3">
              <span className="tnum mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-[color-mix(in_srgb,var(--unit)_22%,transparent)] font-code text-xs font-semibold text-[var(--unit)]" aria-label={`Line ${n.line}`}>
                {n.line}
              </span>
              <p className="text-[0.9375rem] leading-relaxed">{rich(n.text)}</p>
            </li>
          ))}
        </ul>
      </div>
      <Foot onClick={onNext} label="Continue" />
    </>
  );
}

/** The code a question asks about. A few short lines sit on one big bright tile; anything longer gets the editor. */
function CodeTile({ code }: { code: string }) {
  const lines = code.replace(/\s+$/, '').split('\n');
  const wide = Math.max(...lines.map((l) => l.length));
  if (lines.length <= 7 && wide <= 34)
    return (
      <div className="code-tile ht-host">
        <span className="halftone halftone-corner" aria-hidden="true" />
        <pre className={`relative m-0 font-code font-semibold ${lines.length <= 3 && wide <= 22 ? 'text-lg' : 'text-[0.9375rem] max-[380px]:text-sm'}`} aria-label="Question code">
          {lines.join('\n')}
        </pre>
      </div>
    );
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-[color-mix(in_srgb,var(--unit)_55%,transparent)] bg-code-bg">
      <CodeEditor value={code} readOnly label="Question code" minHeight="0" />
    </div>
  );
}

/** The idea acted out: one tap, one thing happens. */
function Watch({ steps, onNext }: { steps: SceneStep[]; onNext: () => void }) {
  const [i, setI] = useState(0);
  return (
    <>
      <div className="flex flex-1 flex-col justify-center gap-5 py-4">
        <SceneStage step={steps[i]} />
        <div className="flex items-end gap-3">
          <Pip mood={steps[i].err ? 'oops' : 'talk'} size={76} className="shrink-0" />
          <p className="fun min-h-[3.9em] flex-1 content-end pb-1 text-lg leading-snug font-medium" aria-live="polite">
            {steps[i].say}
          </p>
        </div>
        <SceneDots n={steps.length} at={i} onAt={setI} />
      </div>
      <Foot onClick={() => (i + 1 < steps.length ? setI(i + 1) : onNext())} label="Continue" />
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

const KIND = { predict: 'What does this print?', choice: 'Pick one', 'spot-bug': 'Find the bug' } as const;

function Question({ item, locked, onCheck }: { item: Extract<BiteItem, { kind: 'question' }>; locked: boolean; onCheck: (given: string | number) => void }) {
  const { q } = item;
  const tiles = useMemo(() => tilesFor(q), [q]);
  const [typing, setTyping] = useState(false);
  const [pick, setPick] = useState<number | null>(null);
  const [text, setText] = useState('');
  // tiles: which bank tile sits in which row
  const [rows, setRows] = useState<number[][]>(() => Array.from({ length: tiles?.rows ?? 1 }, () => []));
  const [row, setRow] = useState(0);
  const useTiles = q.kind === 'predict' && !!tiles && !typing;
  const used = new Set(rows.flat());
  // a few words each: centred like buttons; sentences read better from the left
  const short = !!q.choices?.every((c) => c.length <= 22);
  // code and four answers on one phone screen: everything a little smaller, so the last answer isn't under the button
  const tall = !!q.code && (q.choices?.length ?? 0) >= 4;
  const filled = rows.every((r) => r.length > 0);
  const oneEach = !!tiles && !String(q.answer).includes(' ');
  const given: string | number | null = q.kind !== 'predict' ? pick : useTiles ? (filled ? tilesText(rows.map((r) => r.map((i) => tiles!.bank[i]))) : null) : text.trim() ? text : null;

  /** Put a tile on the chosen line. One word a line: the next empty line is chosen for them. */
  const place = (i: number) => {
    const now = rows.map((x, ri) => (ri === row ? [...x, i] : x));
    setRows(now);
    const empty = now.findIndex((x) => !x.length);
    if (oneEach && empty >= 0) setRow(empty);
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
      <div className={`my-auto flex flex-col py-4 ${tall ? 'gap-3.5' : 'gap-5'}`}>
        <div className="flex items-end gap-3">
          <Pip mood="think" size={tall ? 64 : 96} className="shrink-0" />
          <div className="pb-2">
            {(item.again || item.warmup) && <p className="text-xs font-semibold tracking-wide text-[var(--unit)] uppercase">{item.again ? 'One more look' : 'From before'}</p>}
            <h1 className="font-voice text-[1.375rem] leading-snug font-medium tracking-[-0.01em] sm:text-2xl">{q.prompt.trim() || KIND[q.kind]}</h1>
          </div>
        </div>
        <FilePreview files={q.files} caption="The file it reads:" />
        {q.code && <CodeTile code={q.code} />}

        {q.kind !== 'predict' && (
          <ul className={`flex flex-col ${tall ? 'gap-2' : 'gap-2.5'}`} role="radiogroup" aria-label="Answers">
            {q.choices!.map((c, k) => {
              const right = locked && Number(q.answer) === k;
              const wrong = locked && pick === k && !right;
              return (
                <li key={k}>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={pick === k}
                    disabled={locked}
                    onClick={() => setPick(k)}
                    className={`bite-option press w-full rounded-2xl border-2 px-4 text-base ${tall ? 'min-h-12 py-2.5' : 'min-h-14 py-3.5'} leading-snug font-medium ${short ? 'text-center' : 'text-left'} ${right ? 'border-ok bg-nail-bg text-ok' : wrong ? 'border-fix bg-fix-bg text-fix' : pick === k ? 'bite-picked' : 'border-line-strong hover:border-ink-3'} ${locked && !right && !wrong ? 'opacity-35' : ''}`}
                  >
                    {c}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {useTiles && (
          <div className="flex flex-col gap-4">
            {rows.length > 1 && <p className="-mb-1.5 text-sm text-ink-2">It prints {rows.length} lines. Tap a line, then the words that go on it.</p>}
            <div className="flex flex-col gap-1.5" aria-label="Your answer">
              {rows.map((r, ri) => (
                <button
                  key={ri}
                  type="button"
                  onClick={() => setRow(ri)}
                  disabled={locked}
                  aria-label={`Printed line ${ri + 1}${r.length ? `: ${r.map((i) => tiles!.bank[i]).join(' ')}` : ', empty'}`}
                  className={`flex min-h-[3.25rem] w-full flex-wrap items-center gap-2 rounded-xl border-2 border-dashed px-3 py-2 text-left ${ri === row && !locked && rows.length > 1 ? 'border-[var(--unit)]' : 'border-line-strong'}`}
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
                        if (!locked) setRows((rs) => rs.map((x) => x.filter((j) => j !== i)));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          if (!locked) setRows((rs) => rs.map((x) => x.filter((j) => j !== i)));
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
            <div className="flex flex-wrap justify-center gap-2" aria-label="Tiles">
              {tiles!.bank.map((w, i) => (
                <button
                  key={i}
                  type="button"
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
              Exact output, one printed line per line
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
              className="w-full rounded-xl border-2 border-line-strong bg-surface p-3 font-code text-sm focus-visible:border-[var(--unit)] focus-visible:outline-none"
            />
          </div>
        )}
      </div>
      {!locked && (
        <Foot onClick={() => given !== null && onCheck(given)} disabled={given === null} label="Check">
          {q.kind === 'predict' && tiles && (
            <button type="button" onClick={() => setTyping((t) => !t)} className="press mx-auto flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-ink-2 hover:text-ink">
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
  onJudge,
  onSkip,
}: {
  lesson: Lesson;
  files?: Record<string, string>;
  run: BiteProps['run'];
  locked: boolean;
  onJudge: (right: boolean, body: ReactNode, firstGo: boolean) => void;
  onSkip: () => void;
}) {
  const order = useMemo(() => orderFor(lesson) as Order, [lesson]);
  // what the example does when it is in the right order: the target
  const [want, setWant] = useState<RunResult | null>(null);
  const [placed, setPlaced] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const tries = useRef(0);
  useEffect(() => {
    let live = true;
    void run(orderCode(order, order.answer), files).then((r) => {
      if (!live) return;
      // an example that can't run here has nothing to check against: move on, never a dead end
      if (r.error || r.timedOut) onSkip();
      else setWant(r);
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order]);
  const full = placed.length === order.pieces.length;
  const check = async () => {
    if (!want || busy) return;
    setBusy(true);
    const firstGo = tries.current === 0;
    tries.current++;
    const r = await run(orderCode(order, placed.map((i) => order.pieces[i])), files);
    setBusy(false);
    const right = !r.error && !r.timedOut && r.stdout === want.stdout && sameFiles(r.files, want.files);
    onJudge(
      right,
      right ? (
        'It runs, and it does exactly what the example does.'
      ) : r.error ? (
        <>
          Python stopped{r.error.line ? ` on line ${r.error.line}` : ''}: <span className="text-ink">{r.error.friendly ?? r.error.message}</span>
        </>
      ) : (
        <>
          It ran, but it printed <code className="rounded bg-black/30 px-1.5 py-0.5 font-code text-[0.86em] whitespace-pre-wrap">{r.stdout.trim() || 'nothing'}</code>.
        </>
      ),
      firstGo,
    );
  };
  const out = want?.stdout.trim();
  return (
    <>
      <div className="flex flex-col gap-4 py-4">
        <div className="flex items-end gap-3">
          <Pip mood="think" size={64} className="shrink-0" />
          <h1 className="pb-1 font-voice text-xl leading-snug font-medium tracking-[-0.01em]">Put the lines back in order</h1>
        </div>
        {out ? (
          <div>
            <p className="mb-1.5 text-sm text-ink-2">It should print:</p>
            <pre className="max-h-32 overflow-auto rounded-xl border border-line bg-code-bg px-4 py-3 font-code text-[13px] leading-relaxed whitespace-pre-wrap">{out}</pre>
          </div>
        ) : (
          <p className="text-sm text-ink-2">{want ? 'It should run with no error, the way the example did.' : 'Getting Python ready…'}</p>
        )}
        <div className="overflow-hidden rounded-xl border border-line bg-code-bg" aria-label="Your program">
          {order.before.length > 0 && <pre className="border-b border-line px-4 py-3 font-code text-[13px] leading-relaxed whitespace-pre-wrap text-ink-3">{order.before.join('\n')}</pre>}
          <ol className="flex min-h-[3.5rem] flex-col gap-1.5 p-2">
            {placed.map((i) => (
              <li key={i}>
                <button type="button" disabled={locked} onClick={() => setPlaced((x) => x.filter((j) => j !== i))} aria-label={`Take back: ${order.pieces[i].trim()}`} className="bite-line bite-line-on press">
                  {order.pieces[i]}
                </button>
              </li>
            ))}
            {!full && <li className="rounded-lg border-2 border-dashed border-line-strong px-3 py-2.5 text-center text-sm text-ink-3">tap a line</li>}
          </ol>
        </div>
        <ul className="flex flex-col gap-1.5" role="list" aria-label="Lines to place">
          {order.pieces.map((piece, i) =>
            placed.includes(i) ? null : (
              <li key={i}>
                <button type="button" onClick={() => setPlaced((x) => [...x, i])} className="bite-line press">
                  {piece}
                </button>
              </li>
            ),
          )}
        </ul>
      </div>
      {!locked && (
        <Foot onClick={() => void check()} disabled={!full || !want || busy} label={busy ? 'Running…' : 'Check'}>
          {tries.current >= 2 && (
            <button type="button" onClick={() => setPlaced(order.answer.map((a) => order.pieces.indexOf(a)))} className="press mx-auto rounded-full px-3 py-1.5 text-sm text-ink-2 hover:text-ink">
              Show me the order
            </button>
          )}
        </Foot>
      )}
    </>
  );
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function PartDone({ p, score, style }: { p: BiteProps; score: PartScore; style: CSSProperties }) {
  const reduce = useReducedMotion();
  const finished = p.part >= PARTS;
  const grew = !p.doneToday;
  const who = p.name ? `, ${p.name}` : '';
  // a day that just counted: the streak shows yesterday's number for a beat, then ticks up
  const [ticked, setTicked] = useState(!grew || !!reduce);
  useEffect(() => {
    if (ticked) return;
    const t = setTimeout(() => setTicked(true), 900);
    return () => clearTimeout(t);
  }, [ticked]);
  return (
    <div className="bite-done flex min-h-dvh flex-col items-center justify-center gap-6 px-5 py-10 text-center max-md:gap-4 max-md:py-5" style={style} role="status">
      <motion.div initial={reduce ? false : { scale: 0.6, y: 30, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }} transition={{ type: 'spring', duration: 0.7, bounce: 0.45 }} className="relative">
        <span className="bite-burst" aria-hidden="true" />
        <Pip mood="cheer" size={p.guest ? 132 : 176} />
      </motion.div>
      <div>
        <p className="text-sm font-semibold tracking-wide text-white/80 uppercase">{p.lesson.title}</p>
        <h1 className="mt-1 font-voice text-[2rem] leading-tight font-semibold tracking-[-0.02em] text-white">{finished ? `Lesson done${who}!` : p.part === 1 ? `You get it${who}!` : `Part ${p.part} of ${PARTS} done`}</h1>
        {finished && p.perfect && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-black/25 px-3 py-1 text-sm font-semibold text-[#fde047]">
            <Star className="size-4" strokeWidth={2} fill="currentColor" aria-hidden="true" /> Perfect Quick check
          </p>
        )}
      </div>
      <dl className="grid w-full max-w-sm grid-cols-3 gap-2.5">
        {[
          { v: score.of ? `${score.firstTry} of ${score.of}` : <Check className="mx-auto size-6" strokeWidth={3} aria-label="Done" />, k: 'first try' },
          { v: clock(score.seconds), k: 'time' },
          { v: <span key={String(ticked)} className={ticked && grew ? 'inline-block animate-[bite-pop_420ms_var(--ease-out)]' : 'inline-block'}>{ticked ? p.streak : Math.max(0, p.streak - 1)}</span>, k: 'day streak', flame: true },
        ].map((s, i) => (
          <motion.div
            key={s.k}
            initial={reduce ? false : { y: 16, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25 + i * 0.09, duration: 0.4, ease: EASE }}
            className={`rounded-2xl px-2 py-3.5 transition-colors duration-300 ${s.flame && grew && ticked ? 'bg-[#fde047] text-[#1a1033]' : 'bg-black/25 text-white'}`}
          >
            <dd className="tnum flex items-center justify-center gap-1 text-xl font-semibold tracking-[-0.02em]">
              {s.flame && <Flame className="size-5" strokeWidth={2.25} aria-hidden="true" />}
              {s.v}
            </dd>
            <dt className={`mt-0.5 text-xs ${s.flame && grew && ticked ? 'text-[#1a1033]/75' : 'text-white/75'}`}>{s.k}</dt>
          </motion.div>
        ))}
      </dl>
      <div className="bite-week">
        <Week week={p.week} />
      </div>
      {grew && p.streak <= 2 && <p className="-mt-3 text-sm text-white/85">One part a day keeps it going. One missed day a week is forgiven.</p>}
      <div className="flex w-full max-w-sm flex-col gap-2">
        <button type="button" autoFocus onClick={p.onNext} className="bite-go flex h-[3.25rem] w-full items-center justify-center gap-2 rounded-2xl text-base font-semibold">
          <Play className="size-4" strokeWidth={2} fill="currentColor" aria-hidden="true" />
          {p.guest ? 'Save my streak' : finished ? 'Next lesson' : p.part + 1 === WRITE_PART ? 'Now write it yourself' : `Next part: ${PART_NAMES[p.part]}`}
        </button>
        {p.guest ? (
          <>
            <p className="text-sm text-white/85">Make a free account and pick up right here, on any device.</p>
            <button type="button" onClick={p.onExit} className="press flex h-12 w-full items-center justify-center rounded-2xl text-[0.9375rem] font-medium text-white/85 hover:bg-black/20 hover:text-white">
              Not yet, show me another lesson
            </button>
          </>
        ) : (
          <button type="button" onClick={p.onExit} className="press flex h-12 w-full items-center justify-center gap-2 rounded-2xl text-[0.9375rem] font-medium text-white/85 hover:bg-black/20 hover:text-white">
            <Home className="size-4" strokeWidth={1.75} aria-hidden="true" />
            Back to my path
          </button>
        )}
      </div>
    </div>
  );
}
