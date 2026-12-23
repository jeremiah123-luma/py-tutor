// Keeping a keyboard or screen reader user's place: nothing here changes how the app looks or works for a mouse.
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';

const lost = () => !document.activeElement || document.activeElement === document.body;

/** After something closed: if focus went nowhere, put it on what opened it, or on the account menu. */
export function refocus(opener?: HTMLElement | null) {
  setTimeout(() => {
    if (!lost()) return;
    const menus = document.querySelectorAll<HTMLElement>('[data-account]');
    const to = opener && opener !== document.body && opener.isConnected ? opener : menus[menus.length - 1];
    to?.focus({ preventScroll: true });
  }, 60);
}

/** For a panel that isn't a Radix dialog: whatever had focus when it opened gets it back when it closes. */
export function useFocusBack() {
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => () => refocus(opener), [opener]);
}

/** Start reading at the heading of each new screen (`on` names the screen). */
export function useHeadingFocus<T extends HTMLElement>(on: unknown, first = true) {
  const ref = useRef<T>(null);
  const run = useRef(first);
  useEffect(() => {
    if (!run.current) {
      run.current = true;
      return;
    }
    const h = ref.current?.querySelector<HTMLElement>('h1, h2');
    if (!h) return;
    if (!h.hasAttribute('tabindex')) h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }, [on]);
  return ref;
}

/** Arrow keys move along a row of tabs or radio buttons, and pick the one they land on. */
export function arrowKeys(e: KeyboardEvent<HTMLElement>) {
  const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
  if (!d || e.metaKey || e.ctrlKey || e.altKey) return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]:not(:disabled), [role="tab"]:not(:disabled)')];
  const at = all.indexOf(document.activeElement as HTMLElement);
  if (at < 0) return;
  e.preventDefault();
  e.stopPropagation();
  const to = all[(at + d + all.length) % all.length]!;
  to.focus();
  to.click();
}
