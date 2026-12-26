// The one place that adds money up and changes shared lists. A Durable Object runs one request at a time, so two AI
// calls finishing together, two people signing up together, or approving while a student is charged can't overwrite
// each other (Workers KV has no transactions). Accounts, sessions and progress stay in KV.
//
// Keys in its storage:
//   users                 every user id
//   meta:<id>             { admin, test } for that user (test = an e2e-* account)
//   name:<username>       -> user id: usernames are claimed here, so two sign-ups can't both get one
//   seen:<id>             the last day that person used AI
//   spend:<id>:<date>     what one person spent that day (USD)
//   month:<YYYY-MM>       what the class spent that month (admins and test accounts excluded)
//   classday:<date>       what the class spent that day (same)
//   bonus:<id>            extra credit left (USD)
//   reqs                  "Ask for more" requests
//   use:<date>            what got used that day, for the admin's "How it's going" (worker/insights.ts)
//   errlog                the last 40 things that went wrong in someone's app
//
// On first start it copies the old KV values in, and once it lists every account record in KV so nobody is missed.
import { DurableObject } from 'cloudflare:workers';
import { purgeKv, randomId, type CreditRequest, type User } from './accounts';
import type { Reminder } from './reminders';
import type { Sub } from './push';
import { applyCharge, daysBetween, nyDate } from './budget';
import { addToDay, forget, type DayUse, type Err, type ErrLog, type Ev } from './insights';

type Env = { KV: KVNamespace };

/** Someone forgot their password and asked for a link. */
export interface ResetAsk {
  id: string;
  userId: string;
  name: string;
  username: string;
  /** where they said to send it; forgotten once the request is dealt with */
  contact: string;
  at: number;
}
/** One side of a friend streak. `pid` names the pair, so nobody ever sees anybody's account id. */
export interface Friend {
  pid: string;
  id: string;
  since: string;
}
export const MAX_FRIENDS = 5;
const DAY = 86_400_000;
/** Only the hash of a reset link is kept, so reading the storage can't open an account. */
async function hashed(token: string) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

type Meta = { admin: boolean; test: boolean };

/** storage.get/put/delete take at most 128 keys at a time. */
const CHUNK = 100;
const chunks = <T,>(a: T[]) => Array.from({ length: Math.ceil(a.length / CHUNK) }, (_, i) => a.slice(i * CHUNK, i * CHUNK + CHUNK));

