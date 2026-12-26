// When Pip reminds someone, and what he says. One a day at most, at the hour they picked, only if today isn't done yet,
// and he stops by himself after five in a row that nobody answered. Never guilt.
import type { PushMessage, Sub } from './push';
import { streak } from '../src/loop/daily';

export interface Reminder {
  subs: Sub[];
  /** the hour they picked, 6 to 22, on their own clock */
  hour: number;
  tz: string;
  /** the last day one was sent, how many in a row went unanswered, and which line it was */
  last?: string;
  quiet?: number;
  line?: number;
}
export const QUIET_LIMIT = 5;
/** A cron run can be late or skipped: still send within this many hours, never in the middle of the night. */
const LATE = 3;

export const goodTz = (tz: unknown): tz is string => {
  try {
    return typeof tz === 'string' && tz.length < 60 && !!new Intl.DateTimeFormat('en-US', { timeZone: tz });
  } catch {
    return false;
  }
};
/** The date and hour on their clock. */
export function clockIn(tz: string, now: Date): { day: string; hour: number } {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
}

const LINES: { title: string; body: string }[] = [
  { title: 'Got five minutes?', body: 'One small part of Python, and you write the code.' },
  { title: 'Pip here!', body: 'Your next part is ready. It’s a short one.' },
  { title: 'Python time', body: 'Guess what a tiny program prints. That’s how today starts.' },
  { title: 'A little code today?', body: 'One part, then back to your evening.' },
  { title: 'I saved your spot', body: 'Pick up right where you stopped.' },
  { title: 'Quick one?', body: 'Five minutes now beats an hour on Sunday.' },
];
const STREAK_LINES: { title: (n: number) => string; body: string }[] = [
  { title: (n) => `Day ${n + 1} is waiting`, body: 'One part keeps your streak going.' },
  { title: (n) => `${n} days in a row!`, body: 'One part makes it one more.' },
  { title: (n) => `${n} days and counting`, body: 'I’ve got your next part ready.' },
];

/** What to send now, if anything, and what to remember about it. */
export function due(r: Reminder, days: Record<string, true> | undefined, freezes: string[], now: Date): { msg: PushMessage; set: Pick<Reminder, 'last' | 'quiet' | 'line'> } | null {
  const { day, hour } = clockIn(r.tz, now);
  if (hour < r.hour || hour >= Math.min(24, r.hour + LATE) || r.last === day || days?.[day]) return null;
  const done = Object.keys(days ?? {}).sort().pop() ?? '';
  // they came back since the last one: start counting again
  const quiet = r.last && done >= r.last ? 0 : (r.quiet ?? 0);
  if (quiet >= QUIET_LIMIT) return null;
  const line = ((r.line ?? -1) + 1) % 60;
  const set = { last: day, quiet: quiet + 1, line };
  const tag = 'daily';
  if (quiet + 1 === QUIET_LIMIT) return { msg: { title: 'I’ll stop reminding you now', body: 'No hard feelings. Your spot is saved, and I’m here whenever you want to pick it up.', tag }, set };
  const n = streak(days, new Date(`${day}T12:00:00`), freezes).count;
  if (n >= 2) {
    const s = STREAK_LINES[line % STREAK_LINES.length]!;
    return { msg: { title: s.title(n), body: s.body, tag }, set };
  }
  return { msg: { ...LINES[line % LINES.length]!, tag }, set };
}

/** Did a nudge land on this person's today? The nudger's calendar can be on another date (11 PM in New York is morning in London), so
 *  it goes by the moment it was sent, on the calendar of whoever is looking. `off`: minutes behind UTC, as getTimezoneOffset() says it. */
export function nudgedOn(n: Record<string, string>, from: string, day: string, off: number | null): boolean {
  const at = Number(n[`at:${from}`]);
  if (!at || off == null) return n[from] === day; // sent, or asked about, by a version that didn't say
  return new Date(at - off * 60_000).toISOString().slice(0, 10) === day;
}
