// Ice Slide puzzles and the ice itself. No screen code here.
//
// The rover slides until a rock, a hole or the edge stops it. Puzzle p:
// n, start, goal, rocks [cell], wrench (cell or null), turns { cell: way }, cracks [cell], best (fewest slides).
// State: { at, got (has the wrench), holes (one bit for each crack that broke) }.
import { rng } from '../rng.js';

export const WAYS = ['U', 'D', 'L', 'R'];
const STEP = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
export const WAY_NAME = { U: 'up', D: 'down', L: 'left', R: 'right' };

// n = size, [min, max] = fewest slides, extras: w wrench, t turn tiles, c cracked ice.
const SPEC = [null,
  [6, 3, 3], [6, 4, 4], [7, 4, 5], [7, 5, 5], [7, 6, 6], [8, 6, 7], [8, 7, 8], [8, 8, 9],
  [7, 5, 6, 'w'], [7, 6, 7, 'w'], [8, 7, 8, 'w'], [8, 8, 9, 'w'], [8, 9, 10, 'w'], [8, 10, 11, 'w'],
  [7, 4, 5, 't'], [7, 5, 6, 't'], [8, 6, 7, 't'], [8, 7, 8, 't'], [8, 8, 9, 't'], [8, 9, 10, 't'],
  [7, 4, 5, 'c'], [7, 5, 6, 'c'], [8, 7, 8, 'c'], [8, 8, 9, 'c'], [8, 9, 10, 'c'],
  [8, 9, 10, 'wt'], [8, 10, 11, 'wc'], [8, 10, 12, 'tc'], [9, 11, 13, 'wtc'], [9, 12, 15, 'wtc'],
];
export function slideSpec(level) {
  const [n, min, max, extras = ''] = SPEC[level];
  return { n, min, max, extras, kind: extras.length > 1 ? 'mix' : { '': 'plain', w: 'wrench', t: 'turn', c: 'crack' }[extras] };
}

export const startState = (p) => ({ at: p.start, got: p.wrench == null, holes: 0 });

// One slide. path = every cell crossed, in order. An empty path means the way is blocked.
export function slide(p, s, way) {
  const path = [];
  let { at, got, holes } = s, w = way;
  for (;;) {
    const x = (at % p.n) + STEP[w][0], y = Math.floor(at / p.n) + STEP[w][1], to = y * p.n + x;
    if (x < 0 || y < 0 || x >= p.n || y >= p.n || p.rocks.includes(to)) break;
    const k = p.cracks.indexOf(to);
    if (k >= 0 && holes & (1 << k)) break;
    const under = p.cracks.indexOf(at);
    if (under >= 0) holes |= 1 << under; // cracked ice breaks when the rover leaves it
    at = to; path.push(at);
    if (at === p.wrench) got = true;
    if (p.turns[at]) w = p.turns[at];
    if (path.length > 120) return { path, loop: true, at, got, holes };
  }
  return { path, at, got, holes };
}
export const isWin = (p, s) => s.got && s.at === p.goal;
const keyOf = (p, s) => s.at + p.n * p.n * ((s.got ? 1 : 0) + 2 * s.holes);

// Every state that can be reached, nearest first. null when turn tiles make an endless loop.
export function explore(p, from = startState(p)) {
  const list = [{ s: from, d: 0, prev: -1, way: null, next: [] }], seen = new Map([[keyOf(p, from), 0]]);
  for (let i = 0; i < list.length; i++) {
    if (isWin(p, list[i].s)) continue;
    for (const way of WAYS) {
      const s = slide(p, list[i].s, way);
      if (s.loop) return null;
      if (!s.path.length) continue;
      const k = keyOf(p, s);
      if (!seen.has(k)) { seen.set(k, list.length); list.push({ s, d: list[i].d + 1, prev: i, way, next: [] }); }
      list[i].next.push(seen.get(k));
    }
  }
  return list;
}
// Shortest list of ways from a state to the crystal, or null when there is no way any more.
export function solveSlide(p, from) {
  const list = explore(p, from), end = list?.findIndex((e) => isWin(p, e.s));
  if (!list || end < 0) return null;
  const ways = [];
  for (let i = end; list[i].prev >= 0; i = list[i].prev) ways.unshift(list[i].way);
  return ways;
}
const length = (p) => solveSlide(p)?.length ?? 99;

