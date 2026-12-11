// Starring Try it problems to redo later: kept with the account, merged across devices so the newest star or
// unstar wins, and junk from the browser is dropped.
import { describe, expect, it } from 'vitest';
import { cleanProgress, mergeProgress, sameProgress } from '../src/loop/mergeProgress';
import { emptyProgress, starKey, starredKeys, withStar } from '../src/loop/progress';

const key = starKey('files', 'read-lines', 0);

describe('stars', () => {
  it('a star is listed, newest first, and an unstar takes it off the list', () => {
    let p = withStar(emptyProgress(), key, true);
    p = { ...p, stars: { ...p.stars, [starKey('classes', 'init', 2)]: { on: true, at: (p.stars![key]!.at) + 5 } } };
    expect(starredKeys(p).map((s) => s.key)).toEqual(['classes/init/2', key]);
    expect(starredKeys(p)[0]).toMatchObject({ concept: 'classes', subskill: 'init', more: 2 });
    p = withStar(p, key, false);
    expect(starredKeys(p).map((s) => s.key)).toEqual(['classes/init/2']);
  });

  it('across devices the newest change wins, so an old star cannot come back after an unstar', () => {
    const phone = { ...emptyProgress(), stars: { [key]: { on: true, at: 1000 } } };
    const laptop = { ...emptyProgress(), stars: { [key]: { on: false, at: 2000 } } };
    expect(mergeProgress(phone, laptop).stars![key]).toEqual({ on: false, at: 2000 });
    expect(mergeProgress(laptop, phone).stars![key]).toEqual({ on: false, at: 2000 });
    const restar = { ...emptyProgress(), stars: { [key]: { on: true, at: 3000 } } };
    expect(mergeProgress(laptop, restar).stars![key]!.on).toBe(true);
  });

  it('a change in stars alone counts as a change (so it gets saved)', () => {
    const a = emptyProgress();
    expect(sameProgress(a, withStar(a, key, true))).toBe(false);
  });

  it('keeps good stars through cleaning and drops bad ones', () => {
    const clean = cleanProgress({
      concepts: {},
      updatedAt: 1,
      stars: {
        [key]: { on: true, at: 5 },
        'not-a-topic/x/0': { on: true, at: 5 },
        'files/read-lines/abc': { on: true, at: 5 },
        'files/x/1': { on: 'yes', at: 5 },
        '__proto__/x/0': { on: true, at: 5 },
      },
    });
    expect(Object.keys(clean.stars ?? {})).toEqual([key]);
  });
});
