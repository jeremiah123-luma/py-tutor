// Feedback from students: what broke, an idea, or anything else. Each one is stored in KV for the admin to read
// (newest first), with a short copy on the sender's own list so they can see it arrived and what became of it.
import type { User } from './accounts';
import { nyDate } from './budget';
import { IMAGE_TYPES, MAX_IMAGE_B64 } from './prompt';

export type FeedbackKind = 'bug' | 'idea' | 'other';
export type FeedbackStatus = 'new' | 'seen' | 'done';
/** Where it was sent from: the Feedback page, the card the tutor opened, or the card under a failed reply. */
export type FeedbackSource = 'page' | 'tutor' | 'error';

export interface Feedback {
  id: string;
  at: number;
  userId: string;
  name: string;
  username: string;
  kind: FeedbackKind;
  text: string;
  source: FeedbackSource;
  status: FeedbackStatus;
  /** Where in the app they were. */
  where?: { screen?: string; concept?: string; subskill?: string; step?: string };
  /** The device, and the last thing that went wrong on it, if anything did. */
  device?: { ua?: string; screen?: string; lastError?: string };
  /** Only when they chose to include it: their code and the last few messages with the tutor. */
  details?: { code?: string; turns?: { role: 'tutor' | 'learner'; text: string }[] };
  hasShot?: boolean;
}
/** The short copy on the sender's own list. */
export interface MyFeedback {
  id: string;
  at: number;
  kind: FeedbackKind;
  text: string;
  status: FeedbackStatus;
}

const KINDS: FeedbackKind[] = ['bug', 'idea', 'other'];
const SOURCES: FeedbackSource[] = ['page', 'tutor', 'error'];
export const STATUSES: FeedbackStatus[] = ['new', 'seen', 'done'];
export const FEEDBACK_PER_DAY = 20;
const MINE_KEPT = 30;

const cut = (x: unknown, max: number) => (typeof x === 'string' ? x.replace(/\u0000/g, '').trim().slice(0, max) : '');
const opt = (x: unknown, max: number) => cut(x, max) || undefined;

/** Newest first when KV lists keys in order. */
export const feedbackKey = (at: number, id: string) => `fb:${String(9_999_999_999_999 - at).padStart(13, '0')}:${id}`;
const shotKey = (id: string) => `fbshot:${id}`;
const mineKey = (userId: string) => `fbu:${userId}`;

export function cleanFeedback(v: unknown): { fb: Omit<Feedback, 'id' | 'at' | 'userId' | 'name' | 'username' | 'status'>; shot?: string } | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, any>;
  const text = cut(o.text, 4000);
  if (text.length < 3) return null;
  const w = o.where && typeof o.where === 'object' ? o.where : {};
  const d = o.device && typeof o.device === 'object' ? o.device : {};
  const det = o.details && typeof o.details === 'object' ? o.details : null;
  const img = o.image;
  const shot =
    img && typeof img === 'object' && IMAGE_TYPES.includes(img.mediaType) && typeof img.data === 'string' && img.data.length > 0 && img.data.length <= MAX_IMAGE_B64 && /^[A-Za-z0-9+/]+={0,2}$/.test(img.data)
      ? (img.data as string)
      : undefined;
  const turns = det && Array.isArray(det.turns)
    ? det.turns
        .slice(-8)
        .filter((t: any) => t && typeof t.text === 'string')
        .map((t: any) => ({ role: t.role === 'tutor' ? ('tutor' as const) : ('learner' as const), text: cut(t.text, 800) }))
    : undefined;
  return {
    fb: {
      kind: KINDS.includes(o.kind) ? o.kind : 'other',
      text,
      source: SOURCES.includes(o.source) ? o.source : 'page',
      where: { screen: opt(w.screen, 40), concept: opt(w.concept, 60), subskill: opt(w.subskill, 80), step: opt(w.step, 40) },
      device: { ua: opt(d.ua, 300), screen: opt(d.screen, 40), lastError: opt(d.lastError, 400) },
      details: det ? { code: opt(det.code, 8000), turns } : undefined,
      hasShot: !!shot,
    },
    shot,
  };
}

/** Save one piece of feedback. Null when this person has sent too many today. */
/** Test accounts (the browser tests run as "e2e-…" on the live site too) never land in the admin's inbox. */
export const isTestAccount = (u: Pick<User, 'username'>) => u.username.startsWith('e2e-');

