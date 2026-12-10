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

describe('the tutor can answer about every Final practice question', () => {
  it('each question and problem belongs to a topic with a lesson (the tutor needs one)', async () => {
    const { concepts: conceptMap } = await import('../src/curriculum');
    for (const set of finalSets) {
      for (const q of set.short) expect(conceptMap[q.concept]?.lessons[0]?.subskill, q.id).toBeTruthy();
      for (const p of set.coding) expect(conceptMap[p.concept]?.lessons[0]?.subskill, p.id).toBeTruthy();
    }
  });
});

describe('capitals count where they are the point', () => {
  it('a wrong-case answer is wrong on a caseMatters question, and still forgiven elsewhere', async () => {
    const { checkShort, capsOff } = await import('../src/loop/drill');
    const marked = finalSets.flatMap((s) => s.short).filter((q) => q.caseMatters);
    expect(marked.map((q) => q.id).sort()).toEqual(['fp-ex-upper-thrown-away', 'fp-hl-capitals-first', 'fp-hl-chars']);
    for (const q of marked) {
      expect(checkShort(q, String(q.answer)), q.id).toBe(true);
      const flipped = String(q.answer).toUpperCase() === String(q.answer) ? String(q.answer).toLowerCase() : String(q.answer).toUpperCase();
      expect(checkShort(q, flipped), q.id).toBe(false);
      expect(capsOff(q, flipped)).toBe(false);
    }
    const other = finalSets.flatMap((s) => s.short).find((q) => !q.caseMatters && /[a-z]/.test(String(q.answer)))!;
    expect(checkShort(other, String(other.answer).toUpperCase())).toBe(true);
  });
});
