import { describe, expect, it } from 'vitest';
import { concepts, conceptOrder } from '../src/curriculum';
import { cleanProgress, mergeProgress } from '../src/loop/mergeProgress';
import { emptyProgress } from '../src/loop/progress';
import { hasHat, HATS, withHat } from '../src/pip/hats';
import { picturesOf, programsOf } from '../src/profile/ProfileScreen';
import { alive, SIT } from '../src/pip/rig';
import type { Concept, Progress } from '../src/types';

const course = conceptOrder.map((id) => concepts[id]!) as Concept[];
const done = (n: number): Progress => ({ ...emptyProgress(), parts: Object.fromEntries(course.slice(0, n).flatMap((c) => c.lessons.map((l) => [`${c.id}/${l.subskill}`, 3]))) });
const got = (p: Progress, streak = 0) => HATS.filter((h) => hasHat(h, p, course, streak)).map((h) => h.id);

describe('outfits', () => {
  it('every unit has exactly one, and only the crown has none', () => {
    expect(HATS.filter((h) => h.unit).map((h) => h.unit).sort()).toEqual([...conceptOrder].sort());
    expect(HATS.filter((h) => !h.unit).map((h) => h.id)).toEqual(['crown']);
  });
  it('a finished unit earns its own', () => {
    expect(got(done(0))).toEqual([]);
    expect(got(done(2))).toHaveLength(2);
    expect(got(done(11))).toHaveLength(11);
  });
  it('the crown is kept after the streak ends', () => {
    expect(got(done(0), 7)).toEqual(['crown']);
    expect(got({ ...done(0), shown: { 'pic-7': true } })).toEqual(['crown']);
    expect(got({ ...done(0), shown: { 'days-30': true } })).toEqual(['crown']);
    expect(got({ ...done(0), shown: { 'pic-6': true } }, 6)).toEqual([]);
  });
  it('taking it off on one device takes it off on the other', () => {
    const a = withHat(emptyProgress(), 'chef'), b = { ...emptyProgress(), wear: { hat: '', at: a.wear!.at + 1 } };
    expect(mergeProgress(a, b).wear!.hat).toBe('');
    expect(mergeProgress(b, a).wear!.hat).toBe('');
    expect(cleanProgress({ ...a, wear: { hat: '<b>', at: 1 } } as Progress)).not.toHaveProperty('wear');
  });
});

describe('programs', () => {
  const prog = (code: string, at: number) => ({ code, key: 'basics/variables', at });
  it('two devices keep the older first and the newer last', () => {
    const a = { ...emptyProgress(), programs: { first: prog('a1', 10), last: prog('a2', 40) } }, b = { ...emptyProgress(), programs: { first: prog('b1', 5), last: prog('b2', 30) } };
    for (const m of [mergeProgress(a, b), mergeProgress(b, a)]) expect([m.programs!.first.code, m.programs!.last.code]).toEqual(['b1', 'a2']);
    expect(mergeProgress(a, emptyProgress()).programs).toEqual(a.programs);
  });
  it('counts the ones that passed: a lesson only from part 2', () => expect(programsOf({ ...emptyProgress(), parts: { 'basics/a': 1, 'basics/b': 2, 'basics/c': 3 }, extraPassed: { '1': true } })).toBe(3));
});

it('streak pictures stay once earned, seven at most', () => {
  expect(picturesOf(emptyProgress(), 0)).toBe(0);
  expect(picturesOf({ ...emptyProgress(), days: { '2026-12-01': true } }, 0)).toBe(1);
  expect(picturesOf({ ...emptyProgress(), shown: { 'pic-5': true } }, 1)).toBe(5);
  expect(picturesOf(emptyProgress(), 40)).toBe(7);
});

it('Pip’s eyes are open or shut, never something in between, and mostly open', () => {
  const lids = Array.from({ length: 3000 }, (_, i) => alive(SIT, i / 200).lid);
  expect(new Set(lids)).toEqual(new Set([0, 1]));
  expect(lids.filter(Boolean).length / lids.length).toBeLessThan(0.06);
});
