// Problems made by "Test me on ___": asked for, run through Python to make sure they work, and kept on this device.
// Each takes a number in the Try it screen's `more` slot, so its code, hints and grading work like any other.
import { CapError } from './api';
import type { ConceptId, ExamProblem, GradeResult, MadeProblem, TestCase } from '../types';

export const MADE_BASE = 900;
export const isMade = (more: number | undefined) => !!more && more >= MADE_BASE && more < MADE_BASE + 100;

export interface Made {
  more: number;
  problem: ExamProblem;
  title: string;
}

const key = (user: string) => `py-tutor.made.${user}`;
export function madeList(user: string): Made[] {
  try {
    const v = JSON.parse(localStorage.getItem(key(user)) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
export const madeByNumber = (user: string, more: number | undefined) => (isMade(more) ? madeList(user).find((m) => m.more === more) : undefined);

/** Easy first; a step up each time the last one was passed, a step down when it wasn't. */
export function nextLevel(user: string, passed: (more: number) => boolean): 1 | 2 | 3 {
  const last = madeList(user).at(-1);
  if (!last) return 1;
  const was = Number(last.problem.note?.match(/Level (\d)/)?.[1] ?? 1);
  return Math.max(1, Math.min(3, was + (passed(last.more) ? 1 : -1))) as 1 | 2 | 3;
}

/** Ask for a problem and prove it: the answer must pass its own tests and the starter must not. Two tries. */
export async function makeProblem(
  user: string,
  topic: string,
  concept: ConceptId,
  level: 1 | 2 | 3,
  grade: (code: string, tests: TestCase[]) => Promise<GradeResult>,
): Promise<Made> {
  let why: string | undefined;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch('/api/make-problem', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ topic, concept, level, problem: why }) });
    const j = (await r.json().catch(() => ({}))) as MadeProblem & { error?: string; usage?: unknown };
    if (r.status === 402) throw new CapError(j.usage as never);
    if (!r.ok) throw new Error(j.error ?? 'The tutor couldn’t be reached. Try again in a moment.');
    const tests: TestCase[] = j.tests.map((t, i) => ({ ...t, hidden: i > 1 }));
    const good = await grade(j.reference, tests);
    if (!good.passed) {
      why = `your reference did not pass your own tests or used something not taught (${good.bannedUsed.join(', ') || good.results.find((x) => !x.passed)?.name})`;
      continue;
    }
    if ((await grade(j.starter, tests)).passed) {
      why = 'the starter code already passed';
      continue;
    }
    const list = madeList(user);
    const more = MADE_BASE + (((list.at(-1)?.more ?? MADE_BASE - 1) - MADE_BASE + 1) % 100);
    const made: Made = {
      more,
      title: j.title,
      problem: { id: `made-${more}`, concept, subskill: 'made', prompt: j.prompt, starter: j.starter, tests, rubric: [], hints: j.hints, reference: j.reference, wrong: [], note: `Level ${level} of 3, written just now.` },
    };
    localStorage.setItem(key(user), JSON.stringify([...list.filter((m) => m.more !== more), made].slice(-12)));
    // code saved under a reused number belongs to an older problem
    for (const k of Object.keys(localStorage)) if (k.startsWith('py-tutor.') && k.includes(`.${user}.`) && k.endsWith(`~more${more}`)) localStorage.removeItem(k);
    return made;
  }
  throw new Error('That one didn’t come out right. Try wording it differently.');
}
