// Shared contract between the UI track and the engine track.
// UI imports these types; engine modules implement them.

import type { ConceptId } from './curriculum/ids';
export type { ConceptId };

export type LoopStep =
  | 'define'
  | 'example'
  | 'walkthrough'
  | 'talkthrough'
  | 'feedback'
  | 'doit'
  | 'check'
  | 'mastered'
  /** Quick check: a few exam-style questions after Try it. Practice only, never part of mastery. */
  | 'quiz';

/** One line-by-line note for the walkthrough. `line` is 1-based. */
export interface WalkNote {
  line: number;
  text: string; // plain English
  /** Unused (it was for the old Talk mode); some lessons still have it. */
  spoken?: string;
}

export interface TestCase {
  name: string;
  /** Lines fed to input(), in order. */
  stdin?: string[];
  /** Files present before the run: path -> contents. */
  files?: Record<string, string>;
  /** Exact expected stdout (trailing newline tolerant). */
  expectStdout?: string;
  /** Python run after the student's code; must raise AssertionError to fail. */
  check?: string;
  /** Files expected after the run: path -> contents. */
  expectFiles?: Record<string, string>;
  hidden?: boolean;
  /** When this test fails, the likely reason in plain words (shown instead of a generic hint). */
  why?: string;
}

export interface Problem {
  id: string;
  subskill: string;
  prompt: string; // what the learner is asked, shown on screen
  starter: string; // starter code in the editor
  tests: TestCase[];
  /** For talk-through: what a good explanation includes. */
  rubric: string[];
  hints: string[]; // escalating
  /** Reference solution. NEVER sent to the client UI or shown to the learner; used for grader self-tests and Claude's grading context only. */
  reference: string;
  /** Plausible student mistakes that MUST fail at least one test (grader self-test). */
  wrong: string[];
}

export interface Lesson {
  subskill: string;
  title: string;
  /**
   * The Learn slides, one per line, written for someone who has never seen the idea: why it exists, one everyday
   * picture, that picture mapped onto the code, the catch, and last the official wording. (tests/learn.test.ts)
   */
  define: string;
  example: string; // short code
  exampleFiles?: Record<string, string>; // files the example reads, if not the do-it sample files
  walkthrough: WalkNote[];
  talkthrough: Problem; // slightly harder variant, explained in words
  doit: Problem; // typed and graded
}

export interface Concept {
  id: ConceptId;
  title: string;
  blurb: string;
  allowed: string[]; // constructs this topic has taught so far
  banned: string[]; // AST node/feature names to flag
  lessons: Lesson[];
}

/** One executed line, for the step-through player: the state AFTER that line ran. */
export interface TraceStep {
  line: number;
  vars: [string, string][];
  out: string;
}

export interface RunResult {
  /** Present when the run was traced (step-through player). */
  steps?: TraceStep[];
  stdout: string;
  stderr: string;
  error?: { type: string; message: string; line?: number; friendly?: string };
  timedOut: boolean;
  /** It stopped at an input() with nothing left to read: the screen asks for the value, then runs again with it. */
  needsInput?: boolean;
  files: Record<string, string>;
  ms: number;
  /** Files the program created or changed (set by the lesson engine), so Run can show what it wrote. */
  changedFiles?: Record<string, string>;
}

export interface TestResult {
  name: string;
  passed: boolean;
  hidden: boolean;
  expected?: string;
  got?: string;
  error?: string;
  /** The same error in plain words, and what to do about it. */
  friendly?: string;
  /** error is an assert message from the test's check, not a crash. */
  checkFailed?: boolean;
  /** The mismatch is in this file's contents, not in printed output. */
  file?: string;
  why?: string;
  /** Files opened for writing that were never closed (their writes may be missing). */
  unclosed?: string[];
}

export interface GradeResult {
  passed: boolean;
  results: TestResult[];
  bannedUsed: string[];
  /** Correct but not how class teaches it (with, try). Never fails the check. */
  notes?: string[];
}

/** Code selected in the editor to ask about. Lines are 1-based. */
export interface CodeQuote {
  text: string;
  fromLine: number;
  toLine: number;
}

/** A screenshot sent to the tutor: the full picture for the tutor, and a small copy to show in the conversation. */
export interface Shot {
  mediaType: 'image/jpeg' | 'image/png' | 'image/webp';
  /** base64, no data: prefix */
  data: string;
  thumb: string;
}

