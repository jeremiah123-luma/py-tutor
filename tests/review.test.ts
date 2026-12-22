// What carries between devices: missed and starred questions, and Extra practice ticks and scores.
import { describe, expect, it } from 'vitest';
import { cleanProgress, mergeProgress, sameProgress } from '../src/loop/mergeProgress';
import { emptyProgress, reviewIds, withAnswer, withExtraBest, withExtraPassed, withQuestionStar } from '../src/loop/progress';

describe('review and extra practice progress', () => {
  it('keeps a wrong answer until a later one is right', () => {
    let p = withAnswer(emptyProgress(), 'q-1', false);
    p = withAnswer(p, 'q-2', false);
    p = withAnswer(p, 'q-2', false);
    expect(reviewIds(p)).toEqual(['q-2', 'q-1']);
    p = withAnswer(p, 'q-2', true);
    expect(reviewIds(p)).toEqual(['q-1']);
  });

  it('never lists a question that was right the first time', () => {
    const p = emptyProgress();
    expect(withAnswer(p, 'q-1', true)).toBe(p);
  });

  it('lists starred questions too, once each', () => {
    let p = withAnswer(emptyProgress(), 'q-1', false);
    p = withQuestionStar(withQuestionStar(p, 'q-1', true), 'q-3', true);
    expect(reviewIds(p)).toEqual(['q-1', 'q-3']);
  });

  it('survives the server’s cleaning and merges both devices', () => {
    const a = withExtraBest(withExtraPassed(withAnswer(emptyProgress(), 'q-1', false), 201), 'averages', 3, 10);
    const b = withExtraBest(withExtraPassed(withQuestionStar(emptyProgress(), 'q-2', true), 202), 'averages', 7, 10);
    const m = cleanProgress(JSON.parse(JSON.stringify(mergeProgress(a, b))));
    expect(m.extraPassed).toEqual({ 201: true, 202: true });
    expect(m.extraBest).toEqual({ averages: { right: 7, total: 10 } });
    expect(reviewIds(m).sort()).toEqual(['q-1', 'q-2']);
    expect(sameProgress(m, mergeProgress(a, b))).toBe(true);
    expect(sameProgress(m, a)).toBe(false);
  });

  it('drops junk', () => {
    const p = cleanProgress({ extraPassed: { __proto__: true, x: 'yes' }, extraBest: { a: { right: 9, total: 2 } }, misses: { q: { n: 0 } }, qstars: { q: { on: 'y' } } });
    expect([p.extraPassed, p.extraBest, p.misses, p.qstars]).toEqual([undefined, undefined, undefined, undefined]);
  });
});
