// Cloudflare Worker: accounts, tutor (Claude), progress (KV).
// All keys stay here. Every /api route except sign-in needs a signed-in account.
import { serveVideo } from './range';
import { cleanMakeRequest, makeParams, parseMade } from './make-problem';
import { cleanUsage, summarize } from './insights';
import Anthropic from '@anthropic-ai/sdk';
import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { Hono, type Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { usernameFromEmail, verifyGoogleToken } from './google';
import { concepts } from '../src/curriculum';
import { withMore } from '../src/curriculum/more';
import { RESTORE_SECONDS, USERNAME_RE, Store, b64u, checkPassword, checkRecovery, hashPassword, hashRecovery, newRecoveryCode, normUsername, randomId, type User } from './accounts';
import { claudeCost, nyDate, type ClaudeUsage } from './budget';
import { Ledger } from './ledger';
import { cleanTutorRequest, tutorParams } from './prompt';
import { STATUSES, addFeedback, deleteFeedback, feedbackShot, listFeedback, myFeedback, newFeedbackCount, setFeedbackStatus, type FeedbackStatus } from './feedback';
import { cleanProgress, mergeProgress } from '../src/loop/mergeProgress';
import { streak } from '../src/loop/daily';
import { frozenBank } from '../src/loop/points';
import { cleanSub, sendPush, type PushKeys, type PushMessage } from './push';
import { due, goodTz, nudgedOn, QUIET_LIMIT } from './reminders';

type Env = PushKeys & {
  /** Only for local tests: a shorter restore window than the real 15 minutes. */
  RESTORE_SECONDS?: string;
  ANTHROPIC_API_KEY: string;
  /** Code that makes an admin account (the old passcode). Sign-up itself is open. */
  ADMIN_CODE: string;
  /** Monthly AI budget for the class, USD. */
  MONTHLY_BUDGET_USD?: string;
  /** Where "Ask for more" emails go. */
  ADMIN_EMAIL?: string;
  TUTOR_MODEL?: string;
  /** Google sign-in client id (public). Without it, Sign in with Google is hidden. */
  GOOGLE_CLIENT_ID?: string;
  KV: KVNamespace;
  LEDGER: DurableObjectNamespace<Ledger>;
  ASSETS?: Fetcher;
  /** Cloudflare rate limiters (atomic, unlike counters in KV). Optional so tests without them still run. */
  LOGIN_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  SIGNUP_LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
};

type Vars = { user: User; store: Store };
type C = Context<{ Bindings: Env; Variables: Vars }>;

const app = new Hono<{ Bindings: Env; Variables: Vars }>();

/** The site's home. The old workers.dev address sends every request to the same path here, so shared links keep working. */
const CANONICAL_HOST = 'pytutor.jeremiahsleman.com';
app.use('*', async (c, next) => {
  const url = new URL(c.req.url);
  if (url.hostname.endsWith('.workers.dev')) {
    url.hostname = CANONICAL_HOST;
    url.protocol = 'https:';
    url.port = '';
    return c.redirect(url.toString(), c.req.method === 'GET' || c.req.method === 'HEAD' ? 301 : 308);
  }
  await next();
});

/** Hosts this app is served from. Passkeys and the cross-site check only trust these. */
const isOwnHost = (h: string) => h === CANONICAL_HOST || h === 'localhost' || h === '127.0.0.1';

// Every API write must be JSON from this site. Blocks cross-site form posts,
// like a page that signs a visitor into someone else's account.
app.use('/api/*', async (c, next) => {
  if (c.req.method === 'POST' || c.req.method === 'PUT') {
    const o = c.req.header('origin');
    if (o && o !== 'null') {
      let host = '';
      try {
        host = new URL(o).hostname;
      } catch {
        /* bad header */
      }
      if (!isOwnHost(host) && host !== new URL(c.req.url).hostname) return c.json({ error: 'wrong site' }, 403);
    }
    const ct = c.req.header('content-type') ?? '';
    if (!ct.startsWith('application/json') && c.req.path !== '/api/auth/logout')
      return c.json({ error: 'expected JSON' }, 415);
  }
  await next();
});

// A malformed request is a 400 with a message, never a bare "Internal Server Error".
app.onError((e, c) => {
  // Bad JSON is the client's fault; anything else (a dropped connection upstream, a bug here) is ours and is logged.
  if (e instanceof SyntaxError) return c.json({ error: 'bad request' }, 400);
  console.error('unhandled', e);
  return c.json({ error: 'Something went wrong. Try again.' }, 500);
});

const isLocal = (c: C) => ['localhost', '127.0.0.1'].includes(new URL(c.req.url).hostname);
const budget = (c: C) => Number(c.env.MONTHLY_BUDGET_USD ?? '40');
const SID = 'sid';
/** Holds the restore token on the device that just deleted an account. */
const RID = 'restore';

function startSession(c: C, token: string) {
  const https = new URL(c.req.url).protocol === 'https:';
  setCookie(c, SID, token, { httpOnly: true, secure: https, sameSite: 'Lax', path: '/', maxAge: 60 * 60 * 24 * 60 });
}

// Tours were remembered per browser until Dec 2 2026. Everyone with an account from before then has been through them.
const TOURS_ON_ACCOUNT = Date.UTC(2026, 11, 3, 2, 15); // 9:15 PM Eastern Dec 2 2026: a past moment, never a future one
const TOURS = ['intro', 'home', 'lesson'];
const toursOf = (u: User) => u.tours ?? (u.createdAt < TOURS_ON_ACCOUNT ? TOURS : []);
const firstName = (u: User) => u.name.trim().split(/\s+/)[0]!.slice(0, 24);
const publicUser = (u: User) => ({ id: u.id, name: u.name, username: u.username, admin: u.admin, passkeys: u.passkeys.length, recovery: !!u.recovery, password: !u.noPw, google: u.google?.email ?? null, picture: u.faceAt ? `/api/account/picture?v=${u.faceAt}` : null, createdAt: u.createdAt, news: u.news ?? null, tours: toursOf(u) });

/**
 * Passkeys belong to the address the person is actually on. The browser's Origin header is that address; the
 * request URL can differ behind a custom-domain route (and in local dev). WebAuthn still checks the signed origin.
 */
function rp(c: C) {
  let url = new URL(c.req.url);
  try {
    const o = c.req.header('origin');
    if (o && o !== 'null') url = new URL(o);
  } catch {
    /* bad header: fall back to the request URL */
  }
  if (!isOwnHost(url.hostname)) url = new URL(`https://${CANONICAL_HOST}`);
  return { rpID: url.hostname, origin: url.origin, rpName: 'py-tutor' };
}

app.use('/api/*', async (c, next) => {
  c.set('store', new Store(c.env.KV, c.env.LEDGER.get(c.env.LEDGER.idFromName('class'))));
  await next();
});

// ---------- sign up / sign in (no session needed) ----------

async function tooManyTries(store: Store, key: string, limit = 10) {
  return Number((await store.raw().get(`fail:${key}`)) ?? '0') >= limit;
}
async function noteFail(store: Store, key: string) {
  const n = Number((await store.raw().get(`fail:${key}`)) ?? '0');
  await store.raw().put(`fail:${key}`, String(n + 1), { expirationTtl: 15 * 60 });
}

// Sign-up asks for the username and password first, then the name on a page of its own. This checks the first page
// before moving on, so a taken username is said there and not after the name. It makes nothing.
app.post('/api/auth/signup/check', async (c) => {
  const store = c.get('store');
  const b = (await c.req.json<{ username?: string; password?: string }>().catch(() => null)) ?? ({} as any);
  const username = normUsername(String(b.username ?? ''));
  const password = String(b.password ?? '');
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  if (c.env.SIGNUP_LIMITER && new URL(c.req.url).hostname !== 'localhost' && !(await c.env.SIGNUP_LIMITER.limit({ key: `check:${ip}` })).success)
    return c.json({ error: 'Too many tries from here. Wait a minute and try again.' }, 429);
  if (/\s/.test(username)) return c.json({ error: 'Usernames can’t have spaces. Try a dash or an underscore.', field: 'username' }, 400);
  if (!USERNAME_RE.test(username))
    return c.json({ error: 'Usernames are 3 to 24 letters, numbers, dots, dashes or underscores.', field: 'username' }, 400);
  if (username.startsWith('e2e-') && !isLocal(c)) return c.json({ error: 'That username is taken. Try another.', field: 'username' }, 409);
  if (password.trim().length < 8) return c.json({ error: 'Use at least 8 characters for your password.', field: 'password' }, 400);
  if (await store.userByName(username)) return c.json({ error: 'That username is taken. Try another.', field: 'username' }, 409);
  return c.json({ ok: true });
});

app.post('/api/auth/signup', async (c) => {
  const store = c.get('store');
  const b = (await c.req.json<{ name?: string; username?: string; password?: string; code?: string }>().catch(() => null)) ?? ({} as any);
  const name = String(b.name ?? '').trim().slice(0, 40);
  const username = normUsername(String(b.username ?? ''));
  const password = String(b.password ?? '');
  const code = String(b.code ?? '').trim();
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  // Sign-up is open (no class code). At most 40 new accounts per IP every 15 minutes: enough for a whole class
  // on one campus Wi-Fi address, low enough that nobody can farm accounts.
  if (c.env.SIGNUP_LIMITER && new URL(c.req.url).hostname !== 'localhost' && !(await c.env.SIGNUP_LIMITER.limit({ key: ip })).success)
    return c.json({ error: 'Too many new accounts from here. Wait a minute and try again.' }, 429);
  if (await tooManyTries(store, `signup:${ip}`, 300)) return c.json({ error: 'Too many new accounts from here. Wait 15 minutes and try again.' }, 429);
  const admin = !!c.env.ADMIN_CODE && code === c.env.ADMIN_CODE; // admin accounts are made through the API only
  if (!name) return c.json({ error: 'Enter your name.', field: 'name' }, 400);
  if (/\s/.test(username)) return c.json({ error: 'Usernames can’t have spaces. Try a dash or an underscore.', field: 'username' }, 400);
  if (!USERNAME_RE.test(username))
    return c.json({ error: 'Usernames are 3 to 24 letters, numbers, dots, dashes or underscores.', field: 'username' }, 400);
  // "e2e-" names are the automated test accounts, which the class budget leaves out: only made on a dev machine
  if (username.startsWith('e2e-') && !isLocal(c)) return c.json({ error: 'That username is taken. Try another.', field: 'username' }, 409);
  if (password.trim().length < 8) return c.json({ error: 'Use at least 8 characters for your password.', field: 'password' }, 400);
  if (await store.userByName(username)) return c.json({ error: 'That username is taken. Try another.', field: 'username' }, 409);
  const recovery = newRecoveryCode();
  const user: User = { id: randomId(12), username, name, admin, createdAt: Date.now(), pw: await hashPassword(password), recovery: await hashRecovery(recovery), passkeys: [] };
  if (!(await store.createUser(user))) return c.json({ error: 'That username is taken. Try another.', field: 'username' }, 409);
  await noteFail(store, `signup:${ip}`);
  startSession(c, await store.newSession(user.id));
  return c.json({ user: publicUser(user), recovery });
});

app.post('/api/auth/login', async (c) => {
  const store = c.get('store');
  const b = (await c.req.json<{ username?: string; password?: string }>().catch(() => null)) ?? ({} as any);
  const username = normUsername(String(b.username ?? ''));
  // Per username and network, so typing someone else's username wrong can't lock them out everywhere.
  const failKey = `login:${username}:${c.req.header('cf-connecting-ip') ?? 'local'}`;
  if (await tooManyTries(store, failKey)) return c.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, 429);
  // KV counters can be outrun by many tries at once; this limiter can't (10 a minute per username, any network).
  // (Not on localhost, where the end-to-end tests sign one test account in many times a minute.)
  if (c.env.LOGIN_LIMITER && new URL(c.req.url).hostname !== 'localhost' && !(await c.env.LOGIN_LIMITER.limit({ key: `u:${username}` })).success)
    return c.json({ error: 'Too many tries. Wait a minute and try again.' }, 429);
  const user = username ? await store.userByName(username) : null;
  // an unknown username takes as long as a wrong password, so timing can't tell which usernames exist
  if (!user) await hashPassword(String(b.password ?? ''));
  if (!user || !(await checkPassword(user, String(b.password ?? '')))) {
    await noteFail(store, failKey);
    return c.json({ error: 'That username and password don’t match.' }, 401);
  }
  await store.raw().delete(`fail:${failKey}`);
  startSession(c, await store.newSession(user.id));
  return c.json({ user: publicUser(user) });
});