/** One tutor turn, as the UI renders it. */
export interface TutorTurn {
  role: 'tutor' | 'learner';
  text: string;
  nailed?: string[];
  fix?: string[];
  highlightLines?: number[];
  /** The code he selected in the editor and asked about. */
  quote?: CodeQuote;
  /** A small copy of the screenshot he sent with this message (a data URL). */
  image?: string;
  /**
   * A card to send feedback sits under this message: the student told the tutor something is broken ('tutor'), or
   * the reply itself failed ('error'). 'sent' once they sent it.
   */
  feedback?: 'tutor' | 'error' | 'sent';
  /** What the card says to start with: the problem in a sentence or two, written by the tutor for them to change or send. */
  report?: string;
  /** A message he typed and sent himself: the step he was on. Only these can be edited or sent again. */
  sentOn?: LoopStep;
  /** Came straight from the curriculum (already shown on the lesson stage). */
  scripted?: boolean;
  at: number;
}

export interface SubskillProgress {
  streak: number; // clean passes in a row
  typedPass: boolean; // passed Try it at least once (written code, not only Talk it through)
  attempts: number;
  mastered: boolean;
}

/** Best Quick check score on one lesson: right answers (first try) out of how many questions. */
export interface QuizScore {
  best: number;
  of: number;
}

/** Exactly where someone stopped in one topic: the lesson, the step, and how far into that step. */
export interface Spot {
  subskill: string;
  step: LoopStep;
  /** which Learn slide (0-based) */
  slide: number;
  /** which line of Line by line (1-based; 0 when not there) */
  line: number;
  at: number;
}

export interface Slip {
  concept: ConceptId;
  note: string;
  tip: string;
  n: number;
  /** Dismissed from the list on Home; seeing the mistake again brings it back. */
  off: boolean;
  at: number;
}

/** What was done on one day. Only `pts` is kept for days more than two weeks back. */
export interface Tally {
  pts: number;
  parts?: number;
  /** short questions answered right, how many in a row now, and the day's best run */
  right?: number;
  run?: number;
  best?: number;
  /** programs that passed their tests */
  code?: number;
  /** parts finished with no misses */
  clean?: number;
  /** the day's quest was done */
  quest?: boolean;
}

export interface Progress {
  concepts: Record<ConceptId, Record<string, SubskillProgress>>;
  /** The stopping place in each topic, so every topic picks up where it was left (not only the last one opened). */
  spots?: Partial<Record<ConceptId, Spot>>;
  /** Best Quick check per lesson. A perfect score is kept even if a later try does worse. */
  quiz?: Partial<Record<ConceptId, Record<string, QuizScore>>>;
  last?: { concept: ConceptId; subskill: string; step: LoopStep };
  /** Try it problems starred to redo later, keyed "concept/subskill/more" (more 0 = the lesson's own). An unstar is
   *  kept as on: false with its time, so another device's older star can't bring it back. */
  stars?: Record<string, { on: boolean; at: number }>;
  /** Extra practice: the write-it problems that have passed (keyed by their number), and each set's best score. */
  extraPassed?: Record<string, true>;
  extraBest?: Record<string, { right: number; total: number }>;
  /** Short questions answered wrong: how many times, and whether a later answer was right. Keyed by question id. */
  misses?: Record<string, { n: number; fixed: boolean; at: number }>;
  /** Short questions starred to come back to, keyed by question id. */
  qstars?: Record<string, { on: boolean; at: number }>;
  /** Mistakes the tutor has seen: a short name for each, how to remember the right way, and how often. */
  slips?: Record<string, Slip>;
  /** Days on which "Today's 3 minutes" was finished, "2026-12-22" in the student's own time zone. */
  days?: Record<string, true>;
  /** Lessons already met as a day's new idea, keyed "concept/subskill", so the next day brings the next one. */
  taught?: Record<string, true>;
  /** Short lessons: how many of a lesson's three parts are finished (1 to 3), keyed "concept/subskill". */
  parts?: Record<string, number>;
  /** Points and what they were for, by day. */
  tally?: Record<string, Tally>;
  /** Days in a row they are going for, and when they picked it. */
  aim?: { n: number; at: number };
  /** Big moments already shown, by name ("pic-3", "version-2"), so each one comes once. */
  shown?: Record<string, true>;
  /** What Pip is wearing ("chef"; "" for nothing), and when it was picked. */
  wear?: { hat: string; at: number };
  /** The first program they wrote that passed its tests, and the latest. */
  programs?: { first: Program; last: Program };
  /** Streak freezes, by what earned them ("unit-basics", "aim-1766361600000"), and the day it happened. */
  freezes?: Record<string, string>;
  updatedAt: number;
}

