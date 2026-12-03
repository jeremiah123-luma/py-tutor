// Usage counts for the admin's "How it's going" page: which features get used, where students get stuck, and what
// breaks. Only a feature name (and which lesson, when there is one) is sent: never code, messages or answers.
// Events are batched and sent every 20 seconds and when the page is hidden.

type Ev = { name: string; lesson?: string };
type Err = { kind: string; msg: string };

let events: Ev[] = [];
let errors: Err[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;
let enabled = false;

/** Turned on once someone is signed in (nothing is counted on the sign-in page). */
export function trackingOn(on: boolean) {
  enabled = on;
  if (!on) {
    events = [];
    errors = [];
  }
}

function soon() {
  if (timer || typeof window === 'undefined') return;
  timer = setTimeout(() => {
    timer = null;
    flush();
  }, 20_000);
}

/** Count one use of a feature. `lesson` is "<topic>/<lesson>" when it happened inside a lesson. */
export function track(name: string, lesson?: string) {
  if (!enabled) return;
  events.push(lesson ? { name, lesson } : { name });
  if (events.length > 60) flush();
  else soon();
}

// Browser noise that isn't a real failure: a resize loop warning, and errors from other sites' scripts (extensions)
const NOISE = /ResizeObserver loop|^Script error\.?\s*@/;

/** A message cut down to what can't hold a student's code: the first line, and for Python only the error type. */
export function safeMsg(msg: string) {
  if (/Traceback|File "<exec>"|PythonError/.test(msg)) return `python: ${msg.match(/\b[A-Z][A-Za-z]*Error\b/g)?.at(-1) ?? 'error'}`;
  return msg.split('\n')[0];
}

/** Count something that went wrong. `msg` is a short technical note (no student text). */
export function trackError(kind: string, raw: string) {
  const msg = safeMsg(raw);
  if (!enabled || NOISE.test(msg)) return;
  // the same error over and over (a loop that throws) counts once per batch
  if (errors.some((e) => e.kind === kind && e.msg === msg)) return;
  errors.push({ kind, msg: msg.slice(0, 200) });
  if (errors.length > 20) flush();
  else soon();
}

export function flush() {
  if (!events.length && !errors.length) return;
  const body = JSON.stringify({ events: events.slice(0, 80), errors: errors.slice(0, 20) });
  events = [];
  errors = [];
  try {
    // sendBeacon survives the page closing; fall back to fetch where it isn't there
    const sent = typeof navigator !== 'undefined' && navigator.sendBeacon?.('/api/events', new Blob([body], { type: 'application/json' }));
    if (!sent) void fetch('/api/events', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => undefined);
  } catch {
    /* counting must never break the app */
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  window.addEventListener('error', (e) => trackError('page', `${e.message ?? 'error'} @ ${(e.filename ?? '').split('/').pop()}:${e.lineno ?? 0}`));
  window.addEventListener('unhandledrejection', (e) => trackError('page', `unhandled: ${String((e.reason as Error)?.message ?? e.reason).slice(0, 160)}`));
}