app.post('/api/auth/logout', async (c) => {
  const t = getCookie(c, SID);
  if (t) await c.get('store').endSession(t);
  deleteCookie(c, SID, { path: '/' });
  return c.json({ ok: true });
});

// ---------- forgot your password ----------
// Two ways back in: the recovery code shown when the account was made, or a one-time link the admin makes for
// someone who asks. Neither ever says whether a username exists.

const RESET_WRONG = 'That username and recovery code don’t match.';
/** Several tries at once can outrun a KV counter, so the limiter counts too. */
async function slowDown(c: C, key: string) {
  if (await tooManyTries(c.get('store'), key)) return true;
  return !!c.env.LOGIN_LIMITER && new URL(c.req.url).hostname !== 'localhost' && !(await c.env.LOGIN_LIMITER.limit({ key })).success;
}
/** A new password: every other session is over, any link lying around stops working, and there is a fresh code. */
async function newPassword(c: C, user: User, password: string) {
  const store = c.get('store');
  const recovery = newRecoveryCode();
  user.pw = await hashPassword(password);
  user.recovery = await hashRecovery(recovery);
  user.signOutBefore = Date.now();
  delete user.noPw;
  await store.saveUser(user);
  await store.book.dropReset(user.id);
  startSession(c, await store.newSession(user.id));
  return { user: publicUser(user), recovery };
}
const shortPassword = (p: string) => (p.trim().length < 8 ? { error: 'Use at least 8 characters for your password.', field: 'password' } : null);

