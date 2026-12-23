// The practice test: exam conditions. No tutor, no hints; each answer is shown once locked in. 16 short questions, then 2 coding problems, then a score.
import { HaloCard } from '../ui/Halo';
import { CountUp } from '../ui/CountUp';
import { track } from '../loop/track';
import { uiArt } from '../curriculum/art';
import { PipSpot } from '../pip/PipSpot';
import { ArrowLeft, ArrowRight, Check, Home, Lightbulb, ListChecks, MessageCircle, Play, RotateCw, X } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { ConceptId, GradeResult, Problem } from '../types';
import type { Drill } from '../loop/drill';
import { checkShort, LEVELS, levelOf } from '../loop/drill';
import { LevelChip, QuestionCard as ShortQuestion, type ShortAnswer } from '../ui/QuestionCard';
import { CodeEditor } from '../ui/CodeEditor';
import { TestResults } from '../ui/Console';
import { Button } from '../ui/primitives';
import { FilePreview, sampleFiles } from '../ui/FilePreview';
import { TopBar } from '../ui/TopBar';
import { distortionWave } from '../ui/wave';
import { rich } from '../ui/SlideDeck';
import { SideTutor } from '../ui/SideTutor';
import { cheerFor } from '../ui/cheer';
import { useMarks } from '../ui/marks';
import { gradeFeedback } from '../loop/feedback';
import { practiceHelp, type PracticeAsk, type Turn } from '../loop/practiceHelp';
import { Masthead } from '../ui/Masthead';

/** How many in a row are right, counting back from this question. */
function streakAt(list: { id: string }[], answers: Record<string, ShortAnswer>, id: string) {
  let n = 0;
  for (let k = list.findIndex((x) => x.id === id); k >= 0 && answers[list[k].id]?.correct; k--) n++;
  return n;
}

export interface DrillScreenProps {
  drill: Drill;
  grade: (code: string, problem: Problem) => Promise<GradeResult>;
  onExit: () => void;
  conceptTitle: (id: ConceptId) => string;
  /** Keeps the exam in progress on this device, so closing the page doesn't lose it (the clock keeps running). */
  store?: { save(v: SavedDrill | null): void; clear(): void };
  /** An exam that was in progress when the page closed. */
  resume?: SavedDrill | null;
  /** From the results: practice the topic they missed most. */
  onPractice?: (id: ConceptId) => void;
  /** From the results: a fresh exam (back to the start screen). */
  onAgain?: () => void;
  /** From the results: go over every question still to get right. */
  onReview?: () => void;
  /** Extra practice: no clock, hints on the coding problems, and the set's name in the top bar. */
  practice?: { title: string };
  /** Called once, when it is scored. */
  onScore?: (right: number, total: number) => void;
  /** Extra practice: go again with only the questions just missed. */
  onRetry?: (ids: string[]) => void;
  /** Extra practice: the tutor, as a chat on the side. Says which topic and lesson a question belongs to. */
  tutorWhere?: (concept: ConceptId) => { concept: ConceptId; subskill: string };
}

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Before the clock starts: what's on it, how it ramps up, the rules, and one button. A resumed exam skips this.
 */
