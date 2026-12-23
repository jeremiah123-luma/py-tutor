import { describe, expect, it } from 'vitest';
import { concepts, conceptOrder } from '../src/curriculum';
import { PARTS } from '../src/loop/bites';
import { mergeProgress } from '../src/loop/mergeProgress';
import { openChest } from '../src/loop/points';
import { emptyProgress } from '../src/loop/progress';
import { aimNow, aimsFrom, backMoment, chestFor, markShown, meetAim, momentKey, nextMoment, sayDay, SNOW, snowPieces, version, winter, withAim } from '../src/moments/rules';
import type { Concept, Progress } from '../src/types';

const course = conceptOrder.map((id) => concepts[id]!) as Concept[];
const DAY = '2026-06-10';
/** Every lesson of the first n units done. */
const units = (n: number, extra = 0): Progress => {
  const parts: Record<string, number> = {};
  course.slice(0, n).forEach((c) => c.lessons.forEach((l) => (parts[`${c.id}/${l.subskill}`] = PARTS)));
  course[n]?.lessons.slice(0, extra).forEach((l) => (parts[`${course[n]!.id}/${l.subskill}`] = PARTS));
  return { ...emptyProgress(), parts };
};
const opened = (p: Progress, n: number) => course.slice(0, n).reduce((q, c) => openChest(q, c.id, 20, DAY), p);
/** Everything due, in the order it is shown, as if they finished a part each time. */
const queue = (p: Progress, streak: number, day = DAY) => {
  const out: string[] = [];
  for (let m = nextMoment(p, course, { streak, doneToday: true, day }); m && out.length < 20; m = nextMoment(p, course, { streak, doneToday: true, day })) {
    out.push(momentKey(m, day));
    if (m.kind === 'chest') p = openChest(p, m.unit, 20, DAY);
    p = markShown(p, momentKey(m, day));
  }
  return out;
};

describe('your version', () => {
  it('starts at 0.0, and only whole units bring a whole number', () => {
    expect(version(units(0), course).label).toBe('0.0');
    expect(version(units(1), course)).toMatchObject({ major: 0, label: '0.4', left: 7, of: 13 });
    expect(version(units(2), course)).toMatchObject({ major: 1, label: '1.0' });
    expect(version(units(3, 5), course).label).toBe('1.9');
    expect(version(units(11), course)).toMatchObject({ major: 5, label: '5.0', left: 0 });
  });
});

describe('the chest', () => {
  it('goes by the quick checks alone', () => {
    const c = course[0]!, p = units(1);
    const perfect = (n: number): Progress => ({ ...p, quiz: { [c.id]: Object.fromEntries(c.lessons.slice(0, n).map((l) => [l.subskill, { best: 6, last: 6, of: 6 }])) } as never });
    expect([0, 2, 4, 6].map((n) => chestFor(perfect(n), course, c.id).level)).toEqual([0, 1, 2, 3]);
  });
});

describe('one moment at a time', () => {
  it('has nothing to show for an ordinary part', () => {
    expect(nextMoment(markShown(withAim(units(0, 2), 30), 'pic-4'), course, { streak: 4, doneToday: true, day: DAY })).toBeNull();
  });
  it('lights the first day, then a goal and a picture on the days after', () => {
    expect(queue(units(0, 1), 1)).toEqual([`lit-${DAY}`]);
    expect(queue(units(0, 1), 2)).toEqual(['aim-0', 'pic-2']);
  });
  it('gives the chest before the new version', () => expect(queue(opened(units(2), 1), 0)).toEqual([`chest-${conceptOrder[1]}`, 'version-1']));
  it('keeps the streak ones for days that count', () => expect(nextMoment(units(0, 1), course, { streak: 9, doneToday: false, day: DAY })).toBeNull());
});