app.post('/api/auth/reset/code', async (c) => {
  const store = c.get('store');
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { username?: string; code?: string; password?: string };
  const username = normUsername(String(b.username ?? ''));
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  const key = `reset:${username}:${ip}`;
  if ((await slowDown(c, key)) || (await tooManyTries(store, `resetip:${ip}`, 40))) return c.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, 429);
  const bad = shortPassword(String(b.password ?? ''));
  if (bad) return c.json(bad, 400);
  const user = username ? await store.userByName(username) : null;
  // no such account, or no code on it, takes as long as a wrong code
  if (!user?.recovery) await hashPassword('x');
  if (!user || !(await checkRecovery(user, String(b.code ?? '')))) {
    await noteFail(store, key);
    await noteFail(store, `resetip:${ip}`);
    return c.json({ error: RESET_WRONG, field: 'code' }, 401);
  }
  return c.json(await newPassword(c, user, String(b.password)));
});

app.post('/api/auth/reset/ask', async (c) => {
  const store = c.get('store');
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { username?: string; contact?: string };
  const username = normUsername(String(b.username ?? ''));
  const contact = String(b.contact ?? '').trim().slice(0, 120);
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  if ((await slowDown(c, `ask:${ip}`))) return c.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, 429);
  if (!username) return c.json({ error: 'Enter your username.', field: 'username' }, 400);
  if (contact.length < 5) return c.json({ error: 'Add an email or phone number, so we can send you the link.', field: 'contact' }, 400);
  await noteFail(store, `ask:${ip}`);
  const user = await store.userByName(username);
  if (user) await store.book.askReset({ id: randomId(9), userId: user.id, name: user.name, username: user.username, contact, at: Date.now() });
  return c.json({ ok: true });
});

/** The page behind a link: does it still work, and whose is it (the username, so they learn it again). */
app.post('/api/auth/reset/check', async (c) => {
  const { token } = ((await c.req.json().catch(() => null)) ?? {}) as { token?: string };
  const id = token ? await c.get('store').book.resetFor(String(token)) : null;
  const user = id ? await c.get('store').user(id) : null;
  return user ? c.json({ username: user.username, name: user.name }) : c.json({ error: 'This link has been used or has run out. Ask for a new one.' }, 410);
});
app.post('/api/auth/reset/link', async (c) => {
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { token?: string; password?: string };
  const bad = shortPassword(String(b.password ?? ''));
  if (bad) return c.json(bad, 400);
  const id = b.token ? await c.get('store').book.resetFor(String(b.token), true) : null;
  const user = id ? await c.get('store').user(id) : null;
  if (!user) return c.json({ error: 'This link has been used or has run out. Ask for a new one.' }, 410);
  return c.json(await newPassword(c, user, String(b.password)));
});

/** Who sent this friend link: only a first name, and only to someone who has the link. */
app.post('/api/friends/from', async (c) => {
  const { token } = ((await c.req.json().catch(() => null)) ?? {}) as { token?: string };
  const id = token ? await c.get('store').book.invitedBy(String(token)) : null;
  const user = id ? await c.get('store').user(id) : null;
  return user ? c.json({ name: firstName(user) }) : c.json({ error: 'This link has run out. Ask your friend for a new one.' }, 410);
});

app.post('/api/passkey/login/options', async (c) => {
  const { rpID } = rp(c);
  const options = await generateAuthenticationOptions({ rpID, userVerification: 'preferred' });
  const id = randomId();
  await c.get('store').raw().put(`chal:${id}`, options.challenge, { expirationTtl: 300 });
  return c.json({ id, options });
});

app.post('/api/passkey/login/verify', async (c) => {
  const store = c.get('store');
  const { id, response } = (await c.req.json<{ id: string; response: any }>()) ?? ({} as any);
  const challenge = await store.raw().get(`chal:${id}`);
  if (!challenge) return c.json({ error: 'That took too long. Try again.' }, 400);
  await store.raw().delete(`chal:${id}`);
  const uid = await store.raw().get(`cred:${response?.id}`);
  const user = uid ? await store.user(uid) : null;
  const pk = user?.passkeys.find((p) => p.id === response?.id);
  if (!user || !pk) return c.json({ error: 'This passkey isn’t linked to an account here. Sign in with your password.' }, 401);
  const { rpID, origin } = rp(c);
  try {
    const v = await verifyAuthenticationResponse({
      response,
      expectedChallenge: challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: { id: pk.id, publicKey: b64u.to(pk.publicKey), counter: pk.counter, transports: pk.transports as any },
    });
    if (!v.verified) throw new Error('not verified');
    pk.counter = v.authenticationInfo.newCounter;
    await store.saveUser(user);
  } catch (e) {
    console.warn('passkey login failed', e);
    return c.json({ error: 'The passkey didn’t check out. Sign in with your password.' }, 401);
  }
  startSession(c, await store.newSession(user.id));
  return c.json({ user: publicUser(user) });
});

// ---------- Sign in with Google ----------

/** What the sign-in page needs to show the Google button (the client id is public by design). */
app.get('/api/auth/config', (c) => c.json({ google: c.env.GOOGLE_CLIENT_ID || null }));

/**
 * A Google ID token from the page. Signs in the account connected to that Google account, or makes a new account
 * for it the first time. Signed in already and `link` set: connects Google to the account you're in instead.
 */