function DrillIntro({ drill, onStart, onExit, practice }: { drill: Drill; onStart: () => void; onExit: () => void; practice?: { title: string } }) {
  const reduce = useReducedMotion();
  const rise = (i: number) => (reduce ? {} : { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, delay: 0.1 + i * 0.07, ease: EASE } });
  const count = (n: number) => drill.short.filter((q) => levelOf(q) === n).length;
  const total = drill.short.length + drill.coding.length;
  const typed = drill.short.filter((q) => q.kind === 'predict').length;
  // the browser's back button (or a swipe back) leaves the start screen too
  const exitRef = useRef(onExit);
  exitRef.current = onExit;
  useEffect(() => {
    const onBack = () => exitRef.current();
    window.addEventListener('py-tutor:back', onBack);
    return () => window.removeEventListener('py-tutor:back', onBack);
  }, []);
  return (
    <Shell clock={null} label={null} onExit={onExit} title={practice?.title}>
      <motion.div {...rise(0)}>
        <Masthead art={uiArt(practice ? 'stairs' : 'stopwatch')} title={practice ? practice.title : 'Practice test'} kicker={practice ? `${total} questions, no clock` : `${total} questions, ${drill.minutes} minutes`}>
          {practice
            ? drill.coding.length
              ? `${drill.short.length} where you type exactly what the code prints, then ${drill.coding.length} you write yourself.`
              : typed === drill.short.length
                ? 'Type exactly what the code prints.'
                : typed
                  ? 'Type what the code prints, or pick the right answer.'
                  : 'Pick the right answer.'
            : `${drill.short.length} short questions, then ${drill.coding.length} coding problems. See how much you’ve got.`}
        </Masthead>
      </motion.div>
      <motion.h2 {...rise(1)} className="mt-9 text-sm font-medium text-ink-3">{practice ? 'What’s in it' : 'It gets harder as it goes'}</motion.h2>
      <ol className="mt-3 divide-y divide-line border-y border-line">
        {LEVELS.filter((l) => count(l.n) > 0).map((l, i) => (
          <motion.li key={l.n} {...rise(2 + i)} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3.5">
            <LevelChip level={l.n} />
            <span className="tnum text-sm text-ink-3">
              {count(l.n)} question{count(l.n) === 1 ? '' : 's'}
            </span>
            <span className="w-full text-[0.9375rem] text-ink-2 sm:ml-auto sm:w-auto">{l.line}</span>
          </motion.li>
        ))}
        {drill.coding.length > 0 && <motion.li {...rise(5)} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface-2 px-3 py-1 text-sm text-ink-2">
            <ListChecks className="size-3.5" strokeWidth={2} aria-hidden="true" /> Coding
          </span>
          <span className="tnum text-sm text-ink-3">{drill.coding.length} problems</span>
          <span className="w-full text-[0.9375rem] text-ink-2 sm:ml-auto sm:w-auto">{practice ? 'Write the code. Tests check it.' : 'Write a whole program. It mixes topics.'}</span>
        </motion.li>}
      </ol>
      <motion.ul {...rise(6)} className="mt-7 flex flex-col gap-2 text-[0.9375rem] text-ink-2">
        {practice ? (
          <>
            <li>{typed === drill.short.length ? 'You type every answer. Typing it shows you really know it.' : typed ? 'You type some answers and pick others.' : 'You pick every answer.'}</li>
            <li>You see each answer and why after you lock it in.</li>
            {drill.coding.length > 0 && <li>Stuck on a coding problem? Hints open one at a time.</li>}
            <li>Close the page and it picks up where you stopped.</li>
          </>
        ) : (
          <>
            <li>It covers the whole course. If you’re still on the path, some of it will be new to you.</li>
            <li>No hints and no help from Pip on this one. It’s all you.</li>
            <li>You see each answer after you lock it in.</li>
            <li>Close the page and it picks up where you stopped. The clock keeps running.</li>
          </>
        )}
      </motion.ul>
      <motion.div {...rise(7)} className="mt-9">
        <Button variant="primary" size="lg" onClick={onStart} icon={<Play className="size-4" strokeWidth={2} fill="currentColor" />}>
          {practice ? 'Start' : 'Start the clock'}
        </Button>
      </motion.div>
    </Shell>
  );
}

export function DrillScreen(props: DrillScreenProps) {
  const [started, setStarted] = useState(!!props.resume);
  if (!started)
    return (
      <DrillIntro
        drill={props.drill}
        practice={props.practice}
        onExit={props.onExit}
        onStart={() => {
          track(props.practice ? 'final:begin' : 'drill:clock');
          setStarted(true);
          window.scrollTo(0, 0);
        }}
      />
    );
  return <Exam {...props} />;
}

/** A practice test part-way through: the questions, when it ends, and everything answered so far. */
export interface SavedDrill {
  drill: Drill;
  end: number;
  i: number;
  answers: Record<string, ShortAnswer>;
  codes: string[];
  grades: (GradeResult | null)[];
  gradedFor: string[];
  /** it has been scored: this is its results */
  done?: boolean;
}


