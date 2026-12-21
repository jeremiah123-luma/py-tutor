// "What's new": what changed since a student last looked, shown once to people who already had an account.
// New accounts never see it: the first-run tutorial (src/tour/steps.ts) already teaches the same things.
// For the next round of changes: give NEWS a new id and released time, and replace the items.

export interface NewsItem {
  id: string;
  title: string;
  /** What changed, in a sentence or two. */
  body: string;
  /** How to use it. */
  how: string;
  /** A real screenshot, in public/whats-new (made by tests/e2e/whats-new-shots.spec.ts). */
  image: string;
  alt: string;
  /** Where the item's button takes you, and what the button says (none: nothing to open). */
  go?: { to: NewsGo; label: string };
}

/** The places a What's new button can open. */
export type NewsGo = 'quiz' | 'learn' | 'terms' | 'exam' | 'cheat' | 'exceptions' | 'tryit';

/** When this round went live. Set at deploy, to a moment that has already passed. */
const RELEASED = 0;

export const NEWS: {
  id: string;
  released: number;
  title: string;
  /** The banner's headline and the line under it. */
  headline: string;
  summary: string;
  /** How many items at the top are from this round; the rest were in the round before and are listed under them. */
  fresh: number;
  /** The heading over the older items. */
  earlier: string;
  items: NewsItem[];
} = { id: 'none', released: RELEASED, title: '', headline: '', summary: '', fresh: 0, earlier: '', items: [] };

/** Whether this account should be shown the news: it existed before the changes and hasn't been shown them. */
export function newsDue(account: { createdAt?: number; news?: string | null } | null): boolean {
  if (!account || !NEWS.items.length) return false;
  if (account.news === NEWS.id) return false;
  return typeof account.createdAt === 'number' && account.createdAt < NEWS.released;
}
