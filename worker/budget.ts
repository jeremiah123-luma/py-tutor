// The class AI budget. One monthly budget is shared by everyone who is actually using the tutor:
//   today's allowance per person = (budget left this month) / (days left this month) / (people active in the last 7 days)
// It is recomputed once a day, so it grows or shrinks as people start or stop using the tutor,
// and the month can never run past its budget. Admins are not capped and don't count against it.
// Checks, written hints and Visualize run in the browser and never touch this.

/** Prices in US dollars: token prices for the tutor's model (Claude Sonnet 5.5, platform.claude.com pricing, December 2026). Change them with DEFAULT_MODEL. */
export const PRICES = {
  claude: { input: 2 / 1e6, output: 10 / 1e6, cacheRead: 0.1 / 1e6, cacheWrite: 2.5 / 1e6 },
};

export interface ClaudeUsage {
  input_tokens?: number;
  output_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation_input_tokens?: number;
}

export function claudeCost(u: ClaudeUsage): number {
  const p = PRICES.claude;
  return (
    (u.input_tokens ?? 0) * p.input +
    (u.output_tokens ?? 0) * p.output +
    (u.cache_read_input_tokens ?? 0) * p.cacheRead +
    (u.cache_creation_input_tokens ?? 0) * p.cacheWrite
  );
}

/** Calendar dates in New York time (the class's time zone), as YYYY-MM-DD. */
export function nyDate(at = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(at);
}

export function daysLeftInMonth(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return last - d + 1; // today counts
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Today's per-person allowance. */
export function dailyAllowance(budget: number, spentThisMonthBeforeToday: number, date: string, activePeople: number): number {
  const left = Math.max(0, budget - spentThisMonthBeforeToday);
  return left / daysLeftInMonth(date) / Math.max(1, activePeople);
}

/** How a new charge splits between the daily allowance and any extra credit he approved. */
export function applyCharge(spentToday: number, allowance: number, bonus: number, cost: number) {
  const overBefore = Math.max(0, spentToday - allowance);
  const overAfter = Math.max(0, spentToday + cost - allowance);
  const fromBonus = Math.min(bonus, overAfter - overBefore);
  return { spentToday: spentToday + cost, bonus: bonus - fromBonus };
}

/** bonus is what's LEFT of the extra credit (applyCharge already takes today's overage out of it). classDay/classDaily:
 *  the whole class's spending today and its share of what's left this month; once the class has used today's share,
 *  everyone without extra credit waits for tomorrow. */
export function isCapped(spentToday: number, allowance: number, bonus: number, monthSpent: number, budget: number, classDay = 0, classDaily = Infinity): boolean {
  if (monthSpent >= budget) return true;
  if (bonus > 1e-9) return false; // extra credit he approved still works
  return spentToday >= allowance || classDay >= classDaily;
}
