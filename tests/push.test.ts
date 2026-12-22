// Reminders: the encryption against RFC 8291's own example, where a push may go, and when Pip speaks up.
import { describe, expect, it } from 'vitest';
import { b64u, checkRecovery, hashRecovery, newRecoveryCode, type User } from '../worker/accounts';
import { cleanSub, encrypt, goodEndpoint, vapid } from '../worker/push';
import { clockIn, due, QUIET_LIMIT, type Reminder } from '../worker/reminders';

const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/x', p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };

describe('push', () => {
  it('encrypts exactly as the RFC’s example does', async () => {
    const out = await encrypt(sub, 'When I grow up, I want to be a watermelon', {
      pub: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
      priv: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
      salt: 'DGv6ra1nlYgDCS1FRnbzlw',
    });
    expect(b64u.from(out)).toBe('DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
  });
  it('signs a ticket its own public key can check', async () => {
    const pair = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])) as CryptoKeyPair;
    const pub = b64u.from(new Uint8Array((await crypto.subtle.exportKey('raw', pair.publicKey)) as ArrayBuffer));
    const { d } = (await crypto.subtle.exportKey('jwk', pair.privateKey)) as JsonWebKey;
    const head = await vapid(sub.endpoint, { VAPID_PUBLIC_KEY: pub, VAPID_PRIVATE_KEY: d });
    const [, a, b, sig] = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=/.exec(head)!;
    expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pair.publicKey, b64u.to(sig!), new TextEncoder().encode(`${a}.${b}`))).toBe(true);
    expect(JSON.parse(new TextDecoder().decode(b64u.to(b!))).aud).toBe('https://fcm.googleapis.com');
  });
  it('only ever calls a browser’s push service', () => {
    for (const ok of ['https://fcm.googleapis.com/a', 'https://web.push.apple.com/a', 'https://updates.push.services.mozilla.com/a', 'https://db5p.notify.windows.com/a']) expect(goodEndpoint(ok), ok).toBe(true);
    for (const no of ['http://fcm.googleapis.com/a', 'https://evil.com/a', 'https://fcm.googleapis.com.evil.com/', 'https://evilpush.apple.com/', 'https://localhost/', 'https://fcm.googleapis.com:8443/', 'nope']) expect(goodEndpoint(no), no).toBe(false);
    expect(cleanSub({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } })).toEqual(sub);
    expect(cleanSub({ endpoint: sub.endpoint, keys: { p256dh: 'short', auth: sub.auth } })).toBeNull();
  });
});

describe('when Pip reminds', () => {
  const r: Reminder = { subs: [sub], hour: 18, tz: 'America/New_York' };
  const at = (day: number, h: number) => new Date(Date.UTC(2026, 11, day, h + 5, 4)); // h o'clock in New York
  it('goes by their own clock', () => {
    expect(clockIn('America/New_York', at(22, 18))).toEqual({ day: '2026-12-22', hour: 18 });
    expect(clockIn('Asia/Tokyo', at(22, 18))).toEqual({ day: '2026-12-23', hour: 8 });
    expect(clockIn('America/New_York', at(22, 24)).hour).toBe(0);
  });
  it('at their hour, once, and only if today isn’t done', () => {
    expect(due(r, {}, [], at(22, 17))).toBeNull();
    expect(due(r, {}, [], at(22, 18))?.set).toEqual({ last: '2026-12-22', quiet: 1, line: 0 });
    expect(due({ ...r, last: '2026-12-22' }, {}, [], at(22, 19))).toBeNull();
    expect(due(r, { '2026-12-22': true }, [], at(22, 18))).toBeNull();
    expect(due(r, {}, [], at(22, 20))).not.toBeNull(); // an hour was skipped: a little late is fine
    expect(due(r, {}, [], at(22, 21))).toBeNull();
  });
  it('says something else each time, and names a real streak', () => {
    const a = due(r, {}, [], at(22, 18))!, b = due({ ...r, ...a.set }, {}, [], at(23, 18))!;
    expect(b.msg.title).not.toBe(a.msg.title);
    expect(due(r, { '2026-12-19': true, '2026-12-20': true, '2026-12-21': true }, [], at(22, 18))!.msg.title).toMatch(/Day 4/);
  });
  it('stops by itself, says so once, and starts again when they come back', () => {
    let cur = r;
    const titles: string[] = [];
    for (let d = 1; d <= 9; d++) {
      const x = due(cur, {}, [], at(d, 18));
      if (x) {
        titles.push(x.msg.title);
        cur = { ...cur, ...x.set };
      }
    }
    expect(titles).toHaveLength(QUIET_LIMIT);
    expect(titles.at(-1)).toMatch(/stop reminding/);
    expect(due(cur, { '2026-12-10': true }, [], at(11, 18))?.set.quiet).toBe(1);
  });
});

describe('recovery codes', () => {
  it('open the account however they are typed, and nothing else does', async () => {
    const code = newRecoveryCode();
    expect(code).toMatch(/^[2-9A-HJKMNP-TV-Z]{4}(-[2-9A-HJKMNP-TV-Z]{4}){3}$/);
    const user = { recovery: await hashRecovery(code) } as User;
    expect(await checkRecovery(user, code)).toBe(true);
    expect(await checkRecovery(user, ` ${code.toLowerCase().replace(/-/g, ' ')} `)).toBe(true);
    expect(await checkRecovery(user, newRecoveryCode())).toBe(false);
    expect(await checkRecovery(user, '')).toBe(false);
    expect(await checkRecovery({} as User, code)).toBe(false);
  });
});
