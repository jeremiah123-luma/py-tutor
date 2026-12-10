// The practice exam: 16 short questions (warm-up to exam-hard) + 2 coding problems, mixed across topics, like the final.
import type { Concept, ConceptId, DrillQuestion, ExamProblem, Problem } from '../types';

export interface Drill {
  short: DrillQuestion[];
  coding: { concept: ConceptId; problem: Problem }[];
  minutes: number;
}

function shuffle<T>(a: T[], rand: () => number): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** The order a level is shown in, and a question with no level counts as core. */
export const levelOf = (q: DrillQuestion): 1 | 2 | 3 => q.level ?? 2;

export const LEVELS = [
  { n: 1, name: 'Warm-up', line: 'One step: read it, say what it prints.' },
  { n: 2, name: 'Core', line: 'A loop or a method call to trace.' },
  { n: 3, name: 'Exam-hard', line: 'Nested data, files, several steps.' },
] as const;

/**
 * Deterministic when given a seeded rand (tests); Math.random otherwise. `concepts` are the final's main topics.
 * 12 short questions come from them, round-robin, and 4 from the rest of the course (the final is cumulative but leans
 * on the main three): from the bank's earlier-topic questions, one topic each where possible, or `review` (Quick check
 * questions) when the bank has none. The short questions run warm-up first, exam-hard last. The 2 coding problems
 * come from `problems` (practice-exam problems that mix topics), from different topics; a lesson's Try it is only
 * used when there are none.
 */
export function buildDrill(
  bank: DrillQuestion[],
  concepts: Concept[],
  rand: () => number = Math.random,
  review: DrillQuestion[] = [],
  problems: ExamProblem[] = [],
): Drill {
  const ids = concepts.map((c) => c.id);
  const byConcept = ids.map((id) => shuffle(bank.filter((q) => q.concept === id), rand));
  const earlierPool = bank.filter((q) => !ids.includes(q.concept));
  const others = earlierPool.length ? earlierPool : review;
  const fromOthers = Math.min(4, others.length);
  const main = 16 - fromOthers;
  const short: DrillQuestion[] = [];
  // Each main topic gets the same spread of difficulty (a warm-up, two core, one exam-hard, then more core), so every
  // exam climbs the same way. A topic short of one level gives what it has.
  const SPREAD: (1 | 2 | 3)[] = [1, 2, 3, 2, 1, 2, 3, 2];
  const per = Math.ceil(main / Math.max(1, ids.length));
  for (let k = 0; k < per && short.length < main; k++) {
    for (const list of byConcept) {
      if (short.length >= main || !list.length) continue;
      const want = SPREAD[k % SPREAD.length];
      const at = list.findIndex((q) => levelOf(q) === want);
      short.push(list.splice(at >= 0 ? at : 0, 1)[0]);
    }
  }
  // one each from different earlier topics where possible
  const topics = new Set(others.map((r) => r.concept)).size;
  const seen = new Set<string>();
  for (const q of shuffle(others, rand)) {
    if (short.length >= 16) break;
    if (seen.has(q.concept) && seen.size < topics) continue;
    seen.add(q.concept);
    short.push(q);
  }
  // warm-up first, exam-hard last; shuffled inside each level
  const ordered = shuffle(short, rand).sort((a, b) => levelOf(a) - levelOf(b));

  let coding: Drill['coding'];
  if (problems.length) {
    const picked: ExamProblem[] = [];
    for (const p of shuffle(problems, rand)) {
      if (picked.length >= 2) break;
      if (picked.some((x) => x.concept === p.concept) && new Set(problems.map((x) => x.concept)).size > 1) continue;
      picked.push(p);
    }
    coding = picked.map((p) => ({ concept: p.concept, problem: p }));
  } else {
    const twoConcepts = shuffle(concepts.filter((c) => c.lessons.length > 0), rand).slice(0, 2);
    coding = twoConcepts.map((c) => {
      const lessons = c.lessons.slice(-3); // the harder, later lessons
      const l = lessons[Math.floor(rand() * lessons.length)];
      return { concept: c.id, problem: l.doit };
    });
  }
  return { short: ordered, coding, minutes: 90 };
}

export function checkShort(q: DrillQuestion, answer: string | number): boolean {
  if (q.kind === 'predict') {
    // Forgiving about typing, strict about Python: ignore trailing spaces, blank lines at the ends,
    // and ' vs " (Python prints dicts with ', people often type ").
    // A slip of the Shift key (c for C) is not a misunderstanding of the code, so it counts, and the card points
    // out the capitals (capsOff below).
    // ...unless the capitals are what the question is about.
    if (q.caseMatters) return normPredict(String(answer)) === normPredict(String(q.answer));
    return normPredict(String(answer)).toLowerCase() === normPredict(String(q.answer)).toLowerCase();
  }
  return Number(answer) === Number(q.answer);
}

function normPredict(s: string) {
  return s.replace(/\r/g, '').replace(/[ \t]+$/gm, '').replace(/^\n+|\n+$/g, '').replace(/"/g, "'");
}

/** A "what does this print" answer that is right except for capital letters. */
export function capsOff(q: DrillQuestion, answer: string | number): boolean {
  if (q.kind !== 'predict' || q.caseMatters) return false;
  const a = normPredict(String(answer)), b = normPredict(String(q.answer));
  return a !== b && a.toLowerCase() === b.toLowerCase();
}