app.post('/api/auth/google', async (c) => {
  const clientId = c.env.GOOGLE_CLIENT_ID;
  if (!clientId) return c.json({ error: 'Google sign-in isn’t set up.' }, 404);
  const store = c.get('store');
  const ip = c.req.header('cf-connecting-ip') ?? 'local';
  if (c.env.LOGIN_LIMITER && new URL(c.req.url).hostname !== 'localhost' && !(await c.env.LOGIN_LIMITER.limit({ key: `g:${ip}` })).success)
    return c.json({ error: 'Too many tries. Wait a minute and try again.' }, 429);
  const b = (await c.req.json<{ credential?: string; link?: boolean }>().catch(() => null)) ?? ({} as any);
  const g = await verifyGoogleToken(String(b.credential ?? ''), clientId).catch((e) => {
    console.warn('google verify failed', e);
    return null;
  });
  if (!g) return c.json({ error: 'Google sign-in didn’t work. Try again, or use your username and password.' }, 401);
  let owner = await store.raw().get(`google:${g.sub}`);
  if (owner && !(await store.user(owner))) {
    // deleted a moment ago and still restorable: don't quietly make a second account for the same Google sign-in
    if ((await store.userRaw(owner))?.deletedAt)
      return c.json({ error: 'That account was just deleted. Restore it on the device you deleted it from, or wait 15 minutes to start again.' }, 409);
    owner = null; // the account it pointed at is gone
  }

  if (b.link) {
    const me = await store.sessionUser(getCookie(c, SID));
    if (!me) return c.json({ error: 'locked' }, 401);
    if (owner && owner !== me.id) return c.json({ error: 'That Google account is already connected to a different py-tutor account.' }, 409);
    if (me.google && me.google.sub !== g.sub) await store.raw().delete(`google:${me.google.sub}`);
    me.google = { sub: g.sub, email: g.email };
    await store.saveUser(me);
    await store.raw().put(`google:${g.sub}`, me.id);
    return c.json({ user: publicUser(me) });
  }

  let user = owner ? await store.user(owner) : null;
  let created = false;
  if (!user) {
    if (c.env.SIGNUP_LIMITER && new URL(c.req.url).hostname !== 'localhost' && !(await c.env.SIGNUP_LIMITER.limit({ key: ip })).success)
      return c.json({ error: 'Too many new accounts from here. Wait a minute and try again.' }, 429);
    if (await tooManyTries(store, `signup:${ip}`, 300)) return c.json({ error: 'Too many new accounts from here. Wait 15 minutes and try again.' }, 429);
    const e = usernameFromEmail(g.email);
    const base = e.startsWith('e2e-') ? `u-${e}`.slice(0, 20) : e;
    const fresh: User = {
      id: randomId(12),
      username: base,
      name: g.name.slice(0, 40),
      admin: false,
      createdAt: Date.now(),
      pw: await hashPassword(randomId(24)), // no password: this account signs in with Google (a passkey can be added)
      noPw: true,
      passkeys: [],
      google: { sub: g.sub, email: g.email },
    };
    for (let n = 1; n <= 30; n++) {
      fresh.username = n === 1 ? base : `${base.slice(0, 20)}-${n}`;
      if (!USERNAME_RE.test(fresh.username) || fresh.username.startsWith('e2e-') || (await store.userByName(fresh.username))) continue;
      if (await store.createUser(fresh)) {
        user = fresh;
        break;
      }
    }
    if (!user) return c.json({ error: 'Couldn’t make an account for that Google account. Sign up with a username instead.' }, 409);
    await store.raw().put(`google:${g.sub}`, user.id);
    await noteFail(store, `signup:${ip}`);
    created = true;
  }
  startSession(c, await store.newSession(user.id));
  return c.json({ user: publicUser(user), created });
});

// Undo "Delete my account", from the device that deleted it, while its window is open. Signs back in.
app.post('/api/account/restore', async (c) => {
  const store = c.get('store');
  const t = getCookie(c, RID);
  const u = t ? await store.restoreUser(t) : null;
  deleteCookie(c, RID, { path: '/' });
  if (!u) return c.json({ error: 'It’s too late to restore that account. It has been erased.' }, 410);
  startSession(c, await store.newSession(u.id));
  return c.json({ user: publicUser(u) });
});

// Who's signed in. Signed out is a normal answer here (every visit asks), not an error, so it's a 200 with no user.
app.get('/api/me', async (c) => {
  const store = c.get('store');
  const u = await store.sessionUser(getCookie(c, SID));
  // signed out, but this device deleted an account a moment ago: say until when it can still be restored
  if (!u) return c.json({ user: null, restoreUntil: await store.restorableUntil(getCookie(c, RID)) });
  // the admin also gets how much feedback nobody has read yet (the dot on his profile picture)
  const feedbackNew = u.admin ? await newFeedbackCount(store.raw()).catch(() => 0) : undefined;
  return c.json({ user: publicUser(u), usage: await store.usage(u, budget(c)), feedbackNew });
});

// ---------- everything below needs a signed-in account ----------

app.use('/api/*', async (c, next) => {
  const user = await c.get('store').sessionUser(getCookie(c, SID));
  if (!user) return c.json({ error: 'locked' }, 401);
  c.set('user', user);
  await next();
});

app.post('/api/passkey/register/options', async (c) => {
  const u = c.get('user');
  const { rpID, rpName } = rp(c);
  const options = await generateRegistrationOptions({
    rpName,
    rpID,
    userName: u.username,
    userDisplayName: u.name,
    userID: new TextEncoder().encode(u.id),
    attestationType: 'none',
    excludeCredentials: u.passkeys.map((p) => ({ id: p.id, transports: p.transports })),
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
  });
  await c.get('store').raw().put(`chal:reg:${u.id}`, options.challenge, { expirationTtl: 300 });
  return c.json(options);
});

app.post('/api/passkey/register/verify', async (c) => {
  const store = c.get('store');
  const u = c.get('user');
  const response = await c.req.json<any>();
  const challenge = await store.raw().get(`chal:reg:${u.id}`);
  if (!challenge) return c.json({ error: 'That took too long. Try again.' }, 400);
  await store.raw().delete(`chal:reg:${u.id}`);
  const { rpID, origin } = rp(c);
  try {
    const v = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: origin, expectedRPID: rpID });
    if (!v.verified) throw new Error('not verified');
    const cred = v.registrationInfo.credential;
    const owner = await store.raw().get(`cred:${cred.id}`);
    if (owner && owner !== u.id) return c.json({ error: 'That passkey is already linked to another account.' }, 409);
    const fresh = (await store.user(u.id)) ?? u;
    fresh.passkeys = [
      ...fresh.passkeys.filter((p) => p.id !== cred.id),
      { id: cred.id, publicKey: b64u.from(cred.publicKey), counter: cred.counter, transports: cred.transports },
    ];
    await store.saveUser(fresh);
    await store.raw().put(`cred:${cred.id}`, u.id);
    return c.json({ user: publicUser(fresh) });
  } catch (e) {
    console.warn('passkey register failed', e);
    return c.json({ error: 'The passkey couldn’t be saved. Try again.' }, 400);
  }
});

