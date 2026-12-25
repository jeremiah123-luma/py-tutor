// Before a deploy: a What's new round that has no release time would be shown to nobody, so stop and say so.
import { readFileSync } from 'node:fs';

const news = readFileSync('src/news/items.ts', 'utf8');
if (/items: \[\s*\{/.test(news) && /const RELEASED = 0;/.test(news)) {
  console.error("What's new has a round to show but RELEASED is still 0 in src/news/items.ts. Set it to a moment that has just passed.");
  process.exit(1);
}
