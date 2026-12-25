// How the boxes for asking Pip send: Enter sends and Shift+Enter starts a new line. On a phone or tablet the keyboard's
// return key starts a new line and the button sends. A small tip over the box says so until they have seen it.
import { useEffect, useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';

const SEEN = 'py-tutor.enter-tip';
const DONE = 'py-tutor:enter-tip';
export const hasKeyboard = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: fine)').matches;
const seen = () => {
  try {
    return localStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
};
function gotIt() {
  try {
    localStorage.setItem(SEEN, '1');
  } catch {
    /* it goes away for now */
  }
  window.dispatchEvent(new Event(DONE));
}

/** For a message box's onKeyDown. */
export function onSendKey(e: KeyboardEvent<HTMLTextAreaElement>, send: () => void) {
  if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
  const mod = e.metaKey || e.ctrlKey;
  if (e.shiftKey && !mod) return gotIt(); // they know: it makes its new line by itself
  if (!mod && !hasKeyboard()) return;
  e.preventDefault();
  if (!e.repeat) send();
}

export const sendTitle = () => (hasKeyboard() ? 'Send (Enter)' : 'Send');

/** The tip. Goes inside a positioned box, above what they type in. */
export function SendTip({ className = '' }: { className?: string }) {
  const [on, setOn] = useState(() => hasKeyboard() && !seen());
  useEffect(() => {
    const off = () => setOn(false);
    window.addEventListener(DONE, off);
    return () => window.removeEventListener(DONE, off);
  }, []);
  if (!on) return null;
  return (
    <div role="note" className={`absolute right-3 bottom-full z-10 mb-2 flex items-center gap-2 rounded-lg border border-line-strong bg-surface-2 py-1 pr-1 pl-3 text-sm text-ink shadow-[0_8px_24px_-8px_rgb(0_0_0/0.7)] animate-[stage-in_220ms_var(--ease-out)] ${className}`}>
      <span>
        <kbd className="font-ui font-medium">Shift + Enter</kbd> makes a new line
      </span>
      <button type="button" onClick={gotIt} aria-label="Got it, hide this tip" className="press grid size-8 place-items-center rounded-md text-ink-3 hover:bg-surface hover:text-ink">
        <X className="size-3.5" strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
