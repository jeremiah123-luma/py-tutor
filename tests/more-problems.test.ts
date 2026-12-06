// "Try more?" problems must be right, like every Try it: the reference passes, every wrong answer fails.
// Run one topic with:  npx vitest run tests/more-problems.test.ts -t "<topic id>"
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { nodeRunner } from './helpers';
import { concepts } from '../src/curriculum';
import { moreFor, moreProblems, withMore } from '../src/curriculum/more';
import { examProblems } from '../src/curriculum/exam-problems';
import type { PyRunner } from '../src/runtime/runner';

let py: PyRunner;
beforeAll(async () => {
  py = nodeRunner();
  await py.whenReady();
}, 60_000);
afterAll(() => py.dispose());

const lessons = Object.values(concepts).flatMap((c) => c!.lessons.map((l) => ({ c: c!, l })));

describe('try more: the set', () => {
  it('every key is a lesson’s Try it id, and every problem id is new', () => {
    const doits = new Set(lessons.map(({ l }) => l.doit.id));
    for (const k of Object.keys(moreProblems)) expect(doits.has(k), k).toBe(true);
    const ids = Object.values(moreProblems).flat().map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    const taken = new Set([...doits, ...lessons.map(({ l }) => l.talkthrough.id), ...examProblems.map((p) => p.id)]);
    for (const id of ids) expect(taken.has(id), id).toBe(false);
  });
  // A lesson with no extras yet simply has no Try more button; a lesson that has them has at least 2.
  it('a lesson with extra problems has at least 2', () => {
    for (const { c, l } of lessons) if (moreFor(l).length) expect(moreFor(l).length, `${c.id}/${l.subskill}`).toBeGreaterThanOrEqual(2);
  });
  it('withMore swaps only the Try it', () => {
    const { l } = lessons.find(({ l }) => moreFor(l).length)!;
    expect(withMore(l, 0)).toBe(l);
    expect(withMore(l, 99)).toBe(l);
    const m = withMore(l, 1);
    expect(m.doit).toBe(moreFor(l)[0]);
    expect(m.example).toBe(l.example);
  });
});

for (const { c, l } of lessons) {
  moreFor(l).forEach((p, n) => {
    describe(`${c.id} ${l.subskill} more ${n + 1} (${p.id})`, () => {
      it('reference passes every test, using only what the course taught', async () => {
        const g = await py.grade(p.reference, p.tests, c.id === 'exceptions' ? ['try'] : []);
        expect(g.results.filter((r) => !r.passed), JSON.stringify(g)).toEqual([]);
        expect(g.bannedUsed).toEqual([]);
      });
      p.wrong.forEach((w, i) => {
        it(`wrong #${i + 1} fails`, async () => {
          expect((await py.grade(w, p.tests, c.id === 'exceptions' ? ['try'] : [])).passed).toBe(false);
        });
      });
      it('the starter alone does not pass', async () => {
        expect((await py.grade(p.starter, p.tests)).passed).toBe(false);
      });
      it('is complete and plainly written', () => {
        expect(p.subskill).toBe(l.subskill);
        expect(p.tests.length).toBeGreaterThanOrEqual(3);
        expect(p.tests.some((t) => t.hidden)).toBe(true);
        expect(p.tests.some((t) => !t.hidden)).toBe(true);
        for (const t of p.tests) expect(t.why, `${t.name} needs a why`).toBeTruthy();
        expect(p.wrong.length).toBeGreaterThanOrEqual(2);
        expect(p.hints.length).toBeGreaterThanOrEqual(2);
        expect(p.prompt.length).toBeLessThanOrEqual(l.doit.prompt.length + 260);
        expect(p.prompt).not.toBe(l.doit.prompt);
        const text = [p.prompt, ...p.hints, ...p.tests.map((t) => `${t.name} ${t.why}`)].join(' ');
        expect(text).not.toMatch(/[—–]/);
      });
    });
  });
}
