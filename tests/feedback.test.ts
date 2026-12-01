// Feedback storage on the server: saved newest first, counted for the admin, visible to the sender, erased with the account.
import { describe, expect, it } from 'vitest';
import { FEEDBACK_PER_DAY, addFeedback, cleanFeedback, deleteFeedback, feedbackShot, listFeedback, myFeedback, newFeedbackCount, purgeFeedback, setFeedbackStatus } from '../worker/feedback';
import { cleanTutorRequest } from '../worker/prompt';
import { parseMeta } from '../src/loop/api';
import type { User } from '../worker/accounts';

/** Just enough of Cloudflare KV. */
function fakeKv() {
  const m = new Map<string, { v: string; meta?: unknown }>();
  return {
    m,
    async get(k: string, type?: string) {
      const x = m.get(k);
      return x ? (type === 'json' ? JSON.parse(x.v) : x.v) : null;
    },
    async put(k: string, v: string, o?: { metadata?: unknown }) {
      m.set(k, { v, meta: o?.metadata });
    },
    async delete(k: string) {
      m.delete(k);
    },
    async list({ prefix = '', limit = 1000 }: { prefix?: string; limit?: number }) {
      const keys = [...m.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit).map((name) => ({ name, metadata: m.get(name)!.meta }));
      return { keys };
    },
  } as unknown as KVNamespace & { m: Map<string, unknown> };
}
const user = (id: string): User => ({ id, username: `u-${id}`, name: `Student ${id}`, admin: false, createdAt: 1, pw: { salt: '', hash: '', iter: 1 }, passkeys: [] });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('feedback', () => {
  it('rejects empty feedback and cleans what it keeps', () => {
    expect(cleanFeedback({ text: ' ' })).toBeNull();
    expect(cleanFeedback(null)).toBeNull();
    const c = cleanFeedback({ kind: 'nonsense', text: 'x'.repeat(5000), source: 'hack', where: { screen: 'lesson', step: 'doit' }, details: { code: 'print(1)', turns: [{ role: 'tutor', text: 'hi' }, { role: 'x', text: 'yo' }, 'junk'] }, image: { mediaType: 'image/svg+xml', data: 'AAAA' } })!;
    expect(c.fb.kind).toBe('other');
    expect(c.fb.source).toBe('page');
    expect(c.fb.text.length).toBe(4000);
    expect(c.fb.details?.turns).toEqual([{ role: 'tutor', text: 'hi' }, { role: 'learner', text: 'yo' }]);
    expect(c.shot).toBeUndefined(); // not a picture type we take
    expect(c.fb.hasShot).toBe(false);
  });

  it('saves it for the admin (newest first), counts the unread, and shows the sender what became of it', async () => {
    const kv = fakeKv();
    const a = user('a'), b = user('b');
    const one = await addFeedback(kv, a, { kind: 'bug', text: 'Run did nothing', source: 'tutor', image: { mediaType: 'image/jpeg', data: 'QUJD' } }, 'id1');
    await wait(3);
    const two = await addFeedback(kv, b, { kind: 'idea', text: 'Dark mode toggle please' }, 'id2');
    expect(one && one !== 'bad' && one.status).toBe('new');
    expect(two && two !== 'bad' && two.username).toBe('u-b');
    const all = await listFeedback(kv);
    expect(all.map((f) => f.id)).toEqual(['id2', 'id1']);
    expect(all[1].hasShot).toBe(true);
    expect(await feedbackShot(kv, 'id1')).toBe('QUJD');
    expect(await newFeedbackCount(kv)).toBe(2);

    await setFeedbackStatus(kv, 'id1', 'done');
    expect(await newFeedbackCount(kv)).toBe(1);
    expect((await myFeedback(kv, 'a'))[0]).toMatchObject({ id: 'id1', status: 'done', text: 'Run did nothing' });
    expect(await myFeedback(kv, 'b')).toHaveLength(1);
    expect(await setFeedbackStatus(kv, 'nope', 'seen')).toBeNull();

    expect(await deleteFeedback(kv, 'id1')).toBe(true);
    expect(await feedbackShot(kv, 'id1')).toBeNull();
    expect(await myFeedback(kv, 'a')).toHaveLength(0);
    expect((await listFeedback(kv)).map((f) => f.id)).toEqual(['id2']);
  });

  it('stops one person flooding the inbox, and erases feedback with the account', async () => {
    const kv = fakeKv();
    const a = user('a');
    for (let i = 0; i < FEEDBACK_PER_DAY; i++) expect(await addFeedback(kv, a, { text: `note ${i}` }, `x${i}`)).not.toBeNull();
    expect(await addFeedback(kv, a, { text: 'one too many' }, 'over')).toBeNull();
    expect(await addFeedback(kv, a, { text: '' }, 'bad')).toBe('bad');
    await addFeedback(kv, user('b'), { text: 'mine stays' }, 'keep');
    // the browser tests' own account can send, and sees it listed, but it never reaches the admin
    const bot = { ...user('t'), username: 'e2e-bot' };
    expect(await addFeedback(kv, bot, { text: 'from a test run' }, 'test1')).not.toBeNull();
    expect(await myFeedback(kv, 't')).toHaveLength(1);
    expect((await listFeedback(kv)).some((f) => f.id === 'test1')).toBe(false);
    await purgeFeedback(kv, 'a');
    expect((await listFeedback(kv)).map((f) => f.id)).toEqual(['keep']);
    expect(await myFeedback(kv, 'a')).toHaveLength(0);
  });

  it('the tutor can flag a glitch report, and nothing else turns the card on', () => {
    expect(parseMeta('{"verdict":"none","next":"stay","feedback":true}').feedback).toBe(true);
    expect(parseMeta('{"verdict":"none","next":"stay"}').feedback).toBe(false);
    expect(parseMeta('{"verdict":"none","feedback":"yes"}').feedback).toBe(false);
    expect(cleanTutorRequest({ kind: 'ask', concept: 'dictionaries', subskill: 'create-read', learnerText: 'the run button is broken' })).not.toBeNull();
  });
});

import { whatDiffered } from '../src/ui/QuestionCard';
describe('a close wrong answer says where it was different', () => {
  it('names the words that differ, and stays quiet when the shape is different', () => {
    expect(whatDiffered('tue was 73 degrees', 'Tue was 72 degrees')).toEqual([{ got: 'tue', want: 'Tue' }, { got: '73', want: '72' }]);
    expect(whatDiffered('Tue was 72', 'Tue was 72 degrees')).toEqual([]);
    expect(whatDiffered('a\nb', 'a')).toEqual([]);
    expect(whatDiffered('{"a": 1}', "{'a': 2}")).toEqual([{ got: '1}', want: '2}' }]);
  });
});

import { capsOff, checkShort } from '../src/loop/drill';
describe('a slip of the Shift key is not a wrong answer', () => {
  const q = { id: 'x', concept: 'dictionaries', kind: 'predict', prompt: '', answer: 'Tue was 72 degrees', explain: '' } as never;
  it('counts an answer that is right except for capitals, and flags the capitals', () => {
    expect(checkShort(q, 'tue was 72 degrees')).toBe(true);
    expect(capsOff(q, 'tue was 72 degrees')).toBe(true);
    expect(capsOff(q, 'Tue was 72 degrees')).toBe(false);
    expect(checkShort(q, 'tue was 73 degrees')).toBe(false); // a wrong number is still wrong
    expect(capsOff(q, 'tue was 73 degrees')).toBe(false);
  });
});
