// Renders every lesson's art into public/art: one chrome code glyph per distinct text (g-<n>.webp) and one picture
// per object (o-<name>.webp), then writes src/curriculum/art-files.json so the app knows which file is which.
// usage: node scripts/art/render_all.mjs [--force] [--only=<piece>]     (needs blender, ffmpeg and cwebp)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const art = JSON.parse(readFileSync(join(root, 'src/curriculum/art.json'), 'utf8'));
const out = join(root, 'public/art');
mkdirSync(out, { recursive: true });
const force = process.argv.includes('--force');
const only = process.argv.find((a) => a.startsWith('--only='))?.slice(7);
const RES = 560, SAMPLES = 128;

const glyphs = [...new Set(Object.values(art).map(([g]) => g))];
// objects used outside the lessons: Home cards and score screens (src/curriculum/art.ts, uiArt)
const EXTRA = ['stopwatch', 'eye', 'trophy', 'star', 'target', 'logo', 'chest', 'chestopen'];
const objects = [...new Set([...Object.values(art).map(([, o]) => o), ...EXTRA])];
// a glyph keeps the number it already has, or the pictures on disk would end up under the wrong names
const had = JSON.parse(readFileSync(join(root, 'src/curriculum/art-files.json'), 'utf8')).glyphs;
let last = Math.max(-1, ...Object.values(had).map((n) => Number(n.slice(2))));
const files = { glyphs: Object.fromEntries(glyphs.map((g) => [g, had[g] ?? `g-${++last}`])), objects: Object.fromEntries(objects.map((o) => [o, `o-${o}`])) };
writeFileSync(join(root, 'src/curriculum/art-files.json'), JSON.stringify(files, null, 2) + '\n');

const jobs = [...glyphs.map((g) => [`glyph:${g}`, files.glyphs[g]]), ...objects.map((o) => [o, files.objects[o]])];
const tmp = join(tmpdir(), 'py-tutor-art'); mkdirSync(tmp, { recursive: true });
let n = 0;
for (const [piece, name] of jobs) {
  const dest = join(out, `${name}.webp`);
  if (only ? piece !== only : !force && existsSync(dest)) continue;
  const png = join(tmp, `${name}.png`);
  execFileSync('blender', ['-b', '-P', join(root, 'scripts/art/lesson_art.py'), '--', piece, png, String(RES), String(SAMPLES)], { stdio: ['ignore', 'ignore', 'inherit'] });
  // a little film grain on the colour only (the clear background stays clear), then WebP
  const grained = join(tmp, `${name}-g.png`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', 'format=gbrap,noise=c0s=9:c1s=9:c2s=9:allf=u,format=rgba', grained]);
  execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '90', grained, '-o', dest]);
  console.log(`${++n}/${jobs.length} ${piece} -> public/art/${name}.webp`);
}
rmSync(tmp, { recursive: true, force: true });
