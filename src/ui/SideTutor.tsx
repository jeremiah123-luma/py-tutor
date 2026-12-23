// The tutor as a chat on the side: docked on the right on a laptop, a sheet from the bottom on a phone. It shows the
// chat for whatever is on screen; the parent keeps one chat per question.
import { ArrowUp, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Button } from './primitives';
import { TutorText } from './Conversation';
import type { Turn } from '../loop/practiceHelp';
import { useFocusBack } from './focus';
import { PipFace } from './Pip';
import { ChatHello, ChatThinking } from './Glow';

export interface SideTutorProps {
  /** What the chat is about, e.g. "Question 3" or "Write it 1". */
  about: string;
  turns: Turn[];
  busy: boolean;
  error?: string;
  chips: { label: string; go: () => void }[];
  onSend: (text: string) => void;
  onClose: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function SideTutor({ about, turns, busy, error, chips, onSend, onClose }: SideTutorProps) {
  const reduce = useReducedMotion();
  useFocusBack();
  const [text, setText] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  // keep the newest words in view as the reply streams in
  const last = turns[turns.length - 1]?.text ?? '';
  useEffect(() => {
    if (!turns.length) return; // an empty chat stays at the top, where Pip is
    end.current?.scrollIntoView({ block: 'end', behavior: reduce ? 'auto' : 'smooth' });
  }, [turns.length, last.length, reduce]);
  // Escape closes it from inside the chat, or from nowhere in particular; not while he is typing code
  const panel = useRef<HTMLElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      const t = e.target as Node | null;
      if (t === document.body || (t && panel.current?.contains(t))) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const send = () => {
    const t = text.trim();
    if (!t || busy) return;
    onSend(t);
    setText('');
    if (box.current) box.current.style.height = '';
  };
  return (
    <motion.aside
      ref={panel}
      role="complementary"
      aria-label="Pip"
      initial={reduce ? false : { opacity: 0, x: 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.35, ease: EASE }}
      className="fixed inset-x-0 bottom-0 z-30 flex h-[58dvh] flex-col rounded-t-2xl border-t border-line-strong bg-paper shadow-[0_-24px_60px_-12px_rgb(0_0_0/0.6)] lg:inset-x-auto lg:top-[calc(3.5rem+env(safe-area-inset-top))] lg:right-0 lg:h-auto lg:w-[25rem] lg:rounded-none lg:border-t-0 lg:border-l lg:shadow-none"
    >
      <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
        <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
          <PipFace size={22} />
          <span className="text-accent">Pip</span>
          <span className="truncate text-ink-3">· {about}</span>
        </p>
        <button type="button" onClick={onClose} aria-label="Close Pip’s chat" className="press grid size-8 shrink-0 place-items-center rounded-lg text-ink-3 hover:bg-surface-2 hover:text-ink">
          <X className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4">
        {turns.length === 0 ? (
          <ChatHello>Ask me about {about}. I’ll help you get there without giving it away.</ChatHello>
        ) : (
          <ol className="flex flex-col gap-3" aria-live="polite">
            {turns.map((t, k) =>
              t.role === 'learner' ? (
                <li key={k} className="ml-auto max-w-[85%] rounded-2xl bg-surface-2 px-3.5 py-2 text-[0.9375rem] whitespace-pre-wrap">
                  {t.text}
                </li>
              ) : (
                <li key={k} className={`chat-pip text-[0.9375rem] leading-relaxed ${error && k === turns.length - 1 ? 'text-ink-2' : ''}`}>
                  {/* until the first words arrive, the light says Pip is on it */}
                  {t.text ? (
                    <>
                      <PipFace size={28} />
                      <TutorText text={t.text} />
                    </>
                  ) : (
                    <span className="-ml-10 inline-flex">
                      <ChatThinking />
                    </span>
                  )}
                </li>
              ),
            )}
          </ol>
        )}
        <div ref={end} />
      </div>
      <div className="border-t border-line px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {!busy && chips.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {chips.map((c) => (
              <button key={c.label} type="button" onClick={c.go} title="Uses your AI help for today" className="press rounded-full border border-line-strong px-3 py-1.5 text-sm text-ink-2 hover:border-accent hover:text-ink">
                {c.label}
              </button>
            ))}
          </div>
        )}
        <form
          className="flex w-full items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <textarea
            ref={box}
            autoFocus
            value={text}
            maxLength={600}
            rows={1}
            onChange={(e) => {
              setText(e.target.value);
              const el = e.target;
              el.style.height = 'auto';
              el.style.height = `${Math.min(el.scrollHeight + 2, 168)}px`;
            }}
            onKeyDown={(e) => {
              // Enter is a new line (so code can be typed); Ctrl/⌘+Enter or the button sends
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Ask anything about this one"
            aria-label="Your question for Pip"
            spellCheck={false}
            className="min-w-0 flex-1 resize-none rounded-2xl border border-line-strong bg-surface px-4 py-2.5 text-[0.9375rem] leading-snug outline-none placeholder:text-ink-3 focus-visible:border-accent"
          />
          <Button type="submit" variant="primary" size="sm" disabled={!text.trim() || busy} aria-label="Send to Pip" icon={<ArrowUp className="size-4" strokeWidth={2} />}>
            Ask
          </Button>
        </form>
      </div>
    </motion.aside>
  );
}