// Delete my account. The page asks for a deliberate hold, and sends the username so a stray request can't do it.
// The account stops working at once on every device; it can be restored from this device for a short while
// (the cookie set here), and after that it is erased for good.
app.post('/api/account/delete', async (c) => {
  const store = c.get('store');
  const u = (await store.user(c.get('user').id)) ?? c.get('user');
  const b = (await c.req.json<{ confirm?: string }>().catch(() => null)) ?? {};
  if (normUsername(String(b.confirm ?? '')) !== u.username) return c.json({ error: 'That isn’t your username.', field: 'confirm' }, 400);
  const seconds = Math.max(5, Math.min(RESTORE_SECONDS, Number(c.env.RESTORE_SECONDS) || RESTORE_SECONDS));
  const { token, until } = await store.markDeleted(u, seconds);
  const t = getCookie(c, SID);
  if (t) await store.endSession(t);
  deleteCookie(c, SID, { path: '/' });
  setCookie(c, RID, token, { httpOnly: true, secure: new URL(c.req.url).protocol === 'https:', sameSite: 'Lax', path: '/', maxAge: seconds });
  return c.json({ ok: true, restoreUntil: until });
});

// What py-tutor calls them. The username they sign in with stays.
app.post('/api/account/name', async (c) => {
  const store = c.get('store');
  const u = (await store.user(c.get('user').id)) ?? c.get('user');
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { name?: unknown };
  const name = (typeof b.name === 'string' ? b.name : '').replace(/[\p{Cc}\s]+/gu, ' ').trim().slice(0, 40).trim();
  if (!name) return c.json({ error: 'Type a name.', field: 'name' }, 400);
  u.name = name;
  await store.saveUser(u);
  return c.json({ user: publicUser(u) });
});

// Their picture: a small square JPEG the page made. Only they can load it.
const FACE_MAX = 120_000; // characters of base64, about 90 KB
app.post('/api/account/picture', async (c) => {
  const store = c.get('store');
  const u = (await store.user(c.get('user').id)) ?? c.get('user');
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { jpeg?: unknown };
  if (b.jpeg === null) {
    delete u.faceAt;
    await store.raw().delete(`face:${u.id}`);
  } else {
    // "/9j/" is how every JPEG starts in base64
    if (typeof b.jpeg !== 'string' || !/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(b.jpeg)) return c.json({ error: 'That isn’t a picture we can use.', field: 'picture' }, 400);
    if (b.jpeg.length > FACE_MAX) return c.json({ error: 'That picture is too big.', field: 'picture' }, 413);
    await store.raw().put(`face:${u.id}`, b.jpeg);
    u.faceAt = Date.now();
  }
  await store.saveUser(u);
  return c.json({ user: publicUser(u) });
});
app.get('/api/account/picture', async (c) => {
  const jpeg = await c.get('store').raw().get(`face:${c.get('user').id}`);
  if (!jpeg) return c.json({ error: 'no picture' }, 404);
  const bytes = Uint8Array.from(atob(jpeg), (x) => x.charCodeAt(0));
  return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'x-content-type-options': 'nosniff', 'cache-control': 'private, max-age=86400' } });
});

// Set or change the password while signed in, and get a new recovery code either way. It has to really be them: the
// current password, or signing in again with the Google account that is already connected.
app.post('/api/account/password', async (c) => {
  const store = c.get('store');
  const u = (await store.user(c.get('user').id)) ?? c.get('user');
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { current?: string; credential?: string; password?: string };
  const key = `pw:${u.id}`;
  if (await slowDown(c, key)) return c.json({ error: 'Too many tries. Wait 15 minutes and try again.' }, 429);
  let ok = false;
  if (b.credential && c.env.GOOGLE_CLIENT_ID) {
    const g = await verifyGoogleToken(String(b.credential), c.env.GOOGLE_CLIENT_ID).catch(() => null);
    ok = !!g && !!u.google && g.sub === u.google.sub;
    if (!ok) return c.json({ error: 'That isn’t the Google account connected to this one.', field: 'current' }, 401);
  } else ok = !!b.current && (await checkPassword(u, String(b.current)));
  if (!ok) {
    await noteFail(store, key);
    return c.json({ error: 'That isn’t your current password.', field: 'current' }, 401);
  }
  if (b.password !== undefined) {
    const bad = shortPassword(String(b.password));
    return bad ? c.json(bad, 400) : c.json(await newPassword(c, u, String(b.password)));
  }
  const recovery = newRecoveryCode();
  u.recovery = await hashRecovery(recovery);
  await store.saveUser(u);
  return c.json({ user: publicUser(u), recovery });
});

// ---------- friend streaks ----------

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
/** Their own calendar day, as their browser says it; anything more than a day off is ignored. */
const dayFrom = (v: unknown) => (typeof v === 'string' && DAY_RE.test(v) && Math.abs(Date.parse(v) - Date.now()) < 2 * 86_400_000 ? v : nyDate());
async function progressOf(store: Store, id: string) {
  try {
    return cleanProgress(JSON.parse((await store.raw().get(`progress:${id}`)) ?? 'null'));
  } catch {
    return cleanProgress(null);
  }
}