export class Ledger extends DurableObject<Env> {
  /** AI tutor calls running right now, per user (in memory; a restart just forgets them). */
  private inFlight = new Map<string, number[]>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      await this.importFromKv();
      await this.reconcileAccounts();
    });
  }

  private async getMany<T>(keys: string[]): Promise<Map<string, T>> {
    const out = new Map<string, T>();
    for (const c of chunks(keys)) for (const [k, v] of await this.ctx.storage.get<T>(c)) out.set(k, v);
    return out;
  }
  private async putMany(put: Record<string, unknown>) {
    for (const c of chunks(Object.entries(put))) await this.ctx.storage.put(Object.fromEntries(c));
  }

  private async importFromKv() {
    const s = this.ctx.storage;
    if (await s.get('imported')) return;
    const kv = this.env.KV;
    const put: Record<string, unknown> = { users: JSON.parse((await kv.get('users')) ?? '[]'), reqs: JSON.parse((await kv.get('reqs')) ?? '[]') };
    // Only what can still matter: the monthly totals, and the last two days' per-day numbers.
    const today = nyDate(), yesterday = nyDate(new Date(Date.now() - 86_400_000));
    for (const prefix of ['month:', 'classday:', 'spend:']) {
      let cursor: string | undefined;
      do {
        const l: KVNamespaceListResult<unknown> = await kv.list({ prefix, cursor });
        for (const k of l.keys)
          if (prefix === 'month:' || k.name.endsWith(today) || k.name.endsWith(yesterday)) put[k.name] = Number((await kv.get(k.name)) ?? '0');
        cursor = l.list_complete ? undefined : l.cursor;
      } while (cursor);
    }
    put.imported = Date.now();
    await this.putMany(put);
  }

  /** Once: every account record in KV gets into the list, with its username, flags, last-seen day and extra credit. */
  private async reconcileAccounts() {
    const s = this.ctx.storage;
    if (await s.get('reconciled')) return;
    const kv = this.env.KV;
    const ids = new Set(await this.userIds());
    const put: Record<string, unknown> = {};
    let cursor: string | undefined;
    do {
      const l: KVNamespaceListResult<unknown> = await kv.list({ prefix: 'user:', cursor });
      for (const k of l.keys) {
        const u = JSON.parse((await kv.get(k.name)) ?? 'null') as User | null;
        if (!u?.id) continue;
        ids.add(u.id);
        put[`meta:${u.id}`] = { admin: !!u.admin, test: u.username.startsWith('e2e-') } satisfies Meta;
        put[`name:${u.username}`] = u.id;
        if (u.bonus && (await s.get(`bonus:${u.id}`)) === undefined) put[`bonus:${u.id}`] = u.bonus;
        const seen = await kv.get(`seen:${u.id}`);
        if (seen) put[`seen:${u.id}`] = seen;
      }
      cursor = l.list_complete ? undefined : l.cursor;
    } while (cursor);
    put.users = [...ids];
    put.reconciled = Date.now();
    await this.putMany(put);
  }

  private num(key: string) {
    return this.ctx.storage.get<number>(key).then((v) => v ?? 0);
  }

  // ---- accounts ----
  async userIds(): Promise<string[]> {
    return (await this.ctx.storage.get<string[]>('users')) ?? [];
  }
  /** Claims a username for a new account. False if someone already has it. */
  async claimName(username: string, id: string): Promise<boolean> {
    const owner = await this.ctx.storage.get<string>(`name:${username}`);
    if (owner && owner !== id) return false;
    await this.ctx.storage.put(`name:${username}`, id);
    return true;
  }
  async releaseName(username: string, id: string) {
    if ((await this.ctx.storage.get<string>(`name:${username}`)) === id) await this.ctx.storage.delete(`name:${username}`);
  }
  async addUser(id: string, meta: Meta) {
    const ids = await this.userIds();
    const put: Record<string, unknown> = { [`meta:${id}`]: meta };
    if (!ids.includes(id)) put.users = [...ids, id];
    await this.ctx.storage.put(put);
  }

  /**
   * Forget one person (they deleted their account): off the list, their username freed, their own numbers and
   * requests gone. The class's month and day totals stay, since that money was really spent.
   */
  async removeUser(id: string, username: string) {
    const s = this.ctx.storage;
    const ids = await this.userIds();
    const reqs = ((await s.get<CreditRequest[]>('reqs')) ?? []).filter((r) => r.userId !== id);
    await s.put({ users: ids.filter((x) => x !== id), reqs });
    const resetAsks = ((await s.get<ResetAsk[]>('resetasks')) ?? []).filter((r) => r.userId !== id);
    await s.put({ resetasks: resetAsks });
    // off every friend's list, and their reminders, invite and links with them
    for (const f of await this.friends(id)) await this.unfriend(id, f.pid);
    const invite = await s.get<string>(`myinvite:${id}`);
    const link = await s.get<string>(`myreset:${id}`);
    const keys = [`meta:${id}`, `seen:${id}`, `bonus:${id}`, `friends:${id}`, `push:${id}`, `myinvite:${id}`, `myreset:${id}`, ...(invite ? [`invite:${invite}`] : []), ...(link ? [`reset:${link}`] : [])];
    if ((await s.get<string>(`name:${username}`)) === id) keys.push(`name:${username}`);
    keys.push(...(await s.list({ prefix: `spend:${id}:` })).keys());
    for (let i = 0; i < keys.length; i += 100) await s.delete(keys.slice(i, i + 100));
    // usage counts keep their totals, without this person in them
    const days = await s.list<DayUse>({ prefix: 'use:' });
    const put: Record<string, unknown> = {};
    for (const [k, d] of days) put[k] = forget(d, id);
    put.errlog = ((await s.get<ErrLog[]>('errlog')) ?? []).filter((e) => e.userId !== id);
    await this.putMany(put);
  }

  // ---- usage counts, for the admin's "How it's going" ----
  async addUsage(userId: string, events: Ev[], errors: Err[], date: string) {
    const s = this.ctx.storage;
    const meta = await s.get<Meta>(`meta:${userId}`);
    if (!meta || meta.admin || meta.test) return; // only students count
    const put: Record<string, unknown> = { [`use:${date}`]: addToDay(await s.get<DayUse>(`use:${date}`), userId, events, errors) };
    if (errors.length) {
      const log = (await s.get<ErrLog[]>('errlog')) ?? [];
      const at = Date.now();
      put.errlog = [...log, ...errors.map((e) => ({ at, kind: e.kind, msg: e.msg, userId }))].slice(-40);
    }
    await s.put(put);
    // nothing older than 120 days is kept
    await s.delete(Array.from({ length: 10 }, (_, k) => `use:${nyDate(new Date(Date.now() - (121 + k) * 86_400_000))}`));
  }
  async usageFor(dates: string[]): Promise<{ days: Record<string, DayUse>; errlog: ErrLog[] }> {
    const got = await this.getMany<DayUse>(dates.map((d) => `use:${d}`));
    return { days: Object.fromEntries([...got].map(([k, v]) => [k.slice(4), v])), errlog: (await this.ctx.storage.get<ErrLog[]>('errlog')) ?? [] };
  }

  // ---- deleted accounts: erased when their restore window runs out ----
  async schedulePurge(id: string, at: number) {
    const s = this.ctx.storage;
    await s.put(`purge:${id}`, at);
    const cur = await s.getAlarm();
    if (cur === null || cur > at) await s.setAlarm(at);
  }
  /** True if the account was still waiting and is now safe; false if its time was up (it is, or will be, erased). */
  async cancelPurge(id: string): Promise<boolean> {
    const s = this.ctx.storage;
    const at = await s.get<number>(`purge:${id}`);
    if (at === undefined || Date.now() >= at) return false;
    await s.delete(`purge:${id}`);
    return true;
  }
  /** Erase every account whose time is up. If anything fails the alarm runs again, so nothing is left half-deleted. */
  async alarm() {
    const s = this.ctx.storage;
    let next = Infinity;
    for (const [key, at] of await s.list<number>({ prefix: 'purge:' })) {
      if (at > Date.now()) {
        next = Math.min(next, at);
        continue;
      }
      const id = key.slice('purge:'.length);
      const raw = await this.env.KV.get(`user:${id}`);
      const u = raw ? (JSON.parse(raw) as User) : null;
      // only an account still marked deleted is erased (a restore that won the race has cleared the mark)
      if (u?.deletedAt) await purgeKv(this.env.KV, u);
      if (!u || u.deletedAt) await this.removeUser(id, u?.username ?? '');
      await s.delete(key);
    }
    if (next < Infinity) await s.setAlarm(next);
  }

  /** Students (not admins or test accounts) who used AI in the last 7 days. At least 1. */
  async activeCount(date: string) {
    const ids = await this.userIds();
    const [seen, meta] = await Promise.all([this.getMany<string>(ids.map((id) => `seen:${id}`)), this.getMany<Meta>(ids.map((id) => `meta:${id}`))]);
    let n = 0;
    for (const id of ids) {
      const d = seen.get(`seen:${id}`), m = meta.get(`meta:${id}`);
      if (d && daysBetween(d, date) < 7 && m && !m.admin && !m.test) n++;
    }
    return Math.max(1, n);
  }

  // ---- money ----
  /** Everything usage needs for one person, read together. */
  async snapshot(userId: string, date: string) {
    const [spentToday, month, classDay, bonus] = await Promise.all([
      this.num(`spend:${userId}:${date}`),
      this.num(`month:${date.slice(0, 7)}`),
      this.num(`classday:${date}`),
      this.num(`bonus:${userId}`),
    ]);
    return { spentToday, month, classDay, bonus };
  }
  /** For the admin page: what each person spent that day, their extra credit, and their last day using AI. */
  async table(userIds: string[], date: string) {
    const [spend, bonus, seen] = await Promise.all([
      this.getMany<number>(userIds.map((id) => `spend:${id}:${date}`)),
      this.getMany<number>(userIds.map((id) => `bonus:${id}`)),
      this.getMany<string>(userIds.map((id) => `seen:${id}`)),
    ]);
    return Object.fromEntries(
      userIds.map((id) => [id, { spentToday: spend.get(`spend:${id}:${date}`) ?? 0, bonus: bonus.get(`bonus:${id}`) ?? 0, lastSeen: seen.get(`seen:${id}`) ?? null }]),
    );
  }

  /** Record one AI call. Admins and test accounts count toward their own day only, not the class or extra credit. */
  async charge(userId: string, meta: Meta, cost: number, date: string, perPerson: number) {
    const put: Record<string, unknown> = { [`seen:${userId}`]: date };
    const ids = await this.userIds();
    if (!ids.includes(userId)) put.users = [...ids, userId]; // an account the old list had lost
    if (!(await this.ctx.storage.get(`meta:${userId}`))) put[`meta:${userId}`] = meta;
    if (cost > 0) {
      const spentKey = `spend:${userId}:${date}`;
      const spent = await this.num(spentKey);
      put[spentKey] = spent + cost;
      if (!meta.admin && !meta.test) {
        const bonus = await this.num(`bonus:${userId}`);
        const next = applyCharge(spent, perPerson, bonus, cost);
        if (next.bonus !== bonus) put[`bonus:${userId}`] = Math.max(0, next.bonus);
        put[`month:${date.slice(0, 7)}`] = (await this.num(`month:${date.slice(0, 7)}`)) + cost;
        put[`classday:${date}`] = (await this.num(`classday:${date}`)) + cost;
      }
    }
    await this.putMany(put);
  }

  /**
   * At most 2 tutor answers at once per person, so firing many requests together can't run far past the cap
   * (the cap is checked before a call and charged after it). Returns a ticket to pass to endTutor, or null.
   */
  beginTutor(userId: string, max = 2): number | null {
    const now = Date.now();
    const live = (this.inFlight.get(userId) ?? []).filter((t) => now - Math.floor(t) < 90_000);
    if (live.length >= max) return null;
    const ticket = now + ++this.seq / 1e6; // unique even for two calls in the same millisecond
    live.push(ticket);
    this.inFlight.set(userId, live);
    return ticket;
  }
  private seq = 0;
  endTutor(userId: string, ticket: number) {
    const live = (this.inFlight.get(userId) ?? []).filter((t) => t !== ticket);
    if (live.length) this.inFlight.set(userId, live);
    else this.inFlight.delete(userId);
  }

  // ---- forgotten passwords ----
  async resetAsks(): Promise<ResetAsk[]> {
    return ((await this.ctx.storage.get<ResetAsk[]>('resetasks')) ?? []).filter((r) => Date.now() - r.at < 14 * DAY);
  }
  /** One open request per person: asking again replaces it. */
  async askReset(r: ResetAsk) {
    await this.ctx.storage.put('resetasks', [...(await this.resetAsks()).filter((x) => x.userId !== r.userId), r].slice(-200));
  }
  async closeResetAsk(id: string) {
    await this.ctx.storage.put('resetasks', (await this.resetAsks()).filter((x) => x.id !== id));
  }
  /** A one-time link for one person, good for a day. A new one cancels the one before. */
  async makeReset(userId: string): Promise<string> {
    const s = this.ctx.storage;
    const old = await s.get<string>(`myreset:${userId}`);
    if (old) await s.delete(`reset:${old}`);
    const token = randomId(32);
    const h = await hashed(token);
    await s.put({ [`reset:${h}`]: { userId, until: Date.now() + DAY }, [`myreset:${userId}`]: h });
    return token;
  }
  /** Whose link this is, if it still works. With `use`, it stops working. */
  async resetFor(token: string, use = false): Promise<string | null> {
    const s = this.ctx.storage;
    const key = `reset:${await hashed(token)}`;
    const r = await s.get<{ userId: string; until: number }>(key);
    if (!r) return null;
    const live = r.until > Date.now();
    if (use || !live) await s.delete([key, `myreset:${r.userId}`]);
    return live ? r.userId : null;
  }
  /** The password was changed some other way: a link still lying around must not work. */
  async dropReset(userId: string) {
    const h = await this.ctx.storage.get<string>(`myreset:${userId}`);
    if (h) await this.ctx.storage.delete([`reset:${h}`, `myreset:${userId}`]);
  }

  // ---- friend streaks ----
  async friends(id: string): Promise<Friend[]> {
    return (await this.ctx.storage.get<Friend[]>(`friends:${id}`)) ?? [];
  }
  /** Their invite link, good for a week; the same one until it runs out. */
  async invite(id: string): Promise<string> {
    const s = this.ctx.storage;
    const old = await s.get<string>(`myinvite:${id}`);
    const live = old ? await s.get<{ id: string; until: number }>(`invite:${old}`) : undefined;
    if (old && live && live.until > Date.now() + DAY) return old;
    if (old) await s.delete(`invite:${old}`);
    const token = randomId(12);
    await s.put({ [`invite:${token}`]: { id, until: Date.now() + 7 * DAY }, [`myinvite:${id}`]: token });
    return token;
  }
  async invitedBy(token: string): Promise<string | null> {
    const i = await this.ctx.storage.get<{ id: string; until: number }>(`invite:${token}`);
    return i && i.until > Date.now() ? i.id : null;
  }
  async befriend(token: string, id: string, day: string): Promise<'ok' | 'gone' | 'self' | 'already' | 'full' | 'theirs-full'> {
    const from = await this.invitedBy(token);
    if (!from) return 'gone';
    if (from === id) return 'self';
    const [mine, theirs] = [await this.friends(id), await this.friends(from)];
    if (mine.some((f) => f.id === from)) return 'already';
    if (mine.length >= MAX_FRIENDS) return 'full';
    if (theirs.length >= MAX_FRIENDS) return 'theirs-full';
    const pid = randomId(9);
    await this.ctx.storage.put({ [`friends:${id}`]: [...mine, { pid, id: from, since: day }], [`friends:${from}`]: [...theirs, { pid, id, since: day }] });
    return 'ok';
  }
  async unfriend(id: string, pid: string) {
    const mine = await this.friends(id);
    const f = mine.find((x) => x.pid === pid);
    if (!f) return;
    await this.ctx.storage.put({ [`friends:${id}`]: mine.filter((x) => x.pid !== pid), [`friends:${f.id}`]: (await this.friends(f.id)).filter((x) => x.pid !== pid) });
    await this.ctx.storage.delete(`nudge:${pid}`);
  }
  /** One nudge a day each way. Null: not friends, or already nudged. */
  async nudge(id: string, pid: string, day: string): Promise<string | null> {
    const f = (await this.friends(id)).find((x) => x.pid === pid);
    if (!f) return null;
    const got = (await this.ctx.storage.get<Record<string, string>>(`nudge:${pid}`)) ?? {};
    if (got[id] === day) return null;
    await this.ctx.storage.put(`nudge:${pid}`, { ...got, [id]: day, [`at:${id}`]: String(Date.now()) });
    return f.id;
  }
  /** For each pair: the day each side last nudged the other, on the nudger's calendar, and the moment (at:id). */
  async nudges(pids: string[]) {
    return Object.fromEntries(await this.getMany<Record<string, string>>(pids.map((p) => `nudge:${p}`)));
  }

  // ---- reminders ----
  async reminder(id: string): Promise<Reminder | null> {
    return (await this.ctx.storage.get<Reminder>(`push:${id}`)) ?? null;
  }
  /** Turn them on for this browser, or change the hour. Coming back to it starts the count of unanswered ones again. */
  async setReminder(id: string, sub: Sub, hour: number, tz: string) {
    const r = await this.reminder(id);
    // a browser belongs to whoever turned them on last: two people on one phone never get each other's
    for (const [k, other] of await this.ctx.storage.list<Reminder>({ prefix: 'push:' }))
      if (k !== `push:${id}` && other.subs.some((x) => x.endpoint === sub.endpoint)) await this.dropSubs(k.slice(5), [sub.endpoint]);
    await this.ctx.storage.put(`push:${id}`, { ...r, hour, tz, quiet: 0, subs: [...(r?.subs ?? []).filter((x) => x.endpoint !== sub.endpoint), sub].slice(-6) });
  }
  async dropSubs(id: string, endpoints: string[]) {
    const r = await this.reminder(id);
    if (!r) return;
    const subs = r.subs.filter((x) => !endpoints.includes(x.endpoint));
    if (subs.length) await this.ctx.storage.put(`push:${id}`, { ...r, subs });
    else await this.ctx.storage.delete(`push:${id}`);
  }
  async allReminders(): Promise<[string, Reminder][]> {
    return [...(await this.ctx.storage.list<Reminder>({ prefix: 'push:' }))].map(([k, r]) => [k.slice(5), r]);
  }
  /** Written before it is sent, so a run that dies half-way can't send the same one twice. */
  async reminded(id: string, day: string, set: Pick<Reminder, 'last' | 'quiet' | 'line'>): Promise<boolean> {
    const r = await this.reminder(id);
    if (!r || r.last === day) return false;
    await this.ctx.storage.put(`push:${id}`, { ...r, ...set });
    return true;
  }

  // ---- "Ask for more" ----
  async requests(): Promise<CreditRequest[]> {
    return (await this.ctx.storage.get<CreditRequest[]>('reqs')) ?? [];
  }
  /** One pending request per person per day. */
  async addRequest(r: CreditRequest): Promise<CreditRequest> {
    const reqs = await this.requests();
    const open = reqs.find((x) => x.userId === r.userId && x.date === r.date && x.status === 'pending');
    if (open) return open;
    await this.ctx.storage.put('reqs', [...reqs, r].slice(-200));
    return r;
  }
  /** Approving twice grants once. */
  async resolveRequest(id: string, action: 'approve' | 'decline', amount?: number): Promise<CreditRequest | null> {
    const reqs = await this.requests();
    const r = reqs.find((x) => x.id === id);
    if (!r) return null;
    if (r.status !== 'pending') return r;
    if (action === 'approve') {
      const grant = Math.min(5, Math.max(0.05, Number(amount) || r.allowance || 0.25));
      await this.ctx.storage.put(`bonus:${r.userId}`, (await this.num(`bonus:${r.userId}`)) + grant);
      r.granted = grant;
    }
    r.status = action === 'approve' ? 'approved' : 'declined';
    await this.ctx.storage.put('reqs', reqs);
    return r;
  }
}
