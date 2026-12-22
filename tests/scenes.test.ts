import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { concepts, conceptOrder } from '../src/curriculum';
import { sceneFor, sceneKeys } from '../src/curriculum/scenes';

const lessons = conceptOrder.flatMap((id) => concepts[id]!.lessons.map((l) => ({ id, l })));

describe('lesson pictures', () => {
  it('every lesson has one, and none is left over', () => {
    expect(sceneKeys.sort()).toEqual(lessons.map(({ id, l }) => `${id}/${l.subskill}`).sort());
  });
  it('they stay short enough to tap through', () => {
    for (const { id, l } of lessons) {
      const steps = sceneFor(id, l.subskill)!;
      expect(steps.length, l.subskill).toBeGreaterThanOrEqual(3);
      expect(steps.length, l.subskill).toBeLessThanOrEqual(5);
      for (const s of steps) {
        expect(s.say.length, `${l.subskill}: ${s.say}`).toBeLessThanOrEqual(110);
        expect(s.say).not.toMatch(/[—–]/);
        // something is always on the stage
        expect(s.show.length + (s.out ? 1 : 0) + (s.err ? 1 : 0), s.code).toBeGreaterThan(0);
        for (const x of s.show) if ('lit' in x) for (const i of x.lit) expect(i, `${l.subskill}: ${s.code}`).toBeLessThan(x.v?.length ?? 0);
      }
    }
  });
  it('the saved values are what Python really gives', () => {
    let python = true;
    try {
      execFileSync('python3', ['--version']);
    } catch {
      python = false;
    }
    if (python) expect(execFileSync('python3', ['scripts/scenes/build.py', '--check']).toString()).toContain('up to date');
  });
});
