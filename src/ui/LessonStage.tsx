import { ArrowLeft, ArrowRight, Check, Lightbulb, MessageCircle, Dumbbell, Star } from 'lucide-react';
import { PipSpot } from '../pip/PipSpot';
import { isBlankLine } from '../loop/engine';
import type { Lesson, LoopStep } from '../types';
import { Button } from './primitives';
import { FilePreview, sampleFiles } from './FilePreview';
import { PracticePrompt } from './PracticePrompt';
import { PARTS } from '../loop/bites';

export interface LessonStageProps {
  lesson: Lesson;
  step: LoopStep;
  walkLine: number;
  onStep: (dir: 'next' | 'back') => void;
  onHint?: () => void;
  /** Written hints already used on this step; label shows 'Hint 2 of 3', then 'Ask Pip for help'. */
  hintsUsed?: number;
  /** He skipped Talk it through this round. */
  skippedTalk?: boolean;
  /** The pass that brought him here was clean (first check, no hints). */
  lastClean?: boolean;
  passReason?: 'sameCode' | 'notClean' | 'skippedTalk' | 'notTalked' | 'talkHinted' | 'streakReset';
  /** Open this lesson's Quick check (only when it has questions). */
  onQuiz?: () => void;
  /** Short lessons: Try it was this lesson's part `part`, and the next part is one tap away. */
  nextPart?: { label: string; part: number; go: () => void };
  /** Extra Try it problems: which one is on screen (0 = the lesson's own) and how many this lesson has. */
  more?: { on: number; of: number; ownPassed?: boolean };
  onMore?: (n: number) => void;
  /** This Try it problem is starred to redo from scratch later; onStar flips it. */
  starred?: boolean;
  onStar?: () => void;
  /** A Extra practice problem on this screen, in place of the lesson's Try it: its set, its place in the set, and
   * the ways to the next problem and back to the set. */
  extra?: ExtraOnStage;
}

export interface ExtraOnStage {
  set: string;
  title: string;
  on: number;
  of: number;
  /** What the button to the next problem says when that problem is the second part of this question: "On to Part B". */
  nextLabel?: string;
  /** Written just now by "Test me on ___": there is no set, and the way out is Home. */
  made?: boolean;
  layout?: 'indent';
  note?: string;
  /** Open problem n of the set (1 = the first). */
  onGo: (n: number) => void;
  onSet: () => void;
  /** A question in two parts: both parts, so either one can open the other. on: its place in the set. */
  parts?: { label: string; on: number }[];
}

const PASS_REASON = {
  sameCode: 'This is the answer that already passed, so it doesn’t count a second time. To master this, tap Start over and write it once more from scratch.',
  notClean: 'That works. It took a hint or more than one check, so it needs a clean round (first check, no hints) to count as mastered.',
  skippedTalk: 'Clean pass. You skipped Talk it through, so explain it there (or write it clean once more) and it’s mastered.',
  notTalked: 'Clean pass. One more clean pass masters it: explain it in Talk it through, or write it clean again.',
  talkHinted: 'Clean pass. Talk it through needed a hint or a second try, so one more clean pass masters it.',
  streakReset: 'Clean pass. An earlier miss reset your streak, so one more clean pass masters it.',
} as const;

function Voice({ children }: { children: React.ReactNode }) {
  return <p className="max-w-[46ch] font-voice text-lg leading-[1.4] whitespace-pre-line tracking-[-0.01em] text-ink">{children}</p>;
}

/** A short line at the top of the Write it part. Pip jumps in when it works. */
function PipSays({ cheer, children }: { cheer?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      {cheer && <PipSpot id="works" size={104} className="shrink-0" />}
      <p className="text-lg leading-snug font-medium tracking-[-0.02em]">{children}</p>
    </div>
  );
}

