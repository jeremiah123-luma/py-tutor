// Saves to the account go one at a time: two at once could each undo the other on the server.
import { afterEach, expect, test, vi } from 'vitest';
import { newsSeen, tourDone } from '../src/loop/api';

afterEach(() => vi.unstubAllGlobals());

test('the next save waits for the one before it, and a failed one doesn’t block it', async () => {
  let open = 0, most = 0;
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(String(url));
    most = Math.max(most, ++open);
    await new Promise((r) => setTimeout(r, 15));
    open--;
    return asked.length === 1 ? new Response('{"error":"no"}', { status: 500 }) : new Response('{"user":{}}', { status: 200, headers: { 'content-type': 'application/json' } });
  });
  const got = await Promise.allSettled([tourDone('intro'), tourDone('home'), newsSeen('x')]);
  expect(got.map((g) => g.status)).toEqual(['rejected', 'fulfilled', 'fulfilled']);
  expect(asked).toHaveLength(3);
  expect(most).toBe(1);
});
