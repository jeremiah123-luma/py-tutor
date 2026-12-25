// What's new: every picture it points at is really there (the popup's own clip too), and it shows once, to older accounts.
import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';
import { NEWS, newsDue } from '../src/news/items';

test('every picture in What’s new exists', () => {
  if (!NEWS.items.length) return;
  for (const f of ['/whats-new/yay.gif', ...NEWS.items.map((i) => i.image)]) expect(existsSync(`public${f}`), f).toBe(true);
  expect(NEWS.fresh).toBeLessThanOrEqual(NEWS.items.length);
});

test('it is due once, for accounts older than the round, and never dated in the future', () => {
  expect(NEWS.released).toBeLessThanOrEqual(Date.now());
  expect(newsDue(null)).toBe(false);
  expect(newsDue({ createdAt: NEWS.released + 1 })).toBe(false);
  expect(newsDue({ createdAt: NEWS.released - 1, news: NEWS.id })).toBe(false);
  if (NEWS.items.length) expect(newsDue({ createdAt: NEWS.released - 1 })).toBe(true);
});
