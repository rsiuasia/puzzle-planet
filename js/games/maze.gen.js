// Maze Moon puzzles. No screen code here, so tools/validate.mjs can test it.
//
// A cell is a number: row * n + column. `open` holds one number per cell, a sum of the
// sides that are open: 1 = up, 2 = right, 4 = down, 8 = left.
import { rng } from '../rng.js';

export const DIRS = [
  { bit: 1, back: 4, dx: 0, dy: -1 }, { bit: 2, back: 8, dx: 1, dy: 0 },
  { bit: 4, back: 1, dx: 0, dy: 1 }, { bit: 8, back: 2, dx: -1, dy: 0 },
];

// Size and extras for each level. "pad" is iPad, "phone" is iPhone.
export function mazeSpec(level, device = 'pad') {
  const pad = level <= 3 ? 10 : level <= 5 ? 12 : level <= 7 ? 13 : level <= 8 ? 14 : level <= 18 ? 16 : level <= 24 ? 18 : 20;
  const phone = level <= 3 ? 7 : level <= 5 ? 8 : level <= 8 ? 9 : level <= 24 ? 10 : 11;
  const extras = {
    14: ['gems'], 15: ['gems'], 16: ['gems'], 17: ['key'], 18: ['key'], 19: ['doors'], 20: ['doors'],
    21: ['gems'], 22: ['doors', 'gems'], 23: ['key'], 24: ['key', 'gems'], 25: ['doors'], 26: ['doors', 'gems'],
    27: ['key', 'doors'], 28: ['key', 'gems'], 29: ['key', 'gems', 'doors'], 30: ['key', 'gems', 'doors'],
  }[level] || [];
  const band = [[1, 3], [4, 8], [9, 18], [19, 24], [25, 30]].find(([a, b]) => level >= a && level <= b);
  let hard = (level - band[0]) / (band[1] - band[0]);
  if (device === 'phone' && level >= 19) hard = 0.75 + hard * 0.25; // same size, longer paths
  return { n: device === 'phone' ? phone : pad, extras, hard };
}

export function neighbor(n, c, d) {
  const x = (c % n) + d.dx, y = Math.floor(c / n) + d.dy;
  return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
}
export const dirBetween = (n, a, b) => DIRS.find((d) => neighbor(n, a, d) === b);

// Can the rover drive from a to b (side by side cells)?
export function canMove(p, a, b, hasKey) {
  const d = dirBetween(p.n, a, b);
  if (!d || !(p.open[a] & d.bit)) return false;
  if (p.doors.some((o) => o.a === b && o.b === a)) return false; // wrong way through a one-way door
  if (!hasKey && p.gate && ((p.gate.a === a && p.gate.b === b) || (p.gate.a === b && p.gate.b === a))) return false;
  return true;
}
export const openings = (p, c) => DIRS.filter((d) => p.open[c] & d.bit).length;

function carve(r, n) {
  const open = new Array(n * n).fill(0), seen = new Uint8Array(n * n);
  const stack = [r.int(n * n)];
  seen[stack[0]] = 1;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const free = DIRS.filter((d) => { const b = neighbor(n, c, d); return b >= 0 && !seen[b]; });
    if (!free.length) { stack.pop(); continue; }
    const d = r.pick(free), b = neighbor(n, c, d);
    open[c] |= d.bit; open[b] |= d.back; seen[b] = 1; stack.push(b);
  }
  return open;
}

function tree(open, n, start) {
  const parent = new Int32Array(n * n).fill(-1), depth = new Int32Array(n * n), order = [start];
  parent[start] = start;
  for (let i = 0; i < order.length; i++) {
    const c = order[i];
    for (const d of DIRS) if (open[c] & d.bit) {
      const b = neighbor(n, c, d);
      if (parent[b] < 0) { parent[b] = c; depth[b] = depth[c] + 1; order.push(b); }
    }
  }
  return { parent, depth, order };
}

function measure(open, n, start, goal) {
  const t = tree(open, n, start), path = [goal];
  while (path[path.length - 1] !== start) path.push(t.parent[path[path.length - 1]]);
  path.reverse();
  // attach[c]: where on the main path the side road to c begins. off[c]: how far c is from the path.
  const attach = new Int32Array(n * n).fill(-1), off = new Int32Array(n * n);
  path.forEach((c, i) => { attach[c] = i; });
  for (const c of t.order) if (attach[c] < 0) { attach[c] = attach[t.parent[c]]; off[c] = off[t.parent[c]] + 1; }
  const bits = (v) => (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1) + ((v >> 3) & 1);
  const junctions = path.filter((c) => bits(open[c]) > 2).length;
  const deepest = new Int32Array(path.length);
  for (let c = 0; c < n * n; c++) deepest[attach[c]] = Math.max(deepest[attach[c]], off[c]);
  const falseRoads = deepest.reduce((s, v) => s + Math.min(v, n), 0);
  const deadEnds = t.order.filter((c) => off[c] > 0 && bits(open[c]) === 1);
  return { path, attach, off, deadEnds, score: path.length + junctions * 2 + falseRoads * 0.35 };
}

