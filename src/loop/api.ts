// Thin client for the Worker API.
import { trackError } from './track';
import type { GradeResult, Progress } from '../types';

export const META_SEP = '␞';

export interface TutorMeta {
  verdict: 'pass' | 'partial' | 'fail' | 'none';
  nailed: string[];
  fix: string[];
  highlightLines: number[];
  next: 'stay' | 'advance' | 'retry';
  /** The student told the tutor something in py-tutor itself is broken: a card opens to send it as feedback. */
  feedback?: boolean;
  /** the problem in their words, to start the feedback card with */
  report?: string;
  /** One mistake worth remembering from this reply, if there was one. */
  slip?: { key: string; note: string; tip: string };
}

/** What every tutor request carries about the student, set once by the app. */
type TutorExtras = { style?: 'hype'; slips?: { key: string; note: string; n: number }[] };
let extras: () => TutorExtras = () => ({});
let heard: (concept: string, slip: NonNullable<TutorMeta['slip']>) => void = () => {};
export function setTutorMemory(read: typeof extras, save: typeof heard) {
  extras = read;
  heard = save;
}

export interface TutorAsk {
  kind: 'ask' | 'assess-talk' | 'explain-grade' | 'hint';
  concept: string;
  subskill: string;
  /** The extra Try it problem he is on (1 = the first), when it isn't the lesson's own. */
  more?: number;
  step: string;
  learnerText?: string;
  code?: string;
  grade?: GradeResult;
  hintsUsed?: number;
  history?: { role: 'tutor' | 'learner'; text: string }[];
  /** The code he selected in the editor and is asking about. */
  selection?: { text: string; fromLine: number; toLine: number };
  /** A screenshot he attached (base64). */
  image?: { mediaType: string; data: string };
  /** Extra practice: the problem or question he is on (not the lesson's own). */
  practice?: string;
}

export interface Account {
  id: string;
  name: string;
  username: string;
  admin: boolean;
  passkeys: number;
  /** There is a recovery code for a forgotten password. */
  recovery?: boolean;
  /** False: made with Google and never given a password. */
  password?: boolean;
  /** The connected Google account's email, if any. */
  google?: string | null;
  /** Where their picture is, if they added one. */
  picture?: string | null;
  /** When the account was made, and the last "What's new" it was shown. */
  createdAt?: number;
  news?: string | null;
  /** First-run tours finished on any device: 'intro', 'home', 'lesson' */
  tours?: string[];
}

export interface Usage {
  date: string;
  spentToday: number;
  allowance: number;
  bonus: number;
  capped: boolean;
  active: number;
  monthSpent: number;
  budget: number;
  admin: boolean;
}

/** Thrown when today's AI allowance is used up. The app shows the "You hit your cap" pop-up. */
export class CapError extends Error {
  usage?: Usage;
  constructor(usage?: Usage) {
    super('cap');
    this.usage = usage;
  }
}
const capListeners = new Set<(u?: Usage) => void>();
export function onCap(fn: (u?: Usage) => void) {
  capListeners.add(fn);
  return () => void capListeners.delete(fn);
}
async function failed(r: Response, what: string): Promise<never> {
  if (r.status === 402) {
    const j = (await r.json().catch(() => ({}))) as { usage?: Usage };
    capListeners.forEach((f) => f(j.usage));
    throw new CapError(j.usage);
  }
  if (r.status === 401) window.dispatchEvent(new Event('py-tutor:locked'));
  if (r.status === 401) throw new Error('locked');
  const j = (await r.json().catch(() => ({}))) as { error?: string };
  throw new ServerError(what, r.status, j.error);
}

/** The server answered, but not with what was asked for (it was busy, or something broke on our side). */
export class ServerError extends Error {
  status: number;
  /** The server's own words for it, when it had any. */
  said?: string;
  constructor(what: string, status: number, said?: string) {
    super(`${what} ${status}`);
    this.status = status;
    this.said = said;
  }
}

