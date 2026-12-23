// What the big moments are, when each one is due, and the rule that keeps them special: after a finished part there is
// the done screen and then one moment at most. Anything else that is due waits for the next part.
import type { Concept, ConceptId, Progress } from '../types';
import { PARTS, partsDone } from '../loop/bites';
import { dayKey, daysAway, type Days } from '../loop/daily';
import { chestOpened, isMilestone } from '../loop/points';
import { isPerfect } from '../loop/quizScore';
import { VERSIONS } from './game';

type Course = Pick<Concept, 'id' | 'lessons'>[];

// ---------- your version number ----------

const lessonDone = (p: Progress, c: ConceptId, s: string) => partsDone(p, c, s) >= PARTS;
export function unitCount(p: Progress, course: Course, id: ConceptId): { done: number; of: number } {
  const ls = course.find((c) => c.id === id)?.lessons ?? [];
  return { done: ls.filter((l) => lessonDone(p, id, l.subskill)).length, of: ls.length };
}
export const unitDone = (p: Progress, course: Course, id: ConceptId) => {
  const { done, of } = unitCount(p, course, id);
  return of > 0 && done === of;
};
/** 2.4: two versions of the game earned, and four tenths of the way to the third. Only the next one counts, so the
 *  number never promises something that isn't there; lessons done ahead are waiting when it gets to them. */
export function version(p: Progress, course: Course): { major: number; minor: number; label: string; left: number; /** lessons in the version being worked on */ of: number } {
  let major = 0;
  while (major < VERSIONS.length && VERSIONS[major]!.units.every((u) => unitDone(p, course, u))) major++;
  const next = VERSIONS[major];
  if (!next) return { major, minor: 0, label: `${major}.0`, left: 0, of: 1 };
  const n = next.units.map((u) => unitCount(p, course, u)), done = n.reduce((a, x) => a + x.done, 0), of = n.reduce((a, x) => a + x.of, 0);
  const minor = Math.min(9, Math.floor((done / Math.max(1, of)) * 10));
  return { major, minor, label: `${major}.${minor}`, left: of - done, of };
}

// ---------- the chest: how well the unit went, never luck ----------

export const CHESTS = [
  { name: 'Silver', pts: 20 },
  { name: 'Blue', pts: 25 },
  { name: 'Violet', pts: 30 },
  { name: 'Prism', pts: 40 },
] as const;
export function chestFor(p: Progress, course: Course, id: ConceptId): { level: 0 | 1 | 2 | 3; perfect: number; of: number } {
  const ls = course.find((c) => c.id === id)?.lessons ?? [];
  const perfect = ls.filter((l) => isPerfect(p.quiz?.[id]?.[l.subskill])).length, k = ls.length ? perfect / ls.length : 0;
  return { level: k === 1 ? 3 : k >= 0.6 ? 2 : k >= 0.3 ? 1 : 0, perfect, of: ls.length };
}

// ---------- the streak goal ----------

export const AIMS = [3, 7, 14, 30, 50, 100] as const;
/** The four on offer: the first ones past where the streak is now. */
export const aimsFrom = (streak: number) => {
  const next = AIMS.filter((n) => n > streak);
  return next.length ? next.slice(0, 4) : [Math.ceil((streak + 1) / 100) * 100];
};
export const withAim = (p: Progress, n: number): Progress => ({ ...p, aim: { n, at: Date.now() }, updatedAt: Date.now() });
const metKey = (a: { n: number; at: number }) => `aim-met-${a.at}`;
/** The goal they are going for now: one already reached doesn't count. */
export const aimNow = (p: Progress) => (p.aim && !p.shown?.[metKey(p.aim)] ? p.aim : undefined);
/** Reached: a streak freeze, once. */
export const meetAim = (p: Progress, day: string = dayKey()): Progress => (p.aim && !p.freezes?.[`aim-${p.aim.at}`] ? { ...p, freezes: { ...p.freezes, [`aim-${p.aim.at}`]: day }, updatedAt: Date.now() } : p);

// ---------- Snow days ----------

export const SNOW = ['the first coil', 'the second coil', 'his neck', 'his head', 'two eyes', 'a carrot nose', 'a smile', 'a scarf', 'a hat'] as const;
/** Snow falls from December 15 to January 15. Named by the winter it starts in. */
export function winter(day: string = dayKey()): { id: string; from: string; to: string } | null {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const start = m === 12 && d >= 15 ? y : m === 1 && d <= 15 ? y - 1 : 0;
  return start ? { id: `snow-${start}`, from: `${start}-12-15`, to: `${start + 1}-01-15` } : null;
}
/** Pieces of the snow Pip so far: one for every part finished while it snows. */
export function snowPieces(p: Progress, day: string = dayKey()): number {
  const w = winter(day);
  if (!w) return 0;
  return Math.min(SNOW.length, Object.entries(p.tally ?? {}).reduce((n, [d, t]) => (d >= w.from && d <= w.to ? n + (t.parts ?? 0) : n), 0));
}

