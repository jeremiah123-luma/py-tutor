// Every opening guess is run in real Python: what it prints has to be the right choice, and never a wrong one.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { concepts, conceptOrder } from '../src/curriculum';
import { guessFor, guessKeys, STOPS } from '../src/curriculum/guesses';
import { sceneFor } from '../src/curriculum/scenes';
import type { PyRunner } from '../src/runtime/runner';
import { nodeRunner } from './helpers';

const lessons = conceptOrder.flatMap((id) => concepts[id]!.lessons.map((l) => ({ key: `${id}/${l.subskill}`, id, l })));
/** "3, 2, 1", "A, then B", "hi, twice" and "6 stars" all say what the output is without line breaks. */
const says = (choice: string, out: string): boolean => {
  const lines = out.trimEnd().split('\n');
  if (out.trimEnd() === choice || (lines.length > 1 && (lines.join(', ') === choice || lines.join(', then ') === choice))) return true;
  if (choice === `${lines[0]}, twice`) return lines.length === 2 && lines[0] === lines[1];
  if (choice === `${lines[0]}, once`) return lines.length === 1;
  if (/^\d+ stars$/.test(choice)) return lines.every((l) => l === '*') && lines.length === parseInt(choice);
  if (choice === 'one, then two on a new line') return out.trimEnd() === 'one\ntwo';
  if (choice === 'nothing') return out === '';
  return false;
};

describe('take a guess', () => {
  let py: PyRunner;
  beforeAll(() => void (py = nodeRunner()));
  afterAll(() => py.dispose?.());

  it('has one for every lesson and none left over', () => expect([...guessKeys].sort()).toEqual(lessons.map((x) => x.key).sort()));

  it('is short enough for one phone screen, and is not the lesson’s own example', () => {
    for (const { key, id, l } of lessons) {
      const q = guessFor(id, l.subskill)!;
      expect(q.code.split('\n').length, key).toBeLessThanOrEqual(12);
      expect(Math.max(...q.code.split('\n').map((x) => x.length)), key).toBeLessThanOrEqual(44);
      expect(new Set([q.right, ...q.others]).size, key).toBe(3);
      expect(q.why.length, key).toBeLessThan(90);
      expect(l.example.includes(q.code), key).toBe(false);
      expect(sceneFor(id, l.subskill)?.map((s) => s.code).join('\n'), key).not.toContain(q.code);
    }
  });

  it('has the right answer, and no wrong one that is also right', async () => {
    const bad: string[] = [];
    for (const { key, id, l } of lessons) {
      const q = guessFor(id, l.subskill)!;
      const r = await py.run(q.code, [], q.files ?? {}, false);
      const fits = (c: string) => (c === STOPS ? !!r.error : !r.error && says(c, r.stdout));
      if (r.timedOut || !fits(q.right)) bad.push(`${key}: "${q.right}" but got ${JSON.stringify(r.stdout)} ${r.error?.message ?? ''}`);
      for (const w of q.others) if (fits(w)) bad.push(`${key}: wrong choice "${w}" is right`);
    }
    expect(bad).toEqual([]);
  }, 120_000);
});
