// node scripts/pip-storyboard.mjs out.html
import { buildSync } from 'esbuild';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const font = (p) => readFileSync(new URL(`../node_modules/@fontsource-variable/${p}`, import.meta.url)).toString('base64');
const js = buildSync({ entryPoints: [new URL('./pip-storyboard.ts', import.meta.url).pathname], bundle: true, minify: true, write: false, format: 'iife', target: 'safari16' }).outputFiles[0].text;
const dir = new URL('../public/pip-3d/', import.meta.url);
const art = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), `data:image/webp;base64,${readFileSync(new URL(f, dir)).toString('base64')}`]));
const groups = [
  ['On the path', 'Home', [['path', 'Each unit has its own Pip, seen from above, with three stars. Units ahead are grey, and you can still jump to them.']]],
  ['During a lesson', '', [['encourage', 'After two misses in one part.'], ['mistakes', 'Just before the missed questions come back.'], ['complete', 'When a lesson is finished. The numbers are the real ones from that lesson.']]],
  ['Rewards', '', [['quest', 'When the daily quest fills up. It leads to the chest.'], ['chest', 'Tap it. Each tap can lift it a level, then it opens.', 'Tap the chest'], ['score', 'The first time a unit is finished, and at each new step.'], ['ladder', 'Right after the score.']]],
  ['Streaks', '', [['ignite', 'The end of the very first lesson.', 'Swipe up, or click'], ['goal', 'Right after the streak is lit.'], ['week', 'One picture for each day of the week you practice.'], ['streak', 'When you tap the flame at the top of Home.'], ['friends', 'The other tab on the streak page.']]],
  ['Seasons', '', [['winter', 'Lessons turn up pieces, and four pieces unlock an outfit for Pip. Nothing is for sale.']]],
];
const titles = { path: 'The path', encourage: 'Leaning in', mistakes: 'Fixing mistakes', complete: 'Lesson complete', quest: 'Daily quest', chest: 'The chest', score: 'Python score', ladder: 'What the score means', ignite: 'Light your streak', goal: 'Pick a goal', week: 'A picture a day', streak: 'Streak page', friends: 'Friend streaks', winter: 'Snow days' };
const fig = ([k, when, hint]) => `<figure data-scene="${k}"><canvas aria-label="${titles[k]}"></canvas><figcaption><div><h3>${titles[k]}</h3><button type="button" aria-label="Play ${titles[k]} again">Play again</button></div><p>${when}</p>${hint ? `<p class="hint">${hint}</p>` : ''}</figcaption></figure>`;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pip's big moments</title><style>
@font-face{font-family:'Geist Variable';font-weight:100 900;src:url(data:font/woff2;base64,${font('geist/files/geist-latin-wght-normal.woff2')})}
@font-face{font-family:'Geist Mono Variable';font-weight:100 900;src:url(data:font/woff2;base64,${font('geist-mono/files/geist-mono-latin-wght-normal.woff2')})}
*{box-sizing:border-box;margin:0}body{background:#0a0a0a;color:#f5f5f5;font:16px/1.5 'Geist Variable',system-ui,sans-serif;padding:56px clamp(20px,5vw,72px) 96px;max-width:1480px;margin:auto}
h1{font-size:clamp(34px,5vw,52px);letter-spacing:-.04em;line-height:1.05;font-weight:700}header p{color:#a3a3a3;max-width:60ch;margin-top:14px;font-size:18px}
h2{font-size:26px;letter-spacing:-.03em;margin:72px 0 24px}h3{font-size:18px;letter-spacing:-.02em;font-weight:650}
.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:40px 28px}.row figure{max-width:340px}
.row canvas{width:100%;aspect-ratio:390/844;border-radius:30px;border:1px solid #2b2b2e;display:block;background:#111}canvas:focus-visible,button:focus-visible{outline:3px solid #a78bfa;outline-offset:3px}
figcaption{margin-top:14px}figcaption div{display:flex;justify-content:space-between;align-items:center;gap:12px}figcaption p{color:#a3a3a3;margin-top:4px}.hint{color:#c4b5fd!important}
button{font:600 14px 'Geist Variable',sans-serif;color:#e5e5e5;background:#1c1c1f;border:1px solid #303035;border-radius:10px;padding:0 14px;height:40px;cursor:pointer;white-space:nowrap}button:hover{background:#26262a}
#units{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:20px;margin-top:16px}#units canvas{width:100%;aspect-ratio:700/920;display:block;border-radius:16px}#units figcaption{text-align:center;font-weight:600;margin-top:2px}
.pair{display:grid;grid-template-columns:minmax(270px,340px) 1fr;gap:48px;align-items:start}.pair>div>p{color:#a3a3a3}@media(max-width:820px){.pair{grid-template-columns:1fr}.row figure,.pair figure{max-width:none}}
.pair figure canvas{width:100%;aspect-ratio:390/844;border-radius:30px;border:1px solid #2b2b2e;display:block}
</style><header><h1>Pip's big moments</h1><p>Every screen here is live. Each one plays when you scroll to it. Numbers and dates are examples.</p></header>
${groups.map(([g, , list], i) => (i === 0 ? `<section><h2>${g}</h2><div class="pair">${list.map(fig).join('')}<div><h3>One Pip for every unit</h3><p>Tap one to see how it looks before you get there.</p><div id="units"></div></div></div></section>` : `<section><h2>${g}</h2><div class="row">${list.map(fig).join('')}</div></section>`)).join('')}
<script>PIP_ART=${JSON.stringify(art)}</script><script>${js.replaceAll('</script', '<\\/script')}</script></html>`;
writeFileSync(process.argv[2], html);
console.log(Math.round(html.length / 1024), 'KB');