app.get('/api/friends', async (c) => {
  const store = c.get('store');
  const me = c.get('user');
  const day = dayFrom(c.req.query('day'));
  const said = c.req.query('off'), off = said && Math.abs(Number(said)) <= 900 ? Number(said) : null;
  const list = await store.book.friends(me.id);
  if (!list.length) return c.json({ friends: [] });
  const [mine, nudges] = await Promise.all([progressOf(store, me.id), store.book.nudges(list.map((f) => f.pid))]);
  const out = await Promise.all(
    list.map(async (f) => {
      const [u, theirs] = await Promise.all([store.user(f.id), progressOf(store, f.id)]);
      if (!u) return null;
      // a day counts when both of them finished something on it, from the day they paired up
      const both = Object.fromEntries(Object.keys(theirs.days ?? {}).filter((d) => d >= f.since && mine.days?.[d]).map((d) => [d, true as const]));
      const n = nudges[`nudge:${f.pid}`] ?? {};
      return { id: f.pid, name: firstName(u), streak: streak(both, new Date(`${day}T12:00:00`)).count, today: !!theirs.days?.[day], nudged: n[me.id] === day, nudgedMe: nudgedOn(n, f.id, day, off) };
    }),
  );
  return c.json({ friends: out.filter((x) => x) });
});
app.post('/api/friends/invite', async (c) => c.json({ token: await c.get('store').book.invite(c.get('user').id) }));
app.post('/api/friends/accept', async (c) => {
  const store = c.get('store');
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { token?: string; day?: string };
  const from = await store.book.invitedBy(String(b.token ?? ''));
  const them = from ? await store.user(from) : null;
  const r = them ? await store.book.befriend(String(b.token), c.get('user').id, dayFrom(b.day)) : 'gone';
  const said = {
    gone: 'This link has run out. Ask your friend for a new one.',
    self: 'That’s your own link. Send it to a friend.',
    full: 'You already have five friend streaks. End one to start another.',
    'theirs-full': `${them ? firstName(them) : 'Your friend'} already has five friend streaks.`,
  };
  if (r === 'ok' || r === 'already') return c.json({ ok: true, name: firstName(them!), already: r === 'already' });
  return c.json({ error: said[r] }, r === 'gone' ? 410 : 409);
});
app.post('/api/friends/:id/remove', async (c) => {
  await c.get('store').book.unfriend(c.get('user').id, c.req.param('id'));
  return c.json({ ok: true });
});
app.post('/api/friends/:id/nudge', async (c) => {
  const store = c.get('store');
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { day?: string };
  const to = await store.book.nudge(c.get('user').id, c.req.param('id'), dayFrom(b.day));
  if (!to) return c.json({ error: 'You already nudged them today.' }, 409);
  // it also shows on their Home, so it works for someone without reminders on
  const r = await store.book.reminder(to);
  if (r) c.executionCtx.waitUntil(pushTo(c.env, store, to, r.subs, { title: `${firstName(c.get('user'))} says hi`, body: 'One part each today keeps your friend streak going.', tag: 'friend' }));
  return c.json({ ok: true });
});

// ---------- reminders ----------

async function pushTo(env: Env, store: Store, id: string, subs: { endpoint: string; p256dh: string; auth: string }[], msg: PushMessage) {
  const got = await Promise.all(subs.map((s) => sendPush(s, msg, env)));
  const gone = subs.filter((_, i) => got[i] === 'gone').map((s) => s.endpoint);
  if (gone.length) await store.book.dropSubs(id, gone);
  return got.includes('ok');
}

app.get('/api/reminders', async (c) => {
  if (!c.env.VAPID_PUBLIC_KEY || !c.env.VAPID_PRIVATE_KEY) return c.json({ key: null });
  const r = await c.get('store').book.reminder(c.get('user').id);
  return c.json({ key: c.env.VAPID_PUBLIC_KEY, hour: r?.hour ?? null, stopped: (r?.quiet ?? 0) >= QUIET_LIMIT });
});
app.post('/api/reminders', async (c) => {
  const b = ((await c.req.json().catch(() => null)) ?? {}) as { sub?: unknown; hour?: number; tz?: string };
  const sub = cleanSub(b.sub, c.env.PUSH_TEST_HOST);
  const hour = Math.floor(Number(b.hour));
  if (!sub || !goodTz(b.tz) || !(hour >= 6 && hour <= 22)) return c.json({ error: 'This browser’s reminders didn’t check out. Try again.' }, 400);
  await c.get('store').book.setReminder(c.get('user').id, sub, hour, b.tz);
  return c.json({ ok: true });
});
app.post('/api/reminders/off', async (c) => {
  const store = c.get('store');
  const r = await store.book.reminder(c.get('user').id);
  // off means off, on every device they turned them on for
  if (r) await store.book.dropSubs(c.get('user').id, r.subs.map((s) => s.endpoint));
  return c.json({ ok: true });
});

/** Every hour: whoever picked this hour, hasn't done today, and hasn't gone quiet. */
export async function remind(env: Env, now = new Date()) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return 0;
  const store = new Store(env.KV, env.LEDGER.get(env.LEDGER.idFromName('class')));
  const all = await store.book.allReminders();
  let sent = 0;
  for (let i = 0; i < all.length; i += 10) {
    await Promise.all(
      all.slice(i, i + 10).map(async ([id, r]) => {
        try {
          if (!due(r, undefined, [], now)) return; // not their hour, or already sent: no need to read their progress
          const [u, p] = await Promise.all([store.user(id), progressOf(store, id)]);
          const d = u && due(r, p.days, frozenBank(p), now);
          if (d && (await store.book.reminded(id, d.set.last!, d.set)) && (await pushTo(env, store, id, r.subs, d.msg))) sent++;
        } catch (e) {
          console.error('reminder failed', e);
        }
      }),
    );
  }
  return sent;
}

// Forget every passkey on this account (for example ones made on the old address, which can't sign in anymore).
// The password still works, and a new passkey can be added right after.
app.post('/api/passkey/remove', async (c) => {
  const store = c.get('store');
  const u = (await store.user(c.get('user').id)) ?? c.get('user');
  for (const p of u.passkeys) if ((await store.raw().get(`cred:${p.id}`)) === u.id) await store.raw().delete(`cred:${p.id}`);
  u.passkeys = [];
  await store.saveUser(u);
  return c.json({ user: publicUser(u) });
});

// "What's new" was shown to this person: remember it on the account, so it never shows again on any device.
app.post('/api/news/seen', async (c) => {
  const store = c.get('store');
  const body = (await c.req.json().catch(() => ({}))) as { id?: unknown };
  if (typeof body.id !== 'string' || !/^[\w.-]{1,40}$/.test(body.id)) return c.json({ error: 'bad id' }, 400);
  const u = (await store.user(c.get('user').id)) ?? c.get('user');
  u.news = body.id;
  await store.saveUser(u);
  return c.json({ user: publicUser(u) });
});

// First-run tours, saved on the account so signing in on another phone or browser doesn't start them over.
app.post('/api/tour/seen', async (c) => {
  const store = c.get('store');
  const { screen } = ((await c.req.json().catch(() => ({}))) ?? {}) as { screen?: unknown };
  if (typeof screen !== 'string' || !TOURS.includes(screen)) return c.json({ error: 'bad screen' }, 400);
  const u = (await store.user(c.get('user').id)) ?? c.get('user');
  const seen = toursOf(u);
  if (!seen.includes(screen)) {
    u.tours = [...seen, screen];
    await store.saveUser(u);
  }
  return c.json({ user: publicUser(u) });
});
// "Show the tutorial again"
app.post('/api/tour/reset', async (c) => {
  const store = c.get('store');
  const u = (await store.user(c.get('user').id)) ?? c.get('user');
  u.tours = [];
  await store.saveUser(u);
  return c.json({ user: publicUser(u) });
});

