import type { TourStep } from './types';

/**
 * First-run tour content. Each `target` matches a `data-tour="..."` attribute
 * in HomeScreen, LessonScreen, LessonStage or TopBar. A step with no target is
 * shown centered.
 */
export const TOUR_STEPS: TourStep[] = [
  // Home: three cards, then they are in
  {
    id: 'home-welcome',
    screen: 'home',
    pip: 'wave',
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
    body: 'Finish one part on any day and your streak grows. Life happens, so one missed day a week is forgiven.',
  },

  // Lesson (the first time they reach Try it)
  {
    id: 'lesson-stage',
    screen: 'lesson',
    target: 'lesson-stage',
    placement: 'right',
    pip: 'think',
    title: 'Your turn',
    body: 'This is what your code has to do. Read it closely: the tests check exactly what it asks for.',
  },
  {
    id: 'lesson-editor',
    screen: 'lesson',
    target: 'lesson-editor',
    placement: 'left',
    title: 'You write the code',
    body: 'Type it here. Run shows what it prints. Not sure about a line? Point at it and press the Ask tab that appears beside it.',
  },
  {
    id: 'lesson-check',
    screen: 'lesson',
    target: 'lesson-check',
    placement: 'bottom',
    title: 'Check it',
    body: 'Check runs real tests in your browser and is always free. Pass them and this part is done.',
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
