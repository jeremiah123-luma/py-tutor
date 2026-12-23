// The Learn slides are written for someone who has never seen the idea. These checks keep every lesson in that shape.
import { describe, expect, it } from 'vitest';
import { concepts } from '../src/curriculum';
import { toSlides } from '../src/ui/SlideDeck';
import { codeSpans } from '../src/ui/codeSpans';
import { GLOSSARY, termsBySlide } from '../src/curriculum/glossary';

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
          expect(slides[slides.length - 1].toLowerCase()).toMatch(/official|exam/);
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
    expect(chips('my_dict starts as {"Ahmad": 1, "Jane": 42}. Then')).toEqual(['my_dict', '{"Ahmad": 1, "Jane": 42}']);
    expect(chips('prices = {"apples": 1.99, "oranges": 1.49} writes the board.')).toEqual(['prices = {"apples": 1.99, "oranges": 1.49}']);
    expect(chips('An empty one is {} or dict().')[0]).toBe('{}');
    expect(chips('nums = [3, 1, 2] is a list')).toEqual(['nums = [3, 1, 2]']);
    expect(chips('scores["Ana"] = total works')[0]).toBe('scores["Ana"] = total'); // indexing is still its own chip
    expect(chips('Divide, then print with an f-string: f"Each pays ${share:.2f}". The $')).toEqual(['f"Each pays ${share:.2f}"']);
  });
});

// A whole statement is one chip: the name and operator in front of a call, an if with its colon, a lone operator.
describe('code in lesson text always looks like code', () => {
  const code = (t: string) => codeSpans(t).filter((_, i) => i % 2 === 1);
  it('keeps an assignment whole', () => {
    expect(code('num_calories = dict(Coke=90, Coke_zero=0, Pepsi=94) is another way to make a dictionary.')).toEqual(['num_calories = dict(Coke=90, Coke_zero=0, Pepsi=94)']);
    expect(code('laps += 1 is a shortcut for laps = laps + 1. It means: laps goes up by 1.')).toEqual(['laps += 1', 'laps = laps + 1']);
    expect(code('Back at the call: low, high = min_max([7, 2, 9, 4]). low gets 2.')[0]).toBe('low, high = min_max([7, 2, 9, 4])');
    expect(code('The catch: tally[v] += 1 on a new key fails, so use tally[v] = tally.get(v, 0) + 1.')).toEqual(['tally[v] += 1', 'tally[v] = tally.get(v, 0) + 1']);
    expect(code('A plus sign glues strings. "Hi, " + city + "!" makes a new string.')).toEqual(['"Hi, " + city + "!"']);
  });
  it('keeps the keyword and the colon with their line', () => {
    expect(code('if battery < 20: means: only when it is True, run the lines under me.')).toEqual(['if battery < 20:']);
    expect(code('Writing for soda in num_calories: does the same thing.')).toEqual(['for soda in num_calories:']);
    expect(code('So return False sits after the loop, and return smallest, largest packs a tuple.')).toEqual(['return False', 'return smallest, largest']);
    expect(code('except ValueError as e: gives the error a name. finally: runs no matter what.')).toEqual(['except ValueError as e:', 'finally:']);
    expect(code('Put that check in an if: if "Chad" in my_dict: needs no == True.')).toEqual(['if "Chad" in my_dict:', '==']);
  });
  it('shows an operator being talked about as code', () => {
    expect(code('In Python, + adds, - subtracts, * multiplies, / divides.')).toEqual(['+', '-', '*', '/']);
    expect(code('Read = as gets, not equals.')).toEqual(['=']);
  });
  it('keeps odd pieces of code whole, and words that only look like code as words', () => {
    expect(code("This prints <class 'str'>, and str means string.")).toEqual(["<class 'str'>"]);
    expect(code('There are also -=, *=, /= and %=.')).toEqual(['-=', '*=', '/=', '%=']);
    expect(code('Adding end=" " tells print() to stay on the line.')).toEqual(['end=" "', 'print()']);
    expect(code('Inside a string, \\n means start a new line.')).toEqual(['\\n']);
    expect(code("Called with nothing inside, str() is ''.")).toEqual(['str()', "''"]);
    expect(code('Think of a self-checkout machine.')).toEqual([]);
    expect(code('laps = 4 puts 4 in laps.')).toEqual(['laps = 4']);
  });
  it('leaves plain sentences alone', () => {
    expect(code('A program has to remember things while it works: a score, a name, a total.')).toEqual([]);
    expect(code('Python keeps the same split. "25" in quotes is text, called a string.')).toEqual(['"25"']);
    expect(code('An 8 year old is not under 3, so for them under 13 really means 3 to 12.')).toEqual([]);
    expect(code('A return inside a loop ends the loop too. You stop at the first crack you find.')).toEqual([]);
    expect(code('For example, a view-only kind of list is called a tuple.')).toEqual([]);
  });
});

// A word a slide uses without explaining gets its meaning in a pill under the slide.
describe('term pills on Learn slides', () => {
  const pills = (id: 'dictionaries' | 'basics', n: number) => {
    const c = concepts[id]!;
    return termsBySlide(c.id, c.lessons[n].define.split('\n'), c.lessons.slice(0, n).flatMap((l) => l.define.split('\n')));
  };
  it('explains view on the slide that first uses it', () => {
    const n = concepts.dictionaries!.lessons.findIndex((l) => /They give a view/.test(l.define));
    const at = concepts.dictionaries!.lessons[n].define.split('\n').findIndex((s) => /They give a view/.test(s));
    expect(pills('dictionaries', n)[at].map((t) => t.term)).toEqual(['view']);
  });
  it('stays quiet when the slide already says what the word is', () => {
    expect(pills('basics', 0).flat()).toEqual([]); // "A variable is that label..."
    expect(termsBySlide('dictionaries', ['Python calls each pair an entry.']).flat()).toEqual([]);
  });
  it('shows a word once, and not words from other topics', () => {
    expect(termsBySlide('dictionaries', ['They give a view.', 'Loop over the view.']).map((x) => x.length)).toEqual([1, 0]);
    expect(termsBySlide('files', ['Use the name as the key.']).flat()).toEqual([]);
  });
  it('keeps every meaning short and plain', () => {
    for (const t of GLOSSARY) {
      expect(t.means.length, t.term).toBeLessThanOrEqual(120);
      expect(t.means, t.term).not.toMatch(/[`\u2014\u2013;]/);
    }
  });
});
