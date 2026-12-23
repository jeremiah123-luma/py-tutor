import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { SPOTS, WIDE } from '../src/pip/spots';

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : /\.tsx$/.test(f.name) ? [join(dir, f.name)] : []));

it('every small picture of Pip has a screen, and every screen asks for one that exists', () => {
  const used = files('src').map((f) => readFileSync(f, 'utf8')).join('\n').match(/<PipSpot id=(?:"\w+"|\{[^}]*\})/g)!.flatMap((s) => [...s.matchAll(/["'](\w+)["']/g)].map((m) => m[1]!));
  expect([...new Set(used)].sort()).toEqual(Object.keys(SPOTS).sort());
  expect(Object.keys(WIDE).filter((id) => !(id in SPOTS))).toEqual([]);
});
