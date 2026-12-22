// The admin's "How it's going" numbers: what comes in is checked, days add up, and the summary is right.
import { describe, expect, it } from 'vitest';
import { addToDay, cleanUsage, forget, summarize, type DayUse } from '../worker/insights';

describe('usage counts', () => {
  it('keeps only well-formed names and drops anything that could be text', () => {
    const { events, errors } = cleanUsage({
      events: [{ name: 'run', lesson: 'dictionaries/create-read' }, { name: 'Run My Code!' }, { name: 'check:fail', lesson: '../../etc' }, { name: 42 }],
      errors: [{ kind: 'Tutor', msg: '  first try   failed (500) ' }, { kind: '', msg: 'x' }],
    });
    expect(events).toEqual([{ name: 'run', lesson: 'dictionaries/create-read' }, { name: 'check:fail' }]);
    expect(errors).toEqual([{ kind: 'tutor', msg: 'first try failed (500)' }]);
    expect(cleanUsage(null)).toEqual({ events: [], errors: [] });
    expect(cleanUsage({ events: Array.from({ length: 500 }, () => ({ name: 'run' })) }).events).toHaveLength(80);
  });

  it('adds a day up: times, and each person once', () => {
    let d = addToDay(undefined, 'a', [{ name: 'run', lesson: 'files/open' }, { name: 'run', lesson: 'files/open' }], []);
    d = addToDay(d, 'b', [{ name: 'run', lesson: 'files/open' }, { name: 'check:fail', lesson: 'files/open' }], [{ kind: 'tutor', msg: 'x' }]);
    expect(d.f.run).toEqual({ n: 3, u: ['a', 'b'] });
    expect(d.l['files/open']).toEqual({ run: 3, 'check:fail': 1 });
    expect(d.e.tutor).toEqual({ n: 1, u: ['b'] });
    expect(forget(d, 'a').f.run).toEqual({ n: 3, u: ['b'] });
  });

  it('summarizes features, steps, lessons, and errors over a range', () => {
    const day1: DayUse = addToDay(
      addToDay(undefined, 'a', [{ name: 'lesson:open', lesson: 'dictionaries/create-read' }, { name: 'check:fail', lesson: 'dictionaries/create-read' }, { name: 'check:pass', lesson: 'dictionaries/create-read' }, { name: 'hint:ai', lesson: 'dictionaries/create-read' }], []),
      'b',
      [{ name: 'lesson:open', lesson: 'dictionaries/create-read' }, { name: 'step:example', lesson: 'dictionaries/create-read' }],
      [{ kind: 'page', msg: 'boom' }],
    );
    const day3: DayUse = addToDay(undefined, 'a', [{ name: 'drill:start' }], []);
    const progress = [
      { concepts: { dictionaries: { 'create-read': { attempts: 2, mastered: true } } }, quiz: { dictionaries: { 'create-read': { best: 5, of: 5 } } } },
      { concepts: { dictionaries: { 'create-read': { attempts: 1, mastered: false } } }, quiz: { dictionaries: { 'create-read': { best: 3, of: 5 } } } },
    ];
    const s = summarize(
      [{ date: '2026-12-01', day: day1 }, { date: '2026-12-02' }, { date: '2026-12-03', day: day3 }],
      progress,
      [{ at: Date.parse('2026-12-01T15:00:00Z'), kind: 'page', msg: 'boom', userId: 'b' }, { at: Date.parse('2026-11-01T15:00:00Z'), kind: 'page', msg: 'old', userId: 'b' }],
      { a: 'Ana', b: 'Ben' },
      2,
    );
    expect(s.students).toBe(2);
    expect(s.daily.map((d) => d.students)).toEqual([2, 0, 1]);
    expect(s.features[0]).toEqual({ name: 'lesson:open', n: 2, students: 2 });
    expect(s.steps.slice(0, 2)).toEqual([{ name: 'lesson:open', students: 2 }, { name: 'step:example', students: 1 }]);
    const l = s.lessons.find((x) => x.key === 'dictionaries/create-read')!;
    expect(l).toMatchObject({ opened: 2, checks: 2, fails: 1, aiHints: 1, started: 2, mastered: 1, quizTaken: 2 });
    expect(l.quizAvg).toBeCloseTo(0.8);
    expect(s.errors).toEqual([{ kind: 'page', n: 1, students: 1 }]);
    expect(s.errlog).toEqual([{ at: Date.parse('2026-12-01T15:00:00Z'), kind: 'page', msg: 'boom', who: 'Ben' }]); // the November one is out of range
  });
});

describe('deleted accounts', () => {
  it('keep their counts but are not counted as students', () => {
    const d = addToDay(addToDay(undefined, 'a', [{ name: 'run' }], []), 'gone', [{ name: 'run' }], []);
    const s = summarize([{ date: '2026-12-02', day: d }], [], [], { a: 'Ana' }, 1);
    expect(s.students).toBe(1);
    expect(s.features).toEqual([{ name: 'run', n: 2, students: 1 }]);
  });
});

describe('error messages', () => {
  it('never carry a Python traceback (it can hold a student’s code)', async () => {
    const { safeMsg } = await import('../src/loop/track');
    expect(safeMsg('PythonError: Traceback (most recent call last):\n  File "<exec>", line 3\n    secret = "my answer"\nNameError: name x is not defined')).toBe('python: NameError');
    expect(safeMsg('Cannot read properties of undefined @ index.js:10\nmore')).toBe('Cannot read properties of undefined @ index.js:10');
  });
});

describe('coming back', () => {
  it('counts who was back the next day, and within a week', async () => {
    const { comeBack } = await import('../worker/insights');
    const d = (...u: string[]) => new Set(u);
    // a is there every day; b comes once and returns on day 5; c never returns
    const days = [d('a', 'b', 'c'), d('a'), d('a'), d('a'), d('a', 'b'), d('a'), d('a'), d('a')];
    const r = comeBack(days);
    expect(r.nextDay).toEqual([7, 10]);
    expect(r.week).toEqual([2, 3]); // only day 0 has a full week after it
  });
});
