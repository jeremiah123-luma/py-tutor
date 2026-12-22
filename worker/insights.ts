// Usage counts for the admin's "How it's going" page. The app sends feature names (and which lesson); the Ledger keeps
// one record per day; this file checks what comes in, adds it to a day, and turns days plus everyone's progress into
// the page's numbers. Admins and test accounts are never counted.

import { nyDate } from './budget';

export type Ev = { name: string; lesson?: string };
export type Err = { kind: string; msg: string };
/** One day: f = features (times, who), l = per lesson (feature -> times), e = errors by kind (times, who). */
export type DayUse = { f: Record<string, { n: number; u: string[] }>; l: Record<string, Record<string, number>>; e: Record<string, { n: number; u: string[] }> };
export type ErrLog = { at: number; kind: string; msg: string; userId: string };

const NAME = /^[a-z0-9:_-]{1,40}$/;
const LESSON = /^[a-z0-9-]{1,30}(\/[a-z0-9-]{1,40})?$/;

/** What the app sent, cleaned: only well-formed names, at most 80 events and 20 errors. */
export function cleanUsage(body: unknown): { events: Ev[]; errors: Err[] } {
  const b = (body ?? {}) as { events?: unknown; errors?: unknown };
  const events: Ev[] = [];
  for (const e of Array.isArray(b.events) ? b.events.slice(0, 80) : []) {
    const name = typeof e?.name === 'string' ? e.name : '';
    if (!NAME.test(name)) continue;
    const lesson = typeof e.lesson === 'string' && LESSON.test(e.lesson) ? e.lesson : undefined;
    events.push(lesson ? { name, lesson } : { name });
  }
  const errors: Err[] = [];
  for (const e of Array.isArray(b.errors) ? b.errors.slice(0, 20) : []) {
    const kind = String(e?.kind ?? '').toLowerCase().replace(/[^a-z0-9 _-]/g, '').trim().slice(0, 24);
    const msg = String(e?.msg ?? '').replace(/\s+/g, ' ').trim().slice(0, 200);
    if (kind && msg) errors.push({ kind, msg });
  }
  return { events, errors };
}

export function addToDay(day: DayUse | undefined, userId: string, events: Ev[], errors: Err[]): DayUse {
  const d: DayUse = day ?? { f: {}, l: {}, e: {} };
  const bump = (m: Record<string, { n: number; u: string[] }>, k: string) => {
    const r = (m[k] ??= { n: 0, u: [] });
    r.n++;
    if (!r.u.includes(userId)) r.u.push(userId);
  };
  for (const e of events) {
    bump(d.f, e.name);
    if (e.lesson) {
      const l = (d.l[e.lesson] ??= {});
      l[e.name] = (l[e.name] ?? 0) + 1;
    }
  }
  for (const e of errors) bump(d.e, e.kind);
  return d;
}

/** Takes one person out of a day (their account was deleted): their id goes, the counts stay. */
export function forget(day: DayUse, userId: string): DayUse {
  for (const m of [day.f, day.e]) for (const r of Object.values(m)) r.u = r.u.filter((x) => x !== userId);
  return day;
}

/** Each day's students, oldest day first: how many of them were back the next day, and at all in the next seven. */
export function comeBack(days: Set<string>[]): Insights['returns'] {
  const nextDay: [number, number] = [0, 0], week: [number, number] = [0, 0];
  days.forEach((today, i) => {
    if (i + 1 < days.length) {
      nextDay[1] += today.size;
      for (const u of today) if (days[i + 1].has(u)) nextDay[0]++;
    }
    // only days with a full week after them, so a recent day can't look worse than it is
    if (i + 7 < days.length) {
      week[1] += today.size;
      for (const u of today) if (days.slice(i + 1, i + 8).some((d) => d.has(u))) week[0]++;
    }
  });
  return { nextDay, week };
}

// The order a lesson goes in, for "where students stop".
export const STEPS = ['lesson:open', 'step:example', 'step:walkthrough', 'step:talkthrough', 'step:doit', 'step:mastered', 'step:quiz'] as const;

type SubP = { attempts?: number; mastered?: boolean };
type ProgressLike = { concepts?: Record<string, Record<string, SubP>>; quiz?: Record<string, Record<string, { best: number; of: number }>> } | null;

export interface Insights {
  days: number;
  dates: string[];
  /** people (not admins, not test accounts) who did anything in the range, and how many accounts there are */
  students: number;
  accounts: number;
  daily: { date: string; students: number; actions: number }[];
  /** Of the students active on a day, how many were back the next day, and within the next seven: [back, of]. */
  returns: { nextDay: [number, number]; week: [number, number] };
  features: { name: string; n: number; students: number }[];
  steps: { name: string; students: number }[];
  lessons: { key: string; opened: number; runs: number; checks: number; fails: number; hints: number; aiHints: number; started: number; mastered: number; quizTaken: number; quizAvg: number | null }[];
  errors: { kind: string; n: number; students: number }[];
  errlog: { at: number; kind: string; msg: string; who: string }[];
}