export const lookOf = (p) => ({ id: p.open.join('') }); // for fresh.js
export function makeMaze(level, seed, device = 'pad') {
  const { n, extras, hard } = mazeSpec(level, device);
  const r = rng(seed);
  for (;;) {
    const p = attempt(r, level, n, extras, hard);
    if (p) return { ...p, level, seed };
  }
}

function attempt(r, level, n, extras, hard) {
  const start = 0, goal = n * n - 1;
  // Make several mazes and take the one with the difficulty this level wants.
  const pool = [];
  for (let i = 0; i < 14; i++) { const open = carve(r, n); pool.push({ open, ...measure(open, n, start, goal) }); }
  pool.sort((a, b) => a.score - b.score);
  const { open, path, attach, off, deadEnds } = pool[Math.round(2 + hard * 10)];
  const p = { n, open, start, goal, items: [], gate: null, doors: [] };
  const used = new Set([start, goal]);

  let gateAt = -1;
  if (extras.includes('key')) {
    gateAt = Math.floor(path.length * (0.45 + r.next() * 0.3));
    p.gate = { a: path[gateAt], b: path[gateAt + 1] };
    const spots = deadEnds.filter((c) => attach[c] < gateAt && attach[c] > 1 && off[c] >= 2);
    if (!spots.length) return null;
    const c = r.pick(spots);
    p.items.push({ t: 'key', c }); used.add(c);
  }
  if (extras.includes('gems')) {
    for (let k = 0; k < 3; k++) { // one in each third of the trip
      const lo = (path.length * k) / 3, hi = (path.length * (k + 1)) / 3;
      const spots = deadEnds.filter((c) => !used.has(c) && attach[c] >= lo && attach[c] < hi && off[c] <= n);
      const onPath = path.filter((c, i) => !used.has(c) && i >= Math.max(lo, 2) && i < hi - 1);
      const from = spots.length ? spots : onPath;
      if (!from.length) return null;
      const c = r.pick(from);
      p.items.push({ t: 'gem', c }); used.add(c);
    }
  }
  if (extras.includes('doors')) {
    // One door on the right road shows how doors work.
    const at = 3 + r.int(Math.max(1, Math.floor(path.length / 3)));
    if (at === gateAt) return null;
    p.doors.push({ a: path[at], b: path[at + 1] });
    // Two more doors look like short cuts, but they only open from the far side.
    const cuts = [];
    for (let c = 0; c < n * n; c++) for (const d of [DIRS[1], DIRS[2]]) {
      const b = neighbor(n, c, d);
      if (b < 0 || open[c] & d.bit) continue;
      const [u, v] = attach[c] > attach[b] ? [c, b] : [b, c];
      if (attach[u] - attach[v] >= n * 0.6 && u !== goal && v !== start) cuts.push([u, v]);
    }
    let made = 0;
    for (const [u, v] of r.shuffle(cuts)) {
      if (made === 2) break;
      if (p.doors.some((o) => [o.a, o.b].some((c) => c === u || c === v))) continue;
      const d = dirBetween(n, u, v);
      open[u] |= d.bit; open[v] |= d.back;
      p.doors.push({ a: u, b: v }); made++;
    }
    if (made < 2) return null;
  }
  return p;
}

// Shortest way to the next thing he needs. Driving back along his own trail is always allowed.
export function nextRoute(p, trail, got) {
  const cur = trail[trail.length - 1];
  const left = p.items.map((it, i) => ({ ...it, i })).filter((it) => !got.includes(it.i));
  const hasKey = !p.gate || !left.some((it) => it.t === 'key');
  const targets = new Set(left.length ? left.map((it) => it.c) : [p.goal]);
  const back = new Set();
  for (let i = 1; i < trail.length; i++) back.add(trail[i] + '>' + trail[i - 1]);
  const from = new Map([[cur, -1]]), queue = [cur];
  for (const c of queue) {
    if (targets.has(c) && c !== cur) {
      const route = [c];
      while (from.get(route[0]) !== -1) route.unshift(from.get(route[0]));
      return route;
    }
    for (const d of DIRS) {
      const b = neighbor(p.n, c, d);
      if (b >= 0 && !from.has(b) && (canMove(p, c, b, hasKey) || back.has(c + '>' + b))) { from.set(b, c); queue.push(b); }
    }
  }
  return [];
}
