// Accounts, sign-in sessions and passkeys in Workers KV. Money and shared lists live in the Ledger Durable Object
// (worker/ledger.ts), which applies one change at a time.
//   user:<id>            the account (password hash, passkeys)
//   uname:<username>     -> user id
//   cred:<passkey id>    -> user id
//   google:<sub>         -> user id (Sign in with Google)
//   sess:<token>         -> user id | when it started (60 days)
//   allow:<date>         that day's per-person allowance, fixed once computed
import type { Err, Ev } from './insights';
import { dailyAllowance, daysLeftInMonth, isCapped, nyDate } from './budget';
import type { Ledger } from './ledger';

import { purgeFeedback } from './feedback';
export interface Passkey {
  id: string; // base64url
  publicKey: string; // base64url
  counter: number;
  transports?: string[];
}

export interface User {
  id: string;
  username: string;
  name: string;
  admin: boolean;
  createdAt: number;
  pw: { salt: string; hash: string; iter: number };
  passkeys: Passkey[];
  /** Old copy of extra credit; the Ledger holds the live amount. */
  bonus?: number;
  /** The last "What's new" this person was shown (src/news/items.ts), so each one shows once per account, not per device. */
  news?: string;
  /** The first-run tours this person has finished ('intro', 'home', 'lesson'), on any device. */
  tours?: string[];
  /** The recovery code that opens the account when the password is forgotten, hashed like a password. */
  recovery?: { salt: string; hash: string; iter: number };
  /** Made with Google and never given a password. */
  noPw?: boolean;
  /** The password was changed then: every session started before it is over. */
  signOutBefore?: number;
  /** Connected Google account (Sign in with Google). */
  google?: { sub: string; email: string };
  /** Their picture (KV `face:<id>`) was last changed then. Not set: they have none. */
  faceAt?: number;
  /** Set when the owner deleted the account. It can't be used from this moment; it is erased for good at purgeAt. */
  deletedAt?: number;
  purgeAt?: number;
}

/** How long a deleted account can still be restored (from the device that deleted it) before it is erased. */
export const RESTORE_SECONDS = 15 * 60;

/** Erase everything KV holds about an account. Used by the Ledger when the restore window has run out. */
export async function purgeKv(kv: KVNamespace, u: User) {
  const keys = [`user:${u.id}`, `progress:${u.id}`, `seen:${u.id}`, `face:${u.id}`];
  if ((await kv.get(`uname:${u.username}`)) === u.id) keys.push(`uname:${u.username}`);
  if (u.google && (await kv.get(`google:${u.google.sub}`)) === u.id) keys.push(`google:${u.google.sub}`);
  for (const p of u.passkeys ?? []) if ((await kv.get(`cred:${p.id}`)) === u.id) keys.push(`cred:${p.id}`);
  await Promise.all(keys.map((k) => kv.delete(k)));
  await purgeFeedback(kv, u.id);
}

export interface CreditRequest {
  id: string;
  userId: string;
  name: string;
  username: string;
  at: number;
  date: string;
  spentToday: number;
  allowance: number;
  status: 'pending' | 'approved' | 'declined';
  granted?: number;
}

export interface Allowance {
  date: string;
  perPerson: number;
  active: number;
  monthSpentBefore: number;
}

const SESSION_TTL = 60 * 60 * 24 * 60;
const ITER = 100_000; // the most PBKDF2 iterations Workers allow

const enc = new TextEncoder();
export const b64u = {
  from(bytes: Uint8Array): string {
    let s = '';
    for (const b of bytes) s += String.fromCharCode(b);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  to(s: string): Uint8Array<ArrayBuffer> {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  },
};

export const randomId = (bytes = 18) => b64u.from(crypto.getRandomValues(new Uint8Array(bytes)));

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iter: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return b64u.from(new Uint8Array(bits));
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: b64u.from(salt), hash: await pbkdf2(password, salt, ITER), iter: ITER };
}

