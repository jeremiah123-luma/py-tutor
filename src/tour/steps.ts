import type { TourStep } from './types';

/**
 * First-run tour content. Each `target` matches a `data-tour="..."` attribute
 * in HomeScreen, LessonScreen, LessonStage or TopBar. A step with no target is
 * shown centered.
 */
export const TOUR_STEPS: TourStep[] = [
  // Home (top to bottom, so the page only ever scrolls one way)
  {
    id: 'home-welcome',
    screen: 'home',
    title: 'Welcome to py-tutor',
    body: 'Learn Python by writing it. The tutor coaches you and never writes your code, so what you learn is yours.',
  },
  {
    id: 'home-profile',
    screen: 'home',
    target: 'profile',
    placement: 'bottom',
    title: 'Your profile',
    body: 'Tap your initial to see your progress and how much AI help you have left today. You can add Face ID, show this tutorial again, or sign out there.',
  },
  {
    id: 'home-lessons',
    screen: 'home',
    target: 'home-lessons',
    placement: 'bottom',
    title: 'The path',
    body: 'The whole course is one road, from variables to exceptions, a unit at a time. A stone lights up in its unit’s colour once you master that lesson.',
  },
  {
    id: 'home-continue',
    screen: 'home',
    target: 'home-continue',
    placement: 'bottom',
    title: 'Your next step',
    body: 'The glowing stone is where you are. Tap Start to open it. Already know something? Tap any stone further down and jump there.',
  },
  {
    id: 'home-daily',
    screen: 'home',
    target: 'home-daily',
    placement: 'bottom',
    title: 'Three minutes a day',
    body: 'Short on time? Two questions, one new idea and one bit of code. Any day you finish something keeps your streak going.',
  },
  {
    id: 'home-sections',
    screen: 'home',
    target: 'home-sections',
    placement: 'bottom',
    title: 'Everything else',
    body: 'Up here: a timed practice test, extra practice sets, the cheat sheet, and Visualize, which steps through any program and draws every variable. Overview has it all on one page.',
  },

  // Lesson (shown the first time you reach Try it)
  {
    id: 'lesson-steps',
    screen: 'lesson',
    target: 'lesson-steps',
    placement: 'bottom',
    title: 'Six steps per lesson',
    body: 'These tabs show where you are: Learn, Example, Line by line, Talk it through, Try it, and Quick check (a few short questions). Tap a step to go to it.',
  },
  {
    id: 'lesson-stage',
    screen: 'lesson',
    target: 'lesson-stage',
    placement: 'right',
    title: 'Your task',
    body: 'This is what your code has to do. Read it closely: the tests check exactly what it asks for.',
  },
  {
    id: 'lesson-editor',
    screen: 'lesson',
    target: 'lesson-editor',
    placement: 'left',
    title: 'You write the code',
    body: 'Type your code here, and Run shows what it prints. The tutor gives pointers and never writes the code for you, so the work stays yours.',
  },
  {
    id: 'lesson-ask-line',
    screen: 'lesson',
    target: 'lesson-editor',
    placement: 'left',
    title: 'Ask about any line',
    body: 'Not sure what a line does? Point at it and press the Ask tab that appears on the right, or select a few lines first. The tutor gets those exact lines with your question.',
  },
  {
    id: 'lesson-run',
    screen: 'lesson',
    target: 'lesson-run',
    placement: 'bottom',
    title: 'Run it with your own input',
    body: 'Run reads from the Program input box, which starts with a sample. If your program asks for more, a line appears under the output: type the value and press Enter.',
  },
  {
    id: 'lesson-check',
    screen: 'lesson',
    target: 'lesson-check',
    placement: 'bottom',
    title: 'Check your code',
    body: 'Check runs real tests in your browser and is always free. If a test fails, a speech-bubble button appears next to it: tap it to have the tutor explain, which uses your AI help for today.',
  },
  {
    id: 'lesson-hint',
    screen: 'lesson',
    target: 'lesson-hint',
    placement: 'top',
    title: 'Free written hints',
    body: 'Stuck? Hints come one at a time and are free. After the last one, the button changes to Ask the tutor for help, which uses your AI help for today.',
  },
  {
    id: 'lesson-convo',
    screen: 'lesson',
    target: 'lesson-convo',
    placement: 'right',
    title: 'Ask the tutor',
    body: 'Type questions here. You can also paste or attach a screenshot, like an exercise or an error message. Replies use your AI help for today. If it runs out, you can ask for more.',
  },
  {
    id: 'lesson-saved',
    screen: 'lesson',
    title: 'Close it whenever',
    body: 'Your code, this conversation, your hints, and even a half-typed message are saved on this device as you go. Open py-tutor again and you are right back in this lesson.',
  },
];
