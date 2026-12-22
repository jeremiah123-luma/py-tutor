import { describe, expect, it } from 'vitest';
import { conceptOrder, concepts } from '../src/curriculum';
import { partsDone } from '../src/loop/bites';
import { withGuest, type Guest } from '../src/loop/guest';
import { emptyProgress } from '../src/loop/progress';

const concept = concepts[conceptOrder[0]]!;
const g: Guest = { name: 'Jo', concept: concept.id, subskill: concept.lessons[0].subskill, done: true, day: '2026-12-22' };

describe('a lesson tried before signing up', () => {
  it('puts the finished part, the day and the place into a new account', () => {
    const p = withGuest(emptyProgress(), g);
    expect(partsDone(p, g.concept, g.subskill)).toBe(1);
    expect(Object.keys(p.days ?? {})).toEqual(['2026-12-22']);
    expect(p.last).toMatchObject({ concept: g.concept, subskill: g.subskill });
  });
  it('without finishing, only the starting place comes along', () => {
    const p = withGuest(emptyProgress(), { ...g, done: false });
    expect(partsDone(p, g.concept, g.subskill)).toBe(0);
    expect(p.days ?? {}).toEqual({});
    expect(p.last?.subskill).toBe(g.subskill);
  });
  it('an account with progress keeps its own place', () => {
    const other = concepts[conceptOrder[3]]!;
    const mine = withGuest(emptyProgress(), { ...g, concept: other.id, subskill: other.lessons[0].subskill });
    const p = withGuest(mine, g);
    expect(p.last?.concept).toBe(other.id);
    expect(partsDone(p, g.concept, g.subskill)).toBe(1);
  });
});
