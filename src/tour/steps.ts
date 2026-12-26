import type { TourStep } from './types';

/**
 * First-run tour content. Each `target` matches a `data-tour="..."` attribute
 * in HomeScreen, LessonScreen, LessonStage or TopBar. A step with no target is
 * shown centered.
 */
export const TOUR_STEPS: TourStep[] = [
  // Home: five short cards, one for each place on the page, then they are in
  {
    id: 'home-welcome',
    screen: 'home',
    pip: 'hello',
    title: 'Hi, I’m Pip',
    body: 'I’ll teach you Python a few minutes at a time. You write every line. I coach, and I never write it for you, so what you learn is yours.',
  },
  {
    id: 'home-continue',
    screen: 'home',
    target: 'home-continue',
    placement: 'bottom',
    title: 'Start here',
    body: 'This always opens your next part. Each lesson has three: the idea, your own code, then questions to make it stick. The path below shows them all.',
  },
  {
    id: 'home-daily',
    screen: 'home',
    target: 'home-daily',
    placement: 'bottom',
    title: 'A few minutes a day',
    body: 'One part grows your streak, and one missed day a week is forgiven. After your first part, points, a daily quest and streaks with friends show up here too.',
  },
  {
    id: 'home-sections',
    screen: 'home',
    target: 'home-sections',
    placement: 'bottom',
    title: 'Practice anything',
    body: 'Want extra? In Overview, name what you want to practice and I’ll write you a problem on it. Practice tests, the cheat sheet and Visualize are up here too.',
  },
  {
    id: 'home-profile',
    screen: 'home',
    target: 'profile',
    placement: 'bottom',
    title: 'You and me',
    body: 'Your profile has your name and picture, the outfits I get when you finish units, and a game that grows with every version you reach.',
  },

  // Lesson (the first time they reach Try it)
  {
    id: 'lesson-stage',
    screen: 'lesson',
    target: 'lesson-stage',
    placement: 'right',
    title: 'Your turn',
    body: 'This is what your code has to do. Read it closely: the tests check exactly what it asks for.',
  },
  {
    id: 'lesson-editor',
    screen: 'lesson',
    target: 'lesson-editor',
    placement: 'left',
    title: 'You write the code',
    body: 'Type it here. Run shows what it prints. Not sure about a line? Select it, and Ask appears beside it.',
  },
  {
    id: 'lesson-check',
    screen: 'lesson',
    target: 'lesson-check',
    placement: 'bottom',
    title: 'Check it',
    body: 'Check runs real tests in your browser and is always free. Pass them and this part is done. Star a problem to redo it another day.',
  },
  {
    id: 'lesson-hint',
    screen: 'lesson',
    target: 'lesson-hint',
    placement: 'top',
    title: 'Stuck? Ask me',
    body: 'Hints come one at a time and are free. You can also ask me anything in the chat, which uses your AI help for today.',
  },
];
