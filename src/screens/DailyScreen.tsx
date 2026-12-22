// "Today's 3 minutes": two questions, one new idea and one small piece of code, then done for the day.
import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Flame, Home, Play } from 'lucide-react';
import type { DrillQuestion, GradeResult, Lesson } from '../types';
import { checkShort as checkAnswer } from '../loop/drill';
import { CodeEditor } from '../ui/CodeEditor';
import { FilePreview, sampleFiles } from '../ui/FilePreview';
import { QuestionCard, type ShortAnswer } from '../ui/QuestionCard';
import { rich, toSlides } from '../ui/SlideDeck';
import { TopBar } from '../ui/TopBar';
import { Button } from '../ui/primitives';

/** Where today's session is, kept on the device so closing the app doesn't start it over. */
export interface DailyState {
  day: string;
  concept: string;
  subskill: string;
  ids: string[];
  /** the questions are about the new idea, so the idea comes first */
  ideaFirst: boolean;
  at: number;
  code?: string;
}

type Part = { kind: 'question'; q: DrillQuestion } | { kind: 'idea' } | { kind: 'write' };

export function DailyScreen({
  state,
  lesson,
  topic,
  questions,
  streak,
  week,
  grade,
  onSave,
  onDone,
  onLesson,
  onExit,
}: {
  state: DailyState;
  lesson: Lesson;
  topic: string;
  questions: DrillQuestion[];
  /** days in a row, counting today once it is finished */
  streak: number;
  week: { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[];
  grade: (code: string) => Promise<GradeResult>;
  onSave: (patch: Partial<DailyState>) => void;
  onDone: () => void;
  onLesson: () => void;
  onExit: () => void;
}) {
  const parts = useMemo<Part[]>(() => {
    const qs: Part[] = questions.map((q) => ({ kind: 'question', q }));
    const idea: Part = { kind: 'idea' };
    return [...(state.ideaFirst ? [idea, ...qs] : [...qs, idea]), { kind: 'write' }];
  }, [questions, state.ideaFirst]);
  const [at, setAt] = useState(() => Math.min(state.at, parts.length));
  const [answers, setAnswers] = useState<Record<string, ShortAnswer>>({});
  const go = (n: number) => {
    setAt(n);
    onSave({ at: n });
    if (n === parts.length) onDone();
    window.scrollTo(0, 0);
  };
  const part = parts[at];

  return (
    <div className="min-h-dvh">
      <TopBar
        crumbs={['Today']}
        onHome={onExit}
        right={
          <Button variant="ghost" size="sm" onClick={onExit} icon={<Home className="size-4" strokeWidth={1.75} />} aria-label="Back to home">
            <span className="hidden sm:inline">Home</span>
          </Button>
        }
      />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-5 pt-6 pb-24">
        {part && (
          <div className="flex items-center gap-1.5" role="progressbar" aria-label="Today’s session" aria-valuemin={1} aria-valuemax={parts.length} aria-valuenow={at + 1}>
            {parts.map((_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < at ? 'bg-accent' : i === at ? 'bg-accent/50' : 'bg-line-strong'}`} />
            ))}
          </div>
        )}

        {part?.kind === 'question' && (
          <>
            <QuestionCard key={part.q.id} q={part.q} answered={answers[part.q.id]} onAnswer={(given) => setAnswers((a) => ({ ...a, [part.q.id]: { given, correct: checkAnswer(part.q, given) } }))} />
            {answers[part.q.id] && <Next onClick={() => go(at + 1)} />}
          </>
        )}

        {part?.kind === 'idea' && (
          <>
            <div>
              <p className="text-sm font-medium tracking-wide text-accent uppercase">New idea · {topic}</p>
              <h1 className="mt-2 font-voice text-2xl font-medium">{lesson.title}</h1>
            </div>
            {toSlides(lesson.define)
              .slice(0, 3)
              .map((line, i) => (
                <p key={i} className="text-lg leading-relaxed">
                  {rich(line)}
                </p>
              ))}
            <FilePreview files={lesson.exampleFiles ?? sampleFiles(lesson.doit.tests)} caption="The file it reads:" />
            <div className="overflow-hidden rounded-xl border border-line bg-code-bg">
              <CodeEditor value={lesson.example} readOnly label="Example code" minHeight="0" />
            </div>
            <Next onClick={() => go(at + 1)} />
          </>
        )}

        {part?.kind === 'write' && <Write lesson={lesson} initial={state.code ?? lesson.doit.starter} grade={grade} onCode={(code) => onSave({ code })} onFinish={() => go(at + 1)} />}

        {!part && (
          <div className="flex flex-col items-center gap-5 pt-8 text-center" role="status">
            <Flame className="size-14 text-fix" strokeWidth={1.5} aria-hidden="true" />
            <h1 className="font-voice text-3xl font-medium">
              <span className="tnum">{streak}</span>-day streak
            </h1>
            <p className="text-md text-ink-2">Done for today. Come back tomorrow to keep it going.</p>
            <Week week={week} />
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Button variant="primary" size="lg" onClick={onExit} icon={<Home className="size-4" strokeWidth={1.75} />}>
                Home
              </Button>
              <Button variant="ghost" size="lg" onClick={onLesson}>
                Keep going with this lesson
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function Next({ onClick, label = 'Next' }: { onClick: () => void; label?: string }) {
  return (
    <div className="flex justify-end">
      <Button variant="primary" size="lg" onClick={onClick}>
        {label} <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
      </Button>
    </div>
  );
}

export function Week({ week }: { week: { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[] }) {
  return (
    <ol className="flex gap-2" aria-label="The last seven days">
      {week.map((d) => (
        <li key={d.day} className="flex flex-col items-center gap-1">
          <span
            className={`grid size-7 place-items-center rounded-full border text-xs ${d.state === 'done' ? 'border-accent bg-accent text-paper' : d.state === 'frozen' ? 'border-tag-blue/60 text-tag-blue' : 'border-line-strong text-ink-3'}`}
            title={d.state === 'done' ? 'Done' : d.state === 'frozen' ? 'Missed, forgiven' : 'Not done'}
          >
            {d.state === 'done' ? <Check className="size-3.5" strokeWidth={3} aria-hidden="true" /> : d.state === 'frozen' ? '❄' : ''}
            <span className="sr-only">{d.state === 'done' ? 'Done' : d.state === 'frozen' ? 'Missed, forgiven' : 'Not done'}</span>
          </span>
          <span className="text-xs text-ink-3">{d.letter}</span>
        </li>
      ))}
    </ol>
  );
}

/** The small write-it: the new lesson's own Try it, without the tutor, so it stays short. Never a dead end. */
function Write({ lesson, initial, grade, onCode, onFinish }: { lesson: Lesson; initial: string; grade: (code: string) => Promise<GradeResult>; onCode: (code: string) => void; onFinish: () => void }) {
  const [code, setCode] = useState(initial);
  const [result, setResult] = useState<GradeResult | 'checking' | null>(null);
  const [misses, setMisses] = useState(0);
  const [shown, setShown] = useState(false);
  const busy = useRef(false);
  const problem = lesson.doit;
  const check = async () => {
    if (busy.current) return;
    busy.current = true;
    setResult('checking');
    try {
      const r = await grade(code);
      setResult(r);
      if (!r.passed) setMisses((n) => n + 1);
    } finally {
      busy.current = false;
    }
  };
  const graded = result && result !== 'checking' ? result : null;
  const failed = graded?.results.find((t) => !t.passed);
  return (
    <>
      <div>
        <p className="text-sm font-medium tracking-wide text-accent uppercase">Your turn</p>
        <p className="mt-2 text-md whitespace-pre-wrap">{problem.prompt}</p>
      </div>
      <FilePreview files={sampleFiles(problem.tests)} caption="The file it reads:" />
      <div className="overflow-hidden rounded-xl border border-line bg-code-bg">
        <CodeEditor
          value={code}
          onChange={(v) => {
            setCode(v);
            onCode(v);
          }}
          label="Your code"
          minHeight="10rem"
        />
      </div>
      {graded && (
        <div className={`rounded-lg px-4 py-3 ${graded.passed ? 'bg-nail-bg' : 'bg-fix-bg'}`} role="status" data-correct={graded.passed}>
          {graded.passed ? (
            <p className="text-md font-semibold text-ok">All tests pass.</p>
          ) : (
            <>
              <p className="font-medium">
                {graded.results.filter((t) => t.passed).length} of {graded.results.length} tests pass.
              </p>
              {failed && <p className="mt-1 text-[0.9375rem] text-ink-2">{failed.error ?? failed.why}</p>}
              {misses > 0 && <p className="mt-1 text-[0.9375rem] text-ink-2">Hint: {problem.hints[Math.min(misses, problem.hints.length) - 1]}</p>}
            </>
          )}
        </div>
      )}
      {shown && (
        <div>
          <p className="mb-1.5 text-sm text-ink-2">One way to do it:</p>
          <div className="overflow-hidden rounded-xl border border-line bg-code-bg">
            <CodeEditor value={problem.reference} readOnly label="One way to do it" minHeight="0" />
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {!graded?.passed && misses >= 2 && !shown && (
          <Button variant="ghost" onClick={() => setShown(true)}>
            Show me one way
          </Button>
        )}
        {!graded?.passed && (
          <Button variant={shown ? 'ghost' : 'primary'} size="lg" onClick={() => void check()} disabled={result === 'checking' || !code.trim()} icon={<Play className="size-4" strokeWidth={2} />}>
            {result === 'checking' ? 'Checking…' : 'Check my code'}
          </Button>
        )}
        {(graded?.passed || shown) && <Next onClick={onFinish} label="Finish" />}
      </div>
    </>
  );
}
