import { createContext, useEffect, useState } from 'react';

/** True for a moment after `key` changes. The next button appears right where the last one was, so the second click of
 *  a double click would press it too and skip a screen nobody read. The button is there, it just doesn't answer yet. */
export function useSettling(key: string, ms = 400): boolean {
  const [settled, setSettled] = useState(key);
  useEffect(() => {
    const t = setTimeout(() => setSettled(key), ms);
    return () => clearTimeout(t);
  }, [key, ms]);
  return settled !== key;
}
export const Settling = createContext(false);
