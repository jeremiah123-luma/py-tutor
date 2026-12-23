// Merging progress from two devices (or an old tab and a new one). Used by the Worker on every save and by the
// app when it loads, so nothing earned anywhere is ever lost: mastery and the typed pass are kept if either side
// has them, and the side with more attempts on a lesson has the newer streak.
import type { LoopStep, Program, Progress, QuizScore, Spot, SubskillProgress, Tally } from '../types';
import { betterQuiz } from './quizScore';
import { CONCEPT_IDS, emptyConcepts } from '../curriculum/ids';

const CONCEPTS = CONCEPT_IDS;
const LOOP_STEPS = new Set(['define', 'example', 'walkthrough', 'talkthrough', 'feedback', 'doit', 'check', 'mastered', 'quiz']);

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const COUNTS = ['parts', 'right', 'run', 'best', 'code', 'clean'] as const;
const count = (x: unknown, max: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);

function cleanSub(v: unknown): SubskillProgress | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const n = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(1e6, Math.floor(x))) : 0);
  return { streak: n(o.streak), typedPass: o.typedPass === true, attempts: n(o.attempts), mastered: o.mastered === true };
}

/** Accept only the shape the app writes; anything else becomes empty progress instead of a crash later. */
export function cleanProgress(v: unknown): Progress {
  const out: Progress = { concepts: emptyConcepts<SubskillProgress>(), updatedAt: 0 };
  if (!v || typeof v !== 'object') return out;
  const o = v as Record<string, any>;
  const at = Number(o.updatedAt);
  out.updatedAt = Number.isFinite(at) ? Math.min(Math.max(0, at), Date.now() + 60_000) : 0; // a clock running ahead can't win forever
  for (const c of CONCEPTS) {
    const subs = o.concepts?.[c];
    if (!subs || typeof subs !== 'object') continue;
    for (const [k, sv] of Object.entries(subs).slice(0, 50)) {
      const s = cleanSub(sv);
      // names like toString or __proto__ would collide with built-in object properties
      if (s && /^[\w-]{1,40}$/.test(k) && !(k in Object.prototype)) out.concepts[c][k] = s;
    }
  }
  for (const c of CONCEPTS) {
    const qs = o.quiz?.[c];
    if (!qs || typeof qs !== 'object') continue;
    for (const [k, qv] of Object.entries(qs).slice(0, 50)) {
      const q = qv as Record<string, unknown> | null;
      const of = Number(q?.of), best = Number(q?.best);
      if (!/^[\w-]{1,40}$/.test(k) || k in Object.prototype) continue;
      if (!Number.isInteger(of) || !Number.isInteger(best) || of < 1 || of > 50 || best < 0 || best > of) continue;
      (out.quiz ??= {})[c] = { ...out.quiz[c], [k]: { best, of } satisfies QuizScore };
    }
  }
  for (const c of CONCEPTS) {
    const s = o.spots?.[c];
    if (!s || typeof s !== 'object' || typeof s.subskill !== 'string' || !/^[\w-]{1,40}$/.test(s.subskill) || !LOOP_STEPS.has(s.step)) continue;
    const n = (x: unknown, max: number) => (typeof x === 'number' && Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
    (out.spots ??= {})[c] = { subskill: s.subskill, step: s.step as LoopStep, slide: n(s.slide, 200), line: n(s.line, 500), at: n(s.at, Date.now() + 60_000) } satisfies Spot;
  }
  if (o.stars && typeof o.stars === 'object') {
    for (const [k, sv] of Object.entries(o.stars).slice(0, 300)) {
      const st = sv as Record<string, unknown> | null;
      const m = /^([\w-]{1,30})\/([\w-]{1,40})\/(\d{1,4})$/.exec(k);
      const at = Number(st?.at);
      if (!m || !(CONCEPTS as readonly string[]).includes(m[1]) || k in Object.prototype || typeof st?.on !== 'boolean' || !Number.isFinite(at)) continue;
      (out.stars ??= {})[k] = { on: st.on, at: Math.max(0, Math.min(at, Date.now() + 60_000)) };
    }
  }
  const id = (k: string) => /^[\w-]{1,60}$/.test(k) && !(k in Object.prototype);
  const time = (x: unknown) => Math.max(0, Math.min(Number(x) || 0, Date.now() + 60_000));
  const entries = (x: unknown, max: number) => (x && typeof x === 'object' ? Object.entries(x as Record<string, any>).slice(0, max).filter(([k]) => id(k)) : []);
  for (const [k, v] of entries(o.extraPassed, 300)) if (v === true) (out.extraPassed ??= {})[k] = true;
  for (const [k, v] of entries(o.extraBest, 60)) {
    const right = Number(v?.right), total = Number(v?.total);
    if (Number.isInteger(right) && Number.isInteger(total) && total > 0 && total <= 500 && right >= 0 && right <= total) (out.extraBest ??= {})[k] = { right, total };
  }
  for (const [k, v] of entries(o.misses, 800)) {
    const n = Math.floor(Number(v?.n));
    if (n >= 1 && typeof v?.fixed === 'boolean') (out.misses ??= {})[k] = { n: Math.min(n, 999), fixed: v.fixed, at: time(v.at) };
  }
  for (const [k, v] of entries(o.qstars, 500)) if (typeof v?.on === 'boolean') (out.qstars ??= {})[k] = { on: v.on, at: time(v.at) };
  for (const [k, v] of entries(o.slips, 200)) {
    const n = Math.floor(Number(v?.n));
    if (n >= 1 && (CONCEPTS as readonly string[]).includes(v?.concept) && typeof v.note === 'string' && typeof v.tip === 'string')
      (out.slips ??= {})[k] = { concept: v.concept, note: v.note.slice(0, 160), tip: v.tip.slice(0, 200), n: Math.min(n, 999), off: v.off === true, at: time(v.at) };
  }
  // a year and more of finished days; the newest are kept if there are ever too many
  if (o.days && typeof o.days === 'object')
    for (const [k, v] of Object.entries(o.days).sort(([a], [b]) => b.localeCompare(a)).slice(0, 1000)) if (v === true && /^\d{4}-\d{2}-\d{2}$/.test(k)) (out.days ??= {})[k] = true;
  if (o.taught && typeof o.taught === 'object')
    for (const [k, v] of Object.entries(o.taught).slice(0, 300)) if (v === true && /^[\w-]{1,30}\/[\w-]{1,40}$/.test(k)) (out.taught ??= {})[k] = true;
  if (o.parts && typeof o.parts === 'object')
    for (const [k, v] of Object.entries(o.parts).slice(0, 300)) {
      const n = Math.floor(Number(v));
      if (n >= 1 && n <= 4 && /^[\w-]{1,30}\/[\w-]{1,40}$/.test(k)) (out.parts ??= {})[k] = n;
    }
  if (o.tally && typeof o.tally === 'object') {
    const days = Object.entries(o.tally as Record<string, any>).filter(([k, v]) => DAY.test(k) && v && typeof v === 'object').sort(([a], [b]) => b.localeCompare(a)).slice(0, 400);
    days.forEach(([k, v], i) => {
      const t: Tally = { pts: count(v.pts, 5000) };
      if (i < 14) {
        for (const f of COUNTS) if (count(v[f], 5000)) t[f] = count(v[f], 5000);
        if (v.quest === true) t.quest = true;
      }
      (out.tally ??= {})[k] = t;
    });
  }
  if (o.aim && count(o.aim.n, 366) >= 2) out.aim = { n: count(o.aim.n, 366), at: time(o.aim.at) };
  for (const [k, v] of entries(o.shown, 200)) if (v === true) (out.shown ??= {})[k] = true;
  if (o.wear && typeof o.wear.hat === 'string' && /^[a-z]{0,20}$/.test(o.wear.hat)) out.wear = { hat: o.wear.hat, at: time(o.wear.at) };
  const prog = (x: any): Program | null => (x && typeof x.code === 'string' && x.code.trim() && typeof x.key === 'string' && /^[\w-]{1,30}\/[\w-]{1,40}$/.test(x.key) ? { code: x.code.slice(0, PROGRAM_MAX), key: x.key, at: time(x.at) } : null);
  const first = prog(o.programs?.first), last = prog(o.programs?.last);
  if (first && last) out.programs = { first, last };
  if (o.freezes && typeof o.freezes === 'object')
    for (const [k, v] of Object.entries(o.freezes).sort(([, a], [, b]) => String(b).localeCompare(String(a))).slice(0, 120)) if (/^(unit|week|aim)-[\w-]{1,30}$/.test(k) && typeof v === 'string' && DAY.test(v)) (out.freezes ??= {})[k] = v;
  const l = o.last;
  if (l && CONCEPTS.includes(l.concept) && typeof l.subskill === 'string' && l.subskill.length <= 40 && LOOP_STEPS.has(l.step))
    out.last = { concept: l.concept, subskill: l.subskill, step: l.step };
  return out;
}

function mergeSub(a: SubskillProgress | undefined, b: SubskillProgress | undefined): SubskillProgress {
  if (!a) return b!;
  if (!b) return a;
  const newer = b.attempts > a.attempts || (b.attempts === a.attempts && b.streak > a.streak) ? b : a;
  return {
    streak: newer.streak,
    typedPass: a.typedPass || b.typedPass,
    attempts: Math.max(a.attempts, b.attempts),
    mastered: a.mastered || b.mastered,
  };
}

const own = <T,>(o: Record<string, T> | undefined, k: string) => (o && Object.hasOwn(o, k) ? o[k] : undefined);

export function mergeProgress(a: Progress, b: Progress): Progress {
  const out: Progress = { concepts: emptyConcepts<SubskillProgress>(), updatedAt: Math.max(a.updatedAt, b.updatedAt) };
  for (const c of CONCEPTS) {
    const keys = new Set([...Object.keys(a.concepts[c] ?? {}), ...Object.keys(b.concepts[c] ?? {})]);
    for (const k of keys) out.concepts[c][k] = mergeSub(own(a.concepts[c], k), own(b.concepts[c], k));
  }
  for (const c of CONCEPTS) {
    const qa = a.quiz?.[c], qb = b.quiz?.[c];
    const keys = new Set([...Object.keys(qa ?? {}), ...Object.keys(qb ?? {})]);
    for (const k of keys) {
      const best = betterQuiz(own(qa, k), own(qb, k));
      if (best) (out.quiz ??= {})[c] = { ...out.quiz[c], [k]: best };
    }
  }
  for (const c of CONCEPTS) {
    const sa = a.spots?.[c], sb = b.spots?.[c];
    const s = sa && sb ? (sb.at >= sa.at ? sb : sa) : (sa ?? sb); // the most recent stopping place wins
    if (s) (out.spots ??= {})[c] = s;
  }
  const last = (b.updatedAt >= a.updatedAt ? b.last : a.last) ?? a.last ?? b.last;
  if (last) out.last = last;
  // stars: the newest star or unstar of each problem wins
  for (const k of new Set([...Object.keys(a.stars ?? {}), ...Object.keys(b.stars ?? {})])) {
    const sa = own(a.stars, k), sb = own(b.stars, k);
    const s = sa && sb ? (sb.at >= sa.at ? sb : sa) : (sa ?? sb);
    if (s) (out.stars ??= {})[k] = s;
  }
  for (const k of new Set([...Object.keys(a.extraPassed ?? {}), ...Object.keys(b.extraPassed ?? {})])) (out.extraPassed ??= {})[k] = true;
  for (const k of new Set([...Object.keys(a.extraBest ?? {}), ...Object.keys(b.extraBest ?? {})])) {
    const x = own(a.extraBest, k), y = own(b.extraBest, k);
    // more right answers wins; a set that has since grown keeps the newer total
    (out.extraBest ??= {})[k] = x && y ? (y.right >= x.right ? y : x) : (x ?? y)!;
  }
  for (const k of new Set([...Object.keys(a.days ?? {}), ...Object.keys(b.days ?? {})])) (out.days ??= {})[k] = true;
  for (const k of new Set([...Object.keys(a.taught ?? {}), ...Object.keys(b.taught ?? {})])) (out.taught ??= {})[k] = true;
  for (const k of new Set([...Object.keys(a.parts ?? {}), ...Object.keys(b.parts ?? {})])) (out.parts ??= {})[k] = Math.max(own(a.parts, k) ?? 0, own(b.parts, k) ?? 0);
  // a day on two devices: the higher of each number, never the sum (each device already started from the other's copy)
  for (const k of new Set([...Object.keys(a.tally ?? {}), ...Object.keys(b.tally ?? {})])) {
    const x = own(a.tally, k), y = own(b.tally, k);
    if (!x || !y) {
      (out.tally ??= {})[k] = (x ?? y)!;
      continue;
    }
    const t: Tally = { pts: Math.max(x.pts, y.pts) };
    for (const f of COUNTS) if (x[f] || y[f]) t[f] = Math.max(x[f] ?? 0, y[f] ?? 0);
    if (x.quest || y.quest) t.quest = true;
    // a run ended by a miss stays ended: the side that has answered more is the newer one
    if (x.run !== y.run) t.run = ((y.right ?? 0) >= (x.right ?? 0) && b.updatedAt >= a.updatedAt ? y.run : x.run) ?? 0;
    (out.tally ??= {})[k] = t;
  }
  const aim = a.aim && b.aim ? (b.aim.at >= a.aim.at ? b.aim : a.aim) : (a.aim ?? b.aim);
  if (aim) out.aim = aim;
  for (const k of new Set([...Object.keys(a.shown ?? {}), ...Object.keys(b.shown ?? {})])) (out.shown ??= {})[k] = true;
  const wear = a.wear && b.wear ? (b.wear.at >= a.wear.at ? b.wear : a.wear) : (a.wear ?? b.wear);
  if (wear) out.wear = wear;
  if (a.programs || b.programs) {
    const x = a.programs ?? b.programs!, y = b.programs ?? a.programs!;
    out.programs = { first: x.first.at <= y.first.at ? x.first : y.first, last: y.last.at >= x.last.at ? y.last : x.last };
  }
  // a freeze is earned once, on the first day either side has for it
  for (const k of new Set([...Object.keys(a.freezes ?? {}), ...Object.keys(b.freezes ?? {})])) (out.freezes ??= {})[k] = [own(a.freezes, k), own(b.freezes, k)].filter((d): d is string => !!d).sort()[0]!;
  for (const f of ['misses', 'qstars', 'slips'] as const) {
    for (const k of new Set([...Object.keys(a[f] ?? {}), ...Object.keys(b[f] ?? {})])) {
      const x = own<{ at: number }>(a[f], k), y = own<{ at: number }>(b[f], k);
      const newest = x && y ? (y.at >= x.at ? y : x) : (x ?? y);
      ((out[f] ??= {}) as Record<string, unknown>)[k] = newest;
    }
  }
  return out;
}

/** Longer programs are cut here, so an account stays small. */
export const PROGRAM_MAX = 2000;
const SYNCED = ['concepts', 'quiz', 'stars', 'extraPassed', 'extraBest', 'misses', 'qstars', 'slips', 'days', 'taught', 'parts', 'tally', 'freezes', 'aim', 'shown', 'programs', 'wear'] as const;
export const sameProgress = (a: Progress, b: Progress) => SYNCED.every((f) => JSON.stringify(a[f] ?? {}) === JSON.stringify(b[f] ?? {}));