// True when no slide can spoil the puzzle.
export function neverStuck(p) {
  const list = explore(p), ok = list.map((e) => isWin(p, e.s));
  for (let more = true; more;) { more = false; list.forEach((e, i) => { if (!ok[i] && e.next.some((j) => ok[j])) { ok[i] = true; more = true; } }); }
  return ok.every(Boolean);
}
// Each new thing on the ice must change the answer, or it is only decoration.
export function allMatter(p) {
  return (p.wrench == null || length({ ...p, wrench: null }) <= p.best - 2)
    && (!Object.keys(p.turns).length || length({ ...p, turns: {} }) !== p.best)
    && (!p.cracks.length || length({ ...p, cracks: [] }) !== p.best);
}

export const lookOf = (p) => ({ id: JSON.stringify([p.start, p.goal, p.rocks.slice().sort((a, b) => a - b), p.wrench, p.turns, p.cracks]) }); // for fresh.js
export function makeSlide(level, seed) {
  const spec = slideSpec(level), { n, min, max, extras } = spec, r = rng(seed), all = n * n;
  const has = (k) => extras.includes(k);
  for (;;) {
    const cells = r.shuffle([...Array(all).keys()]);
    let p = {
      level, seed, n, start: cells.pop(), goal: -1, rocks: cells.splice(0, Math.round(all * (0.15 + r.next() * 0.07))),
      wrench: has('w') ? cells.pop() : null, turns: {}, cracks: has('c') ? cells.splice(0, extras.length > 1 ? 3 : 4) : [], best: 0,
    };
    if (has('t')) for (const c of cells.splice(0, 3)) p.turns[c] = r.pick(WAYS);
    let score = -1;
    for (let i = 0; i < 160; i++) { // change one small thing at a time, keep what is not easier
      const q = i ? change(p, r) : p, list = explore({ ...q, goal: -1 });
      if (!list) continue;
      const far = new Map(); // fewest slides to stop on each cell with everything in hand
      for (const e of list) if (e.s.got && !far.has(e.s.at)) far.set(e.s.at, e.d);
      far.delete(q.start); far.delete(q.wrench);
      for (const c of [...q.cracks, ...Object.keys(q.turns)]) far.delete(+c);
      const top = Math.max(0, ...far.values());
      if (top < score) continue;
      p = q; score = top;
      if (top < min) continue;
      const goals = r.shuffle([...far].filter(([, d]) => d >= min && d <= max));
      for (const [goal, d] of goals.slice(0, 3)) {
        const done = { ...p, goal, best: d };
        const room = explore(done).length; // enough wrong ways to make him think
        if (room >= d * 1.8 && allMatter(done) && (level > 6 || neverStuck(done))) return done;
      }
    }
  }
}
function change(p, r) {
  const q = { ...p, rocks: p.rocks.slice(), turns: { ...p.turns }, cracks: p.cracks.slice() };
  const used = new Set([q.start, q.wrench, ...q.rocks, ...q.cracks, ...Object.keys(q.turns).map(Number)]);
  let free; do free = r.int(q.n * q.n); while (used.has(free));
  const roll = r.next(), turns = Object.keys(q.turns);
  if (roll < 0.6) q.rocks[r.int(q.rocks.length)] = free;
  else if (roll < 0.7) q.start = free;
  else if (roll < 0.8 && q.wrench != null) q.wrench = free;
  else if (roll < 0.9 && turns.length) { delete q.turns[r.pick(turns)]; q.turns[free] = r.pick(WAYS); }
  else if (q.cracks.length) q.cracks[r.int(q.cracks.length)] = free;
  else q.rocks[r.int(q.rocks.length)] = free;
  return q;
}
