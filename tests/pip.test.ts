// Every pose the app can ask for has its drawing, moving and still, and both eyes blink as one.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';

const src = readFileSync(resolve(__dirname, '../src/ui/Pip.tsx'), 'utf8');
const poses = [...src.slice(src.indexOf('PipPose ='), src.indexOf('/** size')).matchAll(/\| '([a-z]+)'/g)].map((m) => m[1]);
const dir = resolve(__dirname, '../public/pip');

it('has a drawing for every pose, and none left over', () => {
  expect(poses.length).toBeGreaterThan(8);
  for (const p of poses) for (const f of [`${p}.svg`, `${p}-still.svg`]) expect(existsSync(resolve(dir, f)), f).toBe(true);
  expect(readdirSync(dir).length).toBe(poses.length * 2 + 1); // and his face
});

it('blinks both eyes together', () => {
  for (const p of poses) {
    const svg = readFileSync(resolve(dir, `${p}.svg`), 'utf8');
    if (!svg.includes('class="eyes"')) continue; // his eyes are already shut, or stars
    expect(svg.match(/<g class="eyes"/g), p).toHaveLength(1); // one group holds both eyes, so one can't blink alone
    expect(svg.match(/<g class="lids"/g), p).toHaveLength(1);
  }
});
