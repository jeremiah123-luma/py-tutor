// Admin only: where every question lives in py-tutor and what original material it is based on.
// Served by GET /api/admin/sources/:id, so none of this reaches a student's browser.
// Origins are tagged by hand, honestly: a question is only called a "twin" of one of her questions when it was
// written from that question (same shape, new names and data). Anything without a traceable original says so.
// Checked by tests/question-sources.test.ts (every question has a source, every tag points at a real question).
import { CONCEPT_IDS, type ConceptId } from '../src/curriculum/ids';
import { concepts } from '../src/curriculum';
import { quizzes } from '../src/curriculum/quiz';
import { moreProblems } from '../src/curriculum/more';
import { drill } from '../src/curriculum/drill';
import { examProblems } from '../src/curriculum/exam-problems';
import { finalSets } from '../src/curriculum/final-practice';
import lines from './question-lines.json';

export type OriginKind = 'exact' | 'twin' | 'skill' | 'idea' | 'slides' | 'module' | 'written';

export interface Origin {
  kind: OriginKind;
  text: string;
}

export interface QuestionSource {
  id: string;
  /** What kind of question it is, e.g. "Quick check question" or "Try it problem". */
  type: string;
  /** Where a student meets it, outermost first. */
  place: string[];
  file: string;
  line: number;
  origins: Origin[];
}

// ---------- her materials, as she names them on Canvas ----------

const PF = (n: number, what: string) => `Practice final Q${n} (“CS 100 Final Exam Practice Questions”, Canvas Commons): ${what}`;
const PE = (exam: 1 | 2 | 3, q: string, what: string) => `Practice Exam ${exam} Q${q} (final_pe${exam}.pdf): ${what}`;
const OE = 'Her answer is in Final_Practice_OE_Solutions.py (Canvas, Week 15).';

// ---------- the public repos the Dec 10 reference search pulled trap ideas from ----------

const REPO = {
  progmiscon: (name: string) => `progmiscon.org misconception “${name}”`,
  wtf: (name: string) => `wtfpython (github.com/satwikkansal/wtfpython): “${name}”`,
  learnPython: (path: string) => `learn-python (github.com/trekhleb/learn-python): ${path}`,
  thirtyDays: (what: string) => `30-Days-Of-Python (github.com/Asabeneh/30-Days-Of-Python): ${what}`,
};

const twin = (...text: string[]): Origin[] => text.map((t) => ({ kind: 'twin', text: t }));
const skill = (...text: string[]): Origin[] => text.map((t) => ({ kind: 'skill', text: t }));
const idea = (text: string): Origin[] => [{ kind: 'idea', text }];

