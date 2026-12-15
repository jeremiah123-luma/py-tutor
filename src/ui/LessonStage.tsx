import { ArrowLeft, ArrowRight, Check, Lightbulb, MessageCircle, Dumbbell, Star } from 'lucide-react';
import { isBlankLine } from '../loop/engine';
import type { Lesson, LoopStep } from '../types';
import { Button } from './primitives';
import { FilePreview, sampleFiles } from './FilePreview';
import { SourceTag } from './SourceTag';
import { FinalPrompt } from './FinalPrompt';

export interface LessonStageProps {
  lesson: Lesson;
  step: LoopStep;
  walkLine: number;
  onStep: (dir: 'next' | 'back') => void;
  onHint?: () => void;
  /** Written hints already used on this step; label shows 'Hint 2 of 3', then 'Ask the tutor for help'. */
  hintsUsed?: number;
  /** He skipped Talk it through this round. */
  skippedTalk?: boolean;
  /** The pass that brought him here was clean (first check, no hints). */
  lastClean?: boolean;
  passReason?: 'sameCode' | 'notClean' | 'skippedTalk' | 'notTalked' | 'talkHinted' | 'streakReset';
  /** Open this lesson's Quick check (only when it has questions). */
  onQuiz?: () => void;
  /** Extra Try it problems: which one is on screen (0 = the lesson's own) and how many this lesson has. */
  more?: { on: number; of: number };
  onMore?: (n: number) => void;
  /** This Try it problem is starred to redo from scratch later; onStar flips it. */
  starred?: boolean;
  onStar?: () => void;
  /** A Final practice problem on this screen, in place of the lesson's Try it: its set, its place in the set, and
   * the ways to the next problem and back to the set. */
  final?: FinalOnStage;
}

export interface FinalOnStage {
  set: string;
  title: string;
  on: number;
  of: number;
  /** What the button to the next problem says when that problem is the second part of this question: "On to Part B". */
  nextLabel?: string;
  /** Her own question, word for word. */
  official?: boolean;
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
  return <p className="max-w-[46ch] font-voice text-lg leading-[1.4] tracking-[-0.01em] text-ink">{children}</p>;
}

function Meta({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-ink-2">{children}</p>;
}

export function LessonStage({ lesson, step, walkLine, onStep, onHint, hintsUsed = 0, skippedTalk, lastClean, passReason, onQuiz, more, onMore, starred, onStar, final }: LessonStageProps) {
  const hintList = step === 'talkthrough' ? lesson.talkthrough.hints : lesson.doit.hints;
  const hintLabel = hintsUsed < hintList.length ? `Hint ${hintsUsed + 1} of ${hintList.length}` : 'Ask the tutor for help';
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
  // On an extra problem: which one, and the way back to the lesson's own.
  const extraTag = more && more.on > 0 && (
    <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-2">
      <span className="rounded-full border border-line-strong px-2 py-0.5 text-xs font-medium tracking-wide text-accent uppercase">
        Extra practice {more.on} of {more.of}
      </span>
      {onMore && (
        <button type="button" onClick={() => onMore(0)} className="press underline decoration-line-strong underline-offset-4 hover:text-ink">
          Back to the lesson’s Try it
        </button>
      )}
    </p>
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
  // On a Final practice problem: which set and which problem, and the way back to the set.
  const finalTag = final && (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-sm text-ink-2">
      <span className="rounded-full border border-line-strong px-2 py-0.5 text-xs font-medium tracking-wide text-accent uppercase">
        {final.official ? 'Official practice exam' : 'Final practice'} · {final.on} of {final.of}
      </span>
      <button type="button" onClick={final.onSet} className="press inline-flex items-center gap-1 underline decoration-line-strong underline-offset-4 hover:text-ink">
        <ArrowLeft className="size-3.5" strokeWidth={2} aria-hidden="true" />
        Back to {final.set}
      </button>
      {final.parts && (
        <span role="group" aria-label="Parts of this question" className="inline-flex rounded-full border border-line-strong p-0.5 text-xs font-medium">
          {final.parts.map((pt) => (
            <button
              key={pt.on}
              type="button"
              aria-current={pt.on === final.on ? 'page' : undefined}
              disabled={pt.on === final.on}
              onClick={() => final.onGo(pt.on)}
              className={`press rounded-full px-2.5 py-0.5 ${pt.on === final.on ? 'bg-accent text-[#111]' : 'text-ink-2 hover:text-ink'}`}
            >
              {pt.label}
            </button>
          ))}
        </span>
      )}
    </p>
  );
  const finalAfterPass = final && (
    <>
      {final.on < final.of ? (
        <Button variant="primary" onClick={() => final.onGo(final.on + 1)} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
          {final.nextLabel ?? 'Next problem'}
        </Button>
      ) : (
        <Button variant="primary" onClick={final.onSet} iconEnd={<ArrowRight className="size-4" strokeWidth={2} />}>
          Back to the set
        </Button>
      )}
      {final.on < final.of && (
        <Button variant="ghost" size="sm" onClick={final.onSet}>
          Back to the set
        </Button>
      )}
    </>
  );
  // After a pass: the Quick check is next, with a way straight on to the next skill.
  const afterPass = final ? finalAfterPass : onQuiz ? (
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
          <SourceTag id={lesson.talkthrough.id} />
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
          {finalTag}
          <Meta>
            <span className="inline-flex items-center gap-1.5 text-ok">
              {final && <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />}
              All tests pass.
            </span>
          </Meta>
          <Voice>
            {final
              ? passReason === 'sameCode'
                ? 'Still passing. To really test yourself, tap Start over and write it again from a blank editor.'
                : lastClean
                  ? `Clean pass, first check and no hints. ${final.title} is ticked on the set’s list.${final.nextLabel ? ' Part B uses what you just wrote.' : ''}`
                  : `That works, and ${final.title} is ticked on the set’s list. On the final there are no hints and one try, so star it and write it again from scratch later.`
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
          {final ? finalTag : extraTag}
          {final ? (
            <>
              <Meta>{final.official ? 'Her question, word for word. Press Check when you think it works.' : 'Written like her final asks. Press Check when you think it works.'}</Meta>
              <FinalPrompt text={lesson.doit.prompt} layout={final.layout} />
              {final.note && <Meta>{final.note}</Meta>}
            </>
          ) : (
            <>
              <Meta>{more?.on ? 'Same idea, new problem. Press Check when you think it works.' : 'Now write it. Press Check when you think it works.'}</Meta>
              <Voice>{lesson.doit.prompt}</Voice>
            </>
          )}
          {!final?.note && lesson.doit.prompt.includes('input()') && !/input\(\) with no prompt/.test(lesson.doit.prompt) && <Meta>Use input() with no prompt text inside the brackets, just like zyBooks, or the tests won’t match.</Meta>}
          {starBtn}
          <SourceTag id={lesson.doit.id} />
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
          <Voice>You’ve got this one. That’s two clean passes in a row.</Voice>
          <Meta>It’s in your mastered list. The practice exam will keep checking it.</Meta>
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
        {['example', 'walkthrough', 'doit', 'check'].includes(step) && (
          <FilePreview
            files={step === 'example' || step === 'walkthrough' ? (lesson.exampleFiles ?? sampleFiles(lesson.doit.tests)) : sampleFiles(lesson.doit.tests)}
            caption={step === 'doit' || step === 'check' ? 'Sample file (the tests use other files like it):' : 'The file this code reads:'}
          />
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </section>
  );
}
