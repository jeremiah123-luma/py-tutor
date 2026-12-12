// Where every question lives in the code: id -> [file, line]. The admin's "Source" panel shows it.
// Written to worker/question-lines.json; `npm run check` and `npm run build` rerun this, and
// tests/question-sources.test.ts fails if the file is out of date.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(fileURLToPath(import.meta.url), '..', '..');
const ID_LINE = /^\s*id:\s*(['"])([^'"]+)\1/;

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.ts') ? [p] : [];
  });
}

/** Every `id: '...'` line under src/curriculum, as { id: [file, line] }, sorted by id. */
export function questionLines(root = ROOT) {
  const out = {};
  for (const file of walk(join(root, 'src', 'curriculum')).sort()) {
    const rel = relative(root, file).split('\\').join('/');
    readFileSync(file, 'utf8').split('\n').forEach((text, i) => {
      const m = ID_LINE.exec(text);
      if (m && !(m[2] in out)) out[m[2]] = [rel, i + 1];
    });
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
}

export const linesJson = (root = ROOT) => JSON.stringify(questionLines(root), null, 0).replace(/\],"/g, '],\n"') + '\n';

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  writeFileSync(join(ROOT, 'worker', 'question-lines.json'), linesJson());
}
