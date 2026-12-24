// Makes 200 puzzles for every level of every finished game and checks that each one can be solved
// (a maze has exactly one right road, an ice puzzle has the promised number of slides). Run before every push:  node tools/validate.mjs
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeMaze, mazeSpec, canMove, neighbor, DIRS, nextRoute } from '../js/games/maze.gen.js';
import { makeSlide, slideSpec, slide, startState, solveSlide, isWin, neverStuck, allMatter } from '../js/games/slide.gen.js';

const PER_LEVEL = 200;
let bad = 0;
const fail = (msg) => { bad++; if (bad <= 20) console.log('  FAIL', msg); };

// Counts different roads from start to the exit that never cross themselves (stops at 2).
function countRoads(p) {
  let found = 0;
  const on = new Uint8Array(p.n * p.n);
  const stack = [[p.start, 0]];
  on[p.start] = 1;
  while (stack.length && found < 2) {
    const top = stack[stack.length - 1], [c, i] = top;
    if (c === p.goal) { found++; on[c] = 0; stack.pop(); continue; }
    if (i === 4) { on[c] = 0; stack.pop(); continue; }
    top[1]++;
    const b = neighbor(p.n, c, DIRS[i]);
    if (b >= 0 && !on[b] && canMove(p, c, b, true)) { on[b] = 1; stack.push([b, 0]); }
  }
  return found;
}

// Plays the maze by always following the hint. It must pick everything up and reach the exit.
function playMaze(p) {
  let trail = [p.start];
  const got = [];
  for (let guard = 0; guard < 6; guard++) {
    const route = nextRoute(p, trail, got);
    if (!route.length) return false;
    for (const c of route.slice(1)) {
      const k = trail.indexOf(c);
      if (k >= 0) trail = trail.slice(0, k + 1);
      else {
        const hasKey = !p.gate || p.items.every((it, i) => it.t !== 'key' || got.includes(i));
        if (!canMove(p, trail[trail.length - 1], c, hasKey)) return false;
        trail.push(c);
      }
      p.items.forEach((it, i) => { if (it.c === c && !got.includes(i)) got.push(i); });
    }
    if (trail[trail.length - 1] === p.goal && got.length === p.items.length) return true;
  }
  return false;
}

function checkMaze(level, seed, device) {
  const p = makeMaze(level, seed, device), tag = `maze ${device} level ${level} seed ${seed}`;
  const spec = mazeSpec(level, device);
  if (p.n !== spec.n) fail(`${tag}: wrong size`);
  if (countRoads(p) !== 1) fail(`${tag}: not exactly one road`);
  if (!playMaze(p)) fail(`${tag}: cannot be finished`);
  const want = { gems: 3, key: 1 };
  for (const [k, t] of [['gems', 'gem'], ['key', 'key']]) {
    if (p.items.filter((i) => i.t === t).length !== (spec.extras.includes(k) ? want[k] : 0)) fail(`${tag}: wrong ${k}`);
  }
  if (p.gate) { // the gate must really block the road until the key is found
    const seen = new Set([p.start]);
    for (const c of seen) for (const d of DIRS) { const b = neighbor(p.n, c, d); if (b >= 0 && canMove(p, c, b, false)) seen.add(b); }
    if (seen.has(p.goal)) fail(`${tag}: gate can be skipped`);
    if (!seen.has(p.items.find((i) => i.t === 'key').c)) fail(`${tag}: key is behind the gate`);
  }
  if (JSON.stringify(makeMaze(level, seed, device)) !== JSON.stringify(p)) fail(`${tag}: seed does not repeat`);
}

function checkSlide(level, seed) {
  const p = makeSlide(level, seed), spec = slideSpec(level), tag = `slide level ${level} seed ${seed}`;
  const ways = solveSlide(p);
  if (!ways) return fail(`${tag}: no answer`);
  if (ways.length !== p.best || p.best < spec.min || p.best > spec.max) fail(`${tag}: wrong length ${ways.length}`);
  const end = ways.reduce((s, w) => slide(p, s, w), startState(p)); // play the answer
  if (!isWin(p, end)) fail(`${tag}: answer does not reach the crystal`);
  const extras = [...Object.keys(p.turns).map(Number), ...p.cracks, ...(p.wrench == null ? [] : [p.wrench])];
  if ((p.wrench != null) !== spec.extras.includes('w') || !!Object.keys(p.turns).length !== spec.extras.includes('t') || !!p.cracks.length !== spec.extras.includes('c')) fail(`${tag}: wrong things on the ice`);
  const cells = [p.start, p.goal, ...p.rocks, ...extras];
  if (new Set(cells).size !== cells.length || cells.some((c) => c < 0 || c >= p.n * p.n)) fail(`${tag}: two things in one place`);
  if (!allMatter(p)) fail(`${tag}: something on the ice is not needed`);
  if (level <= 6 && !neverStuck(p)) fail(`${tag}: can get stuck`);
  if (JSON.stringify(makeSlide(level, seed)) !== JSON.stringify(p)) fail(`${tag}: seed does not repeat`);
  return null;
}

// The offline list in files.js must match what is really in the folder.
function checkFiles() {
  const listed = new Set(JSON.parse(readFileSync('files.js', 'utf8').match(/\[[\s\S]*\]/)[0].replace(/,\s*\]/, ']')));
  const real = ['index.html', 'style.css', 'manifest.json'];
  const walk = (dir) => readdirSync(dir).forEach((f) => { const path = `${dir}/${f}`; statSync(path).isDirectory() ? walk(path) : real.push(path); });
  ['js', 'art', 'icons', 'fonts', 'content', 'data'].filter((d) => existsSync(d)).forEach(walk);
  const skip = (f) => /\.(txt|md)$/.test(f) || f === 'icons/icon-1024.png';
  real.filter((f) => !skip(f) && !listed.has(f)).forEach((f) => fail(`files.js is missing ${f}. Run: node tools/list-files.mjs`));
  [...listed].filter((f) => !real.includes(f)).forEach((f) => fail(`files.js lists ${f}, but it does not exist`));
}

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const games = {
  'Maze Moon (iPad)': (l, s) => checkMaze(l, s, 'pad'),
  'Maze Moon (iPhone)': (l, s) => checkMaze(l, s, 'phone'),
  'Ice Slide': checkSlide,
};
for (const [name, check] of Object.entries(games)) {
  const t = Date.now(), before = bad;
  for (let level = 1; level <= 30; level++) for (let i = 0; i < PER_LEVEL; i++) check(level, level * 100003 + i * 7919 + 1);
  console.log(`${bad === before ? 'ok  ' : 'BAD '} ${name}: 30 levels x ${PER_LEVEL} puzzles, ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
checkFiles();
console.log(bad ? `\n${bad} problems found.` : '\nAll good.');
process.exit(bad ? 1 : 0);