// ---------- feedback: anyone signed in can send it; it goes to the admin's inbox (below) ----------
app.post('/api/feedback', async (c) => {
  const store = c.get('store');
  const r = await addFeedback(store.raw(), c.get('user'), await c.req.json().catch(() => null), randomId(10));
  if (r === 'bad') return c.json({ error: 'Write a few words about what happened first.', field: 'text' }, 400);
  if (r === null) return c.json({ error: 'That is a lot of feedback for one day. Send more tomorrow.' }, 429);
  return c.json({ ok: true, id: r.id });
});
app.get('/api/feedback/mine', async (c) => c.json({ items: await myFeedback(c.get('store').raw(), c.get('user').id) }));

// ---------- AI routes: each checks the cap, then records what it cost ----------

async function capCheck(c: C) {
  const u = c.get('user');
  const usage = await c.get('store').usage(u, budget(c));
  return usage.capped ? c.json({ error: 'cap', usage }, 402) : null;
}

app.post('/api/tutor', async (c) => {
  const req = cleanTutorRequest(await c.req.json());
  if (!req) return c.json({ error: 'bad request' }, 400);
  const concept = Object.hasOwn(concepts, req.concept) ? concepts[req.concept as keyof typeof concepts] : undefined;
  const own = concept?.lessons.find((l) => l.subskill === req.subskill);
  if (!concept || !own) return c.json({ error: 'unknown lesson' }, 400);
  // on a Try more problem the tutor works from that problem, not the lesson's own Try it
  const lesson = withMore(own, req.more);
  const capped = await capCheck(c);
  if (capped) return capped;
  const user = c.get('user');
  const store = c.get('store');
  // At most 2 answers at once per person: the cap is checked before a call and charged after, so many at once
  // could otherwise run past it.
  const ticket = await store.beginTutor(user.id);
  if (ticket === null) return c.json({ error: 'One question at a time. Wait for the answer, then ask again.' }, 429);
  req.learnerName = user.name.split(/\s+/)[0];

  const client = new Anthropic({ apiKey: c.env.ANTHROPIC_API_KEY });
  const stream = client.beta.messages.stream(tutorParams(req, concept, lesson, c.env.TUTOR_MODEL) as any);
  const usage: ClaudeUsage = {};
  let charged = false;
  let sentChars = 0;
  const chargeOnce = () => {
    if (charged) return;
    charged = true;
    c.executionCtx.waitUntil(Promise.resolve(store.endTutor(user.id, ticket)).catch(() => {}));
    // Cut off early (they pressed Stop), the last token count never arrives: bill what was streamed (~3.5 characters a token).
    usage.output_tokens = Math.max(usage.output_tokens ?? 0, Math.ceil(sentChars / 3.5));
    c.executionCtx.waitUntil(store.charge(user, claudeCost(usage), budget(c)));
  };

  const enc = new TextEncoder();
  const body = new ReadableStream({
    async start(ctrl) {
      try {
        for await (const ev of stream as any) {
          if (ev.type === 'message_start') Object.assign(usage, ev.message?.usage ?? {});
          if (ev.type === 'message_delta' && ev.usage) Object.assign(usage, Object.fromEntries(Object.entries(ev.usage).filter(([, v]) => v != null)));
          if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
            sentChars += ev.delta.text.length;
            ctrl.enqueue(enc.encode(ev.delta.text));
          }
        }
        const final = await (stream as any).finalMessage();
        if (final.usage) Object.assign(usage, final.usage);
        if (final.stop_reason === 'refusal') {
          ctrl.enqueue(enc.encode("\nLet's try that a different way. Can you say what you're stuck on?␞{\"verdict\":\"none\",\"next\":\"stay\"}"));
        }
      } catch (e) {
        console.error('tutor stream error', e);
        try {
          ctrl.enqueue(enc.encode("Sorry, I lost my train of thought for a second. Can you say that again?␞{\"verdict\":\"none\",\"next\":\"stay\"}"));
        } catch {
          /* the browser already went away: nothing to tell it */
        }
      }
      // always, even if the browser left mid-answer: otherwise this person's next questions are refused for 90 seconds
      chargeOnce();
      try {
        ctrl.close();
      } catch {
        /* already closed */
      }
    },
    cancel() {
      (stream as any).abort?.(); // stopped: stop paying for tokens nobody will read
      chargeOnce();
    },
  });
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
});

// ---------- "Test me on ___" ----------

app.post('/api/make-problem', async (c) => {
  const req = cleanMakeRequest(await c.req.json());
  if (!req) return c.json({ error: 'bad request' }, 400);
  const capped = await capCheck(c);
  if (capped) return capped;
  const user = c.get('user');
  const store = c.get('store');
  const ticket = await store.beginTutor(user.id);
  if (ticket === null) return c.json({ error: 'One thing at a time. Wait for the answer, then ask again.' }, 429);
  try {
    const client = new Anthropic({ apiKey: c.env.ANTHROPIC_API_KEY });
    const res: any = await client.beta.messages.create(makeParams(req, c.env.TUTOR_MODEL) as any);
    await store.charge(user, claudeCost(res.usage ?? {}), budget(c));
    const made = parseMade(res.content?.map((b: any) => (b.type === 'text' ? b.text : '')).join('') ?? '');
    return made ? c.json(made) : c.json({ error: 'The tutor couldn’t write that one. Try wording it differently.' }, 502);
  } catch (e) {
    console.error('make problem', e);
    return c.json({ error: 'I can’t connect just now. Try again in a moment.' }, 502);
  } finally {
    await store.endTutor(user.id, ticket);
  }
});

// ---------- "Ask for more" ----------

app.post('/api/credits/request', async (c) => {
  const store = c.get('store');
  const u = c.get('user');
  const usage = await store.usage(u, budget(c));
  const today = nyDate();
  await store.addRequest({ id: randomId(9), userId: u.id, name: u.name, username: u.username, at: Date.now(), date: today, spentToday: usage.spentToday, allowance: usage.allowance, status: 'pending' });
  const to = c.env.ADMIN_EMAIL ?? '';
  const subject = `py-tutor: ${u.name} is asking for more credits`;
  const body = `${u.name} is asking for more credits.\n\nUsername: ${u.username}\nUsed today: $${usage.spentToday.toFixed(2)} of $${usage.allowance.toFixed(2)}\n\nReview it on the Class usage page in py-tutor.`;
  return c.json({ ok: true, to, subject, body, mailto: `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}` });
});

// ---------- admin ----------

app.use('/api/admin/*', async (c, next) => {
  if (!c.get('user').admin) return c.json({ error: 'admins only' }, 403);
  await next();
});

