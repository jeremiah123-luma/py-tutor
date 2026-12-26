// Makes public/og-pip.jpg, the picture people see when a link to py-tutor is shared: Pip waving on the old computer from
// the intro. The filmed desk and the glass are the intro's own; only what the screen shows is different.
//   node scripts/og.mjs [camera seconds]      (needs the app running on localhost:8787, and ffmpeg)
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const cam = Number(process.argv[2] ?? 2.45), W = 1200, H = 630;
const frame = execFileSync('ffmpeg', ['-v', 'error', '-ss', String(cam), '-i', 'public/intro/desk-wide.mp4', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { maxBuffer: 1e8 });
const shot = readFileSync('src/intro/shot.ts', 'utf8').replace("film(page.getContext('2d')!, W, H, t,", '(window as any).pipOn(page.getContext("2d")!, W, H, t,');
const js = (await build({ stdin: { contents: `${shot}\nexport { ready } from './film';`, resolveDir: 'src/intro', loader: 'ts' }, bundle: true, write: false, format: 'iife', globalName: 'og' })).outputFiles[0].text;
const browser = await chromium.launch(), page = await browser.newPage();
await page.goto('http://localhost:8787/');
await page.addScriptTag({ content: js });
const jpg = await page.evaluate(async ([src, W, H, t]) => {
  await window.og.ready();
  const pip = new Image(); pip.src = '/pip/hello.svg'; await pip.decode();
  // view is how much of the sheet's height the glass shows
  window.pipOn = (c, w, h, _t, view) => { const k = Math.min(h, view), ph = k * 0.86, pw = (ph * 860) / 930; c.clearRect(0, 0, w, h); c.drawImage(pip, w / 2 - pw * 0.47, h / 2 - ph * 0.5, pw, ph); };
  const i = new Image(); i.src = src; await i.decode();
  const v = Object.assign(document.createElement('canvas'), { width: W, height: H });
  window.og.shot(v.getContext('2d'), W, H, t, i, i.width, i.height);
  return v.toDataURL('image/jpeg', 0.9);
}, [`data:image/png;base64,${frame.toString('base64')}`, W, H, cam]);
writeFileSync('public/og-pip.jpg', Buffer.from(jpg.split(',')[1], 'base64'));
await browser.close();
