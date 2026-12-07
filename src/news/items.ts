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
const RELEASED = Date.UTC(2026, 11, 6, 22, 48); // 5:48 PM Eastern Dec 6 2026, when this round went live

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
  id: '2026-12-06',
  // Accounts made after this moment are new users: they get the tutorial instead.
  released: RELEASED, // when this round went live (never a future time)
  title: 'What’s new 🤔',
  headline: 'More coding practice, and the tutor right where you’re stuck',
  summary: 'Try more? gives every lesson 2 extra coding problems. Ask the tutor inside Quick check and right beside the slide.',
  fresh: 4,
  earlier: 'In case you missed it',
  items: [
    {
      id: 'try-more',
      title: 'Try more? Extra coding problems',
      body: 'Every lesson now has 2 more Try it problems on the same idea, 148 in all. Nothing in them goes past what the lesson taught.',
      how: 'Pass a Try it, then tap Try more? next to Check my code.',
      image: '/whats-new/try-more.jpg',
      alt: 'A Try it showing Extra practice 1 of 2 with a new problem',
      go: { to: 'tryit', label: 'Open a Try it' },
    },
    {
      id: 'quiz-tutor',
      title: 'Ask the tutor inside Quick check',
      body: 'One button opens a chat about the question you’re on, with ready-made questions.',
      how: 'Tap Ask the tutor, then Give me a hint or What did I do wrong? You can type your own too.',
      image: '/whats-new/quiz-tutor.jpg',
      alt: 'A Quick check question with the tutor chat open under it and three ready-made questions',
      go: { to: 'quiz', label: 'Open a Quick check' },
    },
    {
      id: 'learn-tutor',
      title: 'The tutor opens beside the slide',
      body: 'On Learn, the tutor now shows up inside the lesson instead of covering the page.',
      how: 'Tap Ask the tutor under a slide. Press Esc or the X to close it.',
      image: '/whats-new/learn-tutor.jpg',
      alt: 'A Learn slide with the tutor chat open beside the words',
      go: { to: 'learn', label: 'Open a lesson' },
    },
    {
      id: 'terms',
      title: 'New words get explained',
      body: 'When a slide uses a word it hasn’t explained, like view, the meaning shows up right under it.',
      how: 'Nothing to do. Look under the sentence.',
      image: '/whats-new/terms.jpg',
      alt: 'A Learn slide with a small card under it that says what a view is',
      go: { to: 'terms', label: 'See it on a slide' },
    },
    {
      id: 'fixes',
      title: 'Fixes you asked for',
      body: 'Show me the answer stays on the question until you press Next. Code in lessons always looks like code. The message box grows as you type.',
      how: 'Nothing to do.',
      image: '/whats-new/shown.jpg',
      alt: 'A Quick check question showing its answer, with Next question under it',
    },
    {
      id: 'exam-levels',
      title: 'A practice exam like the final',
      body: '18 questions from every topic, easy to exam-hard, with 2 new coding problems.',
      how: 'Open Practice exam on Home and press Start the clock.',
      image: '/whats-new/exam-levels.jpg',
      alt: 'The practice exam start screen with three levels: Warm-up, Core and Exam-hard',
      go: { to: 'exam', label: 'Open the practice exam' },
    },
    {
      id: 'cheat',
      title: 'A cheat sheet for the night before',
      body: 'Every rule and trap from the course on one page. Every example was run in real Python.',
      how: 'Open Cheat sheet on Home.',
      image: '/whats-new/cheat.jpg',
      alt: 'The cheat sheet with dictionary examples and what each one prints',
      go: { to: 'cheat', label: 'Open the cheat sheet' },
    },
    {
      id: 'exceptions',
      title: 'New topic: Exceptions',
      body: 'Module 12 is in: try, except, raise and finally, in five lessons.',
      how: 'Find Exceptions on Home, under The rest of the course.',
      image: '/whats-new/exceptions.jpg',
      alt: 'The Exceptions topic card with a chrome padlock',
      go: { to: 'exceptions', label: 'Start Exceptions' },
    },
    {
      id: 'shots',
      title: 'Send the tutor a screenshot',
      body: 'Show it an error or anything else on your screen. It still coaches and never writes graded work.',
      how: 'In the message box, paste a picture or tap the picture button.',
      image: '/whats-new/shots.jpg',
      alt: 'The message box with a screenshot attached and the picture buttons next to Send',
      go: { to: 'tryit', label: 'Try it in a lesson' },
    },
  ],
};

/** Whether this account should be shown the news: it existed before the changes and hasn't been shown them. */
export function newsDue(account: { createdAt?: number; news?: string | null } | null): boolean {
  if (!account) return false;
  if (account.news === NEWS.id) return false;
  return typeof account.createdAt === 'number' && account.createdAt < NEWS.released;
}
