// Sending feedback: what broke, an idea, or anything else. One form, used on the Feedback page and (in its
// small form) in the card that opens under a tutor message when a student says something is broken.
import { useEffect, useId, useRef, useState } from 'react';
import { PipSpot } from '../pip/PipSpot';
import { Check, ImagePlus, Send, X } from 'lucide-react';
import { Button } from './primitives';
import { sendFeedback, type FeedbackContext, type FeedbackKind } from '../loop/api';
import { pictureIn, shotFromFile } from './shots';
import type { Shot } from '../types';

const KINDS: { id: FeedbackKind; label: string; ask: string }[] = [
  { id: 'bug', label: 'Something broke 🫪', ask: 'What happened, and what did you expect to happen?' },
  { id: 'idea', label: 'An idea 💡', ask: 'What would make py-tutor better for you?' },
  { id: 'other', label: 'Something else 💬', ask: 'What’s on your mind?' },
];

export interface FeedbackFormProps {
  /** Where the form is: the Feedback page, a card the tutor opened, or a card under a failed reply. */
  source: 'page' | 'tutor' | 'error';
  /** Small: no kind picker heading, fewer rows. For the card in the conversation. */
  compact?: boolean;
  initialKind?: FeedbackKind;
  initialText?: string;
  /** What they were doing (lesson, step, code, last messages), read at the moment they press Send. */
  context?: () => FeedbackContext;
  onSent?: () => void;
  onCancel?: () => void;
}