function Meta({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-ink-2">{children}</p>;
}

export function LessonStage({ lesson, step, walkLine, onStep, onHint, hintsUsed = 0, skippedTalk, lastClean, passReason, onQuiz, nextPart, more, onMore, starred, onStar, extra }: LessonStageProps) {
  const hintList = step === 'talkthrough' ? lesson.talkthrough.hints : lesson.doit.hints;
  const hintLabel = hintsUsed < hintList.length ? `Hint ${hintsUsed + 1} of ${hintList.length}` : 'Ask Pip for help';
  const total = lesson.walkthrough.length;
  const note = lesson.walkthrough.find((n) => n.line === walkLine);
  // blank lines are skipped, so the first and last stops are the first and last lines with code on them
  const stops = lesson.walkthrough.map((n) => n.line).filter((l) => !isBlankLine(lesson, l));
  const firstWalk = stops[0] ?? 1;
  const lastWalk = stops.at(-1) ?? lesson.walkthrough.length;

  let body: React.ReactNode;
  let actions: React.ReactNode = (
    <Button variant="primary" onClick={() => onStep('next')} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
      Continue
    </Button>
  );

  // After a pass: another problem like this one, while the lesson has more of them.
  const tryMore = onMore && more && more.on < more.of && (
    <Button variant="secondary" onClick={() => onMore(more.on + 1)} icon={<Dumbbell className="size-4" strokeWidth={1.75} />}>
      {more.on ? 'Try another' : 'Try more?'}
    </Button>
  );
  // Move between the lesson's own Try it and its extra problems: on any extra, and on the original once it has passed.
  const passedNow = step === 'check' || step === 'mastered';
  const extraTag = onMore && more && more.of > 0 && (more.on > 0 || passedNow || more.ownPassed) && (
    <div role="group" aria-label="Problems in this lesson" className="inline-flex w-fit flex-wrap rounded-full border border-line-strong p-0.5 text-xs font-medium">
      {Array.from({ length: more.of + 1 }, (_, n) => (
        <button
          key={n}
          type="button"
          aria-current={n === more.on ? 'page' : undefined}
          disabled={n === more.on}
          onClick={() => onMore(n)}
          className={`press rounded-full px-3 py-1 ${n === more.on ? 'bg-accent text-[#111]' : 'text-ink-2 hover:text-ink'}`}
        >
          {n === 0 ? 'Original' : `Extra ${n}`}
        </button>
      ))}
    </div>
  );
  // Star this problem to come back and write it again from scratch (the list is on Home).
  const starBtn = onStar && (
    <button
      type="button"
      onClick={onStar}
      aria-pressed={!!starred}
      title={starred ? 'Starred: it’s on Home under Redo later. Tap to take the star off.' : 'Star it to redo from scratch later (it goes on Home)'}
      className={`press inline-flex w-fit items-center gap-1.5 rounded-full border px-3 py-1 text-sm ${starred ? 'border-[#facc15]/50 text-[#facc15]' : 'border-line-strong text-ink-2 hover:border-[#facc15]/60 hover:text-ink'}`}
    >
      <Star className="size-4" strokeWidth={1.75} fill={starred ? 'currentColor' : 'none'} aria-hidden="true" />
      {starred ? 'Starred to redo' : 'Star to redo later'}
    </button>
  );
  // On a Extra practice problem: which set and which problem, and the way back to the set.
  const extraSetTag = extra && (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-ink-2">
      <span className="rounded-full border border-line-strong px-2 py-0.5 text-xs font-medium tracking-wide text-accent uppercase">
        {extra.made ? 'Test me' : `Extra practice · ${extra.on} of ${extra.of}`}
      </span>
      <button type="button" onClick={extra.onSet} className="press inline-flex items-center gap-1 underline decoration-line-strong underline-offset-4 hover:text-ink">
        <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
        {extra.made ? 'Home' : `Back to ${extra.set}`}
      </button>
      {extra.parts && (
        <span role="group" aria-label="Parts of this question" className="inline-flex rounded-full border border-line-strong p-0.5 text-xs font-medium">
          {extra.parts.map((pt) => (
            <button
              key={pt.on}
              type="button"
              aria-current={pt.on === extra.on ? 'page' : undefined}
              disabled={pt.on === extra.on}
              onClick={() => extra.onGo(pt.on)}
              className={`press rounded-full px-2.5 py-0.5 ${pt.on === extra.on ? 'bg-accent text-[#111]' : 'text-ink-2 hover:text-ink'}`}
            >
              {pt.label}
            </button>
          ))}
        </span>
      )}
    </p>
  );
  const extraAfterPass = extra && (
    <>
      {extra.on < extra.of ? (
        <Button variant="primary" onClick={() => extra.onGo(extra.on + 1)} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
          {extra.nextLabel ?? 'Next problem'}
        </Button>
      ) : (
        <Button variant="primary" onClick={extra.onSet} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
          {extra.made ? 'Back to Home for another' : 'Back to the set'}
        </Button>
      )}
      {extra.on < extra.of && (
        <Button variant="ghost" size="sm" onClick={extra.onSet}>
          Back to the set
        </Button>
      )}
    </>
  );
  // After a pass: the Quick check is next, with a way straight on to the next skill.
  const afterPass = extra ? extraAfterPass : nextPart ? (
    <>
      <Button data-tour="lesson-quiz" variant="primary" onClick={nextPart.go} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
        {nextPart.label}
      </Button>
      {tryMore}
    </>
  ) : onQuiz ? (
    <>
      <Button data-tour="lesson-quiz" variant="primary" onClick={onQuiz} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
        Quick check
      </Button>
      {tryMore}
      <Button variant="ghost" size="sm" onClick={() => onStep('next')}>
        Skip to next skill
      </Button>
    </>
  ) : (
    <>
      <Button variant="primary" onClick={() => onStep('next')} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
        Next skill
      </Button>
      {tryMore}
    </>
  );

  switch (step) {
    case 'define':
      body = (
        <>
          <Voice>{lesson.define}</Voice>
        </>
      );
      actions = (
        <Button variant="primary" onClick={() => onStep('next')} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
          Show me an example
        </Button>
      );
      break;
    case 'example':
      body = (
        <>
          <Voice>Here’s a short example. Read it once top to bottom, then we’ll go through it line by line.</Voice>
          <Meta>The code is <span className="md:hidden">below</span><span className="max-md:hidden">in the other panel</span>. Press Play step by step to watch it run one line at a time, or Run to see what it prints.</Meta>
        </>
      );
      actions = (
        <Button variant="primary" onClick={() => onStep('next')} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
          Go line by line
        </Button>
      );
      break;
    case 'walkthrough':
      body = (
        <>
          <Meta>
            <span className="tnum">
              Line {walkLine} of {total}
            </span>
          </Meta>
          <Voice>{note?.text ?? ''}</Voice>
        </>
      );
      actions = (
        <>
          <Button variant="ghost" onClick={() => onStep('back')} disabled={!firstWalk || walkLine <= firstWalk} icon={<ArrowLeft className="size-4" strokeWidth={2} />}>
            Back
          </Button>
          <Button variant="primary" onClick={() => onStep('next')} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
            {walkLine >= lastWalk ? 'I’ve got it' : 'Next line'}
          </Button>
        </>
      );
      break;
    case 'feedback':
      body = (
        <>
          <Meta>{skippedTalk ? 'Talk it through skipped.' : 'You explained it. Now the real thing.'}</Meta>
          <Voice>Next you’ll write the code yourself, and the tests will check it.</Voice>
        </>
      );
      actions = (
        <Button variant="primary" onClick={() => onStep('next')} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
          Write the code
        </Button>
      );
      break;
    case 'talkthrough':
      body = (
        <>
          <Meta>Your turn to explain. No code needed yet.</Meta>
          <Voice>{lesson.talkthrough.prompt}</Voice>
        </>
      );
      actions = (
        <>
          {onHint && (
            <Button data-tour="lesson-hint" variant="ghost" onClick={onHint} icon={<Lightbulb className="size-4" strokeWidth={1.75} />}>
              {hintLabel}
            </Button>
          )}
          <Button variant="ghost" onClick={() => document.getElementById('composer')?.focus()} icon={<MessageCircle className="size-4" strokeWidth={1.75} />}>
            Type your answer
          </Button>
          {/* straight to Try it: past the talk step and its feedback in one tap */}
          <Button variant="ghost" size="sm" className="ml-auto" onClick={() => { onStep('next'); onStep('next'); }}>
            Skip to writing code
          </Button>
        </>
      );
      break;
    case 'check':
      body = (
        <>
          {extra ? extraSetTag : extraTag}
          {nextPart && <PipSays cheer>It works!</PipSays>}
          <Meta>
            <span className="inline-flex items-center gap-1.5 text-ok">
              {(extra || nextPart) && <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />}
              All tests pass.{nextPart ? ` Part ${nextPart.part} of ${PARTS} done.` : ''}
            </span>
          </Meta>
          <Voice>
            {extra
              ? extra.made && passReason !== 'sameCode'
                ? 'That works. Ask for another on Home and it gets a step harder.'
                : passReason === 'sameCode'
                ? 'Still passing. To really test yourself, tap Start over and write it again from a blank editor.'
                : lastClean
                  ? `Clean pass, first check and no hints. ${extra.title} is ticked on the set’s list.${extra.nextLabel ? ' Part B uses what you just wrote.' : ''}`
                  : `That works, and ${extra.title} is ticked on the set’s list. Star it and write it again from scratch later to make it stick.`
              : nextPart
                ? lastClean
                  ? 'You wrote that yourself, first check, no hints.'
                  : 'You wrote that yourself, and it works.'
                : PASS_REASON[passReason ?? (lastClean ? 'notTalked' : 'notClean')]}
          </Voice>
          {starBtn}
        </>
      );
      actions = afterPass;
      break;
    case 'doit':
      body = (
        <>
          {extra ? extraSetTag : extraTag}
          {extra ? (
            <>
              <Meta>Press Check when you think it works.</Meta>
              <PracticePrompt text={lesson.doit.prompt} layout={extra.layout} />
              {extra.note && <Meta>{extra.note}</Meta>}
            </>
          ) : (
            <>
              {nextPart ? (
                <PipSays>Your turn! Press Check when you think it works.</PipSays>
              ) : (
                <Meta>{more?.on ? 'Same idea, new problem. Press Check when you think it works.' : 'Now write it. Press Check when you think it works.'}</Meta>
              )}
              <Voice>{lesson.doit.prompt}</Voice>
            </>
          )}
          {!extra?.note && lesson.doit.prompt.includes('input()') && !/input\(\) with no prompt/.test(lesson.doit.prompt) && <Meta>Use input() with no prompt text inside the brackets, or the tests won’t match.</Meta>}
          {starBtn}
        </>
      );
      actions = onHint ? (
        <Button data-tour="lesson-hint" variant="ghost" onClick={onHint} icon={<Lightbulb className="size-4" strokeWidth={1.75} />}>
          {hintLabel}
        </Button>
      ) : null;
      break;
    case 'mastered':
      body = (
        <>
          {extra ? extraSetTag : extraTag}
          <Voice>You’ve got this one.</Voice>
          <Meta>It’s in your mastered list. The practice test will keep checking it.</Meta>
          {starBtn}
        </>
      );
      actions = afterPass;
      break;
  }

  return (
    <section data-tour="lesson-stage" aria-label="Lesson" className="flex flex-col gap-4 px-5 pt-5 pb-5">
      <div key={`${step}-${walkLine}`} className="flex flex-col gap-3 animate-[stage-in_420ms_var(--ease-out)]">
        {body}
        {['example', 'walkthrough', 'doit', 'check', 'mastered'].includes(step) && (
          <FilePreview
            files={step === 'example' || step === 'walkthrough' ? (lesson.exampleFiles ?? sampleFiles(lesson.doit.tests)) : sampleFiles(lesson.doit.tests)}
            caption={step === 'doit' || step === 'check' || step === 'mastered' ? 'Sample file (the tests use other files like it):' : 'The file this code reads:'}
          />
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </section>
  );
}
