import { settleAt } from './settleAt';
import { sfx } from './sfx';
import { SendTip, onSendKey, sendTitle } from './sendKey';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, Check, Copy, CornerDownRight, ImagePlus, MonitorUp, Pencil, RefreshCw, Square, X, Eraser } from 'lucide-react';
import { toast } from 'sonner';
import type { CodeQuote, Shot, TutorTurn } from '../types';
import { CHECK_SAID } from '../loop/engine';
import { FeedbackCard } from './Feedback';
import type { FeedbackContext } from '../loop/api';
import { canCaptureScreen, captureScreen, pictureIn, shotFromFile } from './shots';
import { CodeEditor } from './CodeEditor';
import { ChatHello, ChatThinking } from './Glow';
import { PipFace } from './Pip';

/** What the tutor found, as one card: what was right, then what to fix as a short numbered list (it is a to-do). */
export function FeedbackBlock({ nailed = [], fix = [] }: { nailed?: string[]; fix?: string[] }) {
  if (!nailed.length && !fix.length) return null;
  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-line-strong bg-surface animate-[pop-in_220ms_var(--ease-out)_both]">
      {nailed.length > 0 && (
        <section className="relative px-4 py-3.5 pl-5">
          <span className="absolute inset-y-3.5 left-0 w-[3px] rounded-r-full bg-ok" aria-hidden="true" />
          <h4 className="text-[0.8125rem] font-medium tracking-wide text-ok">What you nailed</h4>
          <ul className="mt-2 flex flex-col gap-2">
            {nailed.map((n) => (
              <li key={n} className="flex items-start gap-2.5 text-[0.9375rem] leading-snug text-ink">
                <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-nail-bg text-ok" aria-hidden="true">
                  <Check className="size-3.5" strokeWidth={2.5} />
                </span>
                <span>{richText(n)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {fix.length > 0 && (
        <section className={`relative px-4 py-3.5 pl-5 ${nailed.length ? 'border-t border-line' : ''}`}>
          <span className="absolute inset-y-3.5 left-0 w-[3px] rounded-r-full bg-fix" aria-hidden="true" />
          <h4 className="text-[0.8125rem] font-medium tracking-wide text-fix">What to fix</h4>
          <ol className="mt-2 flex flex-col gap-2">
            {fix.map((f, k) => (
              <li key={f} className="flex items-start gap-2.5 text-[0.9375rem] leading-snug text-ink">
                <span className="tnum mt-px grid size-5 shrink-0 place-items-center rounded-full bg-fix-bg text-xs font-semibold text-fix" aria-hidden="true">
                  {fix.length > 1 ? k + 1 : <CornerDownRight className="size-3" strokeWidth={2.5} />}
                </span>
                <span>{richText(f)}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

/** Sentences and numbered lists in what the tutor said: lines that start "1. " "2. " become one list, the rest paragraphs. */
function prose(text: string): { list: boolean; lines: string[] }[] {
  const out: { list: boolean; lines: string[] }[] = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) {
      if (out.length && !out[out.length - 1].list) out.push({ list: false, lines: [] });
      continue;
    }
    const item = /^\d+[.)]\s+(.*)$/.exec(line);
    const last = out[out.length - 1];
    if (item) last?.list ? last.lines.push(item[1]) : out.push({ list: true, lines: [item[1]] });
    else if (last && !last.list) last.lines.push(line);
    else out.push({ list: false, lines: [line] });
  }
  return out.filter((b) => b.lines.length);
}

/** What the tutor said: sentences, and any example it wrote between lines of three backticks shown as real code
 *  (the same code view the lessons use). While the answer is still arriving, a block that hasn't closed yet shows too. */
export function TutorText({ text, className = '' }: { text: string; className?: string }) {
  const parts = text.split(/```[a-zA-Z]*\n?([\s\S]*?)(?:\n?```|$)/g);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          part.trim() && (
            <div key={i} className="my-2.5 overflow-hidden rounded-xl border border-line-strong">
              <CodeEditor value={part.replace(/\s+$/, '')} readOnly label="Pip’s example" minHeight="0" />
            </div>
          )
        ) : (
          prose(part).map((b, k) =>
            b.list ? (
              <ol key={`${i}-${k}`} className={`my-2 flex flex-col gap-1.5 ${className}`}>
                {b.lines.map((line, n) => (
                  <li key={n} className="flex gap-2">
                    <span className="shrink-0 font-code text-[0.8125rem] leading-[1.7] text-accent tabular-nums">{n + 1}.</span>
                    <span className="min-w-0">{richText(line)}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p key={`${i}-${k}`} className={className}>
                {richText(b.lines.join(' '))}
              </p>
            ),
          )
        ),
      )}
    </>
  );
}

/** The tutor writes short code in backticks: show it as code, not with the backticks. */
export function richText(text: string): ReactNode[] {
  return text.split(/(`[^`\n]+`)/g).map((part, i) =>
    part.length > 2 && part.startsWith('`') && part.endsWith('`') ? (
      <code key={i} className="rounded bg-surface-2 px-1 py-0.5 font-code text-[0.875em] text-ink">
        {part.slice(1, -1)}
      </code>
    ) : (
      part
    ),
  );
}

/** A small icon button under a message (copy, edit, send again). */
function Act({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="press grid size-7 place-items-center rounded-md text-ink-3 hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-accent">
      {children}
    </button>
  );
}
function CopyAct({ text, what }: { text: string; what: string }) {
  const [done, setDone] = useState(false);
  return (
    <Act
      label={done ? 'Copied' : `Copy ${what}`}
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(
          () => {
            setDone(true);
            window.setTimeout(() => setDone(false), 1400);
          },
          () => toast.error('Copying didn’t work. Select the text and copy it instead.'),
        );
      }}
    >
      {done ? <Check className="size-4 text-ok" strokeWidth={2} /> : <Copy className="size-4" strokeWidth={1.75} />}
    </Act>
  );
}

export interface ConversationProps {
  /** The lesson was opened by a question typed on Home: a phone goes down to the chat, where the answer is. */
  openHere?: boolean;
  turns: TutorTurn[];
  /** What the empty chat says he can ask about: "this lesson" unless told otherwise. */
  about?: string;
  /** Put the cursor in the message box as soon as it shows (the tutor he just opened). */
  autoFocus?: boolean;
  thinking?: boolean;
  onSend: (text: string, extra?: { quote?: CodeQuote; shot?: Shot }) => void;
  placeholder?: string;
  /** Code he selected in the editor to ask about; it rides along with the next message. */
  quote?: CodeQuote | null;
  onQuoteClear?: () => void;
  /** Where a half-typed message is kept on this device, so closing the page doesn't lose it. */
  draftKey?: string;
  /** Stop the tutor's answer while it is still coming. */
  onStop?: () => void;
  /** The one message that can still be changed (his last, on this step): its time stamp. */
  editableAt?: number;
  /** Send that message again for a fresh answer. */
  onRetry?: (at: number) => void;
  /** Take that message back to change it: returns what it was, to put back in the box. */
  onEdit?: (at: number) => { text: string; quote?: CodeQuote; shot?: Shot } | null;
  /** Put a quote back above the box (after Edit on a message that had one). */
  onQuoteSet?: (q: CodeQuote) => void;
  /** Clear the whole conversation (the screen offers Undo). */
  onClear?: () => void;
  /** What he was doing, for a feedback card under a message (lesson, step, code, last messages). */
  feedbackContext?: () => FeedbackContext;
  /** A feedback card was sent (the message's time stamp). */
  onFeedbackSent?: (at: number) => void;
}

// The row of small buttons under a message shows when the pointer is on that message (or a key reaches it). On a
// touch screen nothing hovers, so there it is always shown.
const ACTS_SHOW = 'opacity-100 transition-opacity duration-150 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover/turn:opacity-100 focus-within:!opacity-100';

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
const DEFAULT_HINT = CAN_DRAG ? 'Ask anything, or drag a screenshot in…' : 'Ask anything…';

export function Conversation({ openHere, about = 'this lesson', autoFocus, turns, thinking, onSend, placeholder = DEFAULT_HINT, quote, onQuoteClear, draftKey, feedbackContext, onFeedbackSent, onStop, editableAt, onRetry, onEdit, onQuoteSet, onClear }: ConversationProps) {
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
  // The message box grows with what he types, up to about seven lines, then scrolls inside itself.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 176)}px`;
  }, [draft]);
  useEffect(() => {
    // after the panel has started to appear, and without scrolling the page to it
    if (autoFocus) box.current?.focus({ preventScroll: true });
  }, [autoFocus]);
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
  // Paste works from anywhere on the lesson, not only inside the message box: a pasted picture is attached, and
  // pasted text lands in the box when nothing else has the cursor.
  const attachRef = useRef(attach);
  attachRef.current = attach;
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const el = box.current;
      if (!el || el.offsetParent === null) return; // this box isn't on screen
      const t = e.target as HTMLElement | null;
      if (t === el) return; // the box has its own handler
      const inEditor = !!t?.closest?.('.cm-editor');
      const inField = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      const f = pictureIn(e.clipboardData);
      if (f) {
        // a picture means nothing to the code editor (which swallows the paste): it goes to the tutor.
        // Another text field, or a form that took the picture itself (the feedback card), keeps it.
        if (!inEditor && (inField || e.defaultPrevented)) return;
        e.preventDefault();
        void attachRef.current(f);
        return;
      }
      if (inField || inEditor || e.defaultPrevented) return;
      const text = e.clipboardData?.getData('text/plain');
      if (!text) return;
      e.preventDefault();
      setDraftState((d) => {
        const next = d ? `${d}${d.endsWith(' ') || d.endsWith('\n') ? '' : ' '}${text}` : text;
        try {
          if (draftKey) localStorage.setItem(draftKey, next);
        } catch {
          /* storage blocked */
        }
        return next;
      });
      el.focus();
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [draftKey]);
  // Selecting code and tapping "Ask about this" puts the cursor in the message box, ready for the question.
  useEffect(() => {
    if (quote) box.current?.focus();
  }, [quote]);
  const end = useRef<HTMLDivElement>(null);
  const seen = useRef(turns.length);
  useEffect(() => {
    if (!openHere || !window.matchMedia?.('(max-width: 767px)').matches) return;
    return settleAt(() => {
      const el = end.current;
      if (!el) return false;
      const was = window.scrollY;
      el.scrollIntoView({ block: 'nearest' });
      return Math.abs(window.scrollY - was) < 2 && el.getBoundingClientRect().top < window.innerHeight;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // On a phone the chat sits right under the test results. After a check, what was said before it folds away: an old
  // answer under a new result reads as if it were about that result.
  const [showAll, setShowAll] = useState(false);
  const lastSaid = turns.map((t) => t.role).lastIndexOf('learner');
  const fold = !showAll && lastSaid > 0 && turns[lastSaid]!.text === CHECK_SAID ? lastSaid : 0;
  useEffect(() => {
    // Opening a lesson must not jump the page down to the chat. Only a new message (or the tutor starting to
    // think) scrolls, and only as far as needed to show it.
    if (turns.length === seen.current && !thinking) return;
    seen.current = turns.length;
    // On a phone the chat sits under the code. A check's result shows up by the code, so the page stays there.
    if (window.matchMedia?.('(max-width: 767px)').matches && [...turns].reverse().find((t) => t.role === 'learner')?.text === CHECK_SAID) return;
    end.current?.scrollIntoView({ block: 'nearest' });
  }, [turns.length, thinking]);
  // An answer grows as it arrives (and gains its buttons when it is done): keep its end above the message box.
  const said = turns[turns.length - 1]?.role === 'tutor' ? turns[turns.length - 1]!.text.length : 0;
  const saidBefore = useRef(said);
  useEffect(() => {
    if (said === saidBefore.current) return;
    saidBefore.current = said;
    const el = end.current;
    if (!el || !window.matchMedia?.('(max-width: 767px)').matches || turns[lastSaid]?.text === CHECK_SAID) return;
    // only while they are reading along: someone who scrolled up stays where they are
    if (el.getBoundingClientRect().top < window.innerHeight + 160) el.scrollIntoView({ block: 'nearest' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [said, thinking]);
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
    <section aria-label="Your chat with Pip" className="flex min-h-0 flex-1 flex-col">
      {onClear && turns.length > 0 && !thinking && (
        <div className="flex justify-end px-3 pt-2">
          <button
            type="button"
            onClick={onClear}
            className="press inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-sm text-ink-3 hover:bg-surface-2 hover:text-ink"
          >
            <Eraser className="size-4" strokeWidth={1.75} aria-hidden="true" /> Clear chat
          </button>
        </div>
      )}
      <ol className="flex flex-1 flex-col gap-5 px-5 py-4 md:min-h-0 md:overflow-y-auto" aria-live="polite">
        {turns.length === 0 && !thinking && (
          <li className="m-auto w-full">
            <ChatHello>Stuck, or just curious? Ask me anything about {about}.</ChatHello>
          </li>
        )}
        {fold > 0 && (
          <li className="md:hidden">
            <button type="button" onClick={() => setShowAll(true)} className="press h-9 rounded-lg px-2.5 text-sm text-ink-3 hover:bg-surface-2 hover:text-ink">
              Show earlier messages
            </button>
          </li>
        )}
        {turns.map((turn, i) =>
          turn.role === 'tutor' ? (
            <li key={i} className={`group/turn chat-pip max-w-[60ch] ${i < fold ? 'max-md:hidden' : ''}`}>
              <PipFace size={28} />
              <TutorText text={turn.text} className="text-[0.9375rem] leading-relaxed text-ink" />
              {/* a one-line result isn't repeated in a card right under itself */}
              <FeedbackBlock nailed={turn.nailed} fix={turn.fix?.filter((f) => f.trim() !== turn.text.trim())} />
              {turn.feedback && (
                <FeedbackCard
                  state={turn.feedback}
                  source={turn.feedback === 'error' ? 'error' : 'tutor'}
                  // what he told the tutor is the report: he shouldn't have to type it twice
                  initialText={turn.feedback === 'tutor' ? (turn.report ?? turns.slice(0, i).reverse().find((t) => t.role === 'learner')?.text ?? '') : ''}
                  context={feedbackContext}
                  onSent={() => onFeedbackSent?.(turn.at)}
                />
              )}
              {turn.text && !(thinking && i === turns.length - 1) && (
                <div className={`mt-1 -ml-1.5 flex ${ACTS_SHOW}`}>
                  <CopyAct text={turn.text} what="Pip’s answer" />
                </div>
              )}
            </li>
          ) : (
            <li key={i} className={`group/turn ml-auto flex max-w-[85%] flex-col items-end ${i < fold ? 'max-md:hidden' : ''}`}>
              <div className="flex flex-col gap-2 rounded-2xl rounded-br-md bg-surface-2 px-3.5 py-2.5 text-[0.9375rem] text-ink">
                {turn.image && <img src={turn.image} alt="Screenshot you sent" className="max-h-48 w-auto self-start rounded-lg border border-line" />}
                {turn.quote && <QuoteBlock quote={turn.quote} />}
                <span className="break-words whitespace-pre-wrap">{turn.text}</span>
              </div>
              {/* his last message can be sent again or changed; any message can be copied */}
              <div className={`mt-1 flex ${turn.at === editableAt ? '' : ACTS_SHOW}`}>
                {turn.at === editableAt && onRetry && (
                  <Act label="Send it again for a new answer" onClick={() => onRetry(turn.at)}>
                    <RefreshCw className="size-4" strokeWidth={1.75} />
                  </Act>
                )}
                {turn.at === editableAt && onEdit && (
                  <Act
                    label="Edit your message"
                    onClick={() => {
                      const m = onEdit(turn.at);
                      if (!m) return;
                      setDraft(m.text);
                      setShot(m.shot ?? null);
                      if (m.quote) onQuoteSet?.(m.quote);
                      requestAnimationFrame(() => {
                        box.current?.focus();
                        box.current?.setSelectionRange(m.text.length, m.text.length);
                      });
                    }}
                  >
                    <Pencil className="size-4" strokeWidth={1.75} />
                  </Act>
                )}
                <CopyAct text={turn.text} what="your message" />
              </div>
            </li>
          ),
        )}
        {thinking && (
          <li>
            <ChatThinking />
          </li>
        )}
        <div ref={end} className="max-md:scroll-mb-36" />
      </ol>
      <form
        data-tour="lesson-convo"
        className="sticky bottom-0 border-t border-line bg-paper p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:relative"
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
        <SendTip />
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
            Message Pip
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
              onSendKey(e, send);
            }}
            placeholder={quote ? 'Ask about the selected code…' : shot ? 'Ask about the screenshot…' : placeholder}
            className="max-h-44 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-[0.9375rem] outline-none placeholder:text-ink-3"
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
          {thinking && onStop ? (
            <button type="button" onClick={onStop} aria-label="Stop the answer" title="Stop the answer" className="press grid size-9 shrink-0 place-items-center rounded-md bg-ink text-paper">
              <Square className="size-3.5 fill-current" strokeWidth={2} />
            </button>
          ) : (
          <button
            type="submit"
            disabled={(!draft.trim() && !quote && !shot) || thinking}
            aria-label="Send"
            title={sendTitle()}
            className="press grid size-9 shrink-0 place-items-center rounded-md bg-ink text-paper disabled:bg-surface-2 disabled:text-ink-3"
          >
            <ArrowUp className="size-4.5" strokeWidth={2} />
          </button>
          )}
        </div>
      </form>
    </section>
  );
}
