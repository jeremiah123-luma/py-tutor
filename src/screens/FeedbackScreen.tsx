// Feedback page (profile menu → Send feedback): tell Jeremy what broke or what would make py-tutor better, and see
// what became of what you sent before.
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { TopBar } from '../ui/TopBar';
import { uiArt } from '../curriculum/art';
import { Button } from '../ui/primitives';
import { FeedbackForm } from '../ui/Feedback';
import { myFeedback, type FeedbackContext, type FeedbackStatus, type MyFeedback } from '../loop/api';

const KIND = { bug: 'Something broke', idea: 'An idea', other: 'Something else' } as const;
const STATUS: Record<FeedbackStatus, { label: string; tone: string }> = {
  new: { label: 'Sent', tone: 'text-ink-2' },
  seen: { label: 'Jeremy read it', tone: 'text-accent' },
  done: { label: 'Taken care of', tone: 'text-ok' },
};
const when = (at: number) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export function FeedbackScreen({ onBack, context, backLabel = 'Home' }: { onBack: () => void; context?: () => FeedbackContext; backLabel?: string }) {
  const [mine, setMine] = useState<MyFeedback[] | null>(null);
  const [round, setRound] = useState(0); // a fresh form after each one sent
  const [justSent, setJustSent] = useState(false);
  const load = useCallback(() => {
    myFeedback()
      .then(setMine)
      .catch(() => setMine([]));
  }, []);
  useEffect(load, [load]);

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar crumbs={['Feedback']} onHome={onBack} />
      <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-8 pb-[max(2rem,env(safe-area-inset-bottom))]">
        <Button variant="ghost" size="sm" onClick={onBack} icon={<ArrowLeft className="size-4" strokeWidth={1.75} />} className="self-start">
          {backLabel}
        </Button>
        <header className="relative sm:pr-28">
          <img src={uiArt('bubble')!} alt="" aria-hidden="true" draggable={false} className="feedback-art" />
          <h1 className="font-voice text-3xl leading-tight md:text-4xl">Tell Jeremy</h1>
          <p className="mt-2 max-w-[52ch] text-[0.9375rem] text-ink-2">
            Something broke, a test marked you wrong, or you have an idea? This goes straight to Jeremy, who built py-tutor. He reads every one.
          </p>
        </header>

        <section aria-label="Send feedback" className="rounded-2xl border border-line bg-surface p-5 md:p-6">
          <FeedbackForm
            key={round}
            source="page"
            context={context}
            onSent={() => {
              setJustSent(true);
              load();
            }}
          />
          {justSent && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-4"
              onClick={() => {
                setJustSent(false);
                setRound((n) => n + 1);
              }}
            >
              Send another
            </Button>
          )}
        </section>

        {mine && mine.length > 0 && (
          <section aria-labelledby="fb-mine">
            <h2 id="fb-mine" className="mb-3 text-sm font-medium text-ink-2">
              What you’ve sent
            </h2>
            <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line">
              {mine.map((m) => (
                <li key={m.id} className="flex flex-col gap-1 px-4 py-3.5">
                  <p className="flex flex-wrap items-center gap-x-2 text-sm">
                    <span className="text-ink-3">
                      {KIND[m.kind]} · {when(m.at)}
                    </span>
                    <span className={`ml-auto font-medium ${STATUS[m.status].tone}`}>{STATUS[m.status].label}</span>
                  </p>
                  <p className="text-[0.9375rem] break-words">{m.text}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="text-sm text-ink-3">
          Out of AI help for today? That has its own button: when you hit your cap, tap Ask for more. Questions about the Python itself go to the tutor inside a lesson.
        </p>
      </main>
    </div>
  );
}
