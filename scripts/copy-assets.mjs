// Self-hosts runtime assets (same origin, no CDN): Pyodide.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
const copy = (from, to, files) => {
  mkdirSync(to, { recursive: true });
  for (const f of files) cpSync(`${from}/${f}`, `${to}/${f}`);
};
copy('node_modules/pyodide', 'public/pyodide', ['pyodide.asm.mjs', 'pyodide.asm.wasm', 'pyodide.mjs', 'python_stdlib.zip', 'pyodide-lock.json']);
console.log('runtime assets copied');

// Which commit this build is, served at /version.json: the daily check on GitHub tests the live site with the
// tests from the same commit, so a newer push that isn't deployed yet can't make it fail.
const git = (cmd) => {
  try {
    return execSync(cmd, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return '';
  }
};
const sha = git('git rev-parse HEAD');
const dirty = git('git status --porcelain') !== '';
writeFileSync('public/version.json', JSON.stringify({ sha: sha ? sha + (dirty ? '-dirty' : '') : 'unknown', builtAt: new Date().toISOString() }) + '\n');
