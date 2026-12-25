// A clean-up once deleted style rules that screens were still using, and nothing noticed. These would.
import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const files = (readdirSync('src', { recursive: true }) as string[]).filter((f) => /\.(css|tsx?)$/.test(f)).map((f) => readFileSync(`src/${f}`, 'utf8'));
const all = [...files, readFileSync('index.html', 'utf8')].join('\n');

test('every animation a screen names has its keyframes', () => {
  const used = [...all.matchAll(/animate-\[([a-z][a-z0-9-]*)/g), ...all.matchAll(/animation(?:-name)?:\s*([a-z][a-z0-9-]*)/g), ...all.matchAll(/['"`]([a-z]+-flash)\b/g)].map((m) => m[1]!).filter((n) => n !== 'none');
  expect(used).toContain('var-flash');
  expect([...new Set(used)].filter((n) => !new RegExp(`@keyframes ${n}\\b`).test(all))).toEqual([]);
});

test('our own style names on a screen have a rule', () => {
  const css = files.join('\n');
  for (const c of ['term-pill', 'term-word', 'tutor-card', 'news-clip', 'news-dialog', 'news-objects']) {
    expect(all, c).toMatch(new RegExp(`className="[^"]*\\b${c}\\b`));
    expect(css, c).toMatch(new RegExp(`\\.${c}[ ,:{]`));
  }
});
