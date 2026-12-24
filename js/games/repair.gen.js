// Rocket Repair puzzles. No screen code here.
import { rng } from '../rng.js';
import { PIECES, PICTURES, TURNS, cellsOf, fill, corners, onGrid, shared, area } from './tangram.js';

// pieces to place, lines inside the picture, pieces are turned, the slanted piece may be flipped (2: always)
const BANDS = [[2, 3, 1, 0, 0], [4, 4, 1, 0, 0], [6, 4, 1, 1, 0], [8, 5, 1, 1, 1], [10, 7, 1, 1, 1], [12, 4, 0, 1, 1], [14, 5, 0, 1, 1], [18, 6, 0, 1, 1], [24, 7, 0, 1, 1], [30, 7, 0, 1, 2]];
export function repairSpec(level) { const [, pieces, inner, turned, flipped] = BANDS.find(([to]) => level <= to); return { pieces, inner: !!inner, turned: !!turned, flipped }; }

const text = (v) => Math.round(v * 1000);
const looks = (shape, a) => corners(shape, { r: a.r, f: a.f }).map((p) => p.map(text).join()).sort().join(' ');
export const sameTurn = (shape, a, b) => looks(shape, a) === looks(shape, b);
// Mirrors a piece left to right. Only the slanted piece needs a real flip; the others just turn.
export function flip(shape, { r, f }) {
  const to = { r: (8 - r) % 8, f: !f };
  if (shape === 'slant') return to;
  for (let k = 0; k < 8; k++) if (sameTurn(shape, { r: k, f: false }, to)) return { r: k, f: false };
  return to;
}

export function makeRepair(level, seed, picture = level - 1) {
  const spec = repairSpec(level), R = rng(seed), { name, parts } = PICTURES[picture], mirror = level > 10 && R.int(2) === 1;
  const shape = mirror ? parts.map((p) => p.map(([x, y]) => [-x, y])) : parts, cells = shape.flatMap(cellsOf);
  const answer = fill(cells, R.shuffle([0, 1, 2, 3, 4, 5, 6]), R.shuffle).sort((a, b) => a.id - b.id);
  // Always leave a big piece to place, and one of the smaller ones.
  const order = R.shuffle([0, 1]).slice(0, 1).concat(R.shuffle([2, 6]).slice(0, 1)), open = [...order, ...R.shuffle([0, 1, 2, 3, 4, 5, 6].filter((i) => !order.includes(i)))].slice(0, spec.pieces);
  const start = PIECES.map(({ shape: k }, id) => {
    const a = answer[id];
    if (!open.includes(id)) return { r: a.r, f: a.f, x: a.x, y: a.y, on: true };
    let { r, f } = a;
    if (spec.turned) r = (r + R.range(1, TURNS[k] - 1)) % 8;
    if (k === 'slant' && (spec.flipped === 2 || (spec.flipped && R.int(2)))) f = !f;
    return { r, f, x: 0, y: 0, on: false };
  });
  const xs = shape.flat().map((p) => p[0]), ys = shape.flat().map((p) => p[1]);
  return { ...spec, level, picture, name, cells, answer, open: open.sort((a, b) => a - b), start, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}

export const polyOf = (id, at) => corners(PIECES[id].shape, at);
// Does piece `id` lie inside the picture without covering another piece?
export function fitsAt(q, id, at, pieces) {
  const p = polyOf(id, at), all = Math.abs(area(p));
  if (q.answer.reduce((s, a) => s + shared(p, polyOf(a.id, a)), 0) < all - 0.06) return false;
  return pieces.every((o, i) => i === id || !o.on || shared(p, polyOf(i, o)) < 0.06);
}
// Moves a dropped piece to the nearest place where its corners meet the picture. null: it fits nowhere near.
export function snap(q, id, at, pieces, reach = 1.15) {
  const targets = new Map(), add = (x, y) => targets.set(`${text(x)},${text(y)}`, [x, y]);
  q.answer.forEach((a) => { const p = polyOf(a.id, a); p.forEach(([x, y]) => add(x, y)); });
  q.cells.forEach((c) => { const [x, y] = c.split(',').map(Number); add(x, y); add(x + 1, y); add(x, y + 1); add(x + 1, y + 1); });
  pieces.forEach((o, i) => { if (o.on && i !== id) polyOf(i, o).forEach(([x, y]) => add(x, y)); });
  const moves = new Map();
  for (const [cx, cy] of polyOf(id, at)) for (const [x, y] of targets.values()) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy); if (d <= reach) moves.set(`${text(dx)},${text(dy)}`, { d, dx, dy }); }
  for (const m of [...moves.values()].sort((a, b) => a.d - b.d)) { const to = { ...at, x: at.x + m.dx, y: at.y + m.dy }; if (fitsAt(q, id, to, pieces)) return to; }
  return null;
}
// What to do next: { id, at } a piece and its place, or { move: id } a piece that is in the way.
export function nextStep(q, pieces, last = [], want = -1) {
  const free = (off) => { const used = new Set(); for (const [i, o] of pieces.entries()) if (o.on && !off.includes(i)) { const p = polyOf(i, o); if (!onGrid(p)) return null; cellsOf(p.map((c) => c.map(Math.round))).forEach((c) => used.add(c)); } return q.cells.filter((c) => !used.has(c)); };
  const loose = last.filter((i) => pieces[i].on), solve = (off) => { const cells = free(off), ids = pieces.map((o, i) => i).filter((i) => !pieces[i].on || off.includes(i)); return cells && fill(cells, ids); };
  const now = solve([]);
  if (now) { const a = now.find((x) => x.id === want) || now[0]; return a ? { id: a.id, at: a } : null; }
  for (const i of loose.slice().reverse()) if (solve([i])) return { move: i };
  const off = [];
  for (const i of loose.slice().reverse()) { off.push(i); if (solve(off)) return { move: i }; }
  return null;
}
