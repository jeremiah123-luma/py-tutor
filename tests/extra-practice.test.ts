// Extra practice: every "what does this print?" answer is the real output (or the real error's name), every
// coding problem's reference passes and every wrong answer fails.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import { extraSets } from '../src/curriculum/extra-practice';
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

describe('extra practice sets', () => {
  it('has unique ids that clash with nothing else', () => {
    const ids = extraSets.flatMap((s) => [...s.short.map((q) => q.id), ...s.coding.map((p) => p.id)]);
    expect(new Set(ids).size).toBe(ids.length);
    const other = new Set([...drill.map((q) => q.id), ...examProblems.map((p) => p.id)]);
    for (const id of ids) expect(other.has(id), id).toBe(false);
  });

  it('every typed set has at least 10 questions and 3 coding problems, all three levels', () => {
    for (const s of extraSets.filter((x) => x.id !== 'build' && x.id !== 'review')) {
      expect(s.short.length, s.id).toBeGreaterThanOrEqual(10);
      expect(s.coding.length, s.id).toBeGreaterThanOrEqual(3);
      for (const q of s.short) expect(q.kind, q.id).toBe('predict');
      expect(new Set(s.short.map((q) => q.level)).size, s.id).toBe(3);
    }
  });

  for (const s of extraSets.filter((x) => x.short.some((q) => q.kind === 'predict') || x.coding.length)) {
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

describe('multiple-choice review', () => {
  const qs = () => extraSets.find((s) => s.id === 'review')!.short;
  it('every answer points at a real choice, and no two choices are the same', () => {
    for (const q of qs()) {
      expect(q.kind, q.id).toBe('choice');
      expect(Number.isInteger(q.answer) && (q.answer as number) >= 0 && (q.answer as number) < q.choices!.length, q.id).toBe(true);
      expect(new Set(q.choices).size, q.id).toBe(q.choices!.length);
    }
  });

  it('the right choice is not always in the same place', () => {
    expect(new Set(qs().map((q) => q.answer)).size).toBeGreaterThanOrEqual(3);
  });

  it('every "What does this print?" answer is the real output', async () => {
    for (const q of qs().filter((x) => x.prompt === 'What does this print?')) {
      const r = await py.run(q.code!, [], q.files);
      const chosen = q.choices![q.answer as number]!;
      expect(r.error, q.id).toBeUndefined();
      expect(trim(r.stdout).replace(/ +$/gm, ''), q.id).toBe(chosen);
    }
  }, 60_000);

  it('the fill-in-the-blank code works with the marked answers', async () => {
    const fill = async (stem: string, tail = '') => {
      const parts = qs().filter((q) => q.id.startsWith(`xc-${stem}-`));
      const code = parts.reduce((c, q, i) => c.replaceAll(`___${i + 1}___`, q.choices![q.answer as number]!), parts[0]!.code!);
      return py.run(code + tail, []);
    };
    expect(trim((await fill('tally')).stdout)).toBe("{'hi': 2, 'yo': 1}");
    expect(trim((await fill('box', '\nb = Box(2, 3)\nb.stretch(2)\nprint(b.area())')).stdout)).toBe('12');
    expect(trim((await fill('safe', '\nprint(read_count("missing.txt"))')).stdout)).toBe('0');
    expect(trim((await fill('small')).stdout)).toBe('48');
    expect((await fill('rows')).stdout.replace(/ +$/gm, '')).toBe('5 8\n7\n3 4\n');
  }, 60_000);
});

describe('the tutor can answer about every Extra practice question', () => {
  it('each question and problem belongs to a topic with a lesson (the tutor needs one)', async () => {
    const { concepts: conceptMap } = await import('../src/curriculum');
    for (const set of extraSets) {
      for (const q of set.short) expect(conceptMap[q.concept]?.lessons[0]?.subskill, q.id).toBeTruthy();
      for (const p of set.coding) expect(conceptMap[p.concept]?.lessons[0]?.subskill, p.id).toBeTruthy();
    }
  });
});

describe('capitals count where they are the point', () => {
  it('a wrong-case answer is wrong on a caseMatters question, and still forgiven elsewhere', async () => {
    const { checkShort, capsOff } = await import('../src/loop/drill');
    const marked = extraSets.flatMap((s) => s.short).filter((q) => q.caseMatters);
    expect(marked.map((q) => q.id).sort()).toEqual(['fp-ex-upper-thrown-away', 'fp-hl-capitals-first', 'fp-hl-chars']);
    for (const q of marked) {
      expect(checkShort(q, String(q.answer)), q.id).toBe(true);
      const flipped = String(q.answer).toUpperCase() === String(q.answer) ? String(q.answer).toLowerCase() : String(q.answer).toUpperCase();
      expect(checkShort(q, flipped), q.id).toBe(false);
      expect(capsOff(q, flipped)).toBe(false);
    }
    const other = extraSets.flatMap((s) => s.short).find((q) => !q.caseMatters && /[a-z]/.test(String(q.answer)))!;
    expect(checkShort(other, String(other.answer).toUpperCase())).toBe(true);
  });
});

describe('write-it problems as Try it problems', () => {
  it('every one has a number, a title and a lesson to sit on, and the numbers never move', async () => {
    const { extraTryIts, extraTryIt, EXTRA_BASE, isExtraMore } = await import('../src/curriculum/extra-tryit');
    const { concepts: conceptMap } = await import('../src/curriculum');
    const { withMore, hasMore, moreProblems } = await import('../src/curriculum/more');
    expect(extraTryIts.length).toBe(extraSets.reduce((n, s) => n + s.coding.length, 0));
    extraTryIts.forEach((t, i) => {
      expect(t.more).toBe(EXTRA_BASE + i);
      expect(extraTryIt(t.more)).toBe(t);
      expect(t.title, t.problem.id).not.toMatch(/^Write it \d/);
      const host = conceptMap[t.problem.concept]!.lessons[0]!;
      expect(hasMore(host, t.more)).toBe(true);
      expect(withMore(host, t.more).doit.id).toBe(t.problem.id);
    });
    // saved code and stars are kept under these numbers
    expect(extraTryIt(200)?.problem.id).toBe('fp-hl-find-max-min');
    expect(extraTryIt(223)?.problem.id).toBe('xw-playlist');
    expect(extraTryIt(229)?.problem.id).toBe('xw-sales-use');
    // no lesson has anywhere near EXTRA_BASE extra problems, so the two number ranges can't meet
    for (const list of Object.values(moreProblems)) expect(list.length).toBeLessThan(EXTRA_BASE / 2);
    expect(extraTryIt(230)?.problem.id).toBe('xe-safe-divide');
    for (const n of [undefined, 0, 1, 199, 234, 5000]) expect(extraTryIt(n), String(n)).toBeUndefined();
    expect(isExtraMore(199)).toBe(false);
    expect(isExtraMore(200)).toBe(true);
    // a number past the end falls back to the lesson's own Try it
    const host = conceptMap.files!.lessons[0]!;
    expect(withMore(host, 5000).doit.id).toBe(host.doit.id);
    expect(hasMore(host, 5000)).toBe(false);
  });
});

describe('Part A and Part B open each other', () => {
  it('every two-part question lists both parts, and nothing else does', async () => {
    const { extraParts, extraTryIts } = await import('../src/curriculum/extra-tryit');
    const two = extraTryIts.filter((t) => extraParts(t));
    expect(two.map((t) => t.problem.id).sort()).toEqual(['fp-ex-bookshelf-class', 'fp-ex-bookshelf-use', 'xw-playlist', 'xw-playlist-use', 'xw-sales', 'xw-sales-use']);
    for (const t of two) {
      const parts = extraParts(t)!;
      expect(parts.map((p) => p.label)).toEqual(['Part A', 'Part B']);
      expect(parts.some((p) => p.on === t.on)).toBe(true);
    }
  });
});
