// Points, the daily quest and streak freezes. Points are only ever for finished work. Opening a unit's chest, or
// reaching a streak goal, puts a streak freeze in the bank (three at most).
import type { ConceptId, Progress, Tally } from '../types';
import { dayKey } from './daily';

export const PTS = { part: 10, clean: 5, write: 10, set: 10, extra: 10, quest: 20 } as const;
/** Streak lengths that get a moment of their own. */
export const MILESTONES = [3, 7, 14, 30, 50, 100, 200, 365];
export const isMilestone = (n: number) => MILESTONES.includes(n);
export const nextMilestone = (n: number) => MILESTONES.find((m) => m > n);

/** A Quick check pays the first time it is finished, and once more in full when a retry gets every question. After a perfect score, doing it again is only practice. */
export function quizPoints(before: { best: number; of: number } | undefined, right: number, of: number): number {
  if (!before) return Math.min(PTS.set, right);
  if (before.best >= before.of || right < of) return 0;
  return Math.min(PTS.set, right);
}

const EMPTY: Tally = { pts: 0 };
const noon = (day: string) => new Date(`${day}T12:00:00`);
export const tallyOf = (p: Progress, day: string = dayKey()): Tally => p.tally?.[day] ?? EMPTY;

/** The Monday that starts a day's week. */
export function weekStart(day: string = dayKey()): string {
  const d = noon(day);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return dayKey(d);
}
export function weekPoints(p: Progress, day: string = dayKey()): number {
  const d = noon(weekStart(day));
  let n = 0;
  for (let i = 0; i < 7; i++, d.setDate(d.getDate() + 1)) n += tallyOf(p, dayKey(d)).pts;
  return n;
}
export const totalPoints = (p: Progress) => Object.values(p.tally ?? {}).reduce((n, t) => n + t.pts, 0);

// ---------- the daily quest ----------

export interface Quest {
  id: string;
  title: string;
  of: number;
  have: (t: Tally) => number;
}
/** Every one can be done by anybody, on any lesson. Neighbours differ, so two days running never ask the same thing. */
export const QUESTS: Quest[] = [
  { id: 'parts', title: 'Finish 2 parts', of: 2, have: (t) => t.parts ?? 0 },
  { id: 'right', title: 'Get 8 answers right', of: 8, have: (t) => t.right ?? 0 },
  { id: 'code', title: 'Write code that passes its tests', of: 1, have: (t) => t.code ?? 0 },
  { id: 'run', title: 'Get 5 in a row right', of: 5, have: (t) => t.best ?? 0 },
  { id: 'clean', title: 'Finish a part with no misses', of: 1, have: (t) => t.clean ?? 0 },
  { id: 'pts', title: 'Earn 30 points', of: 30, have: (t) => t.pts },
];
export function questFor(day: string = dayKey()): Quest {
  const n = Math.round(noon(day).getTime() / 86_400_000);
  return QUESTS[((n % QUESTS.length) + QUESTS.length) % QUESTS.length]!;
}

// ---------- earning ----------

export interface Earned {
  pts?: number;
  parts?: number;
  code?: number;
  clean?: number;
  /** a short question was answered: right or not */
  answer?: boolean;
}

/** Adds what was just done to today, and pays out the quest the moment it is reached. */
export function earn(p: Progress, e: Earned, day: string = dayKey()): Progress {
  const t: Tally = { ...tallyOf(p, day) };
  t.pts += e.pts ?? 0;
  if (e.parts) t.parts = (t.parts ?? 0) + e.parts;
  if (e.code) t.code = (t.code ?? 0) + e.code;
  if (e.clean) t.clean = (t.clean ?? 0) + e.clean;
  if (e.answer !== undefined) {
    t.run = e.answer ? (t.run ?? 0) + 1 : 0;
    if (e.answer) t.right = (t.right ?? 0) + 1;
    t.best = Math.max(t.best ?? 0, t.run);
  }
  const q = questFor(day);
  if (!t.quest && q.have(t) >= q.of) {
    t.quest = true;
    t.pts += PTS.quest;
  }
  return { ...p, tally: { ...p.tally, [day]: t }, updatedAt: Date.now() };
}

/** What changed between two copies of today, for the little pop-up that says so. */
export function news(before: Progress, after: Progress, day: string = dayKey()): { quest?: Quest } {
  return { quest: !tallyOf(before, day).quest && tallyOf(after, day).quest ? questFor(day) : undefined };
}

// ---------- a unit's chest ----------

export const chestKey = (c: ConceptId) => `unit-${c}`;
export const chestOpened = (p: Progress, c: ConceptId) => !!p.freezes?.[chestKey(c)];
export function openChest(p: Progress, c: ConceptId, pts: number, day: string = dayKey()): Progress {
  if (chestOpened(p, c)) return p;
  return earn({ ...p, freezes: { ...p.freezes, [chestKey(c)]: day } }, { pts }, day);
}

/** The days freezes were earned on, for the streak. */
export const frozenBank = (p: Progress): string[] => Object.values(p.freezes ?? {});
