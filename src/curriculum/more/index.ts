// "Try more?": extra Try it problems for a lesson, offered once its own Try it passes. Each is a variation of that
// lesson's Try it: the same idea and nothing the site hasn't taught by that lesson, on a different scenario.
// Keyed by the lesson's Try it id. Checked by tests/more-problems.test.ts (reference passes, wrong answers fail).
// Shared by the app and the Worker (the tutor needs the problem the student is on), so no browser imports here.
import type { Lesson, Problem } from '../../types';
import { basicsMore } from './basics';
import { stringsListsMore } from './strings-lists';
import { branchingMore } from './branching';
import { forLoopsMore } from './for-loops';
import { functionsMore } from './functions';
import { strMethodsMore } from './str-methods';
import { whileLoopsMore } from './while-loops';
import { filesMore } from './files';
import { dictionariesMore } from './dictionaries';
import { classesMore } from './classes';
import { exceptionsMore } from './exceptions';
import { extraTryIt } from '../extra-tryit';

export const moreProblems: Record<string, Problem[]> = {
  ...basicsMore,
  ...stringsListsMore,
  ...branchingMore,
  ...forLoopsMore,
  ...functionsMore,
  ...strMethodsMore,
  ...whileLoopsMore,
  ...filesMore,
  ...dictionariesMore,
  ...classesMore,
  ...exceptionsMore,
};

/** The extra problems for a lesson (none: no Try more button). */
export const moreFor = (lesson: Pick<Lesson, 'doit'>): Problem[] => moreProblems[lesson.doit.id] ?? [];

/** The lesson with extra problem n (1 = the first) in place of its Try it. Unknown n: the lesson as it is.
 * A number from EXTRA_BASE up is a Extra practice problem, which can sit on any lesson of its topic. */
export function withMore(lesson: Lesson, n: number | undefined): Lesson {
  const extra = n ? (extraTryIt(n)?.problem ?? moreFor(lesson)[n - 1]) : undefined;
  return extra ? { ...lesson, doit: extra } : lesson;
}

/** Whether `n` names a problem this lesson can show: one of its own extras, or a Extra practice problem. */
export const hasMore = (lesson: Pick<Lesson, 'doit'>, n: number) => !!(extraTryIt(n) ?? moreFor(lesson)[n - 1]);
