// Throwaway settings for a test machine: no real keys. The tutor's replies are stand-ins in these tests.
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';
if (existsSync('.dev.vars')) throw new Error('.dev.vars is already here: not touching it');
const { d, x, y } = generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'jwk' });
const pub = Buffer.concat([Buffer.from([4]), Buffer.from(x, 'base64url'), Buffer.from(y, 'base64url')]).toString('base64url');
const code = () => randomBytes(12).toString('hex');
writeFileSync('.dev.vars', `PASSCODE=${code()}\nINVITE_CODE=${code()}\nADMIN_CODE=${code()}\nVAPID_PUBLIC_KEY=${pub}\nVAPID_PRIVATE_KEY=${d}\nPUSH_TEST_HOST=localhost:8799\n`);
