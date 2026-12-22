// Makes the key pair reminders are signed with. Run once per environment; changing it turns everyone's reminders off.
//   local:  node scripts/vapid.mjs >> .dev.vars
//   live:   node scripts/vapid.mjs  and put each value in with `npx wrangler secret put <name>`
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pub = Buffer.from(await crypto.subtle.exportKey('raw', publicKey)).toString('base64url');
const { d } = await crypto.subtle.exportKey('jwk', privateKey);
console.log(`VAPID_PUBLIC_KEY=${pub}\nVAPID_PRIVATE_KEY=${d}`);
