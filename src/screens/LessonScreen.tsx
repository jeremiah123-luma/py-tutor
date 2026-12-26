import { ArrowLeft, ArrowRight, ArrowLeftRight, RotateCcw, Play, ListChecks, Dumbbell, Footprints, Eye, MessageCircleQuestion } from 'lucide-react';
import type { FeedbackContext } from '../loop/api';
import { SlideDeck } from '../ui/SlideDeck';
import { lessonArt } from '../curriculum/art';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { termsBySlide } from '../curriculum/glossary';
import { toSlides } from '../ui/SlideDeck';
import { distortionWave, recentTap } from '../ui/wave';
import { LessonPicker } from '../ui/LessonPicker';
import { sfx } from '../ui/sfx';
import type { TraceStep } from '../types';
import { StepPlayer } from '../ui/StepPlayer';
import { Splitter, usePanelLayout } from '../ui/Splitter';
import type { CodeQuote, Concept, DrillQuestion, SessionState, Shot } from '../types';
import { QuizRunner, type QuizRunnerProps } from '../ui/QuizRunner';
import { CodeEditor } from '../ui/CodeEditor';
import { Console } from '../ui/Console';
import { Conversation } from '../ui/Conversation';
import { LessonStage, type ExtraOnStage } from '../ui/LessonStage';
import { StepTrack, type JumpTarget } from '../ui/StepTrack';
import { Button } from '../ui/primitives';
import { TopBar } from '../ui/TopBar';
import { codeOnScreen, isWriting, runFilesFor, showsOwnCode } from '../loop/engine';
import { sceneFor } from '../curriculum/scenes';
import { PARTS } from '../loop/bites';

export interface LessonScreenProps {
  /** The Learn slide he stopped on, and a way to save it as he moves. */
  slideStart?: number;
  onSlide?: (i: number) => void;
  /** Where a half-finished Quick check is kept on this device. */
  quizSaveKey?: string;
  /** Open with the Ask Pip panel showing (a question asked from Home). */
  startAsk?: boolean;
  session: SessionState;
  concept: Concept;
  programInput: string;
  onProgramInputChange: (v: string) => void;
  onCodeChange: (code: string) => void;
  /** Clear the tutor conversation for this lesson (App offers Undo). */
  onClearChat?: () => void;
  /** The tutor inside Quick check: a nudge before answering, an explanation after a miss. */
  quizHelp?: QuizRunnerProps['help'];
  /** Stop the tutor's answer; send his last message again; take it back to edit. */
  onStop?: () => void;
  editableAt?: number;
  onRetry?: (at: number) => void;
  onEdit?: (at: number) => { text: string; quote?: CodeQuote; shot?: Shot } | null;
  feedbackContext?: () => FeedbackContext;
  onFeedbackSent?: (at: number) => void;
  /** Clear Try it back to the starter code. */
  onStartOver?: () => void;
  onRun: () => void;
  /** He typed the value an input() was waiting for. */
  onAnswerInput?: (line: string) => void;
  onCheck: () => void;
  /** Ask Pip (AI, uses today's AI help) to explain the last failed check. */
  onExplainCheck?: () => void;
  onSend: (text: string, extra?: { quote?: CodeQuote; shot?: Shot }) => void;
  /** Where a half-typed message to the tutor is kept on this device. */
  draftKey?: string;
  onStep: (dir: 'next' | 'back') => void;
  onHint?: () => void;
  /** Extra Try it problems: which one is on screen (0 = the lesson's own) and how many this lesson has. */
  more?: { on: number; of: number; ownPassed?: boolean };
  /** Open extra problem n (0 = back to the lesson's own Try it). */
  onMore?: (n: number) => void;
  /** This Try it problem is starred to redo later; onStar flips it. */
  starred?: boolean;
  onStar?: () => void;
  /** A Extra practice problem is on this screen in place of the lesson's Try it (no lesson steps, no lesson list). */
  extra?: ExtraOnStage;
  onBack: () => void;
  /** Open any lesson in this topic (a finished one to review, or one further on). done: which lessons are done. */
  lessons?: { done: boolean[]; onOpen: (index: number) => void };
  onJump?: (t: JumpTarget) => void;
  /** Trace the example for the step-through player (null if it can't be played). */
  onTrace?: () => Promise<TraceStep[] | null>;
  /** Open the code on screen in the visualizer (frames and objects). */
  onVisualize?: (code: string, files?: Record<string, string>) => void;
  /** This lesson's Quick check questions (none: no Quick check step). */
  quiz?: DrillQuestion[];
  /** A Quick check's first-pass score, to save. */
  onQuizScore?: (right: number, of: number) => void;
  /** Short lessons: the part that follows Try it, shown once it passes. */
  nextPart?: { label: string; part: number; go: () => void };
  /** Where the Quick check's last button goes, and what it says. */
  quizDoneLabel?: string;
}