export function FeedbackForm({ source, compact, initialKind = 'bug', initialText = '', context, onSent, onCancel }: FeedbackFormProps) {
  const id = useId();
  const [kind, setKind] = useState<FeedbackKind>(initialKind);
  const [text, setText] = useState(initialText);
  const [shot, setShot] = useState<Shot | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'sent'>('idle');
  const [error, setError] = useState('');
  const picker = useRef<HTMLInputElement>(null);

  const attach = async (f: File | null) => {
    if (!f) return;
    try {
      setShot(await shotFromFile(f));
      setError('');
    } catch {
      setError('That picture couldn’t be read. Try a PNG or JPEG.');
    }
  };

  const send = async () => {
    if (text.trim().length < 3) {
      setError('Write a few words about it first.');
      return;
    }
    setState('busy');
    setError('');
    try {
      const ctx = context?.() ?? {};
      await sendFeedback({
        kind,
        text: text.trim(),
        source,
        where: ctx.where,
        details: ctx.details, // always: his code and the last few messages are what show us what happened
        image: shot ? { mediaType: shot.mediaType, data: shot.data } : undefined,
      });
      setState('sent');
      onSent?.();
    } catch (e) {
      setState('idle');
      setError((e as Error).message || 'That didn’t send. Check your connection and try again.');
    }
  };

  if (state === 'sent') return <FeedbackSent compact={compact} />;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
      onPaste={(e) => {
        const f = pictureIn(e.clipboardData);
        if (f) {
          e.preventDefault();
          void attach(f);
        }
      }}
      onDragOver={(e) => {
        if (Array.from(e.dataTransfer.types).includes('Files')) e.preventDefault();
      }}
      onDrop={(e) => {
        const f = pictureIn(e.dataTransfer);
        if (!f) return;
        e.preventDefault();
        void attach(f);
      }}
    >
      <fieldset>
        <legend className={compact ? 'sr-only' : 'mb-2 text-sm font-medium text-ink-2'}>What is it about?</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => {
            const on = kind === k.id;
            return (
              <label
                key={k.id}
                className={`press flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${on ? 'border-accent bg-surface-2 text-ink' : 'border-line-strong text-ink-2 hover:border-ink-3 hover:text-ink'}`}
              >
                <input type="radio" name={`${id}-kind`} value={k.id} checked={on} onChange={() => setKind(k.id)} className="sr-only" />
                {k.label}
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${id}-text`} className="text-sm font-medium text-ink-2">
          {KINDS.find((k) => k.id === kind)!.ask}
        </label>
        <textarea
          id={`${id}-text`}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          rows={compact ? 3 : 6}
          maxLength={4000}
          placeholder={kind === 'bug' ? 'I pressed Run and… (you can paste a screenshot here too)' : 'You can paste a screenshot here too'}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          className="w-full resize-y rounded-lg border border-line-strong bg-surface p-3 text-[0.9375rem] leading-relaxed placeholder:text-ink-3 focus-visible:border-accent focus-visible:outline-none"
        />
      </div>

      {shot ? (
        <div className="relative self-start">
          <img src={shot.thumb} alt="Screenshot to send with your feedback" className="max-h-32 rounded-lg border border-line-strong" />
          <button type="button" onClick={() => setShot(null)} aria-label="Remove the screenshot" className="press absolute -top-2 -right-2 grid size-6 place-items-center rounded-full border border-line-strong bg-surface-2 text-ink-2 hover:text-ink">
            <X className="size-3.5" strokeWidth={2} />
          </button>
        </div>
      ) : (
        <div>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              void attach(e.target.files?.[0] ?? null);
              e.target.value = '';
            }}
          />
          <Button type="button" size="sm" variant="ghost" onClick={() => picker.current?.click()} icon={<ImagePlus className="size-4" strokeWidth={1.75} />}>
            Add a screenshot
          </Button>
        </div>
      )}


      {error && (
        <p id={`${id}-err`} role="alert" className="text-sm text-err">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="primary" loading={state === 'busy'} icon={<Send className="size-4" strokeWidth={1.75} />}>
          Send to us
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Not now
          </Button>
        )}
      </div>
      {context && <p className="-mt-2 text-xs text-ink-3">Your code and your last few messages with Pip come along, so we can see what happened.</p>}
    </form>
  );
}

export function FeedbackSent({ compact }: { compact?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  // the form was longer than this, so on a phone it can end up above the screen
  // (in braces: newer Chrome hands back a promise from this, and React would call it as the clean-up)
  useEffect(() => {
    box.current?.scrollIntoView({ block: 'nearest' });
  }, []);
  return (
    <div ref={box} role="status" className={`flex ${compact ? 'items-start gap-3' : 'flex-col items-center gap-2 rounded-xl bg-nail-bg p-4 text-center sm:flex-row sm:gap-4 sm:text-left'}`}>
      {compact ? (
        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-ok text-[#111]" aria-hidden="true">
          <Check className="size-4" strokeWidth={2.5} />
        </span>
      ) : (
        <PipSpot id="sent" size={128} className="shrink-0" />
      )}
      <div className="text-[0.9375rem]">
        <p ref={(el) => { if (!compact) el?.focus({ preventScroll: true }); }} tabIndex={-1} className="font-medium outline-none">Sent. Thank you.</p>
        <p className="mt-0.5 text-ink-2">We’re working on it as soon as possible.</p>
      </div>
    </div>
  );
}

/** The card under a tutor message: "Send this to us". Opens the small form in place. */
export function FeedbackCard({ state, source, initialText, context, onSent }: { state: 'tutor' | 'error' | 'sent'; source: 'tutor' | 'error'; initialText?: string; context?: () => FeedbackContext; onSent?: () => void }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <section aria-label="Send feedback" className="mt-3 rounded-xl border border-line-strong bg-surface p-4">
      {state === 'sent' ? (
        <FeedbackSent compact />
      ) : (
        <>
          <p className="mb-3 flex items-center gap-2 text-sm font-medium">
            {source === 'error' ? 'Report this to us 🫪' : 'Send this to us 🫪'}
          </p>
          <FeedbackForm source={source} compact initialKind="bug" initialText={initialText} context={context} onSent={onSent} onCancel={() => setHidden(true)} />
        </>
      )}
    </section>
  );
}
