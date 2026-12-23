// Mastery model + persistence (IndexedDB first, mirrored to the Worker).
import { del, get, set } from 'idb-keyval';
import type { ConceptId, LoopStep, Progress, QuizScore, SubskillProgress } from '../types';
import { pullProgress, pushProgress } from './api';
import { cleanProgress, mergeProgress, sameProgress } from './mergeProgress';
import { betterQuiz } from './quizScore';
import { emptyConcepts } from '../curriculum/ids';
import { dayKey } from './daily';
export { betterQuiz, isPerfect } from './quizScore';

const KEY = 'progress-v1';
let who = '';
/** Progress on this device is kept per account, so two people sharing a laptop don't mix. */
export function setProgressUser(id: string) {
  who = id;
}
const localKey = () => (who ? `${KEY}:${who}` : KEY);

export function emptyProgress(): Progress {
  return { concepts: emptyConcepts<SubskillProgress>(), updatedAt: 0 };
}

export function sub(p: Progress, c: ConceptId, s: string): SubskillProgress {
  return p.concepts[c]?.[s] ?? { streak: 0, typedPass: false, attempts: 0, mastered: false };
}

/**
 * Record one graded attempt.
 * clean = passed on the first try of this round without hints.
 * Mastered = 2 clean passes in a row, at least one typed.
 */
export function record(
  p: Progress,
  c: ConceptId,
  s: string,
  r: { passed: boolean; clean: boolean; typed: boolean },
): Progress {
  const cur = sub(p, c, s);
  const streak = r.passed && r.clean ? cur.streak + 1 : r.passed ? cur.streak : 0;
  const typedPass = cur.typedPass || (r.passed && r.typed);
  const next: SubskillProgress = {
    streak,
    typedPass,
    attempts: cur.attempts + 1,
    mastered: cur.mastered || (streak >= 2 && typedPass),
  };
  const out = { ...p, concepts: { ...p.concepts, [c]: { ...p.concepts[c], [s]: next } }, updatedAt: Date.now() };
  return r.passed ? withToday(out) : out;
}

export function quizScore(p: Progress, c: ConceptId, s: string): QuizScore | undefined {
  const q = p.quiz?.[c];
  return q && Object.hasOwn(q, s) ? q[s] : undefined;
}

/** Save one finished Quick check, keeping the best. */
export function recordQuiz(p: Progress, c: ConceptId, s: string, right: number, of: number): Progress {
  const best = betterQuiz(quizScore(p, c, s), { best: right, of });
  return withToday({ ...p, quiz: { ...p.quiz, [c]: { ...p.quiz?.[c], [s]: best! } }, updatedAt: Date.now() });
}

export function withLast(p: Progress, concept: ConceptId, subskill: string, step: LoopStep, line = 0): Progress {
  const prev = p.spots?.[concept];
  // the Learn slide he was on is kept while he's still on Learn in the same lesson
  const slide = prev && prev.subskill === subskill && prev.step === 'define' && step === 'define' ? prev.slide : 0;
  const at = Date.now();
  return { ...p, last: { concept, subskill, step }, spots: { ...p.spots, [concept]: { subskill, step, slide, line, at } }, updatedAt: at };
}

/** Remember which Learn slide he is on. */
export function withSlide(p: Progress, concept: ConceptId, subskill: string, slide: number): Progress {
  const prev = p.spots?.[concept];
  if (!prev || prev.subskill !== subskill || prev.step !== 'define' || prev.slide === slide) return p;
  const at = Date.now();
  return { ...p, spots: { ...p.spots, [concept]: { ...prev, slide, at } }, updatedAt: at };
}

/** Where to pick a lesson back up, if he stopped part-way through this exact lesson. */
export function spotFor(p: Progress, concept: ConceptId, subskill: string) {
  const s = p.spots?.[concept];
  return s && s.subskill === subskill ? s : undefined;
}

export async function loadProgress(): Promise<Progress> {
  let local: Progress | undefined;
  try {
    local = await get<Progress>(localKey());
  } catch {
    /* IndexedDB blocked */
  }
  const owner = who;
  const remote = await pullProgress(owner);
  // Merge, never pick one: this device may have earned things the account copy doesn't have yet (offline, or a
  // session that expired), and the account may have things from another device.
  const r = remote ? cleanProgress(remote) : null;
  const merged = mergeProgress(local ? cleanProgress(local) : emptyProgress(), r ?? emptyProgress());
  if (local && (!r || !sameProgress(merged, r))) void pushProgress(merged, owner);
  return merged;
}

// Uploads wait for a short pause (clicking through steps saves several times a second, and the server's store
// takes about one write a second per account). The newest copy always wins, and leaving the page sends it at once.
let pending: Progress | null = null;
let pendingFor = '';
let timer: ReturnType<typeof setTimeout> | undefined;
function flush(): Promise<void> {
  clearTimeout(timer);
  if (!pending) return Promise.resolve();
  const p = pending;
  pending = null;
  return pushProgress(p, pendingFor);
}
/** Send any waiting progress now (before signing out, so it lands in the right account). */
export const flushProgress = () => flush();
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => void flush());
  document.addEventListener('visibilitychange', () => void (document.visibilityState === 'hidden' && flush()));
}

// Two tabs open on one account: each hears what the other just saved, so both count on from the same numbers.
const tabs = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel('py-tutor-progress') : null;
export function onOtherTab(fn: (p: Progress) => void): () => void {
  const hear = (e: MessageEvent<{ who: string; p: Progress }>) => {
    if (who && e.data?.who === who) fn(cleanProgress(e.data.p));
  };
  tabs?.addEventListener('message', hear);
  return () => tabs?.removeEventListener('message', hear);
}

