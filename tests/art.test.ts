// Every lesson has its picture, and every picture it names is a real file.
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { concepts } from '../src/curriculum';
import { lessonArt } from '../src/curriculum/art';

const CONCEPTS = Object.values(concepts);

describe('lesson art', () => {
  it('covers every lesson with files that exist', () => {
    const missing: string[] = [];
    for (const c of CONCEPTS)
      for (const l of c.lessons) {
        const a = lessonArt(c.id, l.subskill);
        if (!a || !existsSync(`public${a.glyph}`) || !existsSync(`public${a.object}`)) missing.push(`${c.id}/${l.subskill}`);
      }
    expect(missing).toEqual([]);
  });
  it('gives no two lessons in a topic the same pair', () => {
    for (const c of CONCEPTS) {
      const pairs = c.lessons.map((l) => JSON.stringify(lessonArt(c.id, l.subskill)));
      expect(new Set(pairs).size).toBe(pairs.length);
    }
  });
});
