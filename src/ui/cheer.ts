// What Quick check and topic practice say when you get one right: hype from a classmate, not a grader. Each line has
// an animated emoji (Noto Emoji animations by Google, CC BY 4.0, saved small in public/cheer; see CREDITS.txt there).
// The practice exam doesn't use this: it stays plain, like the real thing.

export const EMOJI = {
  target: '1f3af',
  party: '1f973',
  flex: '1f4aa',
  fire: '1f525',
  brain: '1f9e0',
  mindblown: '1f92f',
  raise: '1f64c',
  cool: '1f60e',
  rocket: '1f680',
  trophy: '1f3c6',
} as const;
export type EmojiName = keyof typeof EMOJI;

export const emojiSrc = (name: EmojiName) => `/cheer/${EMOJI[name]}.webp`;

export interface Cheer {
  text: string;
  emoji: EmojiName;
  /** The same thing as a plain character, for reduced motion and screen readers. */
  char: string;
}

const LINES: Cheer[] = [
  { text: 'Perfect!', emoji: 'target', char: '🎯' },
  { text: 'Awesome sauce!!!', emoji: 'party', char: '🥳' },
  { text: 'First try, ur tuff', emoji: 'flex', char: '💪' },
  { text: 'Big brain move', emoji: 'brain', char: '🧠' },
  { text: 'Too easy', emoji: 'cool', char: '😎' },
  { text: 'Locked in', emoji: 'rocket', char: '🚀' },
];

/** A steady pick per question, so the line doesn't change when the screen redraws. */
function pick(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) | 0;
  return LINES[Math.abs(h) % LINES.length];
}

/**
 * The line for a right answer. `streak` counts this one; `second` is the one-more-look round at the end (it wasn't
 * right the first time, so it never says "first try").
 */
export function cheerFor(questionId: string, streak: number, second: boolean): Cheer {
  if (second) return { text: 'There it is. Got it this time', emoji: 'raise', char: '🙌' };
  if (streak >= 5) return { text: `${streak} in a row. Unreal`, emoji: 'mindblown', char: '🤯' };
  if (streak >= 3) return { text: `${streak} in a row, you’re on fire`, emoji: 'fire', char: '🔥' };
  return pick(questionId);
}

/** The question kind labels with a little personality (Quick check and topic practice only). */
export const KIND_EMOJI = { predict: '👀', choice: '👆', 'spot-bug': '🐛' } as const;
