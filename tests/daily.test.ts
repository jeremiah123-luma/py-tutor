import { describe, expect, it } from 'vitest';
import { dayKey, pickLesson, pickQuestions, streak, week, type Days } from '../src/loop/daily';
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

describe('today’s questions', () => {
  it('takes missed or starred first, then covered ones', () => {
    expect(pickQuestions(['a'], ['a', 'b'], ['z'], () => 0)).toEqual({ ids: ['a', 'b'], fromFresh: false });
  });
  it('asks about the new lesson when there is nothing behind them', () => {
    expect(pickQuestions([], [], ['x', 'y', 'z'])).toEqual({ ids: ['x', 'y'], fromFresh: true });
  });
});

describe('today’s new idea', () => {
  const course = ['a/1', 'a/2', 'b/1'];
  it('moves on from one already met, wraps round, and settles on the next one when all are met', () => {
    expect(pickLesson(course, 'a/1', () => false)).toBe('a/1');
    expect(pickLesson(course, 'a/1', (k) => k === 'a/1')).toBe('a/2');
    expect(pickLesson(course, 'b/1', (k) => k === 'b/1')).toBe('a/1');
    expect(pickLesson(course, 'a/2', () => true)).toBe('a/2');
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
