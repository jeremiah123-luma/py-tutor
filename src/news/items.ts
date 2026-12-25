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
export type NewsGo = 'part' | 'game' | 'profile' | 'name' | 'overview';

/** When this round went live. Set at deploy, to a moment that has already passed (0 shows it to nobody; scripts/before-deploy.mjs
 *  stops a deploy that still has it at 0). */
const RELEASED = Date.UTC(2026, 11, 25, 21, 29);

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
} = {
  id: '2026-12-pip',
  released: RELEASED,
  title: 'What’s new 🤔',
  headline: 'Meet Pip, your new tutor',
  summary: 'Short lessons, one path through the course, streaks with friends, and a game that grows as you learn.',
  fresh: 6,
  earlier: 'In case you missed it',
  items: [
    {
      id: 'pip',
      title: 'Meet Pip',
      body: 'Your tutor is a snake now. He’s on the path, in your lessons, and in the chat. Finish a unit and he gets a new outfit.',
      how: 'Open your profile and tap Dress Pip.',
      image: '/whats-new/pip.jpg',
      alt: 'The profile page with Pip wearing headphones',
      go: { to: 'profile', label: 'Open your profile' },
    },
    {
      id: 'parts',
      title: 'Every lesson is three short parts',
      body: 'Get the idea, write the code, then questions to make it stick. Home is one path through all of them, and nothing is locked.',
      how: 'Tap Continue, or any stone on the path. The old Home is under Overview.',
      image: '/whats-new/parts.jpg',
      alt: 'The path on Home, with lessons as stones and Pip beside them',
      go: { to: 'part', label: 'Open a lesson' },
    },
    {
      id: 'friends',
      title: 'Streaks with friends, points and quests',
      body: 'Keep a streak going with a friend, earn points for every part, and finish a small quest each day.',
      how: 'On Home, tap Invite a friend and send them the link. On a phone, tap your streak first.',
      image: '/whats-new/friends.jpg',
      alt: 'Today’s quest and two friend streaks on Home',
    },
    {
      id: 'game',
      title: 'A game that grows with you',
      body: 'You have a version number now. Each new version is a better guessing game, written only with Python you’ve learned.',
      how: 'Finish the first two units for 1.0, then tap Play on Your version.',
      image: '/whats-new/game.jpg',
      alt: 'The guessing game being played',
      go: { to: 'game', label: 'See your version' },
    },
    {
      id: 'test-me',
      title: 'Test me on anything',
      body: 'Name what you want to practice and Pip writes a new problem on it. He also remembers what you keep mixing up.',
      how: 'Open Overview on Home and find Test me on.',
      image: '/whats-new/test-me.jpg',
      alt: 'The Test me on box on the Overview',
      go: { to: 'overview', label: 'Open Overview' },
    },
    {
      id: 'name',
      title: 'Your name and picture',
      body: 'Change what Pip calls you and add a picture. Only you see the picture.',
      how: 'Tap your profile at the top right, then Name and picture.',
      image: '/whats-new/name.jpg',
      alt: 'The Name and picture sheet',
      go: { to: 'name', label: 'Change yours' },
    },
  ],
};

/** Whether this account should be shown the news: it existed before the changes and hasn't been shown them. */
export function newsDue(account: { createdAt?: number; news?: string | null } | null): boolean {
  if (!account || !NEWS.items.length) return false;
  if (account.news === NEWS.id) return false;
  return typeof account.createdAt === 'number' && account.createdAt < NEWS.released;
}
