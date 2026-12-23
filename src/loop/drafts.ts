// The code someone has typed on Try it, kept on this device per account and lesson, so leaving (or a reload, or the
// sign-in running out) doesn't throw it away. Cleared once that lesson's round is passed and a fresh one starts.
const key = (user: string, concept: string, subskill: string) => `py-tutor.draft.${user}.${concept}.${subskill}`;

export function draftStore(user: string, concept: string, subskill: string) {
  const k = key(user, concept, subskill);
  return {
    load(): string | null {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    save(code: string) {
      try {
        localStorage.setItem(k, code);
      } catch {
        /* storage full or blocked: the draft just isn't kept */
      }
    },
    clear() {
      try {
        localStorage.removeItem(k);
      } catch {
        /* ignore */
      }
    },
  };
}

// Everything else worth remembering if the page closes: the conversation with the tutor and the round's counters,
// what is in the program-input box, a message being typed, and which lesson was open. All per account, on this device.
function read<T>(k: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(k) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
function write(k: string, v: unknown) {
  try {
    if (v == null || v === '') localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage full or blocked: it just isn't kept */
  }
}

// Writes that happen many times a second (a tutor reply streaming in) are saved a moment later, and always before
// the page goes away.
const waiting = new Map<string, unknown>();
let timer: ReturnType<typeof setTimeout> | undefined;
export function flushSaved() {
  clearTimeout(timer);
  timer = undefined;
  for (const [k, v] of waiting) write(k, v);
  waiting.clear();
}
function writeSoon(k: string, v: unknown) {
  waiting.set(k, v);
  timer ??= setTimeout(flushSaved, 400);
}
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSaved);
  window.addEventListener('beforeunload', flushSaved);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushSaved());
}

/** One saved value under a key. `soon` batches quick repeated saves. */
export function saved<T>(k: string) {
  return {
    load: () => (waiting.has(k) ? (waiting.get(k) as T | null) : read<T>(k)),
    save: (v: T | null) => writeSoon(k, v),
    clear: () => {
      waiting.delete(k);
      write(k, null);
    },
  };
}

const lessonKey = (what: string, user: string, concept: string, subskill: string) => `py-tutor.${what}.${user}.${concept}.${subskill}`;
/** The conversation and round counters for one lesson (the engine's SavedWork). */
export const workStore = <T>(user: string, concept: string, subskill: string) => saved<T>(lessonKey('work', user, concept, subskill));
/** What is typed in the program-input box for one lesson. */
export const inputStore = (user: string, concept: string, subskill: string) => saved<{ text: string }>(lessonKey('input', user, concept, subskill));
/** The lesson that was open when the page closed, so opening the site again lands back in it. */
export const openStore = (user: string) => saved<{ concept: string; index: number; /** it was open as part 2 of a short lesson */ write?: boolean; /** a short part was open */ bite?: number; /** an Extra practice set was running */ extra?: string }>(`py-tutor.open.${user}`);

/** The code that last passed a lesson's Try it, per account and lesson. */
export function passedStore(user: string, concept: string, subskill: string) {
  const k = `py-tutor.passed.${user}.${concept}.${subskill}`;
  return {
    load(): string | null {
      try {
        return localStorage.getItem(k);
      } catch {
        return null;
      }
    },
    save(code: string) {
      try {
        localStorage.setItem(k, code);
      } catch {
        /* storage full or blocked */
      }
    },
  };
}