/**
 * The page's numbers. `days` is the range's day records (oldest first, missing days as undefined), `progress` is every
 * counted account's saved progress (all time), `names` is every counted account still here (id -> name).
 */
export function summarize(range: { date: string; day?: DayUse }[], progress: ProgressLike[], errlog: ErrLog[], names: Record<string, string>, accounts: number): Insights {
  // only people whose account is still here (a deleted account keeps its counts but not its place in "students")
  const here = (u: string) => u in names;
  const all = new Set<string>();
  const feat = new Map<string, { n: number; u: Set<string> }>();
  const errs = new Map<string, { n: number; u: Set<string> }>();
  const per = new Map<string, Record<string, number>>();
  const daily: Insights['daily'] = [];
  const who: Set<string>[] = [];
  for (const { date, day } of range) {
    const today = new Set<string>();
    let actions = 0;
    for (const [k, r] of Object.entries(day?.f ?? {})) {
      const f = feat.get(k) ?? { n: 0, u: new Set() };
      f.n += r.n;
      actions += r.n;
      for (const u of r.u.filter(here)) (f.u.add(u), today.add(u), all.add(u));
      feat.set(k, f);
    }
    for (const [k, r] of Object.entries(day?.e ?? {})) {
      const e = errs.get(k) ?? { n: 0, u: new Set() };
      e.n += r.n;
      for (const u of r.u.filter(here)) e.u.add(u);
      errs.set(k, e);
    }
    for (const [lesson, m] of Object.entries(day?.l ?? {})) {
      const t = per.get(lesson) ?? {};
      for (const [k, n] of Object.entries(m)) t[k] = (t[k] ?? 0) + n;
      per.set(lesson, t);
    }
    daily.push({ date, students: today.size, actions });
    who.push(today);
  }

  // lessons: what happened in the range, and where everyone stands now
  const keys = new Set<string>([...per.keys()].filter((k) => k.includes('/')));
  const stand = new Map<string, { started: number; mastered: number; quiz: number[] }>();
  for (const p of progress) {
    for (const [c, subs] of Object.entries(p?.concepts ?? {}))
      for (const [s, v] of Object.entries(subs ?? {})) {
        const k = `${c}/${s}`;
        keys.add(k);
        const r = stand.get(k) ?? { started: 0, mastered: 0, quiz: [] };
        if ((v?.attempts ?? 0) > 0 || v?.mastered) r.started++;
        if (v?.mastered) r.mastered++;
        stand.set(k, r);
      }
    for (const [c, subs] of Object.entries(p?.quiz ?? {}))
      for (const [s, q] of Object.entries(subs ?? {})) {
        if (!q || !(q.of > 0)) continue;
        const k = `${c}/${s}`;
        keys.add(k);
        const r = stand.get(k) ?? { started: 0, mastered: 0, quiz: [] };
        r.quiz.push(q.best / q.of);
        stand.set(k, r);
      }
  }
  const lessons = [...keys].map((key) => {
    const t = per.get(key) ?? {};
    const s = stand.get(key) ?? { started: 0, mastered: 0, quiz: [] };
    return {
      key,
      opened: t['lesson:open'] ?? 0,
      runs: t.run ?? 0,
      checks: (t['check:pass'] ?? 0) + (t['check:fail'] ?? 0),
      fails: t['check:fail'] ?? 0,
      hints: t['hint:written'] ?? 0,
      aiHints: t['hint:ai'] ?? 0,
      started: s.started,
      mastered: s.mastered,
      quizTaken: s.quiz.length,
      quizAvg: s.quiz.length ? s.quiz.reduce((a, b) => a + b, 0) / s.quiz.length : null,
    };
  });

  return {
    returns: comeBack(who),
    days: range.length,
    dates: range.map((r) => r.date),
    students: all.size,
    accounts,
    daily,
    features: [...feat].map(([name, r]) => ({ name, n: r.n, students: r.u.size })).sort((a, b) => b.n - a.n),
    steps: STEPS.map((name) => ({ name, students: feat.get(name)?.u.size ?? 0 })),
    lessons,
    errors: [...errs].map(([kind, r]) => ({ kind, n: r.n, students: r.u.size })).sort((a, b) => b.n - a.n),
    errlog: errlog
      .filter((e) => range.length && nyDate(new Date(e.at)) >= range[0].date)
      .slice(-25)
      .reverse()
      .map((e) => ({ at: e.at, kind: e.kind, msg: e.msg, who: names[e.userId] ?? 'someone' })),
  };
}