/** Final practice (Dec 10): what each question was written from. Missing here = written fresh for a gap in the app. */
const FINAL: Record<string, Origin[]> = {
  // highest and lowest
  'fp-hl-start-at-zero': skill(PF(27, 'a loop meant to return the largest value in a list')),
  'fp-hl-find-max-min': skill(PF(27, 'a loop meant to return the largest value in a list')),
  'fp-hl-longest-word': skill(PF(39, 'longestWordInLine(), the longest word on each line')),
  'fp-hl-shortest-in-line': [...twin(PF(39, 'longestWordInLine(), the longest word on each line, written to a file')), { kind: 'skill', text: OE }],
  'fp-hl-input-range': skill(PF(40, 'calculateAverage(), input() until the user types a stop word')),
  // averages
  'fp-av-until-stop': [...twin(PF(40, 'calculateAverage(), input() until "stop", with try/except for bad input')), { kind: 'skill', text: OE }],
  'fp-av-student-averages': skill(PF(41, 'Part A, wordDictFromFile(), a file read into a dictionary')),
  'fp-av-slash': idea(REPO.learnPython('src/operators/test_arithmetic.py, / always gives a float and // floors')),
  'fp-av-reset-inside': idea(REPO.progmiscon('ResetStateEachLoopIteration') + ', the total reset inside the loop'),
  'fp-av-sum-strings': idea(REPO.progmiscon('PlusConcatenatesNumbers') + ', numbers that are still text'),
  'fp-av-empty-zero': idea(REPO.progmiscon('ListLengthCannotBeZero') + ', the average of an empty list'),
  'fp-av-count-zero': idea(REPO.progmiscon('ListLengthCannotBeZero') + ', the average of an empty list'),
  // swapping
  'fp-sw-lost': idea(REPO.progmiscon('VariablesHoldExpressions') + ', a = b then b = a loses a value'),
  'fp-sw-string-error': idea(REPO.learnPython('src/data_types/test_strings.py, a string cannot change in place')),
  'fp-sw-reverse': idea(REPO.thirtyDays('Day 10 exercises, reverse a list with a loop')),
  'fp-sw-dict-flip': skill(PE(2, '12', 'inverse(), flip a dictionary of students to courses')),
  'fp-sw-pair-class': skill(PE(1, '11A', 'a class with __init__ and two methods (State)')),
  // walking through a sequence
  'fp-wk-continue-break': skill(PE(1, '4', 'continue and break in the same loop over a string')),
  'fp-wk-while-index': skill(PE(1, '7', 'a while loop that moves an index through a list'), PF(19, 'the same question')),
  'fp-wk-nested-range': skill(PF(24, 'nested range() loops with a break')),
  'fp-wk-remove-while-looping': idea(REPO.wtf('Deleting a list item while iterating')),
  'fp-wk-two-pointers': twin(PE(1, '3', 'isSub(), left and right indexes walking in from both ends'), PE(3, '6', 'counterbalance(), the same pattern on a list')),
  'fp-wk-word-counts': skill(PF(40, 'input() until a stop word'), PE(1, '12', 'wordLineCount(), counting words into a dictionary')),
  // like her practice exams
  'fp-ex-dict-then-string': twin(PE(1, '5', 'digits[0][1], a dictionary value then a letter of it'), PE(2, '3', 'dTest[0][1], the same question')),
  'fp-ex-dict-index-error': twin(PE(1, '9', 'subjects[0][1] on a dictionary with no key 0')),
  'fp-ex-nested-slice': twin(PE(3, '2', 'subjects[1:][0][1], a slice of a nested list, then indexes')),
  'fp-ex-upper-thrown-away': twin(PE(3, '3', 'food[0].upper() in a loop, the result thrown away')),
  'fp-ex-bools': twin(PE(1, '8', 'a list of True/False expressions counted in a loop'), PE(2, '8', 'the same with *= 2'), PE(3, '6', 'a list of bools')),
  'fp-ex-file-no-newline': twin(PE(1, '10', 'lookInto(), write() with no newline, so the counts run together'), PF(30, 'the same question')),
  'fp-ex-continue-dict': twin(PE(1, '6', 'property(), continue on even lengths, then count keys'), PF(23, 'the same question')),
  'fp-ex-while-true': twin(PF(13, 'cities(), while True with a break on one name')),
  'fp-ex-scope': twin(PE(3, '1', 'greet(greeting), a parameter with the same name as a global'), PF(6, 'a local a inside a function')),
  'fp-ex-nested-calls': twin(PF(2, 'funH() calls funI() calls funJ(), printing as they go')),
  'fp-ex-int-float-error': twin(PE(3, '7', "int('3.141593')"), PF(14, 'int("4.5"), which exception it raises')),
  'fp-ex-bookshelf-class': [
    ...twin(PE(1, '11A', 'class State with a list attribute and two methods'), PE(2, '11A', 'class Section'), PE(3, '11A', 'class CollegeDirectory'), PF(37, 'Part A, CollegeDirectory')),
  ],
  'fp-ex-bookshelf-use': [...twin(PE(1, '11B', 'import state, make one, call its methods'), PE(2, '11B', 'the same with section.py'), PE(3, '11B', 'the same with college_directory.py'), PF(37, 'Part B')), { kind: 'skill', text: OE }],
  'fp-ex-by-ingredient': twin(PE(2, '12', 'inverse(), students to courses flipped into courses to students')),
  'fp-ex-line-stats': twin(PE(1, '13', 'lineStats(inFile, outFile, threshold)'), PE(2, '13', 'fileStats()'), PE(3, '13', 'lineStats() with capitals')),
  'fp-ex-count-cheap': twin(PE(3, '12', 'starCounter(), a dictionary of dictionaries filtered by two conditions')),
  'fp-ex-to-decimal': twin(PF(26, 'binary 110111 to decimal')),
  'fp-ex-to-binary': twin(PF(15, '38 to binary')),
};

