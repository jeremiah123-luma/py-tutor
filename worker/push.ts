// Web Push, by hand: a signed ticket saying who we are (VAPID, RFC 8292) and a message only that browser can read
// (RFC 8291, aes128gcm). tests/push.test.ts checks the encryption against the example in the RFC.
import { b64u } from './accounts';

export interface Sub {
  endpoint: string;
  p256dh: string;
  auth: string;
}
export interface PushKeys {
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  /** Local tests only: one more host pushes may go to. */
  PUSH_TEST_HOST?: string;
}
export interface PushMessage {
  title: string;
  body: string;
  /** a new one replaces an older one with the same tag */
  tag: string;
  url?: string;
}

const enc = new TextEncoder();
const join = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};

/** Only the browsers' own push services: a saved address must never make this server call anywhere else. */
export function goodEndpoint(url: string, testHost?: string): boolean {
  try {
    const u = new URL(url);
    if (testHost && u.host === testHost) return true;
    return u.protocol === 'https:' && !u.port && (['fcm.googleapis.com', 'updates.push.services.mozilla.com'].includes(u.hostname) || /\.(push\.apple\.com|notify\.windows\.com)$/.test(u.hostname));
  } catch {
    return false;
  }
}
export function cleanSub(v: any, testHost?: string): Sub | null {
  const s = { endpoint: v?.endpoint, p256dh: v?.keys?.p256dh, auth: v?.keys?.auth };
  if (typeof s.endpoint !== 'string' || s.endpoint.length > 1000 || !goodEndpoint(s.endpoint, testHost)) return null;
  if (typeof s.p256dh !== 'string' || typeof s.auth !== 'string') return null;
  try {
    if (b64u.to(s.p256dh).length !== 65 || b64u.to(s.auth).length !== 16) return null;
  } catch {
    return null;
  }
  return s;
}

async function hkdf(salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, bytes: number) {
  const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, bytes * 8));
}
const jwkOf = (pub: Uint8Array, d?: string): JsonWebKey => ({ kty: 'EC', crv: 'P-256', x: b64u.from(pub.slice(1, 33)), y: b64u.from(pub.slice(33, 65)), ...(d ? { d } : {}) });

/** The encrypted body. `fixed` is for the test: the RFC's own key and salt. */
export async function encrypt(sub: Sub, text: string, fixed?: { pub: string; priv: string; salt: string }): Promise<Uint8Array<ArrayBuffer>> {
  const theirs = b64u.to(sub.p256dh);
  let priv: CryptoKey;
  let ours: Uint8Array<ArrayBuffer>;
  if (fixed) {
    ours = b64u.to(fixed.pub);
    priv = await crypto.subtle.importKey('jwk', jwkOf(ours, fixed.priv), { name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']);
  } else {
    const pair = (await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])) as CryptoKeyPair;
    priv = pair.privateKey;
    ours = new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer);
  }
  const theirKey = await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey } as any, priv, 256));
  const ikm = await hkdf(b64u.to(sub.auth), shared, join(enc.encode('WebPush: info\0'), theirs, ours), 32);
  const salt = fixed ? b64u.to(fixed.salt) : crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, join(enc.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, sealed);
}

/** "This is py-tutor", signed, good for 12 hours at that one push service. */
export async function vapid(endpoint: string, keys: PushKeys, now = Date.now()): Promise<string> {
  const part = (o: unknown) => b64u.from(enc.encode(JSON.stringify(o)));
  const head = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: 'https://pytutor.jeremiahsleman.com' })}`;
  const key = await crypto.subtle.importKey('jwk', jwkOf(b64u.to(keys.VAPID_PUBLIC_KEY!), keys.VAPID_PRIVATE_KEY), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(head)));
  return `vapid t=${head}.${b64u.from(sig)}, k=${keys.VAPID_PUBLIC_KEY}`;
}

/** 'gone': that browser took its permission back, so forget it. */
export async function sendPush(sub: Sub, msg: PushMessage, keys: PushKeys): Promise<'ok' | 'gone' | 'failed'> {
  if (!keys.VAPID_PUBLIC_KEY || !keys.VAPID_PRIVATE_KEY || !goodEndpoint(sub.endpoint, keys.PUSH_TEST_HOST)) return 'failed';
  try {
    const r = await fetch(sub.endpoint, {
      method: 'POST',
      headers: { authorization: await vapid(sub.endpoint, keys), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '10800', urgency: 'normal' },
      body: await encrypt(sub, JSON.stringify(msg)),
      redirect: 'manual',
    });
    await r.body?.cancel();
    if (r.status === 404 || r.status === 410) return 'gone';
    if (!r.ok) console.warn('push refused', r.status);
    return r.ok ? 'ok' : 'failed';
  } catch (e) {
    console.warn('push failed', e);
    return 'failed';
  }
}
