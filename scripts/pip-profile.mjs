// node scripts/pip-profile.mjs out.html
import { buildSync } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ArrowLeft, Check, ChevronRight, Flame, GraduationCap, Lock, Play, Plus, Settings, Shirt, SquareTerminal, Trophy, X } from 'lucide-react';
const here = (p) => new URL(p, import.meta.url);
const font = (p) => readFileSync(here(`../node_modules/@fontsource-variable/${p}`)).toString('base64');
const bundle = (o) => buildSync({ bundle: true, write: false, ...o }).outputFiles[0].text;
const js = bundle({ entryPoints: [here('./pip-profile.ts').pathname], minify: true, format: 'iife', target: 'safari16' });
// the lesson counts are the course's own
const cur = await import(`data:text/javascript;base64,${Buffer.from(bundle({ stdin: { contents: "import {concepts,conceptOrder} from './src/curriculum'; export default conceptOrder.map(k=>[k,concepts[k].lessons.length])", resolveDir: here('..').pathname }, format: 'esm', platform: 'node' })).toString('base64')}`);
const units = cur.default, total = units.reduce((n, u) => n + u[1], 0), done = units.slice(0, 4).reduce((n, u) => n + u[1], 0) + 2;

const I = (C, size = 20, o = {}) => renderToStaticMarkup(h(C, { size, strokeWidth: 2, 'aria-hidden': true, ...o }));
const short = { basics: 'Variables', 'strings-lists': 'Strings, lists', branching: 'if and else', 'for-loops': 'for loops', functions: 'Functions', 'str-methods': 'Methods', 'while-loops': 'while loops', files: 'Files', dictionaries: 'Dictionaries', classes: 'Classes', exceptions: 'Errors' };
const kw = (s) => s.replace(/("[^"]*")|\b(def|for|in|if|return)\b|\b(print|range|len)\b|\b(\d+)\b/g, (m, a, b, c, d) => `<i class="${a ? 's' : b ? 'k' : c ? 'f' : 'n'}">${m}</i>`);
const prog = (when, code, out) => `<div class="prog"><div class="ph"><span>${when}</span><button type="button" class="run" data-run>${I(Play, 14, { fill: 'currentColor' })}Run</button></div><pre>${kw(code)}</pre><div class="out" hidden>${out}</div></div>`;
const LATEST = `def total(prices):
    bill = 0
    for p in prices:
        bill += p
    return bill

print(total([4, 6, 2]))`;
const stat = (icon, n, label, cls = '') => `<div class="stat ${cls}">${icon}<div><b>${n}</b><span>${label}</span></div></div>`;
const aurora = (inner, cls = '') => `<div class="aur ${cls}"><div class="dots"></div>${inner}</div>`;
const head = (title, side = '') => `<div class="sh"><h3>${title}</h3>${side}</div>`;
const plus = `<button type="button" class="add" aria-label="Invite a friend">${I(Plus, 20)}</button>`;

const people = {
  jojo: {
    hat: 'phones', joined: 'Dec 2026', stats: [6, `${done} of ${total}`, 37, '1,340'], pics: 6, units: units.slice(1, 5).map(([k], i) => [k, i < 3 ? [3, 2, 3][i] : 0, i < 3]),
    progs: prog('Your first, December 8', 'print("Hi, I\'m Jojo")', "Hi, I'm Jojo") + prog('Your latest, today', LATEST, '12'),
    friends: `<div class="fr"><span class="face"><canvas data-draw="friend"></canvas></span><b>Maya</b><small>${I(Flame, 13, { fill: 'currentColor' })}4</small></div>${`<div class="fr">${plus}</div>`.repeat(4)}`,
    did: '4 of 11 done',
  },
  fresh: {
    hat: '', joined: 'today', stats: [1, `0 of ${total}`, 0, 10], pics: 1, units: units.slice(0, 4).map(([k]) => [k, 0, false]),
    progs: `<div class="prog empty">${I(SquareTerminal, 22)}<p>Your first working program goes here. You write it in the next part.</p><button type="button" class="go">Write it now</button></div>`,
    friends: `<div class="fr">${plus}</div>`.repeat(5),
    did: '0 of 11 done',
  },
};
const dress = `<button type="button" class="dress">${I(Shirt, 16)}Dress Pip</button>`;
const name = (p) => `<div class="who row2"><div><h2>Jojo</h2><p>@jojo · joined ${p.joined}</p></div>${dress}</div>`;
const stats = (p) => `<div class="stats">${stat(I(Flame, 22, { fill: 'currentColor' }), p.stats[0], 'day streak', 'fire')}${stat(I(GraduationCap, 22), p.stats[1], 'lessons')}${stat(I(SquareTerminal, 22), p.stats[2], 'programs')}${stat(I(Trophy, 22), p.stats[3], 'points')}</div>`;
const look = (p) => `<section>${head(p.stats[2] ? 'Look how far you’ve come' : 'Your programs')}<div class="progs">${p.progs}</div></section>`;
const pals = (p) => `<section>${head('Friend streaks')}<div class="frs">${p.friends}</div></section>`;
const pics = (p, n = 7) => `<section>${head('Streak pictures', `<span class="n">${p.pics} of 7</span>`)}<div class="pics">${Array.from({ length: n }, (_, i) => (i < p.pics ? `<canvas data-draw="day:${i}"></canvas>` : `<span class="no">${i + 1}</span>`)).join('')}</div></section>`;
const shelf = (p) => `<section>${head('Units', `<button type="button" class="n link">${p.did}${I(ChevronRight, 16)}</button>`)}<div class="units">${p.units.map(([k, st, on]) => `<figure><canvas data-draw="unit:${k}" data-stars="${st}" ${on ? '' : 'data-off="1"'}></canvas><figcaption>${short[k]}</figcaption></figure>`).join('')}</div></section>`;
const phone = (p) => `<div class="screen" data-hat="${p.hat}">${aurora(`<div class="bar"><button type="button" class="ic" aria-label="Close">${I(X, 22)}</button><button type="button" class="ic" aria-label="Settings">${I(Settings, 22)}</button></div><canvas class="me" data-draw="pip"></canvas>`, 'top')}<div class="body">${name(p)}${stats(p)}${look(p)}${pals(p)}${pics(p)}${shelf(p)}</div></div>`;

// each outfit belongs to what the unit teaches
const OUT = [['beanie', 'basics', 'Variables', 'His first hat, from your first unit.'], ['bow', 'strings-lists', 'Strings and lists', 'A bow, tied from your strings.'], ['shades', 'branching', 'if and else', 'if sunny, he wears these. else, he doesn’t.'], ['phones', 'for-loops', 'for loops', 'Headphones, for songs on repeat.'], ['chef', 'functions', 'Functions', 'A function is a recipe, so he cooks.'], ['tophat', 'str-methods', 'String methods', 'One word in, a new word out. Ta-da.'], ['propeller', 'while-loops', 'while loops', 'It spins while he’s wearing it.'], ['glasses', 'files', 'Files', 'For all that reading and writing.'], ['sleuth', 'dictionaries', 'Dictionaries', 'He looks things up by their clue.'], ['gradcap', 'classes', 'Classes', 'He finally has class.'], ['hardhat', 'exceptions', 'Errors', 'Ready when things crash.'], ['crown', '', 'a 7-day streak', 'A whole week in a row.']];
const why = (k) => OUT.find((o) => o[0] === k)[3];
const closet = `<div class="screen" data-hat="phones">${aurora(`<div class="bar"><button type="button" class="ic" aria-label="Back">${I(ArrowLeft, 22)}</button></div><canvas class="me" data-draw="pip:big"></canvas>`, 'top tall')}<div class="body"><div class="who"><h2>Dress Pip</h2><p class="note" role="status">${why('phones')}</p></div><div class="hats">${OUT.map(([k, , unit, says], i) => { const got = i < 4; return `<button type="button" class="hat" data-wear="${k}" data-why="${says}" ${got ? '' : `data-locked="${k === 'crown' ? 'Keep a 7-day streak to earn it. One more day.' : `Finish ${unit} to earn it.`}"`} aria-pressed="${k === 'phones'}"><canvas data-draw="hat:${k}"></canvas><b>${k === 'crown' ? '7-day streak' : short[OUT[i][1]]}</b><span class="mark">${got ? I(Check, 12, { strokeWidth: 3.5 }) : I(Lock, 12, { strokeWidth: 2.5 })}</span></button>`; }).join('')}</div></div></div>`;
const p = people.jojo;
const laptop = `<div class="screen wide" data-hat="phones"><div class="side">${aurora(`<div class="bar"><button type="button" class="ic" aria-label="Close">${I(X, 22)}</button><button type="button" class="ic" aria-label="Settings">${I(Settings, 22)}</button></div><canvas class="me" data-draw="pip"></canvas>`, 'top')}<div class="body">${name(p)}${stats(p)}${pals(p)}</div></div><div class="main">${look(p)}${pics(p)}${shelf({ ...p, units: units.slice(0, 6).map(([k], i) => [k, [3, 3, 2, 3, 0, 0][i], i < 4]) })}</div></div>`;

const css = `
@font-face{font-family:'Geist Variable';font-weight:100 900;src:url(data:font/woff2;base64,${font('geist/files/geist-latin-wght-normal.woff2')})}
@font-face{font-family:'Geist Mono Variable';font-weight:100 900;src:url(data:font/woff2;base64,${font('geist-mono/files/geist-mono-latin-wght-normal.woff2')})}
*{box-sizing:border-box;margin:0}body{background:#050505;color:#f5f5f5;font:16px/1.5 'Geist Variable',system-ui,sans-serif;padding:48px clamp(16px,4vw,64px) 96px;max-width:1420px;margin:auto}
.intro h1{font-size:clamp(32px,4.4vw,48px);letter-spacing:-.04em;line-height:1.08;font-weight:700}.intro p{color:#a8a8a8;max-width:62ch;margin-top:12px;font-size:17px}
.row{display:grid;grid-template-columns:repeat(3,minmax(0,390px));gap:40px 32px;justify-content:space-between;margin-top:48px;align-items:start}.cap{margin-bottom:14px}.cap b{display:block;font-size:18px;letter-spacing:-.02em}.cap span{color:#a8a8a8}
@media(max-width:1180px){.row{grid-template-columns:repeat(auto-fit,minmax(300px,390px));justify-content:center}}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;padding:0}button:focus-visible{outline:3px solid #a78bfa;outline-offset:3px}
.screen{background:#111;border:1px solid #262626;border-radius:32px;overflow:hidden}
.aur{position:relative;overflow:hidden;color:#111;background:radial-gradient(60% 60% at 12% 20%,rgb(165 180 252/.9),transparent 70%),radial-gradient(50% 55% at 40% 0%,rgb(167 139 250/.6),transparent 70%),radial-gradient(60% 60% at 66% 82%,rgb(249 168 212/.75),transparent 70%),radial-gradient(45% 55% at 96% 88%,rgb(167 139 250/.8),transparent 70%),linear-gradient(180deg,#f4e8f7,#f7dcee)}
.dots{position:absolute;inset:45% 0 0;background:radial-gradient(circle,rgb(91 33 182/.34) 1.5px,transparent 1.7px) 0 0/8px 8px;-webkit-mask:linear-gradient(transparent,#000);mask:linear-gradient(transparent,#000)}
.top{height:316px}.tall{height:372px}.bar{position:absolute;inset:14px 14px auto;display:flex;justify-content:space-between;z-index:2}.ic{width:44px;height:44px;display:grid;place-items:center;border-radius:12px}.ic:hover{background:rgb(0 0 0/.08)}
.me{position:absolute;inset:0;width:100%;height:100%}
.row2{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.dress{flex:none;height:44px;padding:0 14px;border-radius:12px;background:#f5f5f5;color:#111;font-size:15px;font-weight:600;display:flex;align-items:center;gap:8px;box-shadow:0 3px 0 #a3a3a3}.dress:active{transform:translateY(2px);box-shadow:0 1px 0 #a3a3a3}
.body{padding:24px 20px 32px}.who h2{font-size:34px;line-height:1.1;letter-spacing:-.04em;font-weight:700}.who p{color:#a8a8a8;margin-top:4px;min-height:24px}
.stats{display:grid;grid-template-columns:1fr 1fr;margin-top:20px;border:1px solid #262626;border-radius:20px;background:#1a1a1a;overflow:hidden}.stat{display:flex;gap:12px;padding:16px;color:#a78bfa}.stat svg{margin-top:3px;flex:none}.stat:nth-child(even){border-left:1px solid #262626}.stat:nth-child(n+3){border-top:1px solid #262626}.stat.fire{color:#fbbf24}.stat b{display:block;color:#f5f5f5;font-size:22px;line-height:1.25;letter-spacing:-.03em;font-variant-numeric:tabular-nums;white-space:nowrap}.stat span{display:block;color:#a8a8a8;font-size:14px;line-height:1.3}
section{margin-top:36px}.sh{display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;min-height:28px}h3{font-size:20px;letter-spacing:-.03em;font-weight:650}.n{color:#a8a8a8;font-size:15px;font-variant-numeric:tabular-nums}.link{display:flex;align-items:center;gap:2px;min-height:44px;margin:-8px 0}.link:hover{color:#f5f5f5}
.progs{display:grid;gap:12px}.prog{border:1px solid #262626;border-radius:16px;background:#151515;overflow:hidden}.ph{display:flex;align-items:center;justify-content:space-between;padding:6px 6px 6px 16px;border-bottom:1px solid #262626;color:#a8a8a8;font-size:14px}.run{height:36px;padding:0 12px;border-radius:10px;border:1px solid #1f5a35;background:#12271b;color:#4ade80;font-weight:600;font-size:14px;display:flex;align-items:center;gap:6px}
pre{font:14.5px/1.65 'Geist Mono Variable',monospace;padding:14px 16px;overflow-x:auto}pre i{font-style:normal}.s{color:#86efac}.k{color:#c4b5fd}.f{color:#93c5fd}pre .n{color:#fcd34d;font-size:inherit}
.out{border-top:1px solid #262626;padding:12px 16px;font:14.5px/1.5 'Geist Mono Variable',monospace;color:#f5f5f5;background:#0d0d0d}.out.in{animation:in .28s cubic-bezier(.22,1,.36,1)}@keyframes in{from{opacity:0;transform:translateY(-4px)}}
.empty{border-style:dashed;border-color:#363636;padding:24px 20px;color:#a8a8a8;text-align:center;display:grid;justify-items:center;gap:10px}.empty p{max-width:30ch}.go{height:48px;padding:0 22px;border-radius:12px;background:#f5f5f5;color:#111;font-weight:650;box-shadow:0 3px 0 #a3a3a3;margin-top:4px}
.frs{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}.fr{display:grid;justify-items:center;align-content:start;font-size:14px;line-height:1.3}.fr b{margin-top:8px;font-weight:600}.fr small{color:#fbbf24;font-size:14px;display:flex;align-items:center;gap:3px;font-weight:600}.face,.add{width:100%;max-width:62px;aspect-ratio:1;border-radius:50%}.face{overflow:hidden;background:#dbeafe;box-shadow:0 0 0 2px #38bdf8}.face canvas{width:100%;height:100%;display:block}.add{border:2px dashed #4a4a4a;color:#a8a8a8;display:grid;place-items:center}.add:hover{border-color:#a78bfa;color:#f5f5f5}
.pics{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.pics canvas,.no{width:100%;aspect-ratio:1;display:block}.no{border-radius:22%;border:1px solid #2f2f2f;background:#181818;color:#6f6f6f;display:grid;place-items:center;font-size:20px;font-weight:650}
.units{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.units canvas{width:100%;aspect-ratio:700/920;display:block}.units figcaption{text-align:center;font-size:13.5px;color:#a8a8a8;line-height:1.3}
.hats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:20px}.hat{position:relative;border:1px solid #2c2c2c;background:#1a1a1a;border-radius:18px;padding:6px 6px 10px;transition:border-color .15s,background .15s}.hat canvas{width:100%;aspect-ratio:1.15;display:block;border-radius:12px;background:linear-gradient(160deg,#ddd6fe,#fbdcee);margin-bottom:8px}.hat b{font-size:14px;font-weight:600}.hat[data-locked] canvas{background:#d6d6d6;filter:grayscale(1) brightness(.42)}.hat[data-locked] b{color:#a8a8a8}.hat[aria-pressed=true]{border-color:#a78bfa;background:#241d3a;box-shadow:0 0 0 1px #a78bfa}.mark{position:absolute;right:11px;top:11px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#2b2b2b;color:#a8a8a8}.hat:not([data-locked]) .mark{background:#a78bfa;color:#14092b}
.wide{display:grid;grid-template-columns:380px 1fr;margin-top:14px}.side{border-right:1px solid #262626}.main{padding:0 36px 36px}.main .progs{grid-template-columns:1fr 1.35fr;align-items:start}.main .pics{grid-template-columns:repeat(7,1fr)}.main .units{grid-template-columns:repeat(6,1fr)}.lap{margin-top:72px}@media(max-width:1000px){.wide{grid-template-columns:1fr}.side{border:0}.main{padding:0 20px 32px}.main .progs{grid-template-columns:1fr}.main .pics{grid-template-columns:repeat(4,1fr)}.main .units{grid-template-columns:repeat(3,1fr)}}
@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
const cap = (a, b) => `<div class="cap"><b>${a}</b><span>${b}</span></div>`;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Your profile, a storyboard</title><style>${css}</style>
<header class="intro"><h1>Your profile</h1><p>Opens from your picture at the top of the app. Press Run, or dress Pip. Jojo, Maya and the numbers are examples.</p></header>
<div class="row"><div>${cap('Two weeks in', 'What Jojo sees')}${phone(people.jojo)}</div><div>${cap('The first day', 'What a brand-new student sees')}${phone(people.fresh)}</div><div>${cap('Dress Pip', 'Each unit earns the outfit that fits it')}${closet}</div></div>
<div class="lap">${cap('On a laptop', 'Same page, side by side')}${laptop}</div><script>${js.replaceAll('</script', '<\\/script')}</script></html>`;
writeFileSync(process.argv[2], html);
console.log(Math.round(html.length / 1024), 'KB', done, 'of', total);