/** Back on this device after a while away: what the account has now (null when it can't be reached). */
export async function latestProgress(): Promise<Progress | null> {
  const remote = await pullProgress(who);
  return remote ? cleanProgress(remote) : null;
}

/** Drop this account's copy of its progress from this device (and anything still waiting to upload). */
export async function forgetLocalProgress() {
  pending = null;
  clearTimeout(timer);
  try {
    await del(localKey());
  } catch {
    /* IndexedDB blocked */
  }
}

export async function saveProgress(p: Progress) {
  try {
    await set(localKey(), p);
  } catch {
    /* ignore */
  }
  pending = p;
  pendingFor = who;
  tabs?.postMessage({ who, p });
  clearTimeout(timer);
  timer = setTimeout(() => void flush(), 1200);
}

/** Subskills that were attempted but not mastered come back first. */
export function reviewQueue(p: Progress): { concept: ConceptId; subskill: string }[] {
  const out: { concept: ConceptId; subskill: string }[] = [];
  for (const c of Object.keys(p.concepts) as ConceptId[]) {
    for (const [s, v] of Object.entries(p.concepts[c])) if (v.attempts > 0 && !v.mastered) out.push({ concept: c, subskill: s });
  }
  return out;
}

/** The key a starred Try it problem is kept under: the lesson, and which extra problem (0 = the lesson's own). */
export const starKey = (concept: ConceptId, subskill: string, more = 0) => `${concept}/${subskill}/${more}`;

/** Star a Try it problem to redo from scratch later, or take the star off. */
export function withStar(p: Progress, key: string, on: boolean): Progress {
  const at = Date.now();
  return { ...p, stars: { ...p.stars, [key]: { on, at } }, updatedAt: at };
}

/** The starred problems, newest star first. */
export function starredKeys(p: Progress): { concept: ConceptId; subskill: string; more: number; key: string }[] {
  return Object.entries(p.stars ?? {})
    .filter(([, s]) => s.on)
    .sort((x, y) => y[1].at - x[1].at)
    .map(([key]) => {
      const [concept, subskill, more] = key.split('/');
      return { concept: concept as ConceptId, subskill: subskill!, more: Number(more) || 0, key };
    });
}

/** Remember a short question's answer: wrong ones are kept for review until a later answer is right. */
export function withAnswer(p: Progress, id: string, correct: boolean): Progress {
  const cur = p.misses?.[id];
  if (correct && (!cur || cur.fixed)) return p;
  const at = Date.now();
  return { ...p, misses: { ...p.misses, [id]: { n: (cur?.n ?? 0) + (correct ? 0 : 1), fixed: correct, at } }, updatedAt: at };
}

/** Something was finished today (a passed check, a quiz, a practice set): the day counts toward the streak. */
export function withToday(p: Progress, day: string = dayKey()): Progress {
  return p.days?.[day] ? p : { ...p, days: { ...p.days, [day]: true }, updatedAt: Date.now() };
}

export function withDay(p: Progress, day: string, lesson: string): Progress {
  if (p.days?.[day] && p.taught?.[lesson]) return p;
  return { ...p, days: { ...p.days, [day]: true }, taught: { ...p.taught, [lesson]: true }, updatedAt: Date.now() };
}

export function withQuestionStar(p: Progress, id: string, on: boolean): Progress {
  const at = Date.now();
  return { ...p, qstars: { ...p.qstars, [id]: { on, at } }, updatedAt: at };
}

/** The questions to go over again: still wrong (most often missed first), then starred. */
export function reviewIds(p: Progress): string[] {
  const missed = Object.entries(p.misses ?? {}).filter(([, m]) => !m.fixed).sort((a, b) => b[1].n - a[1].n || b[1].at - a[1].at).map(([id]) => id);
  const starred = Object.entries(p.qstars ?? {}).filter(([, s]) => s.on).sort((a, b) => b[1].at - a[1].at).map(([id]) => id);
  return [...new Set([...missed, ...starred])];
}

export function withExtraPassed(p: Progress, more: number): Progress {
  if (p.extraPassed?.[more]) return p;
  return { ...p, extraPassed: { ...p.extraPassed, [more]: true }, updatedAt: Date.now() };
}

/** The Practice test's best score is kept beside the Extra practice sets', under this name. */
export const PRACTICE_TEST = 'practice-test';

export function withExtraBest(p: Progress, set: string, right: number, total: number): Progress {
  const was = p.extraBest?.[set];
  if (was && right < was.right) return p;
  return { ...p, extraBest: { ...p.extraBest, [set]: { right, total } }, updatedAt: Date.now() };
}

export function withSlip(p: Progress, concept: ConceptId, slip: { key: string; note: string; tip: string }): Progress {
  const cur = p.slips?.[slip.key];
  const at = Date.now();
  return { ...p, slips: { ...p.slips, [slip.key]: { concept, note: slip.note, tip: slip.tip, n: (cur?.n ?? 0) + 1, off: false, at } }, updatedAt: at };
}

export function withoutSlip(p: Progress, key: string): Progress {
  const cur = p.slips?.[key];
  if (!cur) return p;
  const at = Date.now();
  return { ...p, slips: { ...p.slips, [key]: { ...cur, off: true, at } }, updatedAt: at };
}

/** The mistakes made more than once, most frequent first. */
export function repeatSlips(p: Progress) {
  return Object.entries(p.slips ?? {})
    .filter(([, s]) => !s.off && s.n >= 2)
    .sort((a, b) => b[1].n - a[1].n || b[1].at - a[1].at)
    .map(([key, s]) => ({ key, ...s }));
}
