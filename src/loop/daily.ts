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

/**
 * Days finished in a row. Today not being done yet doesn't break it. One missed day is forgiven (a freeze), at most
 * once in any seven days; the missed day itself isn't counted.
 */
export function streak(days: Days | undefined, today: Date = new Date()): { count: number; doneToday: boolean; frozen: string[] } {
  const has = (n: number) => !!days?.[back(today, n)];
  const doneToday = has(0);
  let count = doneToday ? 1 : 0;
  let lastFreeze = -Infinity;
  const frozen: string[] = [];
  for (let n = 1; n < 2000; n++) {
    if (has(n)) count++;
    else if (has(n + 1) && n - lastFreeze >= 7) {
      lastFreeze = n;
      frozen.push(back(today, n));
    } else break;
  }
  return { count, doneToday, frozen };
}

/** The last seven days, oldest first, for the row of dots on Home. */
export function week(days: Days | undefined, today: Date = new Date()): { day: string; letter: string; state: 'done' | 'frozen' | 'open' }[] {
  const { frozen } = streak(days, today);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (6 - i), 12);
    const day = dayKey(d);
    return { day, letter: 'SMTWTFS'[d.getDay()], state: days?.[day] ? 'done' : frozen.includes(day) ? 'frozen' : 'open' };
  });
}

/** Two questions for today: missed or starred first, then ones already covered, then the new lesson's own. */
export function pickQuestions(review: string[], covered: string[], fresh: string[], random: () => number = Math.random): { ids: string[]; fromFresh: boolean } {
  const ids = review.slice(0, 2);
  const pool = covered.filter((id) => !ids.includes(id));
  while (ids.length < 2 && pool.length) ids.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  // nothing behind them yet: ask about the idea they are about to read
  const fromFresh = ids.length === 0;
  for (const id of fresh) if (ids.length < 2 && !ids.includes(id)) ids.push(id);
  return { ids, fromFresh };
}

/** Today's new idea: the lesson Continue would open, or the next one after it that hasn't been met or mastered. */
export function pickLesson(course: string[], next: string, seen: (key: string) => boolean): string {
  const from = Math.max(0, course.indexOf(next));
  for (let i = 0; i < course.length; i++) {
    const key = course[(from + i) % course.length];
    if (!seen(key)) return key;
  }
  return next;
}
