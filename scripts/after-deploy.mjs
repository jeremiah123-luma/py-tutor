// After a deploy: run the browser tests against the live site. If anything broke, say so and show how to go back.
import { execSync, spawnSync } from 'node:child_process';

// Wait until the live site reports the new version, then a little longer: for a short while after a deploy some
// visitors still get the old page with the new files, and tests started in that window fail for no real reason.
const want = execSync('git rev-parse HEAD').toString().trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (let i = 0; i < 30; i++) {
  const sha = await fetch(`https://pytutor.jeremiahsleman.com/version.json?${Date.now()}`).then((r) => r.json()).then((j) => j.sha).catch(() => '');
  if (String(sha).startsWith(want)) break;
  await sleep(2000);
}
await sleep(20_000);

const run = spawnSync('npm', ['run', 'check:live'], { stdio: 'inherit' });
if (run.status === 0) {
  console.log('\nLive site checked: everything passed.');
} else {
  console.error('\nSOMETHING BROKE ON THE LIVE SITE. The new version is live and the tests above failed.');
  console.error('To put the previous version back:  npx wrangler rollback');
  process.exit(1);
}
