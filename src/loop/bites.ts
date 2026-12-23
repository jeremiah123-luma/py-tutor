// Short lessons: every lesson opens in three parts, each about five minutes, and code comes early.
//   1 The idea     a guess at a tiny program, the idea beside its moving picture, how it is written beside code that runs,
//                  the example line by line, its lines put back in order, then two questions
//   2 Write it     the lesson's own Try it, on the lesson screen, with Pip to ask
//   3 Make it stick  the catches, then the other four questions; all six right first time earns the lesson's star
// Parts 1 and 3 are built here from what the lesson already has (Learn slides, worked example, Quick check).
import type { DrillQuestion, Lesson, Progress, WalkNote } from '../types';
import type { SceneStep } from '../curriculum/scenes';
import type { Guess } from '../curriculum/guesses';
import { toSlides } from '../ui/slides';
import { checkShort } from './drill';

export const PARTS = 3;
export const PART_NAMES = ['The idea', 'Write it', 'Make it stick'] as const;
/** The part that is the lesson's Try it (on the lesson screen, not a short one). */
export const WRITE_PART = 2;
/** Roughly how long each part takes, for the card on the path. */
export const PART_MINUTES = ['about 5 min', 'your turn to code', 'about 5 min'] as const;

export type BiteItem =
  /** What does this print? Asked before any teaching, and never scored. */
  | { kind: 'guess'; g: Guess; choices: string[] }
  /** A few lines of the Learn text, beside the lesson's moving picture, its example ready to run, or its art. */
  | { kind: 'learn'; about: 'idea' | 'syntax' | 'catch'; texts: string[]; scene?: SceneStep[] }
  /** The worked example with some lines lit and what they do. */
  | { kind: 'read'; notes: WalkNote[] }
  | { kind: 'question'; q: DrillQuestion; again?: boolean; warmup?: boolean }
  | { kind: 'order' };

/** Learn slides in part 1: the first two are the idea, then how it is written. Part 2 asks for code, so everything that
 *  teaches comes before it; only the catches and official terms a lesson ends on wait for part 3. */
const IDEAS = 2;
const FIRST_IDEAS = 5;
const LATER = /^(The catch|A second catch|One more catch|One surprise|Official terms)/;
export const isTerms = (t: string) => t.startsWith('Official terms');
/** How many Learn slides part 1 shows. */
export function taughtFirst(slides: string[]): number {
  let n = slides.length;
  while (n > FIRST_IDEAS && LATER.test(slides[n - 1])) n--;
  return n;
}
/** Lines of Learn text on one screen. */
const ON_SCREEN = 3;
const screensOf = (texts: string[]): string[][] => {
  // even screens: 4 lines are 2 and 2, never 3 and 1
  const n = Math.ceil(texts.length / ON_SCREEN), out: string[][] = [];
  for (let k = 0; k < n; k++) out.push(texts.slice(Math.round((k * texts.length) / n), Math.round(((k + 1) * texts.length) / n)));
  return out;
};
/** Questions asked in part 1; part 3 gets the rest. */
const FIRST_QUESTIONS = 2;

/** The syntax, on the lesson's example: its line notes on two screens at most, so part 1 stays short. */
function readScreens(notes: WalkNote[]): WalkNote[][] {
  const shown = notes.slice(0, 8);
  if (shown.length <= 4) return shown.length ? [shown] : [];
  const half = Math.ceil(shown.length / 2);
  return [shown.slice(0, half), shown.slice(half)];
}

/**
 * What one part shows, in order. `part` is 1 or 3 (2 is Try it). `warmup` is one question from an earlier lesson that was
 * missed or starred: it goes first, so old mistakes keep coming back.
 */
export function planPart(lesson: Lesson, questions: DrillQuestion[], part: number, warmup?: DrillQuestion, scene?: SceneStep[] | null, guess?: Guess | null): BiteItem[] {
  const slides = toSlides(lesson.define);
  const ask = (qs: DrillQuestion[]): BiteItem[] => qs.map((q) => ({ kind: 'question', q }));
  const learn = (about: 'idea' | 'syntax' | 'catch', texts: string[], pic?: SceneStep[] | null): BiteItem[] => (texts.length ? [{ kind: 'learn', about, texts, ...(pic ? { scene: pic } : {}) }] : []);
  if (part === 1)
    return [
      ...(guess ? [{ kind: 'guess', g: guess, choices: seeded([guess.right, ...guess.others], guess.code) } as BiteItem] : []),
      ...learn('idea', slides.slice(0, IDEAS), scene),
      ...screensOf(slides.slice(IDEAS, taughtFirst(slides))).flatMap((t) => learn('syntax', t)),
      ...readScreens(lesson.walkthrough).map<BiteItem>((notes) => ({ kind: 'read', notes })),
      ...(orderFor(lesson) ? [{ kind: 'order' } as BiteItem] : []),
      ...ask(questions.slice(0, FIRST_QUESTIONS)),
    ];
  const screens = screensOf(slides.slice(taughtFirst(slides)));
  return [
    ...(warmup && !questions.some((q) => q.id === warmup.id) ? [{ kind: 'question', q: warmup, warmup: true } as BiteItem] : []),
    ...screens.flatMap((t) => learn('catch', t)),
    ...ask(questions.slice(FIRST_QUESTIONS)),
  ];
}

// ---------- tap the output together ----------

