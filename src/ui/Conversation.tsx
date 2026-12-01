import { sfx } from './sfx';
import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, CornerDownRight, ImagePlus, MonitorUp, X } from 'lucide-react';
import { toast } from 'sonner';
import type { CodeQuote, Shot, TutorTurn } from '../types';
import { FeedbackCard } from './Feedback';
import type { FeedbackContext } from '../loop/api';
import { canCaptureScreen, captureScreen, pictureIn, shotFromFile } from './shots';
import { Spinner } from './primitives';

export function FeedbackBlock({ nailed = [], fix = [] }: { nailed?: string[]; fix?: string[] }) {
  if (!nailed.length && !fix.length) return null;
  return (
    <div className="mt-3 flex flex-col gap-2">
      {nailed.length > 0 && (
        <div className="rounded-xl bg-nail-bg px-3.5 py-3 animate-[pop-in_420ms_var(--ease-out)_both]">
          <p className="mb-1.5 text-sm font-medium text-ok">What you nailed</p>
          <ul className="flex flex-col gap-1">
            {nailed.map((n) => (
              <li key={n} className="flex gap-2 text-[0.9375rem] text-ink">
                <Check className="mt-1 size-4 shrink-0 text-ok" strokeWidth={2} aria-hidden="true" />
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}
      {fix.length > 0 && (
        <div className="rounded-xl bg-fix-bg animate-[pop-in_420ms_var(--ease-out)_120ms_both] px-3.5 py-3">
          <p className="mb-1.5 text-sm font-medium text-fix">What to fix</p>
          <ul className="flex flex-col gap-1">
            {fix.map((f) => (
              <li key={f} className="flex gap-2 text-[0.9375rem] text-ink">
                <CornerDownRight className="mt-1 size-4 shrink-0 text-fix" strokeWidth={2} aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export interface ConversationProps {
  turns: TutorTurn[];
  thinking?: boolean;
  onSend: (text: string, extra?: { quote?: CodeQuote; shot?: Shot }) => void;
  placeholder?: string;
  /** Code he selected in the editor to ask about; it rides along with the next message. */
  quote?: CodeQuote | null;
  onQuoteClear?: () => void;
  /** Where a half-typed message is kept on this device, so closing the page doesn't lose it. */
  draftKey?: string;
  /** What he was doing, for a feedback card under a message (lesson, step, code, last messages). */
  feedbackContext?: () => FeedbackContext;
  /** A feedback card was sent (the message's time stamp). */
  onFeedbackSent?: (at: number) => void;
}

const lineLabel = (q: CodeQuote) => (q.fromLine === q.toLine ? `Line ${q.fromLine}` : `Lines ${q.fromLine}–${q.toLine}`);

/** The code a question is about, shown above the question. */
function QuoteBlock({ quote, onClear }: { quote: CodeQuote; onClear?: () => void }) {
  return (
    <div className="relative rounded-lg border-l-2 border-accent bg-code-bg py-1.5 pr-8 pl-2.5">
      <p className="text-xs text-ink-3">{lineLabel(quote)}</p>
      <pre className="max-h-24 overflow-auto font-code text-[13px] leading-relaxed whitespace-pre-wrap text-ink">{quote.text}</pre>
      {onClear && (
        <button type="button" onClick={onClear} aria-label="Remove the selected code" className="press absolute top-1 right-1 grid size-6 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink">
          <X className="size-3.5" strokeWidth={2} />
        </button>
      )}
    </div>
  );
}

function loadDraft(key?: string) {
  try {
    return (key && localStorage.getItem(key)) || '';
  } catch {
    return '';
  }
}

// With a mouse a picture can be dragged in, so the hint says so. On a phone there is nothing to drag (the picture button is right there).
const CAN_DRAG = typeof window !== 'undefined' && !!window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
const DEFAULT_HINT = CAN_DRAG ? 'Ask anything, or drag a screenshot in…' : 'Ask anything, or explain your thinking…';

export function Conversation({ turns, thinking, onSend, placeholder = DEFAULT_HINT, quote, onQuoteClear, draftKey, feedbackContext, onFeedbackSent }: ConversationProps) {
  const [draft, setDraftState] = useState(() => loadDraft(draftKey));
  const setDraft = (t: string) => {
    setDraftState(t);
    try {
      if (draftKey) t ? localStorage.setItem(draftKey, t) : localStorage.removeItem(draftKey);
    } catch {
      /* storage blocked: the half-typed message just isn't kept */
    }
  };
  const [shot, setShot] = useState<Shot | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const attach = async (file: Blob | null) => {
    if (!file) return;
    try {
      setShot(await shotFromFile(file));
      box.current?.focus();
    } catch {
      toast.error('That picture couldn’t be read. Try a PNG or JPEG screenshot.');
    }
  };
  const grab = async () => {
    if (grabbing) return;
    setGrabbing(true);
    try {
      const s = await captureScreen();
      if (s) setShot(s);
    } catch {
      toast.error('The screenshot didn’t work. You can paste one instead.');
    }
    setGrabbing(false);
    box.current?.focus();
  };
  // Selecting code and tapping "Ask about this" puts the cursor in the message box, ready for the question.
  useEffect(() => {
    if (quote) box.current?.focus();
  }, [quote]);
  const end = useRef<HTMLDivElement>(null);
  const seen = useRef(turns.length);
  useEffect(() => {
    // Opening a lesson must not jump the page down to the chat. Only a new message (or the tutor starting to
    // think) scrolls, and only as far as needed to show it.
    if (turns.length === seen.current && !thinking) return;
    seen.current = turns.length;
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [turns.length, thinking]);
  const send = () => {
    const t = draft.trim();
    // one at a time: sending mid-answer would cut the first answer off (the text stays in the box)
    if ((!t && !quote && !shot) || thinking) return;
    sfx.send();
    onSend(t, quote || shot ? { quote: quote ?? undefined, shot: shot ?? undefined } : undefined);
    setDraft('');
    setShot(null);
    onQuoteClear?.();
  };
  return (
    <section aria-label="Conversation with your tutor" className="flex min-h-0 flex-1 flex-col">
      <ol className="flex flex-1 flex-col gap-5 px-5 py-4 md:min-h-0 md:overflow-y-auto" aria-live="polite">
        {turns.map((turn, i) =>
          turn.role === 'tutor' ? (
            <li key={i} className="max-w-[60ch]">
              <p className="text-[0.9375rem] leading-relaxed text-ink">{turn.text}</p>
              {/* a one-line result isn't repeated in a card right under itself */}
              <FeedbackBlock nailed={turn.nailed} fix={turn.fix?.filter((f) => f.trim() !== turn.text.trim())} />
              {turn.feedback && (
                <FeedbackCard
                  state={turn.feedback}
                  source={turn.feedback === 'error' ? 'error' : 'tutor'}
                  // what he told the tutor is the report: he shouldn't have to type it twice
                  initialText={turn.feedback === 'tutor' ? (turns.slice(0, i).reverse().find((t) => t.role === 'learner')?.text ?? '') : ''}
                  context={feedbackContext}
                  onSent={() => onFeedbackSent?.(turn.at)}
                />
              )}
            </li>
          ) : (
            <li key={i} className="ml-auto flex max-w-[85%] flex-col gap-2 rounded-2xl rounded-br-md bg-surface-2 px-3.5 py-2.5 text-[0.9375rem] text-ink">
              {turn.image && <img src={turn.image} alt="Screenshot you sent" className="max-h-48 w-auto self-start rounded-lg border border-line" />}
              {turn.quote && <QuoteBlock quote={turn.quote} />}
              <span>{turn.text}</span>
            </li>
          ),
        )}
        {thinking && (
          <li className="flex items-center gap-2 text-sm text-ink-3">
            <Spinner /> Thinking
          </li>
        )}
        <div ref={end} />
      </ol>
      <form
        data-tour="lesson-convo"
        className="sticky bottom-0 border-t border-line bg-paper p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:static"
        onSubmit={(e) => {
          e.preventDefault();
          send();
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
        {(quote || shot) && (
          <div className="mb-2 flex flex-col gap-2">
            {quote && <QuoteBlock quote={quote} onClear={onQuoteClear} />}
            {shot && (
              <div className="relative self-start">
                <img src={shot.thumb} alt="Screenshot to send" className="max-h-24 rounded-lg border border-line" />
                <button type="button" onClick={() => setShot(null)} aria-label="Remove the screenshot" className="press absolute -top-2 -right-2 grid size-6 place-items-center rounded-full border border-line-strong bg-surface-2 text-ink-2 hover:text-ink">
                  <X className="size-3.5" strokeWidth={2} />
                </button>
              </div>
            )}
          </div>
        )}
        <div className="flex items-end gap-2 rounded-xl border border-line-strong bg-surface p-1.5 pl-3.5 focus-within:border-accent">
          <label className="sr-only" htmlFor="composer">
            Message your tutor
          </label>
          <textarea
            id="composer"
            ref={box}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onPaste={(e) => {
              const f = pictureIn(e.clipboardData);
              if (!f) return;
              e.preventDefault();
              void attach(f);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder={quote ? 'Ask about the selected code…' : shot ? 'Ask about the screenshot…' : placeholder}
            className="max-h-32 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-[0.9375rem] outline-none placeholder:text-ink-3"
          />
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
          {canCaptureScreen() && (
            <button type="button" onClick={() => void grab()} disabled={grabbing} aria-label="Take a screenshot to send" title="Take a screenshot of a window or tab" className="press grid size-9 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink">
              <MonitorUp className="size-4.5" strokeWidth={1.75} />
            </button>
          )}
          <button type="button" onClick={() => picker.current?.click()} aria-label="Attach a picture" title="Attach a picture (or paste one)" className="press grid size-9 shrink-0 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink">
            <ImagePlus className="size-4.5" strokeWidth={1.75} />
          </button>
          <button
            type="submit"
            disabled={(!draft.trim() && !quote && !shot) || thinking}
            aria-label="Send"
            className="press grid size-9 shrink-0 place-items-center rounded-md bg-ink text-paper disabled:bg-surface-2 disabled:text-ink-3"
          >
            <ArrowUp className="size-4.5" strokeWidth={2} />
          </button>
        </div>
      </form>
    </section>
  );
}
