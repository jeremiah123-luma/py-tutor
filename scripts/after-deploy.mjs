// After a deploy: run the browser tests against the live site. If anything broke, say so and show how to go back.
import { spawnSync } from 'node:child_process';

const run = spawnSync('npm', ['run', 'check:live'], { stdio: 'inherit' });
if (run.status === 0) {
  console.log('\nLive site checked: everything passed.');
} else {
  console.error('\nSOMETHING BROKE ON THE LIVE SITE. The new version is live and the tests above failed.');
  console.error('To put the previous version back:  npx wrangler rollback');
  process.exit(1);
}
