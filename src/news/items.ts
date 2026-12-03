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
}

/** When this round went live. Set at deploy, to a moment that has already passed. */
const RELEASED = Date.UTC(2026, 11, 3, 18, 24); // 1:24 PM Eastern Dec 3 2026, when this round went live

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
  id: '2026-12-03',
  // Accounts made after this moment are new users: they get the tutorial instead.
  released: RELEASED, // when this round went live (never a future time)
  title: 'What’s new in py-tutor',
  headline: 'A better practice exam, and a cheat sheet',
  summary: 'The practice exam now ramps from warm-up to exam-hard, covers the whole course, and has coding problems you haven’t seen. Plus a cheat sheet and the Exceptions topic.',
  fresh: 3,
  earlier: 'Also new this week',
  items: [
    {
      id: 'exam-levels',
      title: 'The practice exam starts easy and gets harder',
      body: 'Each question has a level: Warm-up, Core, or Exam-hard. Questions now come from every topic, and the 2 coding problems are new ones that mix topics, like the final’s.',
      how: 'Open Practice exam on Home. Read the start screen, then press Start the clock. Your results show your score at each level.',
      image: '/whats-new/exam-levels.jpg',
      alt: 'The practice exam start screen with three levels: Warm-up, Core and Exam-hard',
    },
    {
      id: 'cheat',
      title: 'A cheat sheet for the night before',
      body: 'Every rule and trap from the course on one page, topic by topic. Each example was run in real Python, so the output shown is exactly what you’d see.',
      how: 'Open Cheat sheet on Home. Tap a topic at the top to jump to it.',
      image: '/whats-new/cheat.jpg',
      alt: 'The cheat sheet with dictionary examples and what each one prints',
    },
    {
      id: 'exceptions',
      title: 'New topic: Exceptions',
      body: 'Module 12 is in now: try and except, several excepts, a missing file, raise, and finally. Five lessons, each with a Try it and a Quick check.',
      how: 'Find Exceptions at the bottom of Home, under The rest of the course.',
      image: '/whats-new/exceptions.jpg',
      alt: 'The Exceptions topic card with a chrome padlock',
    },
    {
      id: 'look',
      title: 'Every lesson has its own art',
      body: 'All 63 lessons now have a picture: an object and a piece of code that stand for the idea, like a key and { } for dictionaries. The Learn slides sit on a new dark stage with colour moving round it.',
      how: 'Open any lesson and tap Learn. On a laptop, move the pointer and the art leans toward it.',
      image: '/whats-new/look.jpg',
      alt: 'A Learn slide on a dark stage with a chrome key and curly braces floating beside the words',
    },
    {
      id: 'objects',
      title: 'Find your topics by their objects',
      body: 'Each topic on Home has its own object, and so do the practice exam and Visualize. Finish a Quick check or a practice exam and the score card shows one too: a star for a perfect score.',
      how: 'Nothing to do. Look for the key for dictionaries, the folder for files, and the cubes for classes.',
      image: '/whats-new/objects.jpg',
      alt: 'Home with a chrome object on each topic card',
    },
    {
      id: 'run-input',
      title: 'Run asks for input instead of crashing',
      body: 'Run used to fail with an EOFError when your program called input() and the Program input box was empty. Now the box starts with a sample, and if your program needs more, it asks.',
      how: 'Press Run. When a line appears under the output, type the value and press Enter. Visualize does the same.',
      image: '/whats-new/run-input.jpg',
      alt: 'The output panel with a box under it for typing what the program should read',
    },
    {
      id: 'ask',
      title: 'Ask about any line of code',
      body: 'You no longer have to describe which part you mean. Point at it and the tutor sees those exact lines with your question.',
      how: 'Point at a line and press the Ask tab on the right edge, or select a few lines first. Then type your question and send.',
      image: '/whats-new/ask.jpg',
      alt: 'The editor with an Ask tab on the right edge of the line under the pointer',
    },
    {
      id: 'shots',
      title: 'Send the tutor a screenshot',
      body: 'Show the tutor a zyBooks lab, an error, or anything else on your screen. It still coaches and never writes graded work for you.',
      how: 'In the message box, paste a picture, drag one in, or tap the picture button. On a laptop, the screen button captures a window.',
      image: '/whats-new/shots.jpg',
      alt: 'The message box with a screenshot attached and the picture buttons next to Send',
    },
    {
      id: 'saved',
      title: 'Close the page. Your work is still here.',
      body: 'The conversation, your hints, the input box, and even a half-typed message are saved on this device as you go. Code you finished in Try it stays too, and opening py-tutor puts you back in your lesson.',
      how: 'Nothing to do. To start somewhere else, tap Home before you leave. To clear a finished answer and write it again, tap Start over.',
      image: '/whats-new/saved.jpg',
      alt: 'A lesson reopened with the earlier conversation and a half-typed message still in place',
    },
    {
      id: 'quiz',
      title: 'Quick check is faster, and the tutor is in it',
      body: 'Answer from the keyboard, skip any question, and see every answer with its reason on the score screen. A missed capital letter no longer counts as wrong. Line by line also skips blank lines now.',
      how: 'Press Enter to lock in and move on, or 1 to 4 to pick a choice. Tap Give me a nudge before you answer, or Explain it to me after a miss.',
      image: '/whats-new/quiz.jpg',
      alt: 'A Quick check question answered wrong, showing exactly where the answer was different',
    },
    {
      id: 'learn',
      title: 'Every Learn step was rewritten',
      body: 'Each lesson now starts from zero: why the idea exists, a picture from everyday life, that picture mapped onto the code, the catch, and last the zyBook’s own wording.',
      how: 'Open any lesson and tap Learn in the step row, even one you already finished.',
      image: '/whats-new/learn.jpg',
      alt: 'A Learn slide explaining a dictionary as the price board at a fruit stand',
    },
    {
      id: 'feedback',
      title: 'Tell us what broke',
      body: 'There is now a Feedback page. Anything you send goes straight to the people who build py-tutor, and you can see when we have read it. Tell the tutor something is glitching and it opens the same form for you.',
      how: 'Tap your initial in the top corner, then Send feedback. Add a screenshot if it helps.',
      image: '/whats-new/feedback.jpg',
      alt: 'The Feedback page with a form to say what broke',
    },
    {
      id: 'budget',
      title: 'More AI help every day',
      body: 'The class’s monthly AI budget went up by a third, so everyone’s daily share is bigger. Check my code, written hints, and Visualize are still free and unlimited.',
      how: 'Tap your initial in the top corner to see how much AI help you have left today.',
      image: '/whats-new/budget.jpg',
      alt: 'The profile menu showing AI help left today',
    },
  ],
};

/** Whether this account should be shown the news: it existed before the changes and hasn't been shown them. */
export function newsDue(account: { createdAt?: number; news?: string | null } | null): boolean {
  if (!account) return false;
  if (account.news === NEWS.id) return false;
  return typeof account.createdAt === 'number' && account.createdAt < NEWS.released;
}