const onPhone = () => typeof matchMedia === 'function' && matchMedia('(max-width: 767px)').matches;
/** Scroll once the result has been drawn. */
const toView = (el: () => Element | null, block: ScrollLogicalPosition) => requestAnimationFrame(() => requestAnimationFrame(() => el()?.scrollIntoView({ block, behavior: 'smooth' })));

export function LessonScreen(p: LessonScreenProps) {
  const { session, concept } = p;
  const lesson = concept.lessons[session.lessonIndex];
  const writing = isWriting(session.step);
  const walking = session.step === 'walkthrough';
  const lastTutor = [...session.turns].reverse().find((t) => t.role === 'tutor');
  const highlightBase = walking ? [session.walkLine] : writing ? (lastTutor?.highlightLines ?? []) : [];
  const code = codeOnScreen(lesson, session);
  const defining = session.step === 'define';
  const [player, setPlayer] = useState<TraceStep[] | null>(null);
  // code he selected in the editor to ask the tutor about
  const [quote, setQuote] = useState<CodeQuote | null>(null);
  const [playerLine, setPlayerLine] = useState(0);
  const [tracing, setTracing] = useState(false);
  const canPlay = !showsOwnCode(session.step) && !defining && !!p.onTrace;
  // Words this lesson's slides use without explaining them (and no earlier lesson of the topic has).
  const slideTerms = useMemo(
    () => termsBySlide(concept.id, toSlides(lesson.define), concept.lessons.slice(0, session.lessonIndex).flatMap((l) => toSlides(l.define))),
    [concept, lesson, session.lessonIndex],
  );
  // A question asked from Home opens here with the Ask Pip panel already showing it.
  const [askOpen, setAskOpen] = useState(!!p.startAsk);
  // short lessons: Try it shows its place among the parts; "All steps" brings the lesson's own tabs back
  const [whole, setWhole] = useState(false);
  const mounted = useRef(false);
  // Any step change (or switching lessons) closes the player, so its line never fights the walkthrough's.
  useEffect(() => {
    setPlayer(null);
    if (mounted.current) setAskOpen(false); // the Ask Pip drawer belongs to the step he opened it on
    mounted.current = true;
  }, [session.step, session.lessonIndex]);
  const ownCode = showsOwnCode(session.step);
  const onPlayerLine = useCallback((l: number) => setPlayerLine(l), []);
  // Escape closes the Ask Pip panel
  useEffect(() => {
    if (!askOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setAskOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [askOpen]);
  // a soft pop when the tutor's answer lands
  const wasThinking = useRef(false);
  useEffect(() => {
    if (session.busy === 'thinking') wasThinking.current = true;
    else if (wasThinking.current && session.busy === 'idle') {
      wasThinking.current = false;
      if (session.turns.at(-1)?.role === 'tutor') sfx.reply();
    }
  }, [session.busy, session.turns]);
  // A passing check sends a green wave through the code from the button you pressed; mastering the skill
  // makes it the iridescent one.
  const codeRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = usePanelLayout();
  const seenGrade = useRef(session.lastGrade);
  const stepNow = useRef(session.step);
  stepNow.current = session.step;
  useEffect(() => {
    const g = session.lastGrade;
    if (g === seenGrade.current) return;
    seenGrade.current = g;
    // on a phone the panels are stacked: go to the result (the lesson's own panel says what's next after a pass)
    if (g && onPhone()) toView(() => (g.passed ? document.querySelector('[data-tour="lesson-stage"]') : consoleRef.current), 'start');
    if (!g?.passed) return;
    const origin = recentTap();
    // a frame later, so a check that also masters the skill has already moved the step on
    const id = requestAnimationFrame(() =>
      void distortionWave(codeRef.current, { origin, tone: stepNow.current === 'mastered' ? 'iridescent' : 'success' }),
    );
    return () => cancelAnimationFrame(id);
  }, [session.lastGrade]);
  const seenRun = useRef(session.lastRun);
  useEffect(() => {
    if (session.lastRun === seenRun.current) return;
    seenRun.current = session.lastRun;
    if (session.lastRun && onPhone()) toView(() => consoleRef.current, 'nearest');
  }, [session.lastRun]);
  // The output panel only appears once there is something to show (or while he is writing code).
  const showConsole = writing || !!player || !!session.lastRun;
  const startPlayer = async () => {
    if (!p.onTrace) return;
    setTracing(true);
    const steps = await p.onTrace();
    setTracing(false);
    setPlayer(steps);
  };

  return (
    <div className="flex min-h-dvh flex-col md:h-dvh md:min-h-0 md:overflow-clip">
      <header>
        <TopBar
          crumbs={p.extra ? (p.extra.made ? ['Test me', p.extra.title] : ['Extra practice', p.extra.set, p.extra.title]) : [concept.title.replace(' and objects', ''), lesson.title]}
          onHome={p.onBack}
          pickerNames={!p.extra && !!p.lessons && concept.lessons.length > 1}
          right={
            <>
              {!p.extra && p.lessons && concept.lessons.length > 1 && (
                <LessonPicker titles={concept.lessons.map((l) => l.title)} done={p.lessons.done} current={session.lessonIndex} onOpen={p.lessons.onOpen} />
              )}
              {p.extra ? (
                <Button variant="ghost" size="sm" onClick={p.extra.onSet} icon={<ArrowLeft className="size-4" strokeWidth={2} />} aria-label={p.extra.made ? 'Back to home' : 'Back to the set'}>
                  <span className="hidden sm:inline">{p.extra.made ? 'Home' : 'Back to the set'}</span>
                </Button>
              ) : (
                <Button variant="ghost" size="sm" onClick={p.onBack} icon={<ArrowLeft className="size-4" strokeWidth={2} />} aria-label="Back to home">
                  <span className="hidden sm:inline">Home</span>
                </Button>
              )}
            </>
          }
        />
        {p.extra ? (
          <div className="border-b border-line" />
        ) : (
          p.nextPart && !whole && (writing || session.step === 'check' || session.step === 'mastered') ? (
          <div data-tour="lesson-steps" className="write-bar flex items-center gap-3 border-b border-line px-4 py-2.5">
            <p className="shrink-0 text-sm text-ink-2">
              Part {p.nextPart.part} of {PARTS} <span className="font-semibold text-ink">· Write it</span>
            </p>
            <ol className="flex min-w-0 flex-1 gap-1.5" aria-label={`Part ${p.nextPart.part} of ${PARTS}`}>
              {Array.from({ length: PARTS }, (_, i) => i + 1).map((k) => (
                <li key={k} className={`h-1.5 flex-1 rounded-full ${k < p.nextPart!.part || (k === p.nextPart!.part && session.step !== 'doit') ? 'bg-accent' : k === p.nextPart!.part ? 'bg-accent/45' : 'bg-line-strong'}`} />
              ))}
            </ol>
            <button type="button" onClick={() => setWhole(true)} className="press shrink-0 rounded-lg px-2 py-1 text-sm text-ink-2 hover:bg-surface-2 hover:text-ink">
              All steps
            </button>
          </div>
          ) : (
          <div data-tour="lesson-steps" className="border-b border-line px-2 md:px-3">
            <StepTrack step={session.step} onJump={p.onJump} seen={session.seen} hasQuiz={!!p.quiz?.length} />
          </div>
          )
        )}
      </header>

      {session.step === 'quiz' && p.quiz?.length ? (
        <main className="flex-1 md:min-h-0 md:overflow-y-auto">
          <div className="mx-auto w-full max-w-2xl px-5 pt-8 pb-16 md:px-8 md:pt-12 xl:max-w-3xl xl:pt-16">
          <h1 className="text-lg font-semibold tracking-[-0.02em]">Quick check</h1>
          <p className="mt-1 mb-7 text-sm text-ink-3">{p.quiz.length} short questions.</p>
          <QuizRunner key={session.lessonIndex} help={p.quizHelp} saveKey={p.quizSaveKey} questions={p.quiz} onFinish={p.onQuizScore} doneLabel={p.quizDoneLabel ?? 'Next skill'} onDone={() => p.onStep('next')} />
          </div>
        </main>
      ) : defining ? (
        <>
          <h1 className="sr-only">{lesson.title}</h1>
          <SlideDeck
            eyebrow={`${concept.title.replace(' and objects', '')} · Lesson ${session.lessonIndex + 1} of ${concept.lessons.length}`}
            title={lesson.title}
            text={lesson.define}
            onDone={() => p.onStep('next')}
            onAsk={() => setAskOpen(true)}
            start={p.slideStart}
            onSlide={p.onSlide}
            art={lessonArt(concept.id, lesson.subskill)}
            scene={sceneFor(concept.id, lesson.subskill)}
            tutor={askOpen ? <Conversation openHere={p.startAsk} feedbackContext={p.feedbackContext} onFeedbackSent={p.onFeedbackSent} onStop={p.onStop} editableAt={p.editableAt} onRetry={p.onRetry} onEdit={p.onEdit} onQuoteSet={setQuote} onClear={p.onClearChat} turns={session.turns.filter((t) => !t.scripted)} thinking={session.busy === 'thinking'} onSend={p.onSend} draftKey={p.draftKey} placeholder="Ask anything…" autoFocus /> : null}
            onCloseAsk={() => setAskOpen(false)}
            terms={slideTerms}
          />
        </>
      ) : (
      <main
        ref={mainRef}
        // On a laptop the three panels are resizable (drag the dividers) and the code can sit on either side.
        // A size dragged on a bigger window is held to this window (the page can't scroll on a laptop, so a panel taller
        // than the window would push the code and the chat off the bottom with no way to reach them).
        style={{
          ['--lw' as string]: layout.lw ? `max(16rem, min(${layout.lw}px, 100vw - 22rem))` : undefined,
          // With no saved size the lesson panel takes its natural height, but never so much that a long problem pushes the
          // chat off the bottom (it scrolls inside instead).
          ['--sh' as string]: layout.sh ? `max(110px, min(${layout.sh}px, 100dvh - 19rem))` : 'fit-content(calc(100dvh - 19rem))',
          ['--ch' as string]: layout.ch ? `max(90px, min(${layout.ch}px, 100dvh - 21rem))` : undefined,
        }}
        className={`grid flex-1 grid-cols-[minmax(0,1fr)] md:min-h-0 md:grid-rows-[var(--sh,auto)_minmax(0,1fr)] [grid-template-areas:'stage'_'code'_'convo'] ${
          layout.swap
            ? "md:grid-cols-[minmax(0,1fr)_var(--lw,clamp(20rem,40vw,28rem))] md:[grid-template-areas:'code_stage'_'code_convo']"
            : "md:grid-cols-[var(--lw,clamp(20rem,40vw,28rem))_minmax(0,1fr)] md:[grid-template-areas:'stage_code'_'convo_code']"
        }`}
      >
        <div className={`border-b border-line [grid-area:stage] md:min-h-0 md:overflow-y-auto ${layout.swap ? 'md:border-l' : 'md:border-r'}`}>
          <LessonStage
            lesson={lesson}
            step={session.step}
            walkLine={session.walkLine}
            onStep={p.onStep}
            onHint={p.onHint}
            hintsUsed={session.step === 'talkthrough' ? (session.freeHints?.talk ?? 0) : (session.freeHints?.doit ?? 0)}
            skippedTalk={session.skippedTalk}
            lastClean={session.lastClean}
            passReason={session.passReason}
            onQuiz={p.quiz?.length && p.onJump ? () => p.onJump!('quiz') : undefined}
            nextPart={p.nextPart}
            more={p.more}
            onMore={p.onMore}
            starred={p.starred}
            onStar={p.onStar}
            extra={p.extra}
          />
        </div>

        <div ref={codeRef} className="relative flex min-h-0 min-w-0 flex-col border-b border-line bg-surface [grid-area:code] md:border-b-0">
          <Splitter
            axis="x"
            label="Resize the lesson and code panels"
            style={layout.swap ? { right: -5 } : { left: -5 }}
            onDrag={(x) => {
              const r = mainRef.current?.getBoundingClientRect();
              if (r) setLayout({ lw: Math.round(Math.max(260, Math.min(r.width - 340, layout.swap ? r.right - x : x - r.left))) });
            }}
            onNudge={(d) => {
              const r = mainRef.current?.getBoundingClientRect();
              const cur = layout.lw ?? (codeRef.current && r ? r.width - codeRef.current.getBoundingClientRect().width : 400);
              if (r) setLayout({ lw: Math.round(Math.max(260, Math.min(r.width - 340, cur + (layout.swap ? -d : d)))) });
            }}
            onReset={() => setLayout({ lw: undefined })}
          />
          <div className="@container border-b border-line">
          <div className="flex flex-wrap items-center gap-2 px-4 py-2">
            <p className="text-sm font-medium whitespace-nowrap text-ink-2">{ownCode ? 'Your code' : 'Example'}</p>
            <button
              type="button"
              onClick={() => setLayout({ swap: !layout.swap })}
              aria-label={layout.swap ? 'Move the code to the right side' : 'Move the code to the left side'}
              title={layout.swap ? 'Move the code to the right side' : 'Move the code to the left side'}
              className="press hidden size-7 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink md:grid"
            >
              <ArrowLeftRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
            <div className={`ml-auto flex min-w-0 items-center gap-1.5 sm:gap-2 ${defining ? 'invisible' : ''}`}>
              {canPlay && (
                <Button size="sm" variant="secondary" onClick={() => void startPlayer()} loading={tracing} icon={<Footprints className="size-4" strokeWidth={1.75} />}>
                  Play step by step
                </Button>
              )}
              {writing && p.onStartOver && code !== lesson.doit.starter && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (window.confirm('Start over? Your code here is replaced with the starter code.')) p.onStartOver!();
                  }}
                  icon={<RotateCcw className="size-4" strokeWidth={1.75} />}
                  aria-label="Start over with the starter code"
                  title="Start over with the starter code"
                >
                  <span className="hidden @3xl:inline">Start over</span>
                </Button>
              )}
              {p.onVisualize && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => p.onVisualize!(code, runFilesFor(lesson, session.step))}
                  icon={<Eye className="size-4" strokeWidth={1.75} />}
                  aria-label="Visualize this code"
                >
                  <span className="hidden @2xl:inline">Visualize</span>
                </Button>
              )}
              <Button
                data-tour="lesson-run"
                size="sm"
                variant={writing ? 'secondary' : 'primary'}
                className={writing ? 'run-button' : ''}
                onClick={p.onRun}
                loading={session.busy === 'running'}
                icon={<Play className="size-3.5" strokeWidth={2} fill="currentColor" />}
              >
                Run
              </Button>
              {writing && p.onExplainCheck && session.lastGrade && !session.lastGrade.passed && !session.gradeExplained && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={p.onExplainCheck}
                  disabled={session.busy !== 'idle'}
                  icon={<MessageCircleQuestion className="size-4" strokeWidth={1.75} />}
                  aria-label="Ask Pip about this"
                  title="Ask Pip about this (uses AI help)"
                >
                  <span className="hidden @xl:inline">Ask Pip about this</span>
                </Button>
              )}
              {p.onMore && p.more && p.more.on < p.more.of && (session.step === 'check' || session.step === 'mastered' || session.lastGrade?.passed) && (
                <Button size="sm" variant="secondary" className="max-md:hidden" onClick={() => p.onMore!(p.more!.on + 1)} icon={<Dumbbell className="size-4" strokeWidth={1.75} />}>
                  Try more?
                </Button>
              )}
              {p.extra && p.extra.on < p.extra.of && (session.step === 'check' || session.step === 'mastered' || session.lastGrade?.passed) && (
                <Button size="sm" className="max-md:hidden" variant={p.extra.nextLabel ? 'primary' : 'secondary'} onClick={() => p.extra!.onGo(p.extra!.on + 1)} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
                  {p.extra.nextLabel ?? 'Next problem'}
                </Button>
              )}
              {writing && (
                <Button data-tour="lesson-check" size="sm" variant="primary" onClick={p.onCheck} aria-label="Check my code" title="Check my code (Cmd or Ctrl + Enter)" icon={<ListChecks className="size-4" strokeWidth={2} />}>
                  {/* one label, so the button's icon gap doesn't also open up between the words */}
                  <span>
                    Check<span className="@max-md:hidden"> my code</span>
                  </span>
                </Button>
              )}
            </div>
          </div>
          </div>
          <div data-tour="lesson-editor" className="min-h-[13rem] flex-1 overflow-auto md:min-h-0">
            <CodeEditor
              value={code}
              onChange={writing ? p.onCodeChange : undefined}
              readOnly={!writing}
              highlightLines={player ? [playerLine] : highlightBase}
              focus={walking}
              label={ownCode ? 'Your code' : 'Example code'}
              onAsk={setQuote}
              onSubmit={writing ? p.onCheck : undefined}
            />
          </div>
          {showConsole && (
          <div ref={consoleRef} className="relative scroll-mt-4 border-t border-line bg-paper md:flex md:h-[var(--ch,17rem)] md:max-h-[calc(100%-11rem)] md:flex-col md:overflow-hidden animate-[stage-in_360ms_var(--ease-out)]">
            <Splitter
              axis="y"
              label="Resize the output panel"
              style={{ top: -5 }}
              onDrag={(_, y) => {
                const r = codeRef.current?.getBoundingClientRect();
                if (r) setLayout({ ch: Math.round(Math.max(90, Math.min(r.height - 150, r.bottom - y))) });
              }}
              onNudge={(d) => {
                const r = codeRef.current?.getBoundingClientRect();
                const cur = layout.ch ?? consoleRef.current?.getBoundingClientRect().height ?? 272;
                if (r) setLayout({ ch: Math.round(Math.max(90, Math.min(r.height - 150, cur - d))) });
              }}
              onReset={() => setLayout({ ch: undefined })}
            />
            {player ? (
              <StepPlayer steps={player} notes={lesson.walkthrough} onLine={onPlayerLine} onClose={() => setPlayer(null)} />
            ) : (
            <Console
              key={session.lastGrade ? 'graded' : 'run'}
              run={session.lastRun}
              grade={session.lastGrade}
              gradeOutdated={!!session.lastGrade && session.gradedCode !== undefined && session.gradedCode !== session.code}
              programInput={p.programInput}
              onProgramInputChange={p.onProgramInputChange}
              onAnswerInput={p.onAnswerInput}
              running={session.busy === 'running'}
              showInput={writing && (/\binput\s*\(/.test(code) || lesson.doit.tests.some((t) => t.stdin?.length))}
            />
            )}
          </div>
          )}
        </div>

        <div className={`relative flex min-h-[24rem] flex-col [grid-area:convo] md:min-h-0 md:border-line ${layout.swap ? 'md:border-l' : 'md:border-r'}`}>
          <Splitter
            axis="y"
            label="Resize the lesson and conversation panels"
            style={{ top: -5 }}
            onDrag={(_, y) => {
              const r = mainRef.current?.getBoundingClientRect();
              if (r) setLayout({ sh: Math.round(Math.max(110, Math.min(r.height - 170, y - r.top))) });
            }}
            onNudge={(d) => {
              const r = mainRef.current?.getBoundingClientRect();
              const cur = layout.sh ?? (r ? r.height * 0.4 : 300);
              if (r) setLayout({ sh: Math.round(Math.max(110, Math.min(r.height - 170, cur + d))) });
            }}
            onReset={() => setLayout({ sh: undefined })}
          />
          <Conversation openHere={p.startAsk} feedbackContext={p.feedbackContext} onFeedbackSent={p.onFeedbackSent} onStop={p.onStop} editableAt={p.editableAt} onRetry={p.onRetry} onEdit={p.onEdit} onQuoteSet={setQuote} onClear={p.onClearChat} turns={session.turns.filter((t) => !t.scripted)} thinking={session.busy === 'thinking'} onSend={p.onSend} quote={quote} onQuoteClear={() => setQuote(null)} draftKey={p.draftKey} about={p.extra ? 'this problem' : undefined} placeholder={session.step === 'talkthrough' ? 'Type your explanation…' : undefined} />
        </div>
      </main>
      )}
    </div>
  );
}
