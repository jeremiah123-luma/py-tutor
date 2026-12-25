import { describe, expect, it } from 'vitest';
import { conceptOrder } from '../src/curriculum';
import { dayKey, streak } from '../src/loop/daily';
import { cleanProgress, mergeProgress, PROGRAM_MAX, sameProgress } from '../src/loop/mergeProgress';
import { earn, frozenBank, news, openChest, PTS, questFor, QUESTS, quizPoints, tallyOf, weekPoints, weekStart } from '../src/loop/points';
import { emptyProgress } from '../src/loop/progress';
import type { Progress } from '../src/types';

const day = (n: number) => dayKey(new Date(2026, 11, 1 + n, 12));
const on = (id: string) => Array.from({ length: 6 }, (_, i) => day(i)).find((d) => questFor(d).id === id)!;

describe('what a Quick check pays', () => {
  it('pays for what was right the first time, up to the most a set pays', () => {
    expect(quizPoints(undefined, 4, 6)).toBe(4);
    expect(quizPoints(undefined, 0, 6)).toBe(0);
    expect(quizPoints(undefined, 40, 40)).toBe(PTS.set);
  });
  it('pays again only for the retry that gets them all', () => {
    expect(quizPoints({ best: 4, of: 6 }, 5, 6)).toBe(0);
    expect(quizPoints({ best: 4, of: 6 }, 6, 6)).toBe(6);
  });
  it('never pays after a perfect score', () => {
    expect(quizPoints({ best: 6, of: 6 }, 6, 6)).toBe(0);
    expect(quizPoints({ best: 6, of: 6 }, 2, 6)).toBe(0);
  });
});

describe('the daily quest', () => {
  it('goes round every quest and never repeats the day after', () => {
    const run = Array.from({ length: 40 }, (_, i) => questFor(day(i)).id);
    expect(new Set(run).size).toBe(QUESTS.length);
    run.slice(1).forEach((id, i) => expect(id).not.toBe(run[i]));
  });
  it('keeps going round across the clocks changing', () => {
    const run = Array.from({ length: 20 }, (_, i) => questFor(dayKey(new Date(2026, 9, 25 + i, 12))).id);
    run.slice(1).forEach((id, i) => expect(id).not.toBe(run[i]));
  });
  it('pays once, the moment it is done', () => {
    const d = on('parts');
    const one = earn(emptyProgress(), { pts: PTS.part, parts: 1 }, d);
    expect(tallyOf(one, d)).toMatchObject({ pts: 10, parts: 1 });
    const two = earn(one, { pts: PTS.part, parts: 1 }, d);
    expect(tallyOf(two, d)).toMatchObject({ pts: 40, parts: 2, quest: true });
    expect(news(one, two, d).quest?.id).toBe('parts');
    const three = earn(two, { pts: PTS.part, parts: 1 }, d);
    expect(tallyOf(three, d).pts).toBe(50);
    expect(news(two, three, d).quest).toBeUndefined();
  });
  it('counts answers in a row, and a miss starts the run again', () => {
    const d = on('run');
    let p: Progress = emptyProgress();
    for (const a of [true, true, false, true, true, true, true]) p = earn(p, { answer: a }, d);
    expect(tallyOf(p, d)).toMatchObject({ right: 6, run: 4, best: 4 });
    expect(tallyOf(p, d).quest).toBeUndefined();
    expect(tallyOf(earn(p, { answer: true }, d), d)).toMatchObject({ best: 5, quest: true });
  });
});

describe('points in a week', () => {
  it('runs Monday to Sunday', () => {
    expect(weekStart('2026-12-22')).toBe('2026-12-21');
    expect(weekStart('2026-12-27')).toBe('2026-12-21');
    expect(weekStart('2026-12-28')).toBe('2026-12-28');
    const p = earn(earn(emptyProgress(), { pts: 10 }, '2026-12-20'), { pts: 15 }, '2026-12-21');
    expect(weekPoints(p, '2026-12-23')).toBe(15);
  });
});

describe('freezes', () => {
  const days = (...n: number[]) => Object.fromEntries(n.map((k) => [day(k), true as const]));
  const now = new Date(2026, 11, 11, 20);
  it('covers a missed day the weekly pass does not', () => {
    expect(streak(days(3, 4, 5, 8, 9, 10), now).count).toBe(3);
    expect(streak(days(3, 4, 5, 8, 9, 10), now, [day(4)])).toMatchObject({ count: 6, bank: 0, frozen: [day(6), day(7)] });
  });
  it('cannot save a day that was missed before it was earned', () => {
    expect(streak(days(3, 4, 5, 8, 9, 10), now, [day(9)])).toMatchObject({ count: 3, bank: 1 });
  });
  it('keeps three at most, and none are spent while there is no streak', () => {
    expect(streak(days(9, 10), now, [day(0), day(1), day(1), day(2), day(3)])).toMatchObject({ count: 2, bank: 3 });
  });
  it('a chest opens once', () => {
    const p = openChest(emptyProgress(), conceptOrder[0], 40, day(2));
    expect(frozenBank(p)).toEqual([day(2)]);
    expect(tallyOf(p, day(2)).pts).toBe(40);
    expect(openChest(p, conceptOrder[0], 40, day(5))).toBe(p);
  });
});

describe('saving it', () => {
  it('keeps only well-formed numbers, and drops the detail from old days', () => {
    const tally = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [day(i), { pts: 10, parts: 2, quest: true }]));
    const p = cleanProgress({ concepts: {}, updatedAt: 1, tally: { ...tally, nope: { pts: 5 }, '2026-11-30': { pts: -4 } }, goal: { n: 50, at: 1 }, aim: { n: 7, at: 1 }, shown: { 'pic-3': true, 'pic-4': 'yes' }, programs: { first: { code: 'print(1)', key: 'basics/variables', at: 5 }, last: { code: 'x'.repeat(9000), key: 'basics/variables', at: 6 } }, freezes: { 'unit-basics': day(1), 'x-y': day(1), 'week-2026-12-07': 'soon' } });
    expect(p.tally![day(29)]).toEqual({ pts: 10, parts: 2, quest: true });
    expect(p.tally![day(2)]).toEqual({ pts: 10 });
    expect(p.tally!.nope).toBeUndefined();
    expect(p.tally!['2026-11-30']).toEqual({ pts: 0 });
    expect(p.freezes).toEqual({ 'unit-basics': day(1) });
    expect(p).not.toHaveProperty('goal');
    expect(p.aim!.n).toBe(7);
    expect(p.shown).toEqual({ 'pic-3': true });
    expect(p.programs!.first.code).toBe('print(1)');
    expect(p.programs!.last.code).toHaveLength(PROGRAM_MAX);
  });
  it('joins two devices without counting a day twice', () => {
    const base = earn(emptyProgress(), { pts: 10, parts: 1 }, day(1));
    const a = earn(base, { pts: 10, parts: 1 }, day(1));
    const m = mergeProgress(a, base);
    expect(tallyOf(m, day(1)).pts).toBe(tallyOf(a, day(1)).pts);
    expect(sameProgress(m, a)).toBe(true);
    expect(mergeProgress({ ...a, freezes: { 'unit-basics': day(4) } }, { ...a, freezes: { 'unit-basics': day(2) } }).freezes).toEqual({ 'unit-basics': day(2) });
  });
});