app.get('/api/admin/overview', async (c) => {
  const store = c.get('store');
  const date = nyDate();
  const allowance = await store.allowance(budget(c), date);
  const users = [];
  const ids = await store.userIds();
  const table = await store.table(ids, date);
  // account records, 20 at a time
  for (let i = 0; i < ids.length; i += 20) {
    const batch = await Promise.all(ids.slice(i, i + 20).map((id) => store.user(id)));
    for (const u of batch) if (u) users.push({ ...publicUser(u), ...table[u.id], createdAt: u.createdAt });
  }
  return c.json({ date, budget: budget(c), monthSpent: await store.monthSpent(date), allowance, users, requests: (await store.requests()).reverse(), resets: (await store.book.resetAsks()).reverse() });
});

// How it's going: what students use, where they get stuck, what breaks. ?days=7 (default), 30 or 90.
app.get('/api/admin/insights', async (c) => {
  const store = c.get('store');
  const days = [7, 30, 90].includes(Number(c.req.query('days'))) ? Number(c.req.query('days')) : 7;
  const dates = Array.from({ length: days }, (_, k) => nyDate(new Date(Date.now() - (days - 1 - k) * 86_400_000)));
  const { days: byDate, errlog } = await store.usageFor(dates);
  const ids = await store.userIds();
  const names: Record<string, string> = {};
  const progress: unknown[] = [];
  for (let i = 0; i < ids.length; i += 20) {
    const batch = await Promise.all(ids.slice(i, i + 20).map((id) => store.user(id)));
    const counted = batch.filter((u): u is User => !!u && !u.admin && !u.username.startsWith('e2e-'));
    for (const u of counted) names[u.id] = u.name;
    const ps = await Promise.all(counted.map((u) => store.raw().get(`progress:${u.id}`)));
    for (const p of ps) {
      try {
        if (p) progress.push(JSON.parse(p));
      } catch {
        /* a broken record counts as nothing */
      }
    }
  }
  return c.json(summarize(dates.map((date) => ({ date, day: byDate[date] })), progress as Parameters<typeof summarize>[1], errlog, names, Object.keys(names).length));
});

app.get('/api/admin/feedback', async (c) => c.json({ items: await listFeedback(c.get('store').raw()) }));
app.post('/api/admin/feedback/:id', async (c) => {
  const { status } = ((await c.req.json().catch(() => ({}))) ?? {}) as { status?: string };
  const kv = c.get('store').raw();
  if (status === 'delete') return (await deleteFeedback(kv, c.req.param('id'))) ? c.json({ ok: true }) : c.json({ error: 'not found' }, 404);
  if (!STATUSES.includes(status as FeedbackStatus)) return c.json({ error: 'bad status' }, 400);
  const fb = await setFeedbackStatus(kv, c.req.param('id'), status as FeedbackStatus);
  return fb ? c.json({ ok: true }) : c.json({ error: 'not found' }, 404);
});
app.get('/api/admin/feedback/:id/shot', async (c) => {
  const b64 = await feedbackShot(c.get('store').raw(), c.req.param('id'));
  if (!b64) return c.json({ error: 'not found' }, 404);
  const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
  return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' } });
});

// A one-time link for someone who forgot their password. The admin sends it to them; we never message anybody.
app.post('/api/admin/reset/:user', async (c) => {
  const u = await c.get('store').user(c.req.param('user'));
  if (!u) return c.json({ error: 'not found' }, 404);
  return c.json({ token: await c.get('store').book.makeReset(u.id), username: u.username });
});
app.post('/api/admin/reset-asks/:id/done', async (c) => {
  await c.get('store').book.closeResetAsk(c.req.param('id'));
  return c.json({ ok: true });
});

app.post('/api/admin/requests/:id', async (c) => {
  const store = c.get('store');
  const { action, amount } = ((await c.req.json<{ action: 'approve' | 'decline'; amount?: number }>()) ?? {}) as { action?: string; amount?: number };
  if (action !== 'approve' && action !== 'decline') return c.json({ error: 'bad action' }, 400);
  const r = await store.resolveRequest(c.req.param('id'), action, amount);
  if (!r) return c.json({ error: 'not found' }, 404);
  return c.json({ ok: true, request: r });
});

// ---------- usage counts (the app sends them every 20 seconds or when it is hidden) ----------

app.post('/api/events', async (c) => {
  const { events, errors } = cleanUsage(await c.req.json().catch(() => null));
  if (events.length || errors.length) await c.get('store').addUsage(c.get('user').id, events, errors, nyDate());
  return c.body(null, 204);
});

// ---------- progress, per account ----------

// A tab left open after someone else signed in on the same browser still holds the first person's progress. Each
// request says whose it is, so it can never land in (or come from) another account.
const someoneElse = (c: { req: { header: (k: string) => string | undefined } }, id: string) => (c.req.header('x-progress-for') ?? id) !== id;

app.get('/api/progress', async (c) => {
  const u = c.get('user');
  if (someoneElse(c, u.id)) return c.json({ error: 'signed in as someone else' }, 409);
  const store = c.get('store');
  let v = await store.raw().get(`progress:${u.id}`);
  if (!v && u.admin) v = await store.raw().get('progress'); // carry over progress from before accounts
  try {
    return c.json(v ? cleanProgress(JSON.parse(v)) : null);
  } catch {
    return c.json(null);
  }
});

app.put('/api/progress', async (c) => {
  const u = c.get('user');
  if (someoneElse(c, u.id)) return c.json({ error: 'signed in as someone else' }, 409);
  const raw = await c.req.text();
  if (raw.length > 64_000) return c.json({ error: 'too big' }, 413);
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return c.json({ error: 'bad json' }, 400);
  }
  const key = `progress:${u.id}`;
  const cur = await c.env.KV.get(key);
  // Merge per lesson instead of last-write-wins: an old tab or another device can't wipe what was earned elsewhere.
  let prev = cleanProgress(null);
  try {
    if (cur) prev = cleanProgress(JSON.parse(cur));
  } catch {
    /* a bad stored copy is replaced */
  }
  const merged = mergeProgress(prev, cleanProgress(body));
  try {
    await c.env.KV.put(key, JSON.stringify(merged));
  } catch (e) {
    // KV allows about one write a second per key; the app sends its whole progress again on the next save
    console.warn('progress save failed', e);
    return c.json({ error: 'busy, try again' }, 503);
  }
  return c.json({ ok: true });
});

app.on(['GET', 'HEAD'], '/pip/clips/*', (c) => (c.env.ASSETS ? serveVideo(c.env.ASSETS, c.req.raw) : c.notFound()));
app.all('*', (c) => (c.env.ASSETS ? c.env.ASSETS.fetch(c.req.raw) : c.notFound()));

export { Ledger };
export default {
  fetch: app.fetch,
  scheduled(_: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(remind(env));
  },
};
