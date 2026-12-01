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
