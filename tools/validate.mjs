// Makes 200 puzzles for every level of every finished game and checks that each one can be solved
// and has exactly one right answer. Run before every push:  node tools/validate.mjs
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeMaze, mazeSpec, canMove, neighbor, DIRS, nextRoute } from '../js/games/maze.gen.js';
import { makeRover, roverSpec, run, solve, extraCards, isArrow } from '../js/games/rover.gen.js';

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

function checkRover(level, seed) {
  const p = makeRover(level, seed), s = roverSpec(level), tag = `rover level ${level} seed ${seed}`;
  if (p.kind === 'trace') {
    const e = run({ ...p, goal: -1 }, p.given);
    if (e.end !== 'short' || e.at !== p.answer || p.answer === p.start) fail(`${tag}: bad answer`);
    return;
  }
  const best = solve(p, extraCards(p));
  if (!best || run(p, best).end !== 'win') return fail(`${tag}: no answer`);
  if (best.length > p.slots) fail(`${tag}: answer does not fit`);
  if (best.length < s.min || best.length > s.max) fail(`${tag}: wrong length`);
  if (p.kind === 'fix') {
    if (run(p, p.given).end === 'win') fail(`${tag}: nothing to fix`);
    let fixes = 0;
    p.given.forEach((_, i) => { for (const w of 'UDLR') { const t = p.given.slice(); t[i] = w; if (run(p, t).end === 'win') fixes++; } });
    if (fixes !== 1) fail(`${tag}: ${fixes} ways to fix it`);
  }
  if (p.kind === 'repeat' && solve(p).length <= p.slots) fail(`${tag}: repeat card not needed`);
  if (p.kind === 'wall' && solve(p, ['x3']).length <= p.slots) fail(`${tag}: wall card not needed`);
  if (p.kind === 'jobs' && !best.every(isArrow)) fail(`${tag}: odd card`);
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
  'Robot Rover': checkRover,
};
for (const [name, check] of Object.entries(games)) {
  const t = Date.now(), before = bad;
  for (let level = 1; level <= 30; level++) for (let i = 0; i < PER_LEVEL; i++) check(level, level * 100003 + i * 7919 + 1);
  console.log(`${bad === before ? 'ok  ' : 'BAD '} ${name}: 30 levels x ${PER_LEVEL} puzzles, ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
checkFiles();
console.log(bad ? `\n${bad} problems found.` : '\nAll good.');
process.exit(bad ? 1 : 0);
