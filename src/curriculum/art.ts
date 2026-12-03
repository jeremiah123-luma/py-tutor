// Each lesson's picture for the Learn slides: a chrome code glyph and an object, rendered in Blender
// (scripts/art/render_all.mjs reads art.json, writes public/art and art-files.json).
import art from './art.json';
import files from './art-files.json';

export interface LessonArt {
  glyph: string;
  object: string;
}

const PAIRS = art as unknown as Record<string, [string, string]>;
const GLYPHS = files.glyphs as Record<string, string>;
const OBJECTS = files.objects as Record<string, string>;

export function lessonArt(concept: string, subskill: string): LessonArt | null {
  const pair = PAIRS[`${concept}/${subskill}`];
  if (!pair) return null;
  const g = GLYPHS[pair[0]];
  const o = OBJECTS[pair[1]];
  return g && o ? { glyph: `/art/${g}.webp`, object: `/art/${o}.webp` } : null;
}

/** One object per topic, for its card on Home. */
const TOPIC: Record<string, string> = {
  dictionaries: 'key',
  files: 'folder',
  classes: 'copies',
  basics: 'box',
  'strings-lists': 'beads',
  branching: 'fork',
  'for-loops': 'loop',
  functions: 'gear',
  'str-methods': 'sparkle',
  'while-loops': 'link',
  exceptions: 'padlock',
};

export function topicArt(concept: string): string | null {
  const o = OBJECTS[TOPIC[concept]];
  return o ? `/art/${o}.webp` : null;
}

/** Objects for the rest of the app: 'stopwatch' | 'eye' | 'trophy' | 'star' | 'target' | any lesson object. */
export function uiArt(name: string): string | null {
  const o = OBJECTS[name];
  return o ? `/art/${o}.webp` : null;
}
