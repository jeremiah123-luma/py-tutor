// When output is off by a character, Check says exactly what in plain words (not the test's usual reason).
import { describe, expect, it } from 'vitest';
import { whatDiffered } from '../src/ui/QuestionCard';
import { gradeFeedback, nearMiss } from '../src/loop/feedback';

describe('near misses', () => {
  it('names the missing, extra or wrong character', () => {
    expect(nearMiss("Sorry, we don't have that", 'Sorry, we dont have that\n')).toBe("So close: your output is just missing an apostrophe ('). Yours prints `dont`, the test wants `don't`.");
    expect(nearMiss('Total: 5', 'Total:5')).toContain('missing a space. Yours prints `Total:5`, the test wants `Total: 5`');
    expect(nearMiss('Paris', 'paris')).toContain('wrong capital letter');
    expect(nearMiss('a b', 'a  b')).toContain('extra space');
    expect(nearMiss('3.0', '3')).toContain('a couple of characters off');
    expect(nearMiss('Paris', 'Tokyo')).toBeNull();
    expect(nearMiss('same', 'same\n')).toBeNull();
  });
  it('wins over the test’s usual reason', () => {
    const fb = gradeFeedback({
      passed: false,
      bannedUsed: [],
      results: [{ name: 'not on the menu', passed: false, expected: "Sorry, we don't have that", got: 'Sorry, we dont have that\n', why: 'pizza is not a key. Check with in first.' }],
    } as never);
    expect(fb.fix[0]).toContain('missing an apostrophe');
    expect(fb.fix[0]).not.toContain('pizza');
  });
  it('blames the text inside input() before the test’s usual reason', () => {
    const fb = gradeFeedback({ passed: false, bannedUsed: [], results: [{ name: 'Dune', passed: false, expected: 'Dune', got: 'Title: Dune', why: 'Check that __init__ has self.' }] } as never, 't = input("Title: ")\nprint(t)');
    expect(fb.fix[0]).toContain('text inside input(Title: )');
  });
  it('says so when only the spaces are off', () => {
    expect(whatDiffered("['coffee','muffin']", "['coffee', 'muffin']")).toEqual([{ got: "['coffee','muffin']", want: "['coffee', 'muffin']", spaces: true }]);
    expect(whatDiffered('a  b', 'a b')).toEqual([{ got: 'a  b', want: 'a b', spaces: true }]);
    expect(whatDiffered('4 5', '4 6')).toEqual([{ got: '5', want: '6' }]);
    expect(whatDiffered('a b', 'a b')).toEqual([]);
  });
});