// The last thing that went wrong on this device, so a feedback report can say what it was without the student
// having to describe it.
let lastError = '';
export function noteError(what: string) {
  lastError = `${new Date().toISOString()} ${what}`.slice(0, 380);
  trackError(what.split(':')[0].trim() || 'error', what);
}
export const lastErrorNote = () => lastError;

async function postJSON<T>(url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }).catch(() => {
    throw new Error('I can’t connect just now. Check your connection and try again.');
  });
  const j = (await r.json().catch(() => ({}))) as T & { error?: string; field?: string };
  // signed out in the middle of using it (not a wrong password on the sign-in screen)
  if (r.status === 401 && !/^\/api\/(auth|passkey\/login|account\/password)/.test(url)) window.dispatchEvent(new Event('py-tutor:locked'));
  if (!r.ok) throw Object.assign(new Error(j.error ?? `Something went wrong (${r.status}). Try again.`), { field: j.field, status: r.status });
  return j;
}

/** A signal that gives up after ms (AbortSignal.timeout isn't in older Safari). */
function timeout(ms: number): AbortSignal | undefined {
  try {
    const c = new AbortController();
    setTimeout(() => c.abort(), ms);
    return c.signal;
  } catch {
    return undefined;
  }
}

export async function me(/** told when the server never answered, which is not the same as being signed out */ unreached?: () => void): Promise<{ user: Account; usage: Usage; feedbackNew?: number } | null> {
  try {
    const r = await fetch('/api/me', { signal: timeout(8000) });
    if (r.status >= 500) unreached?.();
    if (!r.ok) return null;
    const j = await r.json();
    return j?.user ? j : null; // signed out: { user: null }
  } catch {
    unreached?.();
    return null;
  }
}
/** The first sign-up page: is this username free, and is the password long enough? Makes nothing. */
export const checkSignUp = (b: { username: string; password: string }) => postJSON<{ ok: true }>('/api/auth/signup/check', b);
export const signUp = (b: { name: string; username: string; password: string; code?: string }) => postJSON<{ user: Account; recovery: string }>('/api/auth/signup', b);
// ---------- forgot your password ----------
type Reset = { user: Account; recovery: string };
export const resetWithCode = (b: { username: string; code: string; password: string }) => postJSON<Reset>('/api/auth/reset/code', b);
export const askForReset = (b: { username: string; contact: string }) => postJSON<{ ok: true }>('/api/auth/reset/ask', b);
export const checkResetLink = (token: string) => postJSON<{ username: string; name: string }>('/api/auth/reset/check', { token });
export const resetWithLink = (b: { token: string; password: string }) => postJSON<Reset>('/api/auth/reset/link', b);
/** What py-tutor calls them. */
export const saveName = async (name: string) => (await inTurn(() => postJSON<{ user: Account }>('/api/account/name', { name }))).user;
/** A square JPEG as a data URL, or null to take the picture off. */
export const savePicture = async (picture: string | null) => (await postJSON<{ user: Account }>('/api/account/picture', { jpeg: picture && picture.slice(picture.indexOf(',') + 1) })).user;
/** Signed in: a new password, or (without one) just a new recovery code. */
export const changePassword = (b: { current?: string; credential?: string; password?: string }) => postJSON<Reset>('/api/account/password', b);

// ---------- friend streaks ----------
export interface FriendStreak {
  id: string;
  name: string;
  /** days in a row both of them did something */
  streak: number;
  /** they did something today */
  today: boolean;
  /** I nudged them today / they nudged me */
  nudged: boolean;
  nudgedMe: boolean;
}
export async function friendStreaks(day: string): Promise<FriendStreak[]> {
  const r = await fetch(`/api/friends?day=${day}&off=${new Date().getTimezoneOffset()}`);
  if (!r.ok) throw new Error(`friends ${r.status}`);
  return ((await r.json()) as { friends: FriendStreak[] }).friends;
}
export const friendInvite = () => postJSON<{ token: string }>('/api/friends/invite');
export const friendFrom = (token: string) => postJSON<{ name: string }>('/api/friends/from', { token });
export const friendAccept = (token: string, day: string) => postJSON<{ name: string; already: boolean }>('/api/friends/accept', { token, day });
export const friendRemove = (id: string) => postJSON<{ ok: true }>(`/api/friends/${encodeURIComponent(id)}/remove`);
export const friendNudge = (id: string, day: string) => postJSON<{ ok: true }>(`/api/friends/${encodeURIComponent(id)}/nudge`, { day });

