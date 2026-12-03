// Every drill answer must be right before Jeremy sees it.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import { drill } from '../src/curriculum/drill';
import type { PyRunner } from '../src/runtime/runner';

let py: PyRunner;
beforeAll(async () => {
  py = nodeRunner();
  await py.whenReady();
}, 60_000);
afterAll(() => py.dispose());

const trim = (s: string) => s.replace(/\n+$/, '');

describe('exam drill', () => {
  it('has unique ids and about 10 questions per concept', () => {
    expect(new Set(drill.map((q) => q.id)).size).toBe(drill.length);
    for (const c of ['dictionaries', 'files', 'classes'] as const) {
      expect(drill.filter((q) => q.concept === c).length).toBeGreaterThanOrEqual(20);
    }
  });

  it('gives every question a level, and every topic all three levels', () => {
    for (const q of drill) expect([1, 2, 3], q.id).toContain(q.level);
    for (const c of new Set(drill.map((q) => q.concept))) {
      const levels = new Set(drill.filter((q) => q.concept === c).map((q) => q.level));
      expect(levels.size, c).toBe(3);
    }
  });

  it('has at least 4 questions for each earlier topic, and about 6 for Module 1', () => {
    const earlier = ['basics', 'strings-lists', 'branching', 'for-loops', 'functions', 'str-methods', 'while-loops', 'exceptions'] as const;
    for (const c of earlier) {
      expect(drill.filter((q) => q.concept === c && !q.id.startsWith('m1-')).length, c).toBeGreaterThanOrEqual(4);
    }
    const m1 = drill.filter((q) => q.id.startsWith('m1-'));
    expect(m1.length).toBeGreaterThanOrEqual(6);
    for (const q of m1) {
      expect(q.concept, q.id).toBe('basics');
      expect(q.kind, q.id).toBe('choice');
    }
  });

  for (const q of drill) {
    if (q.kind === 'predict') {
      it(`${q.id}: answer matches the real output`, async () => {
        expect(typeof q.answer).toBe('string');
        expect(q.code).toBeTruthy();
        const r = await py.run(q.code!, [], q.files);
        expect(r.error, JSON.stringify(r.error)).toBeUndefined();
        expect(trim(r.stdout)).toBe(trim(q.answer as string));
      });
    } else {
      it(`${q.id}: answer is a valid choice`, () => {
        expect(Number.isInteger(q.answer)).toBe(true);
        expect(q.choices?.length ?? 0).toBeGreaterThanOrEqual(2);
        expect(q.answer as number).toBeGreaterThanOrEqual(0);
        expect(q.answer as number).toBeLessThan(q.choices!.length);
      });
    }
  }
});

import { buildDrill, checkShort } from '../src/loop/drill';
import { concepts as allConcepts } from '../src/curriculum';
import { drill as bank } from '../src/curriculum/drill';
import { examProblems } from '../src/curriculum/exam-problems';
describe('drill builder', () => {
  it('builds 16 short + 2 coding, every concept represented', () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const d = buildDrill(bank, [allConcepts.dictionaries!, allConcepts.files!, allConcepts.classes!], rand);
    expect(d.short.length).toBe(16);
    expect(new Set(d.short.map((q) => q.id)).size).toBe(16);
    expect(d.coding.length).toBe(2);
    for (const c of ['dictionaries', 'files', 'classes']) expect(d.short.filter((q) => q.concept === c).length).toBe(4);
  });
  it('runs warm-up first and exam-hard last', () => {
    for (let s = 1; s < 30; s++) {
      let seed = s;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const d = buildDrill(bank, [allConcepts.dictionaries!, allConcepts.files!, allConcepts.classes!], rand);
      const levels = d.short.map((q) => q.level ?? 2);
      expect(levels).toEqual([...levels].sort());
      expect(levels[0]).toBe(1);
      // every exam climbs the same way: at least 3 warm-ups and 3 exam-hard questions
      expect(levels.filter((l) => l === 1).length).toBeGreaterThanOrEqual(3);
      expect(levels.filter((l) => l === 3).length).toBeGreaterThanOrEqual(3);
    }
  });
  it('checks predict answers ignoring trailing whitespace', () => {
    const q = bank.find((x) => x.kind === 'predict')!;
    expect(checkShort(q, String(q.answer) + '\n  ')).toBe(true);
    expect(checkShort(q, 'nope')).toBe(false);
  });
});

describe('checkShort is forgiving about typing', () => {
  it('accepts double quotes for a printed dict, trailing spaces, and blank edge lines', async () => {
    const { checkShort } = await import('../src/loop/drill');
    const q = { id: 'x', concept: 'dictionaries', kind: 'predict', prompt: '', answer: "{'a': 1}\n2", explain: '' } as const;
    expect(checkShort(q as never, '{"a": 1}\n2')).toBe(true);
    expect(checkShort(q as never, "\n{'a': 1}  \n2\n\n")).toBe(true);
    expect(checkShort(q as never, "{'a': 2}\n2")).toBe(false);
  });
});

describe('practice exam mixes in earlier topics', () => {
  const main = [allConcepts.dictionaries!, allConcepts.files!, allConcepts.classes!];
  it('puts 4 earlier-topic questions in, from 4 different topics, and 12 from the big three', () => {
    for (let s = 1; s < 30; s++) {
      let seed = s;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const d = buildDrill(bank, main, rand, [], examProblems);
      expect(d.short.length).toBe(16);
      const earlier = d.short.filter((q) => !['dictionaries', 'files', 'classes'].includes(q.concept));
      expect(earlier.length).toBe(4);
      expect(new Set(earlier.map((q) => q.concept)).size).toBe(4);
    }
  });
  it('falls back to Quick check questions when the bank has no earlier-topic questions', () => {
    const review = ['basics', 'branching', 'functions'].flatMap((c) =>
      [0, 1].map((n) => ({ id: `r-${c}-${n}`, concept: c, kind: 'choice', prompt: 'x', choices: ['a', 'b'], answer: 0, explain: 'x' }) as never),
    );
    let seed = 3;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const focusOnly = bank.filter((q) => ['dictionaries', 'files', 'classes'].includes(q.concept));
    const d = buildDrill(focusOnly, main, rand, review);
    expect(d.short.length).toBe(16);
    expect(d.short.filter((q) => q.id.startsWith('r-')).length).toBe(4);
  });
  it('takes the 2 coding problems from the exam pool, from different topics, never a lesson Try it', () => {
    if (!examProblems.length) return;
    for (let s = 1; s < 30; s++) {
      let seed = s;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const d = buildDrill(bank, main, rand, [], examProblems);
      expect(d.coding.length).toBe(2);
      expect(d.coding.every((c) => c.problem.id.startsWith('exam-'))).toBe(true);
      expect(d.coding[0].concept).not.toBe(d.coding[1].concept);
    }
  });
});
