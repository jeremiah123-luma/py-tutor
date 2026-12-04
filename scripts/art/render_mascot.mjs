// Renders the >_ mascot's faces (chrome, like every lesson object) into public/art/face-<mood>.webp.
// usage: node scripts/art/render_mascot.mjs      (needs blender, ffmpeg and cwebp)
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tmp = join(tmpdir(), 'py-tutor-face'); mkdirSync(tmp, { recursive: true });
for (const mood of ['prompt', 'happy', 'oops', 'blink']) {
  const png = join(tmp, `${mood}.png`), grained = join(tmp, `${mood}-g.png`);
  execFileSync('blender', ['-b', '-P', join(root, 'scripts/art/lesson_art.py'), '--', `face_${mood}`, png, '320', '128'], { stdio: ['ignore', 'ignore', 'inherit'] });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', png, '-vf', 'format=gbrap,noise=c0s=9:c1s=9:c2s=9:allf=u,format=rgba', grained]);
  execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '90', grained, '-o', join(root, 'public/art', `face-${mood}.webp`)]);
  console.log('face', mood);
}
rmSync(tmp, { recursive: true, force: true });