/** Lessons and their Quick check questions added on Dec 4 (commit 24cf636) to match what her Canvas slides teach. */
const FROM_SLIDES = new Set([
  'cls-ot-talk', 'cls-ot-do', 'files-cc-talk', 'files-cc-do', 'files-ff-talk', 'files-ff-do', 'sm-cw-talk', 'sm-cw-do', 'sm-fe-talk', 'sm-fe-do',
  'wl-lt-talk', 'wl-lt-do', 'q-d-counting-7', 'q-d-nested-7', 'q-d-nested-8', 'q-d-nested-9', 'q-d-nested-10', 'q-ex-try-except-6', 'q-ex-try-except-7',
  'q-ex-many-excepts-6', 'q-ex-file-not-found-6', 'q-ex-raise-6', 'q-ex-propagate-finally-6', 'q-fl-for-basics-7', 'q-fl-range-7', 'q-fl-range-8',
  'q-fl-list-loops-7', 'q-fl-modify-lists-7', 'q-fl-modify-lists-8', 'q-fn-def-call-7', 'q-fn-math-functions-6', 'q-fn-branches-loops-7',
  'q-fn-branches-loops-8', 'q-fn-scope-7', 'q-fn-scope-8', 'q-fn-multiple-outputs-7', 'exam-camp-badges', 'exam-camp-cabin', 'exam-line-averages',
  'exam-order-check', 'm1-ascii-unicode', 'm1-comp-thinking-parts', 'm1-comp-thinking-scenario', 'm1-language-levels',
  ...['q-f-cursor-count', 'q-f-file-functions', 'q-sm-clean-words', 'q-sm-format-escapes', 'q-wl-loop-traps', 'q-c-objects-together'].flatMap((p) => [1, 2, 3, 4, 5, 6].map((n) => `${p}-${n}`)),
]);

/** The zyBooks module each topic follows (the topic files' own headers; the course order is Modules 2 to 12). */
const MODULE: Record<ConceptId, number> = Object.fromEntries(CONCEPT_IDS.map((c, i) => [c, i + 2])) as Record<ConceptId, number>;

const FRESH: Origin = { kind: 'written', text: 'Written fresh for py-tutor (Dec 10): it practices the same thing, but it is not a copy of that question.' };
const SLIDES: Origin = { kind: 'slides', text: 'Added Dec 4 to match what her Canvas slides teach (commit 24cf636).' };
const WRITTEN: Origin = { kind: 'written', text: 'Written for py-tutor. Not copied or adapted from one of her questions.' };
const topicOf = (c: ConceptId): Origin => ({ kind: 'module', text: `${concepts[c]?.title ?? c}, zyBooks Module ${MODULE[c]}.` });

function defaultOrigins(id: string, concept: ConceptId | undefined, extra: Origin[] = []): Origin[] {
  const out: Origin[] = [];
  if (FROM_SLIDES.has(id)) out.push(SLIDES);
  out.push(...extra, WRITTEN);
  if (id.startsWith('m1-')) out.push({ kind: 'module', text: 'Computer basics, zyBooks Module 1 vocabulary.' });
  else if (concept) out.push(topicOf(concept));
  return out;
}

const loc = (id: string): [string, number] => (lines as unknown as Record<string, [string, number]>)[id] ?? ['?', 0];
const titleOf = (c: ConceptId) => concepts[c]?.title ?? c;

