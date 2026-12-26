import { expect, it } from 'vitest';
import { nudgedOn } from '../worker/reminders';

// 11 PM on Dec 25 in New York, which is 4 AM on Dec 26 in London
const n = { sam: '2026-12-25', 'at:sam': String(Date.UTC(2026, 11, 26, 4)) };

it('a nudge shows on the day it is where the friend lives', () => {
  expect(nudgedOn(n, 'sam', '2026-12-26', 0)).toBe(true); // London
  expect(nudgedOn(n, 'sam', '2026-12-25', 300)).toBe(true); // New York
  expect(nudgedOn(n, 'sam', '2026-12-26', 300)).toBe(false); // New York, the day after
  expect(nudgedOn(n, 'sam', '2026-12-27', 0)).toBe(false);
  expect(nudgedOn(n, 'ana', '2026-12-26', 0)).toBe(false); // the other one didn't
});

it('nudges and pages from before this still work by date', () => {
  expect(nudgedOn({ sam: '2026-12-25' }, 'sam', '2026-12-25', 300)).toBe(true);
  expect(nudgedOn(n, 'sam', '2026-12-25', null)).toBe(true);
});
