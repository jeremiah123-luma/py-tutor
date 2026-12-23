// A run of short questions, one at a time: Quick check after a lesson, and topic practice from Home.
// The score is what was right the first time. Missed questions come back once at the end, so each missed idea is
// seen twice, and the score is saved as soon as the first pass ends (leaving during the second look loses nothing).
import { HaloCard } from './Halo';
import { CountUp } from './CountUp';
import { track } from '../loop/track';
import { PipSpot } from '../pip/PipSpot';
import { ArrowLeft, ArrowRight, ArrowUp, Check, Eye, MessageCircle, Minus, RotateCcw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { DrillQuestion } from '../types';
import { checkShort } from '../loop/drill';
import { QuestionCard, type ShortAnswer } from './QuestionCard';
import { cheerFor, emojiSrc } from './cheer';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from './primitives';
import type { QuizHelpExtra, QuizHelpMode } from '../loop/quizHelp';
import { TutorText } from './Conversation';
import { PipFace } from './Pip';
import { ChatThinking } from './Glow';

export interface QuizRunnerProps {
  questions: DrillQuestion[];
  /** First-pass score, once per run. */
  onFinish?: (right: number, of: number) => void;
  /** The button on the score screen (for example Next skill, or Back to Home). */
  doneLabel: string;
  onDone: () => void;
  /** Shuffle again on Try again (topic practice); a lesson's Quick check keeps its order. */
  reshuffle?: (qs: DrillQuestion[]) => DrillQuestion[];
  /** Topic practice from Home rather than a lesson's Quick check (changes the wording on the score screen). */
  practice?: boolean;
  /** Keep a half-finished run on this device under this key, so leaving and coming back picks it up. */
  saveKey?: string;
  /**
   * The tutor, for the student's own question before answering or an explanation after a miss (uses AI help). Streams the text so far
   * through onText; resolves with a message to show instead if it could not answer.
   */
  help?: (q: DrillQuestion, mode: QuizHelpMode, given: string | number | undefined, onText: (all: string) => void, signal: AbortSignal, extra?: QuizHelpExtra) => Promise<string | null>;
}

interface SavedRun {
  ids: string[];
  queue: string[];
  i: number;
  answers: Record<string, ShortAnswer>;
  again: Record<string, ShortAnswer>;
}
/** A saved run is only used if it is for exactly these questions. */
function loadRun(key: string | undefined, questions: DrillQuestion[]) {
  if (!key) return null;
  try {
    const s = JSON.parse(localStorage.getItem(key) ?? 'null') as SavedRun | null;
    const byId = new Map(questions.map((q) => [q.id, q]));
    if (!s || !Array.isArray(s.ids) || s.ids.length !== questions.length || !s.ids.every((id) => byId.has(id))) return null;
    const queue = (Array.isArray(s.queue) ? s.queue : s.ids).map((id) => byId.get(id)).filter((q): q is DrillQuestion => !!q);
    if (queue.length < questions.length) return null;
    const i = Math.max(0, Math.min(queue.length - 1, Math.floor(Number(s.i)) || 0));
    return { order: s.ids.map((id) => byId.get(id)!), queue, i, answers: s.answers ?? {}, again: s.again ?? {} };
  } catch {
    return null;
  }
}

export function QuizRunner({ questions, onFinish, doneLabel, onDone, reshuffle, practice, saveKey, help }: QuizRunnerProps) {
  const reduce = useReducedMotion();
  const [saved] = useState(() => loadRun(saveKey, questions)); // a run he left half-way, if there is one
  const [run, setRun] = useState(0);
  const [order, setOrder] = useState(saved?.order ?? questions);
  const [queue, setQueue] = useState<DrillQuestion[]>(saved?.queue ?? questions);
  const [i, setI] = useState(saved?.i ?? 0);
  const [answers, setAnswers] = useState<Record<string, ShortAnswer>>(saved?.answers ?? {}); // first pass
  const [again, setAgain] = useState<Record<string, ShortAnswer>>(saved?.again ?? {}); // the second look at missed ones
  const [finished, setFinished] = useState(false);
  // Every answer and every move is saved; a finished run is forgotten so the next visit starts fresh.
  useEffect(() => {
    if (!saveKey) return;
    try {
      if (finished || (i === 0 && !Object.keys(answers).length)) localStorage.removeItem(saveKey);
      else localStorage.setItem(saveKey, JSON.stringify({ ids: order.map((q) => q.id), queue: queue.map((q) => q.id), i, answers, again } satisfies SavedRun));
    } catch {
      /* storage blocked or full: the run just isn't kept */
    }
  }, [saveKey, order, queue, i, answers, again, finished]);
  const top = useRef<HTMLDivElement>(null);
  // a reload during the second look: the first pass was already counted, so it isn't counted again
  const reported = useRef(saved && questions.every((x) => saved.answers[x.id]) ? 0 : -1);
  // A second go at only the ones he missed doesn't count as a new score (2 of 2 there is not a perfect Quick check).
  const [retry, setRetry] = useState(false);
  // The tutor chat for the question on screen: opened with the tutor button, it keeps what was asked and answered
  // about this one question, and closes when he moves on.
  const [chat, setChat] = useState<{ id: string; turns: { role: 'tutor' | 'learner'; text: string }[]; busy: boolean; error?: string } | null>(null);
  const [asking, setAsking] = useState('');
  const aidCtrl = useRef<AbortController | null>(null);
  const askBox = useRef<HTMLTextAreaElement>(null);
  const stopAid = () => {
    setAsking('');
    aidCtrl.current?.abort();
    aidCtrl.current = null;
    setChat(null);
  };
  useEffect(() => () => aidCtrl.current?.abort(), []);
  const openChat = (question: DrillQuestion) => {
    track('quiz:tutor');
    setChat((c) => (c && c.id === question.id ? c : { id: question.id, turns: [], busy: false }));
  };
  /** `said` is what shows as his line in the chat; `asked` is the question the tutor gets (mode after). */
  const askAid = async (question: DrillQuestion, mode: QuizHelpMode, said: string, given?: string | number, asked?: string) => {
    if (!help) return;
    track(`quiz:${mode}`);
    aidCtrl.current?.abort();
    const ctrl = new AbortController();
    aidCtrl.current = ctrl;
    const before = chat && chat.id === question.id ? chat.turns : [];
    const turns = [...before, { role: 'learner' as const, text: said }];
    setChat({ id: question.id, turns: [...turns, { role: 'tutor', text: '' }], busy: true });
    const show = (text: string, busy: boolean, error?: string) =>
      setChat((c) => (c && c.id === question.id ? { ...c, turns: [...turns, { role: 'tutor', text }], busy, error } : c));
    let last = '';
    const error = await help(question, mode, given, (text) => { last = text; if (!ctrl.signal.aborted) show(text, true); }, ctrl.signal, { asked, history: before });
    if (ctrl.signal.aborted) return;
    show(error ?? last, false, error ?? undefined);
  };

  const n = order.length;
  const firstPass = i < n;
  const q = queue[i];
  const answered = q ? (firstPass ? answers[q.id] : again[q.id]) : undefined;
  // right answers in a row, up to this one (first pass only)
  let streak = 0;
  if (firstPass) for (let k = i; k >= 0 && answers[order[k]?.id]?.correct; k--) streak++;
  const right = order.filter((x) => answers[x.id]?.correct).length;

  // the score counts once the first pass is done
  useEffect(() => {
    if (Object.keys(answers).length === n && n > 0 && reported.current !== run) {
      reported.current = run;
      if (!retry) {
        track(practice ? 'practice:finish' : 'quiz:finish');
        onFinish?.(order.filter((x) => answers[x.id]?.correct).length, n);
      }
    }
  }, [answers, n, order, run, onFinish, retry]);

  const scrollUp = () => top.current?.scrollIntoView({ block: 'start', behavior: 'auto' });
  // the score is at the top, and on a phone they are at the bottom of the last answer
  useEffect(() => {
    if (finished) scrollUp();
  }, [finished]);
  const next = (latest?: Record<string, ShortAnswer>) => {
    stopAid();
    const ans = latest ?? answers;
    if (i === n - 1) {
      // missed ones come back once; skipped ones don't (skipping means moving on)
      const missed = order.filter((x) => !ans[x.id]?.correct && !ans[x.id]?.skipped);
      if (missed.length) setQueue([...order, ...missed]);
      else return setFinished(true);
    } else if (i >= queue.length - 1) return setFinished(true);
    setI(i + 1);
    scrollUp();
  };
  /** Back to the one before: it shows his answer as he left it, and Next carries on from there. */
  const back = () => {
    if (i === 0) return;
    stopAid();
    setI(i - 1);
    scrollUp();
  };
  /** Show me the answer: it counts as not right, shows the answer right here (and on the score screen), and doesn't come back. */
  const skip = () => {
    if (!q) return;
    const a: ShortAnswer = { given: '', correct: false, skipped: true };
    // stay on this question: the card shows the answer and why, and Next moves on when he has read it
    aidCtrl.current?.abort();
    setChat((c) => (c ? { ...c, busy: false } : c));
    if (firstPass) setAnswers((x) => ({ ...x, [q.id]: a }));
    else setAgain((x) => ({ ...x, [q.id]: a }));
  };
  const restart = (only?: DrillQuestion[]) => {
    stopAid();
    setRetry(!!only);
    const o = only ?? (reshuffle ? reshuffle(questions) : questions);
    setOrder(o);
    setQueue(o);
    setAnswers({});
    setAgain({});
    setI(0);
    setFinished(false);
    setRun((r) => r + 1);
    scrollUp();
  };

  // Enter moves on once a question is answered, wherever the focus ended up (the answer box locks when it is
  // answered, and a locked box can't hold the focus).
  const nextRef = useRef(next);
  nextRef.current = next;
  const canNext = !!answered && !finished;
  const nextBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!canNext) return;
    // The box or choice he just used is locked now, and a browser sends no keys to a locked control that still has
    // the focus: put the focus on Next, so Enter works.
    const raf = requestAnimationFrame(() => {
      nextBtn.current?.focus({ preventScroll: true });
      // the why and Next open under the answers: bring them up if they landed below the screen
      nextBtn.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [canNext, i]);
  useEffect(() => {
    if (!canNext) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      // (the Enter that locked the answer in was already handled: it must not also skip past the result)
      if (e.key !== 'Enter' || e.repeat || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (t.tagName === 'BUTTON' || t.tagName === 'A' || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SUMMARY' || t.isContentEditable)) return;
      e.preventDefault();
      nextRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [canNext, i]);

  if (finished) {
    const perfect = right === n;
    const close = !perfect && n >= 3 && right >= n - 1;
    const missedNow = order.filter((x) => !answers[x.id]?.correct);
    return (
      <div ref={top} className="flex flex-col gap-5 animate-[stage-in_220ms_var(--ease-out)]" role="status">
        <HaloCard pulse pip={<PipSpot id={perfect ? 'perfect' : 'again'} size={150} />}>
          <div className="flex flex-col gap-3">
            <p className="text-sm text-ink-3">{retry ? 'Second go at the ones you missed' : practice ? 'Practice done' : 'Quick check done'}</p>
            <h2 className="font-voice text-3xl font-medium tracking-[-0.02em]">
              <span className="tnum">
                <CountUp to={right} /> of {n}
              </span>
              {perfect && !reduce && (
                <motion.img
                  src={emojiSrc(retry ? 'raise' : 'trophy')}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  className="ml-2 inline size-12 align-[-0.3em]"
                  initial={{ scale: 0.3, rotate: -25, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: 'spring', duration: 0.6, bounce: 0.5, delay: 0.9 }}
                />
              )}
              {perfect && reduce && <span className="ml-2">{retry ? '🙌' : '🏆'}</span>}
            </h2>
            <p className="reveal-late max-w-[46ch] text-md text-ink-2">
              {perfect
                ? practice || retry
                  ? 'Perfect score! You got every question right 💪'
                  : 'Perfect score! It shows as a check on Home 🎉'
                : close
                  ? 'So close 😮‍💨 Read the one you missed again, then go for the perfect score.'
                  : retry
                    ? 'Each answer and the reason is below.'
                    : 'Worth another pass 💪 Each answer and the reason is below. Go back through Learn or the example, then try again.'}
            </p>
          </div>
        </HaloCard>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={onDone} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
            {doneLabel}
          </Button>
          {missedNow.length > 0 && missedNow.length < n && (
            <Button variant="secondary" onClick={() => restart(missedNow)} icon={<RotateCcw className="size-4" strokeWidth={2} />}>
              Retry the {missedNow.length} you missed
            </Button>
          )}
          <Button variant="ghost" onClick={() => restart()} icon={<RotateCcw className="size-4" strokeWidth={2} />}>
            {retry ? 'Start over with all of them' : 'Try again'}
          </Button>
        </div>
        {/* what happened on each question, so a miss can be read again without redoing the whole run */}
        <ol className="mt-2 flex flex-col divide-y divide-line rounded-xl border border-line" aria-label="Your answers">
          {order.map((x, k) => {
            const a = answers[x.id];
            const state = a?.correct ? 'right' : a?.skipped ? 'skipped' : 'missed';
            const rightAnswer = x.kind === 'predict' ? String(x.answer) : (x.choices?.[Number(x.answer)] ?? '');
            return (
              <li key={x.id} className="flex gap-3 px-4 py-3">
                <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${state === 'right' ? 'bg-ok text-[#111]' : state === 'missed' ? 'bg-err text-[#111]' : 'bg-surface-2 text-ink-3'}`} aria-hidden="true">
                  {state === 'right' ? <Check className="size-3.5" strokeWidth={3} /> : state === 'missed' ? <X className="size-3.5" strokeWidth={3} /> : <Minus className="size-3.5" strokeWidth={3} />}
                </span>
                <div className="min-w-0 text-[0.9375rem]">
                  <p className="text-ink-2">
                    <span className="tnum text-ink-3">{k + 1}. </span>
                    {x.prompt}
                    <span className="sr-only"> ({state})</span>
                  </p>
                  {state !== 'right' && x.code && <pre className="mt-1.5 max-h-40 overflow-auto rounded-lg bg-code-bg px-3 py-2 font-code text-[13px] leading-relaxed whitespace-pre-wrap">{x.code}</pre>}
                  {state !== 'right' && (
                    <>
                      <p className="mt-1">
                        <span className="text-ink-3">{state === 'skipped' ? 'Skipped. Answer: ' : 'Answer: '}</span>
                        <code className="rounded bg-code-bg px-1.5 py-0.5 font-code text-[13px] break-words whitespace-pre-wrap">{rightAnswer}</code>
                      </p>
                      <p className="mt-1 text-ink-2">{x.explain}</p>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  if (!q) return null;
  const missedCount = queue.length - n;
  const open = chat && chat.id === q.id ? chat : null;
  // Ready-made questions, picked for where he is with this one: not answered yet, missed it, or just curious.
  const LESSON = 'Briefly explain the lesson this is from';
  const said = new Set(open?.turns.filter((t) => t.role === 'learner').map((t) => t.text));
  const chips = (
    !answered
      ? [
          { label: 'Give me a hint', go: () => void askAid(q, 'ask', 'Give me a hint', '') },
          { label: 'Explain what this is asking', go: () => void askAid(q, 'ask', 'Explain what this is asking', 'Explain what this question is asking me to do, in plain words.') },
          { label: LESSON, go: () => void askAid(q, 'ask', LESSON, 'Briefly explain the idea from the lesson this question comes from, without using this question as the example.') },
        ]
      : [
          ...(!answered.correct && !answered.skipped ? [{ label: 'What did I do wrong?', go: () => void askAid(q, 'explain', 'What did I do wrong?', answered.given) }] : []),
          { label: 'Explain this to me', go: () => void askAid(q, 'after', 'Explain this to me', answered.given, 'Explain this question and why that is the right answer, one step at a time.') },
          { label: LESSON, go: () => void askAid(q, 'after', LESSON, answered.given, 'Briefly explain the idea from the lesson this question comes from.') },
        ]
  ).filter((c) => !said.has(c.label));
  const tutorBtn = help && !open && (
    <Button variant="ghost" size={answered ? undefined : 'sm'} onClick={() => openChat(q)} icon={<MessageCircle className="size-4" strokeWidth={1.75} />}>
      Ask Pip
    </Button>
  );
  return (
    <div ref={top} className="flex scroll-mt-4 flex-col gap-6">
      <div>
        <div className="flex min-h-8 items-center justify-between gap-3">
          <p className="tnum text-sm text-ink-3" aria-live="polite">
            {firstPass ? `Question ${i + 1} of ${n}` : `One more look · ${i - n + 1} of ${missedCount}`}
          </p>
          {i > 0 && (
            <Button variant="ghost" size="sm" onClick={back} icon={<ArrowLeft className="size-4" strokeWidth={1.75} />}>
              Back
            </Button>
          )}
        </div>
        <div className="mt-2 h-0.5 w-full rounded-full bg-line" aria-hidden="true">
          <div
            className="h-full origin-left rounded-full bg-accent transition-transform duration-[240ms] ease-[var(--ease-out)]"
            style={{ transform: `scaleX(${(i + (answered ? 1 : 0)) / queue.length})` }}
          />
        </div>
      </div>
      <div key={`${run}-${i}`} className="animate-[stage-in_180ms_var(--ease-out)]">
        <QuestionCard
          q={q}
          answered={answered}
          cheer={q ? cheerFor(q.id, streak, !firstPass) : undefined}
          onAnswer={(given) => {
            const a = { given, correct: checkShort(q, given) };
            if (firstPass) setAnswers((x) => ({ ...x, [q.id]: a }));
            else setAgain((x) => ({ ...x, [q.id]: a }));
          }}
        />
      </div>
      {open && (
        <div className="rounded-xl border border-line-strong bg-surface p-4" role="region" aria-label="Pip">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="flex items-center gap-2 text-sm font-medium text-accent">
              <PipFace size={22} />
              Pip
            </p>
            <button type="button" onClick={stopAid} aria-label="Close Pip’s chat" className="press grid size-8 place-items-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink">
              <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
          {open.turns.length > 0 && (
            <ol className="mb-3 flex flex-col gap-3" aria-live="polite">
              {open.turns.map((t, k) =>
                t.role === 'learner' ? (
                  <li key={k} className="ml-auto max-w-[85%] rounded-2xl bg-surface-2 px-3.5 py-2 text-[0.9375rem]">{t.text}</li>
                ) : (
                  <li key={k} className={`max-w-[60ch] text-[0.9375rem] leading-relaxed ${open.error && k === open.turns.length - 1 ? 'text-ink-2' : ''}`}>
                    <TutorText text={t.text} />
                  </li>
                ),
              )}
            </ol>
          )}
          {open.busy && open.turns[open.turns.length - 1]?.role !== 'tutor' && (
            <div className="mb-3">
              <ChatThinking />
            </div>
          )}
          {!open.busy && chips.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-2">
              {chips.map((c) => (
                <button key={c.label} type="button" onClick={() => { c.go(); if (answered) nextBtn.current?.focus({ preventScroll: true }); /* this chip goes away: Enter still means Next */ }} title="Uses your AI help for today" className="press rounded-full border border-line-strong px-3.5 py-2 text-sm text-ink-2 hover:border-accent hover:text-ink">
                  {c.label}
                </button>
              ))}
            </div>
          )}
          <form
            className="flex w-full items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const text = asking.trim();
              if (!text || open.busy) return;
              setAsking('');
              if (askBox.current) askBox.current.style.height = '';
              if (answered) void askAid(q, 'after', text, answered.given, text);
              else void askAid(q, 'ask', text, text);
            }}
          >
            <textarea
              ref={askBox}
              autoFocus={!answered} /* once it's answered, the focus belongs to Next */
              value={asking}
              maxLength={400}
              rows={1}
              onChange={(e) => {
                setAsking(e.target.value);
                // grows with what he types, up to about six lines, then scrolls
                const el = e.target;
                el.style.height = 'auto';
                el.style.height = `${Math.min(el.scrollHeight + 2, 168)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') stopAid();
                // Enter is a new line, so he can type code; the Ask button sends, and so does Ctrl/⌘+Enter
                else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
              }}
              placeholder="Ask anything about this question"
              aria-label="Your question for Pip"
              spellCheck={false}
              className="min-w-0 flex-1 resize-none rounded-2xl border border-line-strong bg-surface px-4 py-2.5 text-[0.9375rem] leading-snug outline-none placeholder:text-ink-3 focus-visible:border-accent"
            />
            <Button type="submit" variant="primary" size="sm" disabled={!asking.trim() || open.busy} aria-label="Send to Pip" title={typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? 'Send (⌘ Enter)' : 'Send (Ctrl Enter)'} icon={<ArrowUp className="size-4" strokeWidth={2} />}>
              Ask
            </Button>
          </form>
        </div>
      )}
      {answered ? (
        <div className="flex flex-wrap items-center gap-2">
          <Button ref={nextBtn} variant="primary" onClick={() => next()} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
            {i === queue.length - 1 && (i !== n - 1 || !order.some((x) => !answers[x.id]?.correct && !answers[x.id]?.skipped)) ? 'See your score' : 'Next question'}
          </Button>
          {tutorBtn}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2 border-t border-line pt-4">
          {tutorBtn}
          {/* giving up on a question sits on the far right, away from asking for help */}
          <span className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {!firstPass && (
              <Button variant="ghost" size="sm" onClick={() => { stopAid(); setFinished(true); }}>
                Skip the rest and see my score
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={skip} icon={<Eye className="size-4" strokeWidth={1.75} />}>
              {firstPass ? 'Show me the answer' : 'Show me'}
            </Button>
          </span>
        </div>
      )}
    </div>
  );
}
