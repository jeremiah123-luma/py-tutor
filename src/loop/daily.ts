// "Today's 3 minutes": which day it is, how long the streak is, and what today's short session asks. A day is the
// student's own calendar day (their device's time zone), written "2026-12-22".

export type Days = Record<string, true>;

export function dayKey(d: Date = new Date()): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

/** The day `n` days before (noon, so a clock change can't skip or repeat a day). */
function back(today: Date, n: number): string {
  return dayKey(new Date(today.getFullYear(), today.getMonth(), today.getDate() - n, 12));
}

/** Freezes kept at once; any earned past that are lost. */
export const BANK = 3;

/**
 * Days finished in a row. Today not being done yet doesn't break it. One missed day is forgiven, at most once in any
 * seven days; any other missed day uses up a freeze, if one was earned before it. Missed days aren't counted.
 * `earned` is the day each freeze was earned on. `spent`: the missed days that used one up, oldest first.
 */
export function streak(days: Days | undefined, today: Date = new Date(), earned: string[] = []): { count: number; doneToday: boolean; frozen: string[]; spent: string[]; bank: number } {
  const now = dayKey(today);
  const done = Object.keys(days ?? {}).filter((d) => d <= now).sort();
  const got: Record<string, number> = {};
  for (const d of earned) got[d] = (got[d] ?? 0) + 1;
  const first = [done[0], ...earned].filter((d): d is string => !!d && d <= now).sort()[0];
  const doneToday = !!days?.[now];
  if (!first) return { count: 0, doneToday, frozen: [], spent: [], bank: 0 };
  const span = Math.min(3000, Math.round((new Date(`${now}T12:00:00`).getTime() - new Date(`${first}T12:00:00`).getTime()) / 86_400_000));
  let count = 0;
  let bank = 0;
  let lastPass = Infinity;
  /** missed days this streak got past, and what was in the bank after each */
  let past: { n: number; bank: number; free: boolean }[] = [];
  for (let n = span; n >= 0; n--) {
    const day = back(today, n);
    if (days?.[day]) count++;
    else if (n > 0 && count > 0) {
      const free = lastPass - n >= 7;
      if (free || bank > 0) {
        if (free) lastPass = n;
        else bank--;
        past.push({ n, free, bank: Math.min(BANK, bank + (got[day] ?? 0)) });
      } else {
        // it broke: what is left starts right after the first day it got past, or here if there was none
        const from = past[0];
        count = 0;
        lastPass = Infinity;
        past = [];
        if (from) {
          n = from.n;
          bank = from.bank;
          continue;
        }
      }
    }
    bank = Math.min(BANK, bank + (got[day] ?? 0));
  }
  const frozen = past.map((x) => back(today, x.n)), spent = past.filter((x) => !x.free).map((x) => back(today, x.n));
  return { count, doneToday, frozen, spent, bank };
}

/** Whole days missed since the last one with something done in it: 0 if that was today or yesterday, or never. */
export function daysAway(days: Days | undefined, today: Date = new Date()): { missed: number; last: string } {
  const now = dayKey(today), last = Object.keys(days ?? {}).filter((d) => d <= now).sort().pop() ?? '';
  const n = last ? Math.round((new Date(`${now}T12:00:00`).getTime() - new Date(`${last}T12:00:00`).getTime()) / 86_400_000) - 1 : 0;
  return { missed: Math.max(0, n), last };
}

/** The last seven days, oldest first, for the row of dots on Home. */
export function week(days: Days | undefined, today: Date = new Date(), earned: string[] = []): { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[] {
  const { frozen } = streak(days, today, earned);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i), 12);
    const day = dayKey(d);
    return { day, letter: 'SMTWTFS'[d.getDay()], state: days?.[day] ? 'done' : frozen.includes(day) ? 'frozen' : 'open' };
  });
}
