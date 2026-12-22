// Practice questions for one topic, from Home: every Quick check question in that topic, shuffled, no lesson around them.
import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import type { Concept, DrillQuestion } from '../types';
import { QuizRunner, type QuizRunnerProps } from '../ui/QuizRunner';
import { Button } from '../ui/primitives';
import { TopBar } from '../ui/TopBar';

export function shuffled<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export function PracticeScreen({ concept, questions, onExit, saveKey, help, backLabel = 'Home', ahead, onFinish }: { onFinish?: QuizRunnerProps['onFinish']; /** some of this unit's lessons aren't done yet */ ahead?: boolean; concept: Concept; questions: DrillQuestion[]; onExit: () => void; saveKey?: string; help?: QuizRunnerProps['help']; backLabel?: string }) {
  const first = useMemo(() => shuffled(questions), [questions]);
  const name = concept.title.replace(' and objects', '');
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 bg-paper [transform:translateZ(0)] md:bg-paper/90 md:backdrop-blur-md">
        <TopBar
          crumbs={[name, 'Practice questions']}
          onHome={onExit}
          right={
            <Button variant="ghost" size="sm" onClick={onExit} icon={<ArrowLeft className="size-4" strokeWidth={2} />} aria-label={backLabel === 'Home' ? 'Back to home' : `Back to the ${backLabel.toLowerCase()}`}>
              <span className="hidden sm:inline">{backLabel}</span>
            </Button>
          }
        />
      </header>
      <main className="mx-auto max-w-2xl px-5 pt-8 pb-16 md:px-8 md:pt-12 xl:max-w-3xl xl:pt-16">
        <p className="text-sm text-ink-2">All {questions.length} questions from this unit, mixed up.{ahead ? ' You haven’t done every lesson here yet, so some of these will be new. Guess, then read why.' : ''}</p>
        <h1 className="mt-1 mb-8 font-voice text-2xl font-medium tracking-[-0.02em]">{name} practice</h1>
        <QuizRunner help={help} onFinish={onFinish} saveKey={saveKey} questions={first} doneLabel={backLabel === 'Home' ? 'Back to Home' : `Back to the ${backLabel.toLowerCase()}`} onDone={onExit} reshuffle={shuffled} practice />
      </main>
    </div>
  );
}