// ---------- which moment comes next ----------

export type Moment =
  | { kind: 'lit' }
  | { kind: 'chest'; unit: ConceptId }
  | { kind: 'version'; n: number }
  | { kind: 'aim-met'; n: number; at: number }
  | { kind: 'milestone'; n: number }
  /** after: when the last goal was picked, so "Not now" is asked once per goal */
  | { kind: 'aim'; after: number }
  | { kind: 'snow' }
  | { kind: 'picture'; n: number }
  /** a freeze was spent on this day */
  | { kind: 'saved'; day: string }
  /** every unit is done */
  | { kind: 'grad' }
  /** the only one that isn't after a part: they opened the app after a few days away */
  | { kind: 'back'; missed: number; last: string };

export const PICTURES = 7;
export const seen = (p: Progress, k: string) => !!p.shown?.[k];
export const markShown = (p: Progress, k: string): Progress => ({ ...p, shown: { ...p.shown, [k]: true }, updatedAt: Date.now() });

/** The name a moment is remembered by, once shown. */
export function momentKey(m: Moment, day: string = dayKey()): string {
  if (m.kind === 'chest') return `chest-${m.unit}`;
  if (m.kind === 'version') return `version-${m.n}`;
  if (m.kind === 'aim-met') return metKey(m);
  if (m.kind === 'aim') return `aim-${m.after}`;
  // a streak that starts over is lit again
  if (m.kind === 'lit') return `lit-${day}`;
  if (m.kind === 'milestone') return `days-${m.n}`;
  if (m.kind === 'picture') return `pic-${m.n}`;
  if (m.kind === 'snow') return winter(day)?.id ?? 'snow';
  if (m.kind === 'saved') return `saved-${m.day}`;
  if (m.kind === 'back') return `back-${m.last}`;
  if (m.kind === 'grad') return 'grad';
  return '';
}

/** Three missed days or more: Pip has gone to sleep. Once for each time away. */
export const AWAY = 3;
export function backMoment(p: Progress, today: Date = new Date()): Moment | null {
  const m: Moment = { kind: 'back', ...daysAway(p.days as Days | undefined, today) };
  return m.missed >= AWAY && !seen(p, momentKey(m)) ? m : null;
}
/** The weekday a missed day fell on, as you'd say it. */
export const sayDay = (day: string, today: string = dayKey()) => {
  const d = new Date(`${day}T12:00:00`), ago = Math.round((new Date(`${today}T12:00:00`).getTime() - d.getTime()) / 86_400_000);
  return ago === 1 ? 'yesterday' : d.toLocaleDateString('en-US', { weekday: 'long' });
};

/**
 * The one moment to show after a part, or none. Biggest first; the rest are still due after the next part.
 */
export function nextMoment(p: Progress, course: Course, s: { streak: number; doneToday: boolean; /** the last day a freeze was used on, if this streak used one */ spent?: string; day?: string }): Moment | null {
  const day = s.day ?? dayKey(), fresh = (m: Moment) => !seen(p, momentKey(m, day)), on = s.doneToday, goal = aimNow(p);
  const chest = course.find((c) => unitDone(p, course, c.id) && !chestOpened(p, c.id));
  const v = version(p, course).major;
  // old news isn't worth stopping them for
  const lately = !!s.spent && new Date(`${day}T12:00:00`).getTime() - new Date(`${s.spent}T12:00:00`).getTime() < 7 * 86_400_000;
  const due: (Moment | false | undefined)[] = [
    on && s.streak === 1 && { kind: 'lit' },
    on && lately && { kind: 'saved', day: s.spent! },
    chest && { kind: 'chest', unit: chest.id },
    v > 0 && { kind: 'version', n: v },
    course.length > 0 && course.every((c) => unitDone(p, course, c.id)) && { kind: 'grad' },
    on && goal && s.streak >= goal.n && { kind: 'aim-met', ...goal },
    on && s.streak > PICTURES && isMilestone(s.streak) && { kind: 'milestone', n: s.streak },
    on && s.streak >= 2 && !goal && { kind: 'aim', after: p.aim?.at ?? 0 },
    snowPieces(p, day) === SNOW.length && { kind: 'snow' },
    on && s.streak >= 2 && s.streak <= PICTURES && { kind: 'picture', n: s.streak },
  ];
  return due.find((m): m is Moment => !!m && fresh(m)) ?? null;
}
