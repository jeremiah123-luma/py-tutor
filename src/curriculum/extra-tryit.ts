// Extra practice "write it" problems as Try it problems. Each one runs on the lesson screen (editor, Run, Check,
// Visualize, the tutor) in place of the Try it of the first lesson of its topic, the same way a "Try more" problem
// does. It is addressed by a number from EXTRA_BASE up, in the `more` slot, so saved code, stars and the tutor all
// work as they do for any Try it.
// Shared by the app and the Worker, so no browser imports here.
import type { ExamProblem } from '../types';
import { extraSets, type ExtraSet } from './extra-practice';

/** `more` numbers from here up are Extra practice problems (a lesson never has this many extra problems). */
export const EXTRA_BASE = 200;

// The number of a problem must never change once students have saved work under it: new sets go at the END of this
// list (the order on screen is extraSets' own).
const ORDER = ['highest-lowest', 'averages', 'swapping', 'walking', 'mixed', 'build', 'try-except'];

const TITLES: Record<string, string> = {
  'xe-safe-divide': 'Divide safely',
  'xe-sum-numbers': 'Add up the numbers',
  'xe-count-lines': 'Count lines, or -1',
  'xe-ask-until': 'Ask until it is a number',
  'xw-playlist': 'Part A: a Playlist class',
  'xw-playlist-use': 'Part B: use the class',
  'xw-by-letter': 'Group words by first letter',
  'xw-shortest-per-line': 'Shortest word per line',
  'xw-total-prices': 'Total the prices',
  'xw-sales': 'Part A: read the sales',
  'xw-sales-use': 'Part B: the best sellers',
  'fp-hl-find-max-min': 'Find the max and the min',
  'fp-hl-best-worst': 'Best and worst',
  'fp-hl-shortest-in-line': 'Shortest word on each line',
  'fp-hl-input-range': 'Range of the inputs',
  'fp-av-until-stop': 'Average until stop',
  'fp-av-student-averages': 'Student averages',
  'fp-av-drop-lowest': 'Drop the lowest',
  'fp-av-avg-word-length': 'Average word length',
  'fp-sw-swap-ends': 'Swap the ends',
  'fp-sw-first-last-letter': 'First and last letter',
  'fp-sw-pair-class': 'A Pair class',
  'fp-sw-swap-pairs': 'Swap in pairs',
  'fp-wk-vowel-positions': 'Vowel positions',
  'fp-wk-running-totals': 'Running totals',
  'fp-wk-word-counts': 'Word counts',
  'fp-wk-count-rises': 'Count the rises',
  'fp-ex-bookshelf-class': 'Part A: a Bookshelf class',
  'fp-ex-bookshelf-use': 'Part B: use the class',
  'fp-ex-by-ingredient': 'By ingredient',
  'fp-ex-line-stats': 'Line stats',
  'fp-ex-count-cheap': 'Count the cheap ones',
  'fp-ex-to-decimal': 'Binary to decimal',
  'fp-ex-to-binary': 'Decimal to binary',
};

export interface ExtraTryIt {
  /** The `more` number that opens it. */
  more: number;
  set: ExtraSet;
  /** Its place in its set: 1 = the first write-it problem. */
  on: number;
  of: number;
  title: string;
  problem: ExamProblem;
}

const sets = [...extraSets].sort((a, b) => {
  const [i, j] = [ORDER.indexOf(a.id), ORDER.indexOf(b.id)];
  return (i < 0 ? ORDER.length : i) - (j < 0 ? ORDER.length : j);
});

export const extraTryIts: ExtraTryIt[] = sets
  .flatMap((set) => set.coding.map((problem, i) => ({ set, on: i + 1, of: set.coding.length, problem })))
  .map((t, i) => ({ ...t, more: EXTRA_BASE + i, title: TITLES[t.problem.id] ?? `Write it ${t.on}` }));

/** The Extra practice problem a `more` number stands for, if it is one. */
export const extraTryIt = (more: number | undefined): ExtraTryIt | undefined => (more && more >= EXTRA_BASE ? extraTryIts[more - EXTRA_BASE] : undefined);

export const isExtraMore = (more: number | undefined) => !!more && more >= EXTRA_BASE;

/** A set's write-it problems, in order. */
export const extraTryItsOf = (setId: string) => extraTryIts.filter((t) => t.set.id === setId);

/** Questions in two parts whose ids don't end in "a" and "b". */
const PAIRS: [string, string][] = [['fp-ex-bookshelf-class', 'fp-ex-bookshelf-use'], ['xw-playlist', 'xw-playlist-use'], ['xw-sales', 'xw-sales-use']];

/** For a problem that is Part A or Part B of a question: both parts, so each can open the other. */
export function extraParts(t: { set: { id: string }; problem: { id: string } }): { label: string; on: number }[] | undefined {
  const inSet = extraTryItsOf(t.set.id);
  const id = t.problem.id;
  const m = /^(.*\d)[ab]$/.exec(id);
  const pair = m ? [`${m[1]}a`, `${m[1]}b`] : PAIRS.find((p) => p.includes(id));
  if (!pair) return undefined;
  const [a, b] = pair.map((pid) => inSet.find((x) => x.problem.id === pid));
  return a && b ? [{ label: 'Part A', on: a.on }, { label: 'Part B', on: b.on }] : undefined;
}
