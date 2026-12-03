// When output is off by a character, Check says exactly what in plain words (not the test's usual reason).
import { describe, expect, it } from 'vitest';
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
});