/** Time left, from a fixed end time (so a locked phone or a background tab can't pause or drift it). */
function useClock(minutes: number, running: boolean, endAt?: number) {
  const end = useRef(endAt ?? Date.now() + minutes * 60_000);
  const [left, setLeft] = useState(() => Math.max(0, Math.round((end.current - Date.now()) / 1000)));
  useEffect(() => {
    if (!running) return;
    const tick = () => setLeft(Math.max(0, Math.round((end.current - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [running]);
  return { left, end: end.current, text: `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` };
}

function Exam({ drill, grade, onExit: exit, conceptTitle, store, resume, onPractice, onAgain, onReview, practice, onScore, onRetry, tutorWhere }: DrillScreenProps) {
  const onExit = () => {
    store?.clear(); // left or finished: nothing to come back to
    exit();
  };
  const total = drill.short.length + drill.coding.length;
  const [i, setI] = useState(resume?.i ?? 0);
  const [answers, setAnswers] = useState<Record<string, ShortAnswer>>(resume?.answers ?? {});
  const [codes, setCodes] = useState<string[]>(() => resume?.codes ?? drill.coding.map((c) => c.problem.starter));
  const [grades, setGrades] = useState<(GradeResult | null)[]>(() => resume?.grades ?? drill.coding.map(() => null));
  const [checking, setChecking] = useState(false);
  const gradedFor = useRef<string[]>(resume?.gradedFor ?? drill.coding.map(() => ''));
  const codesRef = useRef(codes);
  codesRef.current = codes;
  const marks = useMarks();
  const [done, setDone] = useState(!!resume?.done);
  const [timeUp, setTimeUp] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const handing = useRef(false);
  const { left, end, text: clock } = useClock(drill.minutes, !done && !practice, resume?.end);
  // which hints are open on each coding problem (practice only)
  const [hintsOpen, setHintsOpen] = useState<number[]>(() => drill.coding.map(() => 0));
  // The tutor on the side (practice only): one chat per question, kept while he moves around the set.
  const [tutorOpen, setTutorOpen] = useState(false);
  const [chats, setChats] = useState<Record<string, { turns: Turn[]; busy: boolean; error?: string }>>({});
  const tutorCtrl = useRef<AbortController | null>(null);
  useEffect(() => () => tutorCtrl.current?.abort(), []);
  const askTutorAbout = async (id: string, concept: ConceptId, said: string, ask: PracticeAsk) => {
    if (!tutorWhere) return;
    track('final:tutor', id);
    tutorCtrl.current?.abort();
    const ctrl = new AbortController();
    tutorCtrl.current = ctrl;
    const before = chats[id]?.turns ?? [];
    const turns: Turn[] = [...before, { role: 'learner', text: said }];
    const show = (text: string, busy: boolean, error?: string) => setChats((c) => ({ ...c, [id]: { turns: [...turns, { role: 'tutor', text }], busy, error } }));
    show('', true);
    let last = '';
    const error = await practiceHelp(tutorWhere(concept), ask, before, (t) => {
      last = t;
      if (!ctrl.signal.aborted) show(t, true);
    }, ctrl.signal);
    if (ctrl.signal.aborted) {
      // stopped part-way (he asked something else, or left): keep what arrived, without the spinner
      setChats((c) => (c[id]?.busy ? { ...c, [id]: { ...c[id]!, busy: false } } : c));
      return;
    }
    show(error ?? last, false, error ?? undefined);
  };
  // Everything answered so far is saved as it changes. A scored test stays too, so a reload keeps its results; leaving
  // them clears it. A practice set keeps only its best score.
  useEffect(() => {
    if (done && practice) store?.clear();
    else if (done) store?.save({ drill, end, i, answers, codes, grades, gradedFor: gradedFor.current, done: true });
    else store?.save({ drill, end, i, answers, codes, grades, gradedFor: gradedFor.current });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done, i, answers, codes, grades]);

  // Score it: any coding problem he didn't check (or changed since checking) is graded now, as it stands.
  const finish = async () => {
    if (finishing) return;
    track(practice ? 'final:finish' : 'drill:finish', practice?.title);
    setFinishing(true);
    // a grade only counts for the exact code it graded; anything unchecked or edited since is graded now
    const final = await Promise.all(drill.coding.map((c, k) => (grades[k] && gradedFor.current[k] === codes[k] ? grades[k]! : grade(codes[k], c.problem)))).catch((e: Error) => e);
    if (final instanceof Error) {
      // Python never arrived: nothing is scored on bad Wi-Fi. When the time is up this tries again by itself.
      toast.error(final.message, { id: 'python' });
      setFinishing(false);
      return;
    }
    setGrades(final);
    // left blank on the test is missed too: it comes back in Review like the rest (a set has its own retry button)
    if (!practice) for (const x of drill.short) if (!answers[x.id]) marks?.answered(x.id, false);
    onScore?.(drill.short.filter((x) => answers[x.id]?.correct).length + final.filter((g) => g?.passed).length, total);
    setFinishing(false);
    setDone(true);
    window.scrollTo(0, 0);
  };
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    if (left === 0 && !done && !finishing && !practice) {
      setTimeUp(true);
      void finishRef.current();
    }
  }, [left, done, finishing, practice]);

  // Leaving mid-exam throws the attempt away, so ask once anything is answered.
  const started = Object.keys(answers).length > 0 || codes.some((c, k) => c !== drill.coding[k].problem.starter);
  // Reloading or closing the tab mid-exam keeps it (saved above); with nowhere to save, it asks first instead.
  useEffect(() => {
    if (done || !started || store) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [done, started, store]);
  const leave = () => {
    if (!done && started && !practice && !window.confirm('Leave the practice test? Your answers will be lost.')) return;
    if (practice && !done) {
      // practice keeps its answers, so it picks up where it stopped next time; with nothing done yet there is nothing to keep
      if (!started) store?.clear();
      exit();
      return;
    }
    onExit();
  };
  // The browser's back button (or an iPhone swipe back) asks the same way.
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  useEffect(() => {
    const onBack = () => leaveRef.current();
    window.addEventListener('py-tutor:back', onBack);
    return () => window.removeEventListener('py-tutor:back', onBack);
  }, []);

  const isShort = i < drill.short.length;
  const blank = drill.short.filter((x) => !answers[x.id]).length;
  const q = isShort ? drill.short[i] : null;
  const ci = i - drill.short.length;

  const check = async () => {
    if (checking || finishing) return;
    setChecking(true);
    const code = codes[ci];
    const k0 = ci;
    const g = await grade(code, drill.coding[k0].problem).catch((e: Error) => e);
    if (g instanceof Error) {
      toast.error(g.message, { id: 'python' });
      setChecking(false);
      return;
    }
    // edited while it was grading: this result is for old code, so drop it
    if (codesRef.current[k0] === code) {
      gradedFor.current[k0] = code;
      setGrades((gs) => gs.map((x, k) => (k === k0 ? g : x)));
    }
    setChecking(false);
  };

  if (done) {
    const shortRight = drill.short.filter((x) => answers[x.id]?.correct).length;
    const codingRight = grades.filter((g) => g?.passed).length;
    const missedBy: Partial<Record<ConceptId, number>> = {};
    drill.short.forEach((x) => {
      if (!answers[x.id]?.correct) missedBy[x.concept] = (missedBy[x.concept] ?? 0) + 1;
    });
    drill.coding.forEach((c, k) => {
      if (!grades[k]?.passed) missedBy[c.concept] = (missedBy[c.concept] ?? 0) + 2;
    });
    const [weakest, ...alsoWeak] = Object.entries(missedBy).sort((a, b) => b[1] - a[1]).map(([id]) => id as ConceptId);
    // what to do next sits under the score and again under the answers, so no one scrolls back up for it
    const nextSteps = (
      <div className="mt-7 flex flex-wrap items-center gap-3">
        {practice && onRetry && shortRight < drill.short.length && (
          <Button variant="primary" size="lg" icon={<RotateCw className="size-4" strokeWidth={2} />} onClick={() => { store?.clear(); onRetry(drill.short.filter((x) => !answers[x.id]?.correct).map((x) => x.id)); }}>
            Retry the {drill.short.length - shortRight} you missed
          </Button>
        )}
        {practice && onAgain ? (
          <Button variant={onRetry && shortRight < drill.short.length ? 'secondary' : 'primary'} size="lg" icon={<RotateCw className="size-4" strokeWidth={2} />} onClick={() => { store?.clear(); onAgain(); }}>
            Do this set again
          </Button>
        ) : weakest && onPractice ? (
          <Button variant="primary" size="lg" iconEnd={<ArrowRight className="size-4" strokeWidth={2} />} onClick={() => { store?.clear(); onPractice(weakest); }}>
            Practice {conceptTitle(weakest).toLowerCase()}
          </Button>
        ) : (
          onAgain && (
            <Button variant="primary" size="lg" icon={<RotateCw className="size-4" strokeWidth={2} />} onClick={() => { store?.clear(); onAgain(); }}>
              Take another one
            </Button>
          )
        )}
        {!practice && weakest && onReview && (
          <Button size="lg" icon={<RotateCw className="size-4" strokeWidth={2} />} onClick={onReview}>
            Go over what you missed
          </Button>
        )}
        <Button variant="ghost" size="lg" icon={practice ? <ArrowLeft className="size-4" strokeWidth={1.75} /> : <Home className="size-4" strokeWidth={1.75} />} onClick={onExit}>
          {practice && practice.title !== 'Review' ? 'Back to the set' : 'Home'}
        </Button>
      </div>
    );
    return (
      <Shell clock={null} label="Results" onExit={onExit} title={practice?.title}>
        {timeUp && <p className="mb-3 text-sm font-medium text-fix">Time’s up. Here’s how you did.</p>}
        <HaloCard pulse pip={<PipSpot id={practice ? (shortRight + codingRight === total ? 'tower' : 'again') : (shortRight + codingRight) / total >= 0.8 ? 'diploma' : 'again'} size={160} />}>
          <h1 className="font-voice text-2xl font-medium md:text-3xl">
            <CountUp to={shortRight + codingRight} ms={1200} /> of {total}
          </h1>
          <p className="reveal-late mt-3 text-md text-ink-2">
            {drill.coding.length ? `${shortRight} of ${drill.short.length} short questions, ${codingRight} of ${drill.coding.length} coding problems.` : `${shortRight} of ${drill.short.length} ${drill.short.every((q) => q.kind === 'predict') ? 'trace questions' : 'questions'} right.`}
            {practice
              ? shortRight + codingRight === total
                ? drill.coding.length ? ' Clean sweep. Try another set.' : ' Clean sweep. Now write this set’s problems.'
                : ' Go through the ones you missed below: each shows the real answer and why.'
              : weakest
                ? ` You lost the most on ${conceptTitle(weakest).toLowerCase()}, so practice that next.${alsoWeak.length ? ` Then ${alsoWeak.slice(0, 2).map((id) => conceptTitle(id).toLowerCase()).join(', then ')}.` : ''}`
                : ' Clean sweep. That’s the whole course, down.'}
          </p>
        </HaloCard>
        <LevelBars drill={drill} answers={answers} />
        {nextSteps}
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {drill.short.map((x, k) => (
            <li key={x.id} className="flex items-start gap-3 py-3">
              {answers[x.id]?.correct ? (
                <Check className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={2.25} aria-label="right" />
              ) : (
                <X className="mt-0.5 size-4 shrink-0 text-err" strokeWidth={2.25} aria-label="wrong" />
              )}
              <div className="min-w-0">
                <p className="text-[0.9375rem]">
                  <span className="tnum text-ink-3">{k + 1}. </span>
                  {x.prompt}
                </p>
                {x.level && <p className="mt-1.5"><LevelChip level={x.level} small /></p>}
                {answers[x.id]?.correct && x.code && <pre className="mt-2 max-h-20 overflow-auto rounded-md bg-code-bg px-3 py-2 font-code text-[13px] leading-relaxed text-ink-3">{x.code}</pre>}
                {!answers[x.id]?.correct && (
                  <>
                    {answers[x.id] && x.kind === 'predict' && (
                      <div className="mt-2 text-sm text-ink-3">
                        You wrote:{' '}
                        <pre className="mt-1 inline-block rounded-md bg-surface-2 px-2 py-1 align-top font-code text-[13px] whitespace-pre-wrap text-ink-2">{String(answers[x.id]!.given)}</pre>
                      </div>
                    )}
                    {x.code && <pre className="mt-2 overflow-x-auto rounded-md bg-code-bg px-3 py-2 font-code text-[13px] leading-relaxed">{x.code}</pre>}
                    <div className="mt-2 text-sm text-ink-2">
                      Answer:{' '}
                      {x.kind === 'predict' ? (
                        <pre className="mt-1 inline-block rounded-md bg-surface-2 px-2 py-1 align-top font-code text-[13px] whitespace-pre-wrap text-ink">{String(x.answer)}</pre>
                      ) : (
                        <span className="text-ink">{x.choices?.[Number(x.answer)]}</span>
                      )}
                      {answers[x.id] && x.kind !== 'predict' && <span className="block text-ink-3">You picked: {x.choices?.[Number(answers[x.id]!.given)]}</span>}
                      {!answers[x.id] && <span className="block text-ink-3">Not answered.</span>}
                    </div>
                    <div className="mt-1 text-sm text-ink-2">{rich(x.explain)}</div>
                  </>
                )}
              </div>
            </li>
          ))}
          {drill.coding.map((c, k) => (
            <li key={`code-${k}`} className="flex items-start gap-3 py-3">
              {grades[k]?.passed ? (
                <Check className="mt-0.5 size-4 shrink-0 text-ok" strokeWidth={2.25} aria-label="right" />
              ) : (
                <X className="mt-0.5 size-4 shrink-0 text-err" strokeWidth={2.25} aria-label="wrong" />
              )}
              <div className="min-w-0">
                <p className="text-[0.9375rem]">
                  <span className="tnum text-ink-3">{drill.short.length + k + 1}. </span>
                  Coding: {c.problem.prompt.split('\n')[0]}
                </p>
                {!grades[k]?.passed && grades[k] && (
                  <p className="mt-1 text-sm text-ink-2">
                    {grades[k]!.results.filter((r) => r.passed).length} of {grades[k]!.results.length} tests passed.
                    {codes[k] !== c.problem.starter && gradeFeedback(grades[k]!, codes[k]).fix[0] && <span className="mt-1 block">{rich(gradeFeedback(grades[k]!, codes[k]).fix[0]!)}</span>}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        {nextSteps}
      </Shell>
    );
  }

  // the tutor panel, for whatever is on screen
  function tutorPanel() {
    if (q) {
      const a = answers[q.id];
      const chat = chats[q.id];
      const said = new Set(chat?.turns.filter((t) => t.role === 'learner').map((t) => t.text));
      const ask = (label: string, x: Omit<Extract<PracticeAsk, { kind: 'short' }>, 'kind' | 'q'>) => () => void askTutorAbout(q.id, q.concept, label, { kind: 'short', q, ...x });
      const chips = (
        !a
          ? [
              { label: 'Give me a hint', go: ask('Give me a hint', { mode: 'ask', given: '' }) },
              { label: 'Explain what this is asking', go: ask('Explain what this is asking', { mode: 'ask', given: 'Explain what this question is asking me to do, in plain words.' }) },
            ]
          : [
              ...(!a.correct ? [{ label: 'What did I do wrong?', go: ask('What did I do wrong?', { mode: 'explain', given: a.given }) }] : []),
              { label: 'Walk me through it', go: ask('Walk me through it', { mode: 'after', given: a.given, asked: 'Walk me through this code one line at a time, and show how it gets its output.' }) },
            ]
      ).filter((c) => !said.has(c.label));
      return (
        <SideTutor
          key={q.id}
          about={`Question ${i + 1}`}
          turns={chat?.turns ?? []}
          busy={!!chat?.busy}
          error={chat?.error}
          chips={chips}
          onClose={() => setTutorOpen(false)}
          onSend={(text) => void askTutorAbout(q.id, q.concept, text, a ? { kind: 'short', q, mode: 'after', given: a.given, asked: text } : { kind: 'short', q, mode: 'ask', given: text })}
        />
      );
    }
    const c = drill.coding[ci];
    const id = c.problem.id;
    const chat = chats[id];
    const said = new Set(chat?.turns.filter((t) => t.role === 'learner').map((t) => t.text));
    const g = grades[ci];
    const ask = (label: string, asked: string, explainTests = false) => () =>
      void askTutorAbout(id, c.concept, label, { kind: 'code', problem: c.problem, code: codes[ci], grade: gradedFor.current[ci] === codes[ci] ? g : null, asked, explainTests });
    const chips = [
      { label: 'Where do I start?', go: ask('Where do I start?', 'Where do I start? Give me the first step only, not the code.') },
      ...(g && !g.passed && gradedFor.current[ci] === codes[ci] ? [{ label: 'Why are my tests failing?', go: ask('Why are my tests failing?', 'Why are my tests failing?', true) }] : []),
      ...(codes[ci].trim() !== c.problem.starter.trim() ? [{ label: 'Look at my code', go: ask('Look at my code', 'Look at my code so far. What is right, and what is the next thing to fix? Do not write the solution.') }] : []),
      { label: 'Explain what this is asking', go: ask('Explain what this is asking', 'Explain what this problem is asking me to do, in plain words, with the example.') },
    ].filter((x) => !said.has(x.label));
    return (
      <SideTutor
        key={id}
        about={`Write it ${ci + 1}`}
        turns={chat?.turns ?? []}
        busy={!!chat?.busy}
        error={chat?.error}
        chips={chips}
        onClose={() => setTutorOpen(false)}
        onSend={(text) => void askTutorAbout(id, c.concept, text, { kind: 'code', problem: c.problem, code: codes[ci], grade: gradedFor.current[ci] === codes[ci] ? g : null, asked: text })}
      />
    );
  }

  return (
    <Shell
      clock={practice ? null : clock}
      live
      label={`${i + 1} of ${total}`}
      onExit={leave}
      title={practice?.title}
      tutorButton={tutorWhere && !tutorOpen ? <TutorButton onClick={() => setTutorOpen(true)} /> : null}
      side={tutorWhere && tutorOpen ? tutorPanel() : null}
    >
      {q ? (
        <div key={q.id} className="animate-[stage-in_180ms_var(--ease-out)]">
          <ShortQuestion
            q={q}
            answered={answers[q.id]}
            // extra practice cheers a right answer the way Quick check does; the timed test stays plain
            cheer={practice ? cheerFor(q.id, streakAt(drill.short, answers, q.id), false) : undefined}
            onAnswer={(given) => setAnswers((a) => ({ ...a, [q.id]: { given, correct: checkShort(q, given) } }))}
          />
        </div>
      ) : (
        <div key={`code-${ci}`} className="flex animate-[stage-in_180ms_var(--ease-out)] flex-col gap-4">
          <p className="text-sm text-ink-3">
            {practice ? 'Write it' : 'Coding problem'} {ci + 1} of {drill.coding.length} · {conceptTitle(drill.coding[ci].concept)}
          </p>
          <ProblemText text={drill.coding[ci].problem.prompt} richText={!!practice} />
          {drill.coding[ci].problem.prompt.includes('input()') && !/input\(\) with no prompt/.test(drill.coding[ci].problem.prompt) && <p className="text-sm text-ink-2">Use input() with no prompt text inside the brackets.</p>}
          <FilePreview files={sampleFiles(drill.coding[ci].problem.tests)} caption="Sample file (the tests use other files like it):" />
          <div className="overflow-hidden rounded-xl border border-line bg-code-bg">
            <CodeEditor
              value={codes[ci]}
              onChange={(v) => {
                setCodes((c) => c.map((x, k) => (k === ci ? v : x)));
                setGrades((gs) => gs.map((x, k) => (k === ci ? null : x))); // a changed answer needs a fresh check
              }}
              label="Your code"
              minHeight="16rem"
              onSubmit={() => void check()}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              loading={checking}
              icon={<ListChecks className="size-4" strokeWidth={2} />}
              onClick={() => void check()}
              title="Check my code (Cmd or Ctrl + Enter)"
            >
              Check my code
            </Button>
            {practice && hintsOpen[ci] < drill.coding[ci].problem.hints.length && (
              <Button
                variant="ghost"
                icon={<Lightbulb className="size-4" strokeWidth={1.75} />}
                onClick={() => {
                  track('final:hint', drill.coding[ci].problem.id);
                  setHintsOpen((h) => h.map((n, k) => (k === ci ? n + 1 : n)));
                }}
              >
                {hintsOpen[ci] === 0 ? 'Show a hint' : 'Next hint'}
              </Button>
            )}
          </div>
          {practice && hintsOpen[ci] > 0 && (
            <ol className="flex flex-col gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-[0.9375rem] text-ink-2" aria-label="Hints">
              {drill.coding[ci].problem.hints.slice(0, hintsOpen[ci]).map((h, k) => (
                <li key={k} className="flex gap-2">
                  <span className="tnum text-ink-3">{k + 1}.</span>
                  <span>{rich(h)}</span>
                </li>
              ))}
            </ol>
          )}
          {grades[ci] && <TestResults grade={grades[ci]!} />}
        </div>
      )}

      <nav className="mt-10 flex items-center justify-between border-t border-line pt-5">
        <Button variant="ghost" onClick={() => { setI((n) => Math.max(0, n - 1)); window.scrollTo(0, 0); }} disabled={i === 0} icon={<ArrowLeft className="size-4" strokeWidth={2} />}>
          Back
        </Button>
        {i < total - 1 ? (
          <Button variant="primary" onClick={() => { setI((n) => n + 1); window.scrollTo(0, 0); }} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
            Next
          </Button>
        ) : (
          <Button
            variant="primary"
            loading={finishing}
            disabled={checking}
            onClick={async (e) => {
              if (handing.current) return;
              // a question skipped by accident is a point lost for nothing: say so before scoring
              if (blank > 0 && !window.confirm(`${blank} question${blank === 1 ? ' has' : 's have'} no answer yet. Finish anyway?`)) return;
              // Handing in the exam gets the wave, then the score. A double click hands it in once.
              handing.current = true;
              const page = e.currentTarget.closest('main') ?? e.currentTarget.parentElement?.parentElement;
              await distortionWave(page as HTMLElement | null, { origin: { x: e.clientX, y: e.clientY }, tone: 'iridescent' });
              await finish();
              handing.current = false;
            }}
          >
            {blank > 0 ? `Finish (${blank} unanswered)` : 'Finish and score'}
          </Button>
        )}
      </nav>
    </Shell>
  );
}

function TutorButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="ghost" size="sm" onClick={onClick} icon={<MessageCircle className="size-4" strokeWidth={1.75} />}>
      <span className="max-sm:sr-only">Ask Pip</span>
    </Button>
  );
}

function Shell({ clock, label, onExit, children, title, live, tutorButton, side }: { clock: string | null; label: string | null; onExit: () => void; children: React.ReactNode; title?: string; live?: boolean; tutorButton?: React.ReactNode; side?: React.ReactNode }) {
  const name = title ?? 'Practice test';
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 bg-paper [transform:translateZ(0)] md:bg-paper/90 md:backdrop-blur-md">
        <TopBar
          crumbs={title === 'Review' ? (label ? [title, label] : [title]) : title ? (label ? ['Extra practice', title, label] : ['Extra practice', title]) : label ? [name, label] : [name]}
          onHome={onExit}
          right={
            <>
              {tutorButton}
              {clock && (
                <span className="tnum inline-flex h-9 min-w-[4.5rem] items-center justify-center rounded-md border border-line-strong bg-surface px-3 text-sm font-medium" aria-label="time left">
                  {clock}
                </span>
              )}
              {clock || live ? (
                <Button variant="ghost" size="sm" onClick={onExit} icon={<X className="size-4" strokeWidth={2} />} aria-label={`Leave ${title ?? 'the practice test'}`}>
                  Leave
                </Button>
              ) : (
                <Button variant="ghost" size="sm" onClick={onExit} icon={<ArrowLeft className="size-4" strokeWidth={2} />} aria-label={title && title !== 'Review' ? 'Back to the set' : 'Home'}>
                  <span className="hidden sm:inline">{title && title !== 'Review' ? 'Back to the set' : 'Home'}</span>
                </Button>
              )}
            </>
          }
        />
      </header>
      {/* with the tutor docked on the right (laptop), the page moves over to make room; on a phone it is a sheet over the bottom */}
      <div className={side ? 'max-lg:pb-[58dvh] lg:pr-[25rem]' : ''}>
        <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 md:px-8 md:pt-12 xl:max-w-3xl xl:pt-16">{children}</main>
      </div>
      {side}
    </div>
  );
}

/** Right answers per level, as three short bars that fill in: where the points were lost. */
function LevelBars({ drill, answers }: { drill: Drill; answers: Record<string, ShortAnswer> }) {
  const reduce = useReducedMotion();
  const rows = LEVELS.map((l) => {
    const qs = drill.short.filter((q) => levelOf(q) === l.n);
    return { ...l, of: qs.length, right: qs.filter((q) => answers[q.id]?.correct).length };
  }).filter((r) => r.of > 0);
  if (rows.length < 2) return null;
  return (
    <ul className="reveal-late mt-6 grid gap-3 sm:grid-cols-3" aria-label="Score by level">
      {rows.map((r, i) => (
        <li key={r.n} className="rounded-xl border border-line bg-surface px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <LevelChip level={r.n} small />
            <span className="tnum text-sm font-medium">
              {r.right}/{r.of}
            </span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
            <motion.div
              className={`h-full origin-left rounded-full ${r.right === r.of ? 'bg-ok' : 'bg-accent'}`}
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: r.of ? r.right / r.of : 0 }}
              transition={{ duration: 0.8, delay: 0.9 + i * 0.12, ease: EASE }}
            />
          </div>
          <p className="mt-2 text-xs text-ink-3">{r.name}</p>
        </li>
      ))}
    </ul>
  );
}

/**
 * A coding problem's words: the description as reading text, and the example output (the lines after "the output is:")
 * as code, so its line breaks show exactly as the tests expect them.
 */
/** "print(f(x)) shows:" keeps the whole call as one piece of code; any other line gets the usual code finder. */
function proseLine(line: string) {
  const m = /^(\S.*\)) shows:$/.exec(line);
  if (!m) return rich(line);
  return (
    <>
      <code className="mr-1 rounded-md bg-accent/15 px-1.5 py-0.5 font-code text-[0.82em] font-medium text-accent-hover">{m[1]}</code> shows:
    </>
  );
}

export function ProblemText({ text, richText }: { text: string; richText?: boolean }) {
  const [first, ...rest] = text.split('\n');
  const parts: { prose?: string; code?: string[] }[] = [{ prose: first }];
  for (const line of rest) {
    const last = parts[parts.length - 1];
    // a line ending in ":" or a numbered step ("1. ...") is reading text; anything else is code or output
    if (/:\s*$/.test(line) || (richText && /^\d+\. \S/.test(line))) parts.push({ prose: line });
    else if (last.code) last.code.push(line);
    else parts.push({ code: [line] });
  }
  return (
    <div data-problem className="flex max-w-[68ch] flex-col gap-3">
      {parts.map((p, k) =>
        p.prose ? (
          <p key={k} className={k === 0 ? 'text-md leading-relaxed text-ink' : 'text-[0.9375rem] text-ink-2'}>
            {richText ? proseLine(p.prose) : p.prose}
          </p>
        ) : (
          <pre key={k} className="overflow-x-auto rounded-lg bg-code-bg px-3 py-2 font-code text-[13px] leading-relaxed" translate="no">
            {p.code!.join('\n')}
          </pre>
        ),
      )}
    </div>
  );
}