export async function addFeedback(kv: KVNamespace, u: User, body: unknown, id: string): Promise<Feedback | null | 'bad'> {
  const clean = cleanFeedback(body);
  if (!clean) return 'bad';
  const dayKey = `fbn:${u.id}:${nyDate()}`;
  const test = isTestAccount(u);
  const sent = Number(await kv.get(dayKey)) || 0;
  if (sent >= FEEDBACK_PER_DAY && !test) return null;
  const at = Date.now();
  const fb: Feedback = { id, at, userId: u.id, name: u.name, username: u.username, status: 'new', ...clean.fb };
  if (!test) {
    await kv.put(feedbackKey(at, id), JSON.stringify(fb), { metadata: { status: 'new' } });
    if (clean.shot) await kv.put(shotKey(id), clean.shot);
  }
  const mine = ((await kv.get(mineKey(u.id), 'json')) as MyFeedback[] | null) ?? [];
  mine.unshift({ id, at, kind: fb.kind, text: fb.text.slice(0, 200), status: 'new' });
  await kv.put(mineKey(u.id), JSON.stringify(mine.slice(0, MINE_KEPT)));
  if (!test) await kv.put(dayKey, String(sent + 1), { expirationTtl: 60 * 60 * 48 });
  return fb;
}

export async function myFeedback(kv: KVNamespace, userId: string): Promise<MyFeedback[]> {
  return ((await kv.get(mineKey(userId), 'json')) as MyFeedback[] | null) ?? [];
}

/** How many nobody has looked at yet. */
export async function newFeedbackCount(kv: KVNamespace): Promise<number> {
  const l = await kv.list<{ status?: string }>({ prefix: 'fb:', limit: 200 });
  return l.keys.filter((k) => k.metadata?.status === 'new').length;
}

export async function listFeedback(kv: KVNamespace, limit = 100): Promise<Feedback[]> {
  const l = await kv.list({ prefix: 'fb:', limit });
  const all = await Promise.all(l.keys.map((k) => kv.get(k.name, 'json') as Promise<Feedback | null>));
  return all.filter((f): f is Feedback => !!f);
}

async function find(kv: KVNamespace, id: string): Promise<{ key: string; fb: Feedback } | null> {
  const l = await kv.list({ prefix: 'fb:', limit: 1000 });
  const key = l.keys.find((k) => k.name.endsWith(`:${id}`))?.name;
  const fb = key ? ((await kv.get(key, 'json')) as Feedback | null) : null;
  return key && fb ? { key, fb } : null;
}

export async function setFeedbackStatus(kv: KVNamespace, id: string, status: FeedbackStatus): Promise<Feedback | null> {
  const hit = await find(kv, id);
  if (!hit) return null;
  const fb = { ...hit.fb, status };
  await kv.put(hit.key, JSON.stringify(fb), { metadata: { status } });
  const mine = await myFeedback(kv, fb.userId);
  if (mine.some((m) => m.id === id)) await kv.put(mineKey(fb.userId), JSON.stringify(mine.map((m) => (m.id === id ? { ...m, status } : m))));
  return fb;
}

export async function deleteFeedback(kv: KVNamespace, id: string): Promise<boolean> {
  const hit = await find(kv, id);
  if (!hit) return false;
  await Promise.all([kv.delete(hit.key), kv.delete(shotKey(id))]);
  const mine = await myFeedback(kv, hit.fb.userId);
  await kv.put(mineKey(hit.fb.userId), JSON.stringify(mine.filter((m) => m.id !== id)));
  return true;
}

export const feedbackShot = (kv: KVNamespace, id: string) => kv.get(shotKey(id));

/** An account was erased: its feedback goes with it. */
export async function purgeFeedback(kv: KVNamespace, userId: string) {
  const l = await kv.list({ prefix: 'fb:', limit: 1000 });
  const all = await Promise.all(l.keys.map(async (k) => ({ key: k.name, fb: (await kv.get(k.name, 'json')) as Feedback | null })));
  const theirs = all.filter((x) => x.fb?.userId === userId);
  await Promise.all([...theirs.flatMap((x) => [kv.delete(x.key), kv.delete(shotKey(x.fb!.id))]), kv.delete(mineKey(userId))]);
}