export const signIn = (b: { username: string; password: string }) => postJSON<{ user: Account }>('/api/auth/login', b);
/** "What's new" was shown: remember it on the account so no other device shows it again. */
export const newsSeen = (id: string) => inTurn(() => postJSON<{ user: Account }>('/api/news/seen', { id }));
export const tourDone = (screen: 'intro' | 'home' | 'lesson') => inTurn(() => postJSON<{ user: Account }>('/api/tour/seen', { screen }));
export const tourReset = () => inTurn(() => postJSON<{ user: Account }>('/api/tour/reset'));

/**
 * Small saves to the account, one after another. The server reads the account, changes one thing and writes it back, so
 * two at the same moment (the intro and the first tour ending together) could each undo the other. One that is stuck
 * holds the next up for a few seconds at most.
 */
let turn: Promise<unknown> = Promise.resolve();
function inTurn<T>(save: () => Promise<T>): Promise<T> {
  const mine = turn.then(save);
  turn = Promise.race([mine.catch(() => undefined), new Promise((r) => setTimeout(r, 8000))]);
  return mine;
}

// ---------- feedback ----------
export type FeedbackKind = 'bug' | 'idea' | 'other';
export type FeedbackStatus = 'new' | 'seen' | 'done';
export interface FeedbackContext {
  where?: { screen?: string; concept?: string; subskill?: string; step?: string };
  details?: { code?: string; turns?: { role: 'tutor' | 'learner'; text: string }[] };
}
export interface FeedbackSend extends FeedbackContext {
  kind: FeedbackKind;
  text: string;
  source: 'page' | 'tutor' | 'error';
  image?: { mediaType: string; data: string };
}
export interface MyFeedback {
  id: string;
  at: number;
  kind: FeedbackKind;
  text: string;
  status: FeedbackStatus;
}
export interface FeedbackItem extends MyFeedback, FeedbackContext {
  userId: string;
  name: string;
  username: string;
  source: 'page' | 'tutor' | 'error';
  device?: { ua?: string; screen?: string; lastError?: string };
  hasShot?: boolean;
}
export const sendFeedback = (b: FeedbackSend) =>
  postJSON<{ ok: true; id: string }>('/api/feedback', {
    ...b,
    device: { ua: navigator.userAgent, screen: `${window.innerWidth}x${window.innerHeight}`, lastError: lastErrorNote() || undefined },
  });
export async function myFeedback(): Promise<MyFeedback[]> {
  const r = await fetch('/api/feedback/mine');
  if (!r.ok) throw new Error(`feedback ${r.status}`);
  return ((await r.json()) as { items: MyFeedback[] }).items;
}
export async function adminFeedback(): Promise<FeedbackItem[]> {
  const r = await fetch('/api/admin/feedback');
  if (!r.ok) throw new Error(`feedback ${r.status}`);
  return ((await r.json()) as { items: FeedbackItem[] }).items;
}
export const setFeedbackStatus = (id: string, status: FeedbackStatus | 'delete') => postJSON(`/api/admin/feedback/${id}`, { status });

export const signOut = () => postJSON('/api/auth/logout').catch(() => undefined);
/**
 * Deletes the signed-in account. It stops working everywhere at once; until `restoreUntil` it can be brought back
 * from this device, and after that it is erased for good.
 */
