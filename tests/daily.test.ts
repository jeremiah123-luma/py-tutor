import { describe, expect, it } from 'vitest';
import { dayKey, streak, week, type Days } from '../src/loop/daily';
import { cleanProgress, mergeProgress, sameProgress } from '../src/loop/mergeProgress';

const today = new Date(2026, 11, 22, 23, 50);
const ago = (...n: number[]): Days => Object.fromEntries(n.map((k) => [dayKey(new Date(2026, 11, 22 - k, 12)), true as const]));

describe('streak', () => {
  it('is zero with nothing done', () => expect(streak(undefined, today)).toMatchObject({ count: 0, doneToday: false }));
  it('counts days in a row, and today not done yet does not break it', () => {
    expect(streak(ago(0, 1, 2), today).count).toBe(3);
    expect(streak(ago(1, 2), today)).toMatchObject({ count: 2, doneToday: false });
  });
  it('forgives one missed day, without counting it', () => {
    expect(streak(ago(0, 2, 3), today)).toMatchObject({ count: 3, frozen: [dayKey(new Date(2026, 11, 21))] });
    expect(streak(ago(2, 3), today).count).toBe(2); // yesterday missed, today still open
  });
  it('does not forgive two days running', () => {
    expect(streak(ago(0, 3, 4), today).count).toBe(1);
    expect(streak(ago(3, 4), today).count).toBe(0);
  });
  it('forgives only one day in any seven', () => {
    expect(streak(ago(0, 2, 4, 5), today).count).toBe(2);
    expect(streak(ago(0, 2, 3, 4, 5, 6, 7, 9, 10), today).count).toBe(9);
  });
  it('shows the last seven days, oldest first', () => {
    expect(week(ago(0, 2), today).map((d) => d.state)).toEqual(['open', 'open', 'open', 'open', 'done', 'frozen', 'done']);
  });
});

describe('finished days are saved', () => {
  const p = (days: unknown) => cleanProgress({ concepts: {}, days, updatedAt: 1 });
  it('keeps real days only', () => expect(p({ '2026-12-22': true, nope: true, '2026-12-21': 'yes' }).days).toEqual({ '2026-12-22': true }));
  it('joins two devices', () => {
    const a = p({ '2026-12-21': true }), b = p({ '2026-12-22': true });
    expect(Object.keys(mergeProgress(a, b).days!).sort()).toEqual(['2026-12-21', '2026-12-22']);
    expect(sameProgress(a, b)).toBe(false);
  });
});

it('tells a day a freeze paid for from one that was forgiven', () => {
  // the 18th is this week's free one; the 20th costs the freeze earned on the 15th
  const days = Object.fromEntries(['15', '16', '17', '19', '21', '22'].map((d) => [`2026-12-${d}`, true as const]));
  expect(streak(days, new Date(2026, 11, 22, 9), ['2026-12-15'])).toMatchObject({ count: 6, frozen: ['2026-12-18', '2026-12-20'], spent: ['2026-12-20'], bank: 0 });
  expect(streak(days, new Date(2026, 11, 22, 9)).spent).toEqual([]);
});
