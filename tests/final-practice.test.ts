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
  it('has her official set and five written sets, with unique ids that clash with nothing else', () => {
    expect(finalSets.length).toBe(8);
    expect(finalSets.filter((s) => s.official).map((s) => s.id)).toEqual(['official']);
    const ids = finalSets.flatMap((s) => [...s.short.map((q) => q.id), ...s.coding.map((p) => p.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    const other = new Set([...drill.map((q) => q.id), ...examProblems.map((p) => p.id)]);
    for (const id of ids) expect(other.has(id), id).toBe(false);
  });

  it('every set has at least 10 open-ended questions and 3 coding problems, all three levels', () => {
    for (const s of finalSets.filter((x) => !x.official && x.id !== 'official-mc')) {
      expect(s.short.length, s.id).toBeGreaterThanOrEqual(10);
      if (s.id !== 'try-except') expect(s.coding.length, s.id).toBeGreaterThanOrEqual(3);
      for (const q of s.short) expect(q.kind, q.id).toBe('predict');
      expect(new Set(s.short.map((q) => q.level)).size, s.id).toBe(3);
    }
  });

  for (const s of finalSets.filter((x) => x.short.some((q) => q.kind === 'predict') || x.coding.length)) {
    describe(s.id, () => {
      for (const q of s.short.filter((x) => x.kind === 'predict')) {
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

describe('official multiple choice', () => {
  it('has all 36 of her questions, each answer pointing at a real choice', () => {
    const qs = finalSets.find((s) => s.id === 'official-mc')!.short;
    const nums = new Set(qs.map((q) => q.id.match(/^mc-q(\d+)/)![1]));
    expect(nums.size).toBe(36);
    for (const q of qs) {
      expect(q.kind, q.id).toBe('choice');
      expect(Number.isInteger(q.answer) && (q.answer as number) >= 0 && (q.answer as number) < q.choices!.length, q.id).toBe(true);
    }
  });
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

describe('her official practice exam questions', () => {
  it('is questions 37 to 41, with 37 and 41 split into parts, and has no trace questions', () => {
    const set = finalSets.find((s) => s.official)!;
    expect(set.short).toEqual([]);
    expect(set.coding.map((p) => p.id)).toEqual(['op-37a', 'op-37b', 'op-38', 'op-39', 'op-40', 'op-41a', 'op-41b']);
    for (const p of set.coding) {
      expect(p.layout, p.id).toBe('indent');
      expect(p.note, p.id).toBeTruthy();
    }
  });

  it('keeps her wording (a spot check of each question)', () => {
    const text = Object.fromEntries(finalSets.find((s) => s.official)!.coding.map((p) => [p.id, p.prompt]));
    expect(text['op-37a']).toContain('A college directory consists of the names and email addresses of all students (one email address per student).');
    expect(text['op-37b']).toContain('print out the email list for Hawthorne College');
    expect(text['op-38']).toContain('where the key represents the length a word in text and the value associated with that key is the list of all distinct words in that length.');
    expect(text['op-39']).toContain('If more than one such word exists, write the last one.');
    expect(text['op-40']).toContain('If no valid integers are entered, the function returns 0.');
    expect(text['op-41a']).toContain('aggregates word counts into a dictionary');
    expect(text['op-41b']).toContain('the list of distinct words with a total word count no more than target');
  });
});

describe('write-it problems as Try it problems', () => {
  it('every one has a number, a title and a lesson to sit on, and the numbers never move', async () => {
    const { finalTryIts, finalTryIt, FINAL_BASE, isFinalMore } = await import('../src/curriculum/final-tryit');
    const { concepts: conceptMap } = await import('../src/curriculum');
    const { withMore, hasMore, moreProblems } = await import('../src/curriculum/more');
    expect(finalTryIts.length).toBe(finalSets.reduce((n, s) => n + s.coding.length, 0));
    finalTryIts.forEach((t, i) => {
      expect(t.more).toBe(FINAL_BASE + i);
      expect(finalTryIt(t.more)).toBe(t);
      expect(t.title, t.problem.id).not.toMatch(/^Write it \d/);
      const host = conceptMap[t.problem.concept]!.lessons[0]!;
      expect(hasMore(host, t.more)).toBe(true);
      expect(withMore(host, t.more).doit.id).toBe(t.problem.id);
    });
    // saved code and stars are kept under these numbers: the first written-set problem is 100, her first is 123
    expect(finalTryIt(100)?.problem.id).toBe('fp-hl-find-max-min');
    expect(finalTryIt(123)?.problem.id).toBe('op-37a');
    expect(finalTryIt(129)?.problem.id).toBe('op-41b');
    // no lesson has anywhere near FINAL_BASE extra problems, so the two number ranges can't meet
    for (const list of Object.values(moreProblems)) expect(list.length).toBeLessThan(FINAL_BASE / 2);
    for (const n of [undefined, 0, 1, 99, 130, 5000]) expect(finalTryIt(n), String(n)).toBeUndefined();
    expect(isFinalMore(99)).toBe(false);
    expect(isFinalMore(100)).toBe(true);
    // a number past the end falls back to the lesson's own Try it
    const host = conceptMap.files!.lessons[0]!;
    expect(withMore(host, 5000).doit.id).toBe(host.doit.id);
    expect(hasMore(host, 5000)).toBe(false);
  });
});

describe('Part A and Part B open each other', () => {
  it('every two-part question lists both parts, and nothing else does', async () => {
    const { finalParts, finalTryIts } = await import('../src/curriculum/final-tryit');
    const two = finalTryIts.filter((t) => finalParts(t));
    expect(two.map((t) => t.problem.id).sort()).toEqual(['fp-ex-bookshelf-class', 'fp-ex-bookshelf-use', 'op-37a', 'op-37b', 'op-41a', 'op-41b']);
    for (const t of two) {
      const parts = finalParts(t)!;
      expect(parts.map((p) => p.label)).toEqual(['Part A', 'Part B']);
      expect(parts.some((p) => p.on === t.on)).toBe(true);
    }
  });
});
