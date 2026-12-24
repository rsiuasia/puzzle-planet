// Writes files.js, the list of files the service worker keeps for offline play,
// and the list of code files in index.html, so the browser gets them all at once.
// Run after adding or removing a file:  node tools/list-files.mjs
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const out = ['index.html', 'style.css', 'manifest.json'];
const walk = (dir) => readdirSync(dir).sort().forEach((f) => { const p = `${dir}/${f}`; statSync(p).isDirectory() ? walk(p) : out.push(p); });
['js', 'data', 'content', 'fonts', 'icons', 'art'].filter((d) => existsSync(d)).forEach(walk);
const list = out.filter((f) => !/\.(txt|md)$/.test(f) && f !== 'icons/icon-1024.png');
writeFileSync('files.js', `// Made by tools/list-files.mjs. Do not edit by hand.\nself.FILES = ${JSON.stringify(list, null, 1)};\n`);
const page = readFileSync('index.html', 'utf8'), links = list.filter((f) => f.startsWith('js/')).map((f) => `<link rel="modulepreload" href="./${f}">`).join('\n');
writeFileSync('index.html', page.replace(/(<!-- code:.*-->\r?\n)[^]*?(<!-- end of code -->)/, (_, a, b) => a + links + '\n' + b));
console.log(`${list.length} files listed`);