export const deleteAccount = (confirm: string) => postJSON<{ ok: true; restoreUntil: number }>('/api/account/delete', { confirm });
/** Undo a delete from this device, while its window is open. Signs back in. */
export const restoreAccount = () => postJSON<{ user: Account }>('/api/account/restore');
/** Signed out on a device that deleted an account a moment ago: until when it can still be restored (null: it can't). */
export async function restorableUntil(): Promise<number | null> {
  try {
    const r = await fetch('/api/me', { signal: timeout(8000) });
    const j = r.ok ? await r.json() : null;
    return !j?.user && typeof j?.restoreUntil === 'number' ? j.restoreUntil : null;
  } catch {
    return null;
  }
}

export function passkeysSupported() {
  return typeof window !== 'undefined' && !!window.PublicKeyCredential;
}
export async function addPasskey(): Promise<Account> {
  const { startRegistration } = await import('@simplewebauthn/browser');
  const options = await postJSON<any>('/api/passkey/register/options');
  const response = await startRegistration({ optionsJSON: options });
  return (await postJSON<{ user: Account }>('/api/passkey/register/verify', response)).user;
}
let googleId: Promise<string | null> | null = null;
/** The Google sign-in client id, or null when Sign in with Google isn't set up. */
export function googleClientId(): Promise<string | null> {
  googleId ??= fetch('/api/auth/config', { signal: timeout(6000) })
    .then((r) => (r.ok ? r.json() : { google: null }))
    .then((j: { google?: string | null }) => j.google ?? null)
    .catch(() => {
      googleId = null; // try again next time
      return null;
    });
  return googleId;
}
/** Sign in (or make an account) with a Google ID token; with link, connect Google to the account you're in. */
export const signInWithGoogle = (credential: string, link = false) => postJSON<{ user: Account; created?: boolean }>('/api/auth/google', { credential, link });
export const removePasskeys = async () => (await postJSON<{ user: Account }>('/api/passkey/remove')).user;
export async function signInWithPasskey(): Promise<Account> {
  const { startAuthentication } = await import('@simplewebauthn/browser');
  const { id, options } = await postJSON<{ id: string; options: any }>('/api/passkey/login/options');
  const response = await startAuthentication({ optionsJSON: options });
  return (await postJSON<{ user: Account }>('/api/passkey/login/verify', { id, response })).user;
}

export const askForMore = () => postJSON<{ mailto: string; to: string; subject: string; body: string }>('/api/credits/request');

export interface AdminOverview {
  date: string;
  budget: number;
  monthSpent: number;
  allowance: { perPerson: number; active: number };
  users: (Account & { bonus: number; spentToday: number; lastSeen: string | null; createdAt: number })[];
  requests: { id: string; name: string; username: string; at: number; spentToday: number; allowance: number; status: 'pending' | 'approved' | 'declined'; granted?: number }[];
  /** people who forgot their password and asked for a link */
  resets: { id: string; userId: string; name: string; username: string; contact: string; at: number }[];
}
export async function adminOverview(): Promise<AdminOverview> {
  const r = await fetch('/api/admin/overview');
  if (!r.ok) throw new Error(`admin ${r.status}`);
  return r.json();
}
export type { Insights } from '../../worker/insights';
export async function adminInsights(days: 7 | 30 | 90): Promise<import('../../worker/insights').Insights> {
  const r = await fetch(`/api/admin/insights?days=${days}`);
  if (!r.ok) throw new Error(`admin ${r.status}`);
  return r.json();
}
export const makeResetLink = (userId: string) => postJSON<{ token: string }>(`/api/admin/reset/${encodeURIComponent(userId)}`);
export const closeResetAsk = (id: string) => postJSON<{ ok: true }>(`/api/admin/reset-asks/${encodeURIComponent(id)}/done`);
export const reviewRequest = (id: string, action: 'approve' | 'decline', amount?: number) => postJSON(`/api/admin/requests/${id}`, { action, amount });

const EMPTY_META: TutorMeta = { verdict: 'none', nailed: [], fix: [], highlightLines: [], next: 'stay' };