/** Code that passed, the lesson it was for ("concept/subskill") and when. */
export interface Program {
  code: string;
  key: string;
  at: number;
}

/** Visible state of a running session, owned by the loop engine. */
export interface SessionState {
  concept: ConceptId;
  lessonIndex: number;
  /** Which extra Try it problem is on screen (1 = the first); unset on the lesson's own Try it. */
  more?: number;
  step: LoopStep;
  walkLine: number; // current walkthrough line (1-based), 0 if not walking
  turns: TutorTurn[];
  code: string;
  lastRun?: RunResult;
  lastGrade?: GradeResult;
  /** The exact code lastGrade graded: once the editor holds something else, those results are out of date. */
  gradedCode?: string;
  /** The tutor already explained lastGrade (he tapped "Ask Pip about this"). */
  gradeExplained?: boolean;
  busy: 'idle' | 'thinking' | 'running';
  /** Written hints already shown (free, no AI call), per question. After these run out, Hint asks the tutor. */
  freeHints?: { talk: number; doit: number };
  /** He skipped Talk it through this round. */
  skippedTalk?: boolean;
  /** The last pass was clean (first check, no hints); drives the copy after a pass. */
  lastClean?: boolean;
  /** Why a pass didn't master the skill yet. */
  passReason?: 'sameCode' | 'notClean' | 'skippedTalk' | 'notTalked' | 'talkHinted' | 'streakReset';
  /** Steps he has actually been on this lesson (the step row only ticks these). */
  seen?: LoopStep[];
}

/** Exam Drill short question (16 per drill, plus 2 coding Problems). */
export interface DrillQuestion {
  id: string;
  concept: ConceptId;
  kind: 'predict' | 'choice' | 'spot-bug';
  prompt: string;
  code?: string; // shown in a code block
  choices?: string[]; // for 'choice' and 'spot-bug'
  /** 'predict': exact stdout (verified by running `code`). 'choice'/'spot-bug': index into choices. */
  answer: string | number;
  explain: string; // why, in plain English, 1–2 lines
  files?: Record<string, string>; // seeded files for predict questions that read files
  /** Practice exam only: 1 = one step (warm-up), 2 = trace a few steps (core), 3 = final-hard (nested, several steps). */
  level?: 1 | 2 | 3;
  /** 'predict': capital letters are the point of the question (e.g. upper() thrown away), so a wrong case is wrong. */
  caseMatters?: boolean;
}

/** A practice-exam coding problem: not a lesson's Try it, mixes topics. */
export interface ExamProblem extends Problem {
  /** The main topic it tests (used for the "practise this next" advice). */
  concept: ConceptId;
  /** How the prompt is laid out. "indent": a line starting with four spaces is code or output, "- " is a bullet. */
  layout?: 'indent';
  /** One line from the site (not part of the question): what to write and how it is checked. */
  note?: string;
}

/** Visualizer (frames and objects, like Python Tutor). A value is either inline or a reference to a heap object. */
export type VizValue = [kind: string, text: string] | ['ref', number];
export type VizObject =
  | { kind: 'list' | 'tuple' | 'set'; label: string; items: VizValue[]; more: number }
  | { kind: 'dict'; label: string; pairs: [VizValue, VizValue][]; more: number }
  | { kind: 'instance' | 'class'; label: string; attrs: [string, VizValue][] }
  | { kind: 'function'; label: string; name: string }
  | { kind: 'file'; label: string; name: string; mode: string; closed: boolean }
  | { kind: 'other'; label: string; repr: string };
export interface VizFrame {
  id: number;
  name: string;
  vars: [string, VizValue][];
  returnValue?: VizValue;
}
export interface VizStep {
  /** Next line to run (null once the program has ended). */
  line: number | null;
  /** Line that just ran. */
  prevLine: number | null;
  event: 'line' | 'call' | 'return' | 'unwind' | 'exception' | 'done' | 'error';
  frames: VizFrame[];
  heap: [number, VizObject][];
  out: string;
  exception?: string;
}
export interface VizResult {
  steps: VizStep[];
  stdout: string;
  stopped: boolean;
  maxSteps: number;
  error?: RunResult['error'];
  timedOut?: boolean;
  /** It stopped at an input() with nothing left to read. */
  needsInput?: boolean;
}

/** A problem the model wrote for "Test me on ___", before the browser has checked it. */
export interface MadeProblem {
  title: string;
  prompt: string;
  starter: string;
  reference: string;
  hints: string[];
  tests: { name: string; stdin: string[]; expectStdout: string; why: string }[];
}
