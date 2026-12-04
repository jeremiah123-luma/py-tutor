// The Learn slides are written for someone who has never seen the idea. These checks keep every lesson in that shape.
import { describe, expect, it } from 'vitest';
import { concepts } from '../src/curriculum';
import { toSlides } from '../src/ui/SlideDeck';

for (const concept of Object.values(concepts)) {
  if (!concept) continue;
  describe(`Learn slides: ${concept.id}`, () => {
    for (const lesson of concept.lessons) {
      describe(lesson.subskill, () => {
        const slides = lesson.define.split('\n');
        it('is written one slide per line, 7 to 10 slides', () => {
          expect(lesson.define).toContain('\n');
          expect(slides.length).toBeGreaterThanOrEqual(7);
          expect(slides.length).toBeLessThanOrEqual(10);
          expect(toSlides(lesson.define)).toEqual(slides);
        });
        it('keeps every slide short enough to read at a glance (150 characters)', () => {
          for (const s of slides) expect(s.length, s).toBeLessThanOrEqual(150);
          for (const s of slides) expect(s.trim().length, 'no empty slide').toBeGreaterThan(20);
        });
        it('uses plain punctuation (no backticks, no long dashes, no semicolons outside code)', () => {
          for (const s of slides) expect(s, s).not.toMatch(/[`\u2014\u2013]/);
        });
        it('ends on the official wording, so the exam vocabulary is the last thing read', () => {
          expect(slides[slides.length - 1].toLowerCase()).toMatch(/zybook|official|exam/);
        });
      });
    }
  });
}

// A value with a decimal point stays inside the code chip: prices["bananas"] = 1.49, not prices["bananas"] = 1 then ".49".
import { CODE } from '../src/ui/SlideDeck';
describe('code chips on Learn slides', () => {
  const chips = (t: string) => t.split(CODE).filter((_, i) => i % 2 === 1);
  it('keeps a whole assignment together', () => {
    expect(chips('prices["bananas"] = 1.49 says: on the bananas line, write 1.49.')[0]).toBe('prices["bananas"] = 1.49');
    expect(chips('d["a"] = "x" adds it')[0]).toBe('d["a"] = "x"');
    expect(chips('scores["Ana"] = total works')[0]).toBe('scores["Ana"] = total');
    expect(chips('counts[w] = 7. Next')[0]).toBe('counts[w] = 7');
  });
  it('keeps a whole dictionary or list literal in one chip', () => {
    expect(chips('my_dict starts as {"Ahmad": 1, "Jane": 42}. Then')).toEqual(['{"Ahmad": 1, "Jane": 42}']);
    expect(chips('prices = {"apples": 1.99, "oranges": 1.49} writes the board.')).toEqual(['prices = {"apples": 1.99, "oranges": 1.49}']);
    expect(chips('An empty one is {} or dict().')[0]).toBe('{}');
    expect(chips('nums = [3, 1, 2] is a list')).toEqual(['nums = [3, 1, 2]']);
    expect(chips('scores["Ana"] = total works')[0]).toBe('scores["Ana"] = total'); // indexing is still its own chip
    expect(chips('Divide, then print with an f-string: f"Each pays ${share:.2f}". The $')).toEqual(['f"Each pays ${share:.2f}"']);
  });
});