describe('the streak goal', () => {
  it('offers the next four', () => {
    expect(aimsFrom(2)).toEqual([3, 7, 14, 30]);
    expect(aimsFrom(7)).toEqual([14, 30, 50, 100]);
    expect(aimsFrom(250)).toEqual([300]);
  });
  it('pays one freeze, and then asks for the next goal once', () => {
    let p = withAim(units(0, 1), 7);
    const m = nextMoment(p, course, { streak: 7, doneToday: true, day: DAY })!;
    expect(m.kind).toBe('aim-met');
    p = markShown(meetAim(meetAim(p, DAY), DAY), momentKey(m, DAY));
    expect(Object.keys(p.freezes!)).toHaveLength(1);
    expect(aimNow(p)).toBeUndefined();
    expect(queue(p, 7)).toEqual([`aim-${p.aim!.at}`, 'pic-7']);
  });
  it('the newest goal wins across two devices', () => {
    const a = withAim(emptyProgress(), 7), b = { ...withAim(emptyProgress(), 30), aim: { n: 30, at: a.aim!.at + 5 } };
    expect(mergeProgress(a, b).aim!.n).toBe(30);
    expect(mergeProgress(b, a).aim!.n).toBe(30);
  });
});

describe('Snow days', () => {
  it('runs from December 15 to January 15, over the new year', () => {
    expect(winter('2026-12-14')).toBeNull();
    expect(winter('2026-12-15')?.id).toBe('snow-2026');
    expect(winter('2027-01-15')?.id).toBe('snow-2026');
    expect(winter('2027-01-16')).toBeNull();
  });
  it('adds a piece for each part done while it snows, and stops when he is whole', () => {
    const p = { ...emptyProgress(), tally: { '2026-12-10': { pts: 10, parts: 5 }, '2026-12-20': { pts: 10, parts: 2 }, '2027-01-02': { pts: 10, parts: 1 } } };
    expect(snowPieces(p, '2027-01-03')).toBe(3);
    expect(snowPieces({ ...p, tally: { ...p.tally, '2027-01-03': { pts: 1, parts: 40 } } }, '2027-01-03')).toBe(SNOW.length);
  });
});

describe('missing days', () => {
  const today = new Date(2026, 5, 10, 9), days = (...d: number[]) => ({ days: Object.fromEntries(d.map((n) => [`2026-06-${String(n).padStart(2, '0')}`, true as const])) });
  const due = (p: Progress, spent?: string) => nextMoment(p, course, { streak: 5, doneToday: true, spent, day: DAY })?.kind;
  it('says a freeze was used, once, and only while it is news', () => {
    expect(due(units(0, 1), '2026-06-09')).toBe('saved');
    expect(due(markShown(units(0, 1), 'saved-2026-06-09'), '2026-06-09')).not.toBe('saved');
    expect(due(units(0, 1), '2026-06-03')).not.toBe('saved');
    expect(due(units(0, 1))).not.toBe('saved');
    // the next freeze is its own news
    expect(due(markShown(units(0, 1), 'saved-2026-06-07'), '2026-06-09')).toBe('saved');
  });
  it('names the day', () => expect([sayDay('2026-06-09', DAY), sayDay('2026-06-08', DAY)]).toEqual(['yesterday', 'Monday']));
  it('Pip sleeps after three missed days, not two, and not for someone new', () => {
    expect(backMoment({ ...units(0, 1), ...days(1, 7) }, today)).toBeNull();
    expect(backMoment({ ...units(0, 1), ...days(1, 6) }, today)).toEqual({ kind: 'back', missed: 3, last: '2026-06-06' });
    expect(backMoment({ ...units(0, 1), ...days(10) }, today)).toBeNull();
    expect(backMoment(emptyProgress(), today)).toBeNull();
    expect(backMoment(markShown({ ...units(0, 1), ...days(1, 6) }, 'back-2026-06-06'), today)).toBeNull();
  });
});

it('the course ends once, after its last chest and version', () => {
  const all = queue(units(11), 0);
  expect(all.slice(-2)).toEqual(['version-5', 'grad']);
  expect(all.filter((k) => k === 'grad')).toHaveLength(1);
  expect(queue(units(10, 1), 0)).not.toContain('grad');
});
