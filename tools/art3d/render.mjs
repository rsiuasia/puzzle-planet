// Makes the newer pictures again. Only needed when objects.js changes; the game uses the finished .webp files.
//   In an empty folder outside the game: npm i three playwright, npx playwright install chromium
//   node <game>/tools/art3d/render.mjs <that folder> <folder for the .png files> [name …]     then turn them into 256 x 256 .webp files in art/
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const [, , tools, out, ...only] = process.argv, here = dirname(fileURLToPath(import.meta.url));
const { chromium } = createRequire(resolve(tools, 'x.js'))('playwright');
const server = createServer(async (q, r) => {
  const file = q.url.startsWith('/three/') ? join(resolve(tools), 'node_modules', q.url) : join(here, q.url);
  try { const d = await readFile(file); r.writeHead(200, { 'content-type': file.endsWith('.html') ? 'text/html' : 'text/javascript' }); r.end(d); } catch { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await browser.newPage();
page.on('pageerror', (e) => console.log(String(e))); page.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await page.goto(`http://127.0.0.1:${server.address().port}/page.html`); await page.waitForFunction(() => window.names);
const names = (await page.evaluate(() => window.names)).filter((n) => !only.length || only.includes(n));
for (const n of names) { try { await writeFile(join(out, n + '.png'), Buffer.from((await page.evaluate((x) => window.draw(x), n)).split(',')[1], 'base64')); } catch (e) { console.log(n, String(e).slice(0, 200)); } }
console.log(names.length, 'pictures'); await browser.close(); server.close();
