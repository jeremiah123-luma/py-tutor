// Final practice "write it" problems as Try it problems. Each one runs on the lesson screen (editor, Run, Check,
// Visualize, the tutor) in place of the Try it of the first lesson of its topic, the same way a "Try more" problem
// does. It is addressed by a number from FINAL_BASE up, in the `more` slot, so saved code, stars and the tutor all
// work as they do for any Try it.
// Shared by the app and the Worker, so no browser imports here.
import type { ExamProblem } from '../types';
import { finalSets, OFFICIAL_SET, type FinalSet } from './final-practice';

/** `more` numbers from here up are Final practice problems (a lesson never has this many extra problems). */
export const FINAL_BASE = 100;

// The number of a problem must never change once students have saved work under it: new sets go at the END of this
// list (the order on screen is finalSets' own).
const ORDER = ['highest-lowest', 'averages', 'swapping', 'walking', 'her-exams', OFFICIAL_SET];

const TITLES: Record<string, string> = {
  'op-37a': 'Question 37, Part A: CollegeDirectory',
  'op-37b': 'Question 37, Part B: use the class',
  'op-38': 'Question 38: lengthStats()',
  'op-39': 'Question 39: longestWordInLine()',
  'op-40': 'Question 40: calculateAverage()',
  'op-41a': 'Question 41, Part A: wordDictFromFile()',
  'op-41b': 'Question 41, Part B: words under the target',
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

export interface FinalTryIt {
  /** The `more` number that opens it. */
  more: number;
  set: FinalSet;
  /** Its place in its set: 1 = the first write-it problem. */
  on: number;
  of: number;
  title: string;
  problem: ExamProblem;
}

const sets = [...finalSets].sort((a, b) => {
  const [i, j] = [ORDER.indexOf(a.id), ORDER.indexOf(b.id)];
  return (i < 0 ? ORDER.length : i) - (j < 0 ? ORDER.length : j);
});

export const finalTryIts: FinalTryIt[] = sets
  .flatMap((set) => set.coding.map((problem, i) => ({ set, on: i + 1, of: set.coding.length, problem })))
  .map((t, i) => ({ ...t, more: FINAL_BASE + i, title: TITLES[t.problem.id] ?? `Write it ${t.on}` }));

/** The Final practice problem a `more` number stands for, if it is one. */
export const finalTryIt = (more: number | undefined): FinalTryIt | undefined => (more && more >= FINAL_BASE ? finalTryIts[more - FINAL_BASE] : undefined);

export const isFinalMore = (more: number | undefined) => !!more && more >= FINAL_BASE;

/** A set's write-it problems, in order. */
export const finalTryItsOf = (setId: string) => finalTryIts.filter((t) => t.set.id === setId);

/** Questions in two parts whose ids don't end in "a" and "b". */
const PAIRS: [string, string][] = [['fp-ex-bookshelf-class', 'fp-ex-bookshelf-use']];

/** For a problem that is Part A or Part B of a question: both parts, so each can open the other. */
export function finalParts(t: FinalTryIt): { label: string; on: number }[] | undefined {
  const inSet = finalTryItsOf(t.set.id);
  const id = t.problem.id;
  const m = /^(.*\d)[ab]$/.exec(id);
  const pair = m ? [`${m[1]}a`, `${m[1]}b`] : PAIRS.find((p) => p.includes(id));
  if (!pair) return undefined;
  const [a, b] = pair.map((pid) => inSet.find((x) => x.problem.id === pid));
  return a && b ? [{ label: 'Part A', on: a.on }, { label: 'Part B', on: b.on }] : undefined;
}
