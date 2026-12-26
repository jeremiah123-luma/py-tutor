#!/bin/bash
# Build the app and serve it on localhost:8787, in the background, until the job ends.
set -e
[ -f .dev.vars ] || node tests/phones/dev-vars.mjs
npm run build
nohup npx wrangler dev --local --port 8787 --local-upstream localhost:8787 --log-level warn > server.log 2>&1 &
for i in $(seq 90); do curl -sf -o /dev/null localhost:8787 && exit 0; sleep 1; done
cat server.log; exit 1
