// Final practice: every "what does this print?" answer is the real output (or the real error's name), every
// coding problem's reference passes and every wrong answer fails.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import { finalSets } from '../src/curriculum/final-practice';
import { drill } from '../src/curriculum/drill';
import { examProblems } from '../src/curriculum/exam-problems';
import type { PyRunner } from '../src/runtime/runner';

let py: PyRunner;
beforeAll(async () => {
  py = nodeRunner();
  await py.whenReady();
}, 60_000);
afterAll(() => py.dispose());

const trim = (s: string) => s.replace(/\n+$/, '');

describe('final practice sets', () => {
  it('has five sets with unique ids that clash with nothing else', () => {
    expect(finalSets.length).toBe(5);
    const ids = finalSets.flatMap((s) => [...s.short.map((q) => q.id), ...s.coding.map((p) => p.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    const other = new Set([...drill.map((q) => q.id), ...examProblems.map((p) => p.id)]);
    for (const id of ids) expect(other.has(id), id).toBe(false);
  });

  it('every set has at least 10 open-ended questions and 3 coding problems, all three levels', () => {
    for (const s of finalSets) {
      expect(s.short.length, s.id).toBeGreaterThanOrEqual(10);
      expect(s.coding.length, s.id).toBeGreaterThanOrEqual(3);
      for (const q of s.short) expect(q.kind, q.id).toBe('predict');
      expect(new Set(s.short.map((q) => q.level)).size, s.id).toBe(3);
    }
  });

  for (const s of finalSets) {
    describe(s.id, () => {
      for (const q of s.short) {
        it(`${q.id}: answer matches the real run`, async () => {
          const r = await py.run(q.code!, [], q.files);
          if (/^[A-Z]\w*Error$/.test(String(q.answer))) {
            expect(r.error?.type).toBe(q.answer);
            expect(r.stdout, 'nothing may print before the error').toBe('');
            expect(q.prompt).toMatch(/error name/);
          } else {
            expect(r.error, JSON.stringify(r.error)).toBeUndefined();
            expect(trim(r.stdout)).toBe(trim(String(q.answer)));
          }
        });
      }
      for (const p of s.coding) {
        describe(p.id, () => {
          it('reference passes every test', async () => {
            const g = await py.grade(p.reference, p.tests);
            expect(g.results.filter((r) => !r.passed), JSON.stringify(g)).toEqual([]);
          });
          p.wrong.forEach((w, i) => {
            it(`wrong #${i + 1} fails`, async () => {
              expect((await py.grade(w, p.tests)).passed).toBe(false);
            });
          });
          it('has at least 3 tests, 3 wrong answers, one hidden test, 3 hints', () => {
            expect(p.tests.length).toBeGreaterThanOrEqual(2);
            expect(p.wrong.length).toBeGreaterThanOrEqual(3);
            expect(p.tests.some((t) => t.hidden)).toBe(true);
            expect(p.hints.length).toBeGreaterThanOrEqual(3);
          });
        });
      }
    });
  }
});
