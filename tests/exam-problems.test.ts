// Every practice-exam coding problem must be right: the reference passes, every wrong answer fails.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import { examProblems } from '../src/curriculum/exam-problems';
import { concepts } from '../src/curriculum';
import { FOCUS } from '../src/curriculum/ids';
import type { PyRunner } from '../src/runtime/runner';

let py: PyRunner;
beforeAll(async () => {
  py = nodeRunner();
  await py.whenReady();
}, 60_000);
afterAll(() => py.dispose());

describe('exam coding problems', () => {
  it('has unique ids, at least 8 problems, and covers every main topic', () => {
    expect(new Set(examProblems.map((p) => p.id)).size).toBe(examProblems.length);
    expect(examProblems.length).toBeGreaterThanOrEqual(8);
    for (const c of FOCUS) expect(examProblems.filter((p) => p.concept === c).length).toBeGreaterThanOrEqual(2);
  });
  it('never reuses a lesson Try it', () => {
    const lessonIds = new Set(Object.values(concepts).flatMap((c) => c!.lessons.map((l) => l.doit.id)));
    for (const p of examProblems) expect(lessonIds.has(p.id)).toBe(false);
  });
  for (const p of examProblems) {
    describe(p.id, () => {
      it('reference passes every test', async () => {
        const g = await py.grade(p.reference, p.tests);
        expect(g.results.filter((r) => !r.passed), JSON.stringify(g)).toEqual([]);
        expect(g.bannedUsed).toEqual([]);
      });
      p.wrong.forEach((w, i) => {
        it(`wrong #${i + 1} fails`, async () => {
          expect((await py.grade(w, p.tests)).passed).toBe(false);
        });
      });
      it('has at least 3 tests, 3 wrong answers, one hidden test', () => {
        expect(p.tests.length).toBeGreaterThanOrEqual(3);
        expect(p.wrong.length).toBeGreaterThanOrEqual(3);
        expect(p.tests.some((t) => t.hidden)).toBe(true);
      });
    });
  }
});