/** A steady shuffle: the same question always lays its tiles out the same way. */
export function seeded<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) + i;
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface Tiles {
  /** Every tile on offer: the answer's own words plus a few that don't belong. */
  bank: string[];
  /** How many printed lines the answer has. */
  rows: number;
}

/**
 * "What does this print?" as tiles to tap, so a phone needs no keyboard. Only when the output is a few plain words:
 * anything where the spacing itself matters, or that is long, keeps the typing box.
 */
export function tilesFor(q: DrillQuestion): Tiles | null {
  if (q.kind !== 'predict') return null;
  const lines = String(q.answer).split('\n');
  if (lines.length > 4 || lines.some((l) => !l || l !== l.trim().split(/\s+/).join(' '))) return null;
  const words = lines.flatMap((l) => l.split(' '));
  if (words.length > 10 || words.some((w) => w.length > 18)) return null;
  const have = new Set(words.map((w) => w.toLowerCase()));
  // Wrong tiles come from the question's own code, so they are the values someone tracing it badly would land on.
  const code = q.code ?? '';
  const fromCode = [
    ...(code.match(/(?<![\w.])\d+(?:\.\d+)?(?![\w.])/g) ?? []),
    ...(code.match(/(["'])(?:(?!\1)[^\\\n])*\1/g) ?? []).flatMap((s) => s.slice(1, -1).split(/\s+/)),
  ].filter((w) => w && w.length <= 18 && !/[{}\\]/.test(w));
  // and from the answer itself: a number one off, the other truth value
  const near = words.flatMap((w) => (/^-?\d+$/.test(w) ? [String(Number(w) + 1), String(Number(w) - 1)] : w === 'True' ? ['False'] : w === 'False' ? ['True'] : []));
  const decoys: string[] = [];
  for (const w of seeded([...new Set([...fromCode, ...near])], q.id)) {
    if (decoys.length >= 3) break;
    if (!have.has(w.toLowerCase()) && !decoys.includes(w)) decoys.push(w);
  }
  if (!decoys.length) return null; // nothing to choose between
  return { bank: seeded([...words, ...decoys], `${q.id}:bank`), rows: lines.length };
}

/** The text the tiles spell, row by row. */
export const tilesText = (rows: string[][]) => rows.map((r) => r.join(' ')).join('\n');

// ---------- put the lines in order ----------

export interface Order {
  /** Lines that stay where they are, above the gap. */
  before: string[];
  /** The pieces to put in order, already shuffled. Each is one line of code with any comment lines above it. */
  pieces: string[];
  /** The same pieces in the order the lesson wrote them. */
  answer: string[];
}

const MOVABLE = 5;

/** The lesson's worked example with its last few lines pulled out and shuffled. Null when it is too short to bother. */
export function orderFor(lesson: Lesson): Order | null {
  const chunks: string[] = [];
  let pending: string[] = [];
  for (const line of lesson.example.replace(/\s+$/, '').split('\n')) {
    pending.push(line);
    // a blank line or a comment travels with the line of code under it
    if (line.trim() && !line.trim().startsWith('#')) {
      chunks.push(pending.join('\n'));
      pending = [];
    }
  }
  if (pending.length && chunks.length) chunks[chunks.length - 1] += '\n' + pending.join('\n');
  if (chunks.length < 3) return null;
  const cut = Math.max(0, chunks.length - MOVABLE);
  const answer = chunks.slice(cut).map((c) => c.replace(/^\n+/, ''));
  let pieces = seeded(answer, lesson.subskill);
  if (pieces.every((p, i) => p === answer[i])) pieces = [...answer.slice(1), answer[0]];
  return { before: chunks.slice(0, cut), pieces, answer };
}

export const orderCode = (o: Order, pieces: string[]) => [...o.before, ...pieces].join('\n');

// ---------- where someone is ----------

export const partKey = (concept: string, subskill: string) => `${concept}/${subskill}`;

/**
 * Parts of this lesson finished so far (0 to 3). Passing Try it is part 2. A lesson mastered before there were parts
 * counts as finished.
 */
export function partsDone(p: Progress, concept: string, subskill: string): number {
  const saved = p.parts?.[partKey(concept, subskill)];
  const mastered = !!p.concepts[concept as keyof Progress['concepts']]?.[subskill]?.mastered;
  if (mastered) return saved === undefined ? PARTS : Math.max(saved, WRITE_PART);
  return Math.min(saved ?? 0, PARTS);
}

/** The part to open next: 1 to 3. */
export const nextPart = (p: Progress, concept: string, subskill: string) => Math.min(PARTS, partsDone(p, concept, subskill) + 1);

export function withPart(p: Progress, concept: string, subskill: string, part: number): Progress {
  const key = partKey(concept, subskill);
  if ((p.parts?.[key] ?? 0) >= part) return p;
  return { ...p, parts: { ...p.parts, [key]: Math.min(PARTS, part) }, updatedAt: Date.now() };
}

/** How one part went, for its last screen. */
export interface PartScore {
  /** questions and the ordering right on the first go */
  firstTry: number;
  of: number;
  seconds: number;
  /** which of this part's own questions were right first time, by id (for the lesson's Quick check score) */
  clean: string[];
}

/** What is remembered about a part someone left half-way, so coming back doesn't wipe their misses or their time. */
export interface PartKept extends PartScore {
  /** ids of the missed questions still to come back at the end */
  again: string[];
}

export { checkShort };