async function matches(secret: string, kept: User['pw']): Promise<boolean> {
  const got = await pbkdf2(secret, b64u.to(kept.salt), kept.iter);
  // constant-time compare
  if (got.length !== kept.hash.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ kept.hash.charCodeAt(i);
  return diff === 0;
}
export const checkPassword = (user: User, password: string) => matches(password, user.pw);

// ---------- recovery codes ----------

// 30 letters and numbers, without the look-alikes (0 and O, 1, I and L, U and V)
const CODE = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
/** Four groups of four, about 78 bits: too many to guess, short enough to write on paper. */
export function newRecoveryCode(): string {
  let s = '';
  while (s.length < 16) for (const b of crypto.getRandomValues(new Uint8Array(32))) if (b < 240 && s.length < 16) s += CODE[b % 30];
  return s.match(/.{4}/g)!.join('-');
}
/** However they typed it: any case, spaces or dashes anywhere. */
const plainCode = (s: string) => s.toUpperCase().replace(/[^0-9A-Z]/g, '');
export const hashRecovery = (code: string) => hashPassword(plainCode(code));
export const checkRecovery = async (user: User, code: string) => plainCode(code).length === 16 && !!user.recovery && (await matches(plainCode(code), user.recovery));

/** What the Ledger needs to know about an account. */
export const meta = (u: User) => ({ admin: !!u.admin, test: u.username.startsWith('e2e-') });

export const normUsername = (u: string) => u.trim().toLowerCase();
export const USERNAME_RE = /^[a-z0-9._-]{3,24}$/;

export class Store {
  constructor(
    private kv: KVNamespace,
    private ledger: DurableObjectStub<Ledger>,
  ) {}

  async getJSON<T>(key: string): Promise<T | null> {
    const v = await this.kv.get(key);
    return v ? (JSON.parse(v) as T) : null;
  }
  async putJSON(key: string, v: unknown, ttl?: number) {
    await this.kv.put(key, JSON.stringify(v), ttl ? { expirationTtl: ttl } : undefined);
  }
  raw() {
    return this.kv;
  }

  /** An account that can be used. One its owner has deleted is treated as not there, everywhere. */
  async user(id: string) {
    const u = await this.getJSON<User>(`user:${id}`);
    return u && !u.deletedAt ? u : null;
  }
  /** The stored record even if it is waiting to be erased (only for restoring it, or refusing to reuse its Google link). */
  userRaw(id: string) {
    return this.getJSON<User>(`user:${id}`);
  }
  async userByName(username: string) {
    const id = await this.kv.get(`uname:${normUsername(username)}`);
    return id ? this.user(id) : null;
  }
  saveUser(u: User) {
    return this.putJSON(`user:${u.id}`, u);
  }
  userIds(): Promise<string[]> {
    return this.ledger.userIds();
  }

  /** False if the username was taken (claimed in the Ledger, so two sign-ups at once can't both get it). */
  async createUser(u: User): Promise<boolean> {
    if (!(await this.ledger.claimName(u.username, u.id))) return false;
    try {
      await this.saveUser(u);
      await this.kv.put(`uname:${u.username}`, u.id);
      await this.ledger.addUser(u.id, meta(u));
    } catch (e) {
      await this.ledger.releaseName(u.username, u.id);
      throw e;
    }
    return true;
  }

  /**
   * The owner deleted their account. From this moment it can't be signed in to or used on any device. For
   * `seconds` it can still be restored with the returned token (kept in a cookie on the device that deleted it);
   * after that the Ledger's alarm erases every trace of it.
   */
  async markDeleted(u: User, seconds = RESTORE_SECONDS) {
    const until = Date.now() + seconds * 1000;
    const token = randomId(32);
    // the purge is scheduled first: if anything after this fails, the account still gets erased on time
    await this.ledger.schedulePurge(u.id, until);
    await this.saveUser({ ...u, deletedAt: Date.now(), purgeAt: until });
    await this.kv.put(`restore:${token}`, u.id, { expirationTtl: Math.max(60, seconds + 60) });
    return { token, until };
  }
  /** Bring a deleted account back, if its window is still open. Null when it's too late (or the token is wrong). */
  async restoreUser(token: string): Promise<User | null> {
    const id = await this.kv.get(`restore:${token}`);
    if (!id) return null;
    // the Ledger decides, in one step: either the purge is cancelled here, or it has already happened (or begun)
    if (!(await this.ledger.cancelPurge(id))) return null;
    const u = await this.userRaw(id);
    if (!u) return null;
    delete u.deletedAt;
    delete u.purgeAt;
    await this.saveUser(u);
    await this.kv.delete(`restore:${token}`);
    return u;
  }
  /** When the account behind a restore token will be erased (null: no such token, or its time is up). */
  async restorableUntil(token: string | undefined): Promise<number | null> {
    if (!token) return null;
    const id = await this.kv.get(`restore:${token}`);
    const u = id ? await this.userRaw(id) : null;
    return u?.deletedAt && u.purgeAt && u.purgeAt > Date.now() + 5000 ? u.purgeAt : null;
  }

  async newSession(userId: string) {
    const token = randomId(32);
    await this.kv.put(`sess:${token}`, `${userId}|${Date.now()}`, { expirationTtl: SESSION_TTL });
    return token;
  }
  async sessionUser(token: string | undefined) {
    if (!token) return null;
    const [id, at] = ((await this.kv.get(`sess:${token}`)) ?? '').split('|');
    const u = id ? await this.user(id) : null;
    // signed in before the password was last changed: that session is over (older sessions carry no time at all)
    return u && Number(at ?? 0) >= (u.signOutBefore ?? 0) ? u : null;
  }
  /** The Ledger, for the lists that live only there: reset links, friends, reminders. */
  get book() {
    return this.ledger;
  }
  endSession(token: string) {
    return this.kv.delete(`sess:${token}`);
  }

  // ---- spending ----

  async monthSpent(date = nyDate()) {
    return (await this.ledger.snapshot('', date)).month;
  }
  /** Per person, for the admin page: spent today, extra credit left, last day using AI. */
  table(ids: string[], date: string) {
    return this.ledger.table(ids, date);
  }
  beginTutor(userId: string, max?: number) {
    return this.ledger.beginTutor(userId, max);
  }
  endTutor(userId: string, ticket: number) {
    return this.ledger.endTutor(userId, ticket);
  }

  /** Today's per-person allowance, computed on the first request of the day and then fixed. */
  async allowance(budget: number, date = nyDate()): Promise<Allowance> {
    const cached = await this.getJSON<Allowance>(`allow:${date}`);
    if (cached) return cached;
    const active = await this.activeCount(date);
    const snap = await this.ledger.snapshot('', date);
    const monthSpentBefore = snap.month - snap.classDay;
    const a: Allowance = { date, perPerson: dailyAllowance(budget, monthSpentBefore, date, active), active, monthSpentBefore };
    await this.putJSON(`allow:${date}`, a, 60 * 60 * 48);
    return a;
  }

  /** Students (not admins or test accounts) who used AI in the last 7 days. At least 1. */
  activeCount(date: string) {
    return this.ledger.activeCount(date);
  }

  async usage(u: User, budget: number) {
    const date = nyDate();
    const [snap, a] = await Promise.all([this.ledger.snapshot(u.id, date), this.allowance(budget, date)]);
    // Also a cap on the whole class's day, so a crowd of new people (who weren't counted in today's allowance) can't
    // spend several days' worth in one day.
    const classDaily = Math.max(0, budget - a.monthSpentBefore) / daysLeftInMonth(date);
    const capped = u.admin ? false : isCapped(snap.spentToday, a.perPerson, snap.bonus, snap.month, budget, snap.classDay, classDaily);
    return { date, spentToday: snap.spentToday, allowance: a.perPerson, bonus: snap.bonus, capped, active: a.active, monthSpent: snap.month, budget, admin: u.admin };
  }

  /** Record what one AI call cost. */
  async charge(u: User, cost: number, budget: number) {
    if (!(cost > 0)) return;
    const date = nyDate();
    try {
      const a = u.admin ? null : await this.allowance(budget, date);
      await this.ledger.charge(u.id, meta(u), cost, date, a?.perPerson ?? 0);
    } catch (e) {
      console.error('charge failed', e);
    }
  }

  // ---- "Ask for more" ----

  addUsage(userId: string, events: Ev[], errors: Err[], date: string) {
    return this.ledger.addUsage(userId, events, errors, date);
  }
  usageFor(dates: string[]) {
    return this.ledger.usageFor(dates);
  }
  requests(): Promise<CreditRequest[]> {
    return this.ledger.requests();
  }
  addRequest(r: CreditRequest) {
    return this.ledger.addRequest(r);
  }
  resolveRequest(id: string, action: 'approve' | 'decline', amount?: number) {
    return this.ledger.resolveRequest(id, action, amount);
  }
}
