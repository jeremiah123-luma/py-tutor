// node scripts/moments/build.mjs out.html : the storyboard as one file that opens anywhere.
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const top = new URL('../..', import.meta.url).pathname;
const here = new URL('.', import.meta.url).pathname, art = `${here}../../public/pip-3d/`;
const out = await build({ configFile: false, root: top, publicDir: false, logLevel: 'error', plugins: [react(), tailwindcss()], build: { write: false, rollupOptions: { input: `${here}index.html` }, target: 'safari16', assetsInlineLimit: 1e9, cssCodeSplit: false, modulePreload: false } });
const files = out.output, js = files.find((f) => f.type === 'chunk').code, css = String(files.find((f) => f.fileName.endsWith('.css')).source);
const pics = Object.fromEntries(readdirSync(art).filter((f) => f.endsWith('.webp')).map((f) => [f.slice(0, -5), `data:image/webp;base64,${readFileSync(art + f).toString('base64')}`]));
const safe = (s) => s.replaceAll('</script', '<\\/script');
const html = readFileSync(`${here}index.html`, 'utf8').replace('</head>', () => `<style>${css}</style></head>`).replace(/<script.*<\/script>/, () => `<script>PIP_ART=${JSON.stringify(pics)}</script><script type="module">${safe(js)}</script>`);
writeFileSync(process.argv[2], html);
console.log(Math.round(html.length / 1024), 'KB');