export function parseMeta(raw: string): TutorMeta {
  try {
    const m = JSON.parse(raw.trim());
    return {
      verdict: m.verdict ?? 'none',
      nailed: Array.isArray(m.nailed) ? m.nailed : [],
      fix: Array.isArray(m.fix) ? m.fix : [],
      highlightLines: Array.isArray(m.highlightLines) ? m.highlightLines.filter((n: unknown) => typeof n === 'number') : [],
      next: m.next ?? 'stay',
      feedback: m.feedback === true,
      report: typeof m.report === 'string' && m.report.trim() ? m.report.trim().slice(0, 1000) : undefined,
      slip: m.slip && /^[a-z0-9-]{3,40}$/.test(m.slip.key) && typeof m.slip.note === 'string' && typeof m.slip.tip === 'string' ? { key: m.slip.key, note: m.slip.note, tip: m.slip.tip } : undefined,
    };
  } catch {
    return EMPTY_META;
  }
}

/** Streams the tutor's reply text through onText (only the part before ␞), then resolves with text + meta. */
export async function askTutor(
  req: TutorAsk,
  onText: (delta: string) => void,
  signal?: AbortSignal,
): Promise<{ text: string; meta: TutorMeta }> {
  const body = JSON.stringify({ ...req, ...extras() });
  const send = () => fetch('/api/tutor', { method: 'POST', headers: { 'content-type': 'application/json' }, body, signal });
  // One quiet second try when the request never got through or the server stumbled (a dropped connection, a busy
  // moment, a restart during an update). Nothing has been shown or charged yet, so asking again is safe.
  let r: Response;
  try {
    r = await send();
    if (r.status === 429 || r.status >= 500) throw new ServerError('tutor', r.status);
  } catch (e) {
    if ((e as Error).name === 'AbortError' || signal?.aborted) throw e;
    noteError(`tutor: first try failed (${(e as Error).message}), trying again`);
    await new Promise((res) => setTimeout(res, 1200));
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    r = await send();
  }
  if (!r.ok || !r.body) return failed(r, 'tutor');
  const reader = r.body.getReader();
  const dec = new TextDecoder();
  let all = '';
  let emitted = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    all += dec.decode(value, { stream: true });
    const sep = all.indexOf(META_SEP);
    const visibleEnd = sep === -1 ? all.length : sep;
    if (visibleEnd > emitted) {
      onText(all.slice(emitted, visibleEnd));
      emitted = visibleEnd;
    }
  }
  const sep = all.indexOf(META_SEP);
  const text = (sep === -1 ? all : all.slice(0, sep)).trim();
  const meta = sep === -1 ? EMPTY_META : parseMeta(all.slice(sep + 1));
  if (meta.slip) heard(req.concept, meta.slip);
  return { text, meta };
}

/** Says whose progress a request is about, so another account signed in on this browser never gets it. */
const forWhom = (owner: string): Record<string, string> => (owner ? { 'x-progress-for': owner } : {});

export async function pullProgress(owner = ''): Promise<Progress | null> {
  try {
    const r = await fetch('/api/progress', { signal: timeout(6000), headers: forWhom(owner) });
    return r.ok ? ((await r.json()) as Progress | null) : null;
  } catch {
    return null;
  }
}

/** Save to the account. The server merges with what other devices saved; a signed-out session asks to sign in
 *  again (this device's copy is kept and merged back in on the next sign-in). */
export async function pushProgress(p: Progress, /** whose it is: another account signed in on this browser must never get it */ owner = '') {
  try {
    const r = await fetch('/api/progress', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', ...forWhom(owner) },
      body: JSON.stringify(p),
      keepalive: true, // still sent if the page is closing
    });
    if (r.status === 401) window.dispatchEvent(new Event('py-tutor:locked'));
    if (r.status === 409) window.dispatchEvent(new CustomEvent('py-tutor:locked', { detail: 'other' }));
  } catch {
    /* offline: IndexedDB copy is still there, next save retries */
  }
}