function build(): Map<string, QuestionSource> {
  const out = new Map<string, QuestionSource>();
  const add = (id: string, type: string, place: string[], origins: Origin[]) => {
    if (out.has(id)) return; // the first place a student meets it wins
    const [file, line] = loc(id);
    out.set(id, { id, type, place, file, line, origins });
  };

  for (const c of CONCEPT_IDS) {
    const concept = concepts[c];
    if (!concept) continue;
    concept.lessons.forEach((lesson, i) => {
      const at = [titleOf(c), `Lesson ${i + 1}: ${lesson.title}`];
      add(lesson.talkthrough.id, 'Talk it through problem', [...at, 'Talk it through'], defaultOrigins(lesson.talkthrough.id, c));
      add(lesson.doit.id, 'Try it problem', [...at, 'Try it'], defaultOrigins(lesson.doit.id, c));
      (moreProblems[lesson.doit.id] ?? []).forEach((p, n) => add(p.id, 'Try more problem', [...at, `Try more ${n + 1}`], defaultOrigins(p.id, c)));
      (quizzes[c]?.[lesson.subskill] ?? []).forEach((q, n) => add(q.id, 'Quick check question (also in this topic’s Practice questions, shuffled)', [...at, `Quick check, question ${n + 1}`], defaultOrigins(q.id, c)));
    });
  }

  const LEVEL = { 1: 'level 1 (warm-up)', 2: 'level 2 (core)', 3: 'level 3 (final-hard)' } as const;
  for (const q of drill) add(q.id, 'Practice exam question', ['Practice exam', 'Short questions', titleOf(q.concept), ...(q.level ? [LEVEL[q.level]] : [])], defaultOrigins(q.id, q.concept));
  const EXAM_NOTE: Origin = { kind: 'written', text: 'Original problem: written on purpose so it does not resemble the homework (HW10, HW11) or a zyBook lab.' };
  for (const p of examProblems) add(p.id, 'Practice exam coding problem', ['Practice exam', 'Coding problems', titleOf(p.concept)], defaultOrigins(p.id, p.concept, [EXAM_NOTE]).filter((o) => o !== WRITTEN));

  for (const set of finalSets) {
    const all: { id: string; concept: ConceptId }[] = [...set.short, ...set.coding];
    all.forEach((q, n) => {
      const concept = q.concept;
      const type = n < set.short.length ? 'Final practice question' : 'Final practice coding problem';
      const mapped = FINAL[q.id];
      // her own questions: "op-37a" is practice final question 37, part A
      const hers = set.official ? /^op-(\d+)([ab])?$/.exec(q.id) : null;
      const origins: Origin[] = hers
        ? [{ kind: 'exact', text: PF(Number(hers[1]), `${hers[2] ? `Part ${hers[2].toUpperCase()}, ` : ''}her wording, copied word for word on Dec 14. The tests, hints and note are py-tutor’s.`) }, topicOf(concept)]
        : mapped
        ? [...mapped, ...(mapped.some((o) => o.kind === 'twin') ? [] : [FRESH]), topicOf(concept)]
        : [{ kind: 'written', text: `Written for py-tutor on Dec 10 for the “${set.title}” set, to cover a skill the app was missing. Not adapted from one of her questions.` }, topicOf(concept)];
      const where = n < set.short.length ? `Question ${n + 1} of ${set.short.length}` : `Write it ${n - set.short.length + 1} of ${set.coding.length}`;
      add(q.id, type, ['Final practice', set.title, where], origins);
    });
  }
  return out;
}

let cache: Map<string, QuestionSource> | undefined;
export const questionSources = () => (cache ??= build());
export const sourceOf = (id: string) => questionSources().get(id);
/** For the test: every hand-tagged id, so a renamed question can't leave a stale tag behind. */
export const TAGGED_IDS = [...Object.keys(FINAL), ...FROM_SLIDES];
