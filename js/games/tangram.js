// The 7 tangram pieces and the 90 pictures of Rocket Repair. No screen code here.
//
// One small square is 2 x 2 units, so every corner of every picture sits on whole numbers.
// A piece lies at { r: turns of 45 degrees, f: flipped, x, y: its middle }.
export const PIECES = [
  { id: 'big1', shape: 'big', color: '#DCE2F6', dark: '#7F8CC0' }, { id: 'big2', shape: 'big', color: '#F0B840', dark: '#C08717' },
  { id: 'mid', shape: 'mid', color: '#F15C54', dark: '#B93630' }, { id: 'small1', shape: 'small', color: '#2FBFAC', dark: '#178676' },
  { id: 'small2', shape: 'small', color: '#69E3D4', dark: '#35AA9C' }, { id: 'square', shape: 'square', color: '#829BF0', dark: '#5268C4' },
  { id: 'slant', shape: 'slant', color: '#F28C48', dark: '#C05F1F' },
];
const RAW = { big: [[0, 0], [0, 4], [4, 4]], mid: [[0, 2], [4, 2], [2, 0]], small: [[0, 0], [0, 2], [2, 2]], square: [[0, 0], [2, 0], [2, 2], [0, 2]], slant: [[0, 0], [2, 0], [4, 2], [2, 2]] };
const middle = (p) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length];
const SHAPE = Object.fromEntries(Object.entries(RAW).map(([k, p]) => { const [mx, my] = middle(p); return [k, p.map(([x, y]) => [x - mx, y - my])]; }));
export const TURNS = { big: 8, mid: 8, small: 8, square: 2, slant: 4 }; // after so many turns it looks the same again

const COS = [1, Math.SQRT1_2, 0, -Math.SQRT1_2, -1, -Math.SQRT1_2, 0, Math.SQRT1_2], SIN = [0, Math.SQRT1_2, 1, Math.SQRT1_2, 0, -Math.SQRT1_2, -1, -Math.SQRT1_2];
export function corners(shape, { r, f, x = 0, y = 0 }) {
  const c = COS[r & 7], s = SIN[r & 7];
  return SHAPE[shape].map(([a, b]) => { const u = f ? -a : a; return [x + u * c - b * s, y + u * s + b * c]; });
}

// ---- Shapes that lie on each other ----
export const area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const [a, b] = p[i], [c, d] = p[(i + 1) % p.length]; s += a * d - b * c; } return s / 2; };
const ccw = (p) => (area(p) < 0 ? p.slice().reverse() : p);
export function shared(p, q) { // the area two pieces share
  let out = ccw(p);
  const c = ccw(q);
  for (let i = 0; i < c.length && out.length; i++) {
    const [ax, ay] = c[i], [bx, by] = c[(i + 1) % c.length], side = ([x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax), next = [];
    for (let j = 0; j < out.length; j++) {
      const a = out[j], b = out[(j + 1) % out.length], u = side(a), v = side(b);
      if (u >= 0) next.push(a);
      if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const k = u / (u - v); next.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
    out = next;
  }
  return out.length < 3 ? 0 : Math.abs(area(out));
}

// ---- Filling a picture. Every unit square is cut in 4 small triangles; a piece covers some of them. ----
const quarter = (x, y) => [[x + 0.5, y + 0.17], [x + 0.83, y + 0.5], [x + 0.5, y + 0.83], [x + 0.17, y + 0.5]];
const inside = (p, [x, y]) => { let hit = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > y) !== (d > y) && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit; } return hit; };
export function cellsOf(poly) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), out = [];
  for (let y = Math.floor(Math.min(...ys)); y < Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x++) quarter(x, y).forEach((c, k) => { if (inside(poly, c)) out.push(`${x},${y},${k}`); });
  return out;
}
const near = (v) => Math.abs(v - Math.round(v)) < 1e-6;
export const onGrid = (poly) => poly.every(([x, y]) => near(x) && near(y));
const WAYS = Object.fromEntries(Object.keys(SHAPE).map((shape) => {
  const seen = new Map();
  for (const f of shape === 'slant' ? [false, true] : [false]) for (let r = 0; r < TURNS[shape]; r++) {
    const p = corners(shape, { r, f }), [x0, y0] = p[0], q = p.map(([x, y]) => [x - x0, y - y0]);
    if (onGrid(q)) seen.set(`${r}${f}`, { r, f, dx: x0, dy: y0, cells: cellsOf(q.map(([x, y]) => [Math.round(x), Math.round(y)])).map((c) => c.split(',').map(Number)) });
  }
  return [shape, [...seen.values()]];
}));
// Puts the pieces `ids` on the free cells. Returns [{ id, r, f, x, y }], or null if they cannot fill them.
export function fill(cells, ids, pick = (list) => list) {
  const free = new Set(cells);
  if (free.size !== ids.reduce((s, id) => s + WAYS[PIECES[id].shape][0].cells.length, 0)) return null;
  const order = [...free].map((c) => c.split(',').map(Number)).sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]), out = [];
  (function next(left) {
    if (!left.length) return true;
    const c = order.find((o) => free.has(o.join())), tried = new Set();
    for (const id of pick(left)) {
      const { shape } = PIECES[id];
      if (tried.has(shape)) continue;
      tried.add(shape);
      for (const w of pick(WAYS[shape])) for (const [cx, cy, k] of w.cells) {
        if (k !== c[2]) continue;
        const ox = c[0] - cx, oy = c[1] - cy, put = w.cells.map(([x, y, q]) => `${x + ox},${y + oy},${q}`);
        if (!put.every((p) => free.has(p))) continue;
        put.forEach((p) => free.delete(p));
        out.push({ id, r: w.r, f: w.f, x: ox - w.dx, y: oy - w.dy });
        if (next(left.filter((i) => i !== id))) return true;
        out.pop(); put.forEach((p) => free.add(p));
      }
    }
    return false;
  })(ids);
  return out.length === ids.length ? out : null;
}

// Short lines of one unit around the pieces: only the outside, or also the lines between them.
export function lines(polys, inner) {
  const seen = new Map();
  for (const p of polys) p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], n = Math.round(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])));
    for (let k = 0; k < n; k++) {
      const u = [0, 1].map((j) => Math.round(a[j] + ((b[j] - a[j]) * k) / n)), v = [0, 1].map((j) => Math.round(a[j] + ((b[j] - a[j]) * (k + 1)) / n)), key = [u.join(), v.join()].sort().join('>');
      seen.set(key, { u, v, n: (seen.get(key)?.n || 0) + 1 });
    }
  });
  return [...seen.values()].filter((e) => inner || e.n === 1);
}

// ---- The 30 pictures, as parts without pieces. The computer finds how the 7 pieces fill them. ----
const box = (x, y, w, h) => [x, y, x + w, y, x + w, y + h, x, y + h];
export const PICTURES = [
  ['the rocket', [[0, 2, 4, 2, 2, 0], box(0, 2, 4, 4), [0, 4, -2, 6, 0, 6], [4, 4, 6, 6, 4, 6], box(1, 6, 2, 2), [1, 8, 3, 8, 5, 10, 3, 10]]],
  ['the house', [[0, 4, 8, 4, 4, 0], box(2, 4, 4, 4)]],
  ['the boat', [[0, 4, 8, 4, 4, 0], [-1, 4, 9, 4, 7, 6, 1, 6]]],
  ['the fish', [[0, 4, 4, 0, 4, 8], [4, 0, 6, 2, 6, 6, 4, 8], [6, 4, 8, 2, 8, 6]]],
  ['the cat', [box(0, 2, 4, 4), [0, 0, 0, 2, 2, 2], [4, 0, 4, 2, 2, 2], [2, 6, 0, 8, 4, 8], box(0, 8, 2, 2), [2, 8, 4, 8, 6, 10, 4, 10]]],
  ['the rover', [box(0, 4, 4, 4), [0, 0, 2, 2, 2, 4, 0, 2], box(4, 6, 2, 2), [6, 6, 6, 8, 8, 8], [0, 8, 4, 8, 2, 10], [4, 8, 6, 8, 4, 10]]],
  ['the tree', [[4, 0, 2, 2, 6, 2], [4, 2, 0, 6, 8, 6], box(2, 6, 4, 2), box(3, 8, 2, 2)]],
  ['the robot', [box(1, 0, 2, 2), box(0, 2, 4, 4), [0, 2, 0, 4, -2, 4], [4, 2, 6, 4, 4, 4], box(0, 6, 4, 2)]],
  ['the fox', [[0, 2, 8, 2, 4, 6], [0, 0, 0, 2, 2, 2], [8, 0, 8, 2, 6, 2], [4, 6, 2, 8, 6, 8], box(2, 8, 2, 2), [4, 8, 6, 8, 8, 10, 6, 10]]],
  ['the truck', [box(0, 2, 6, 4), box(6, 4, 2, 2), [0, 6, 2, 6, 2, 8], [6, 6, 8, 6, 6, 8]]],
  ['the space shuttle', [[4, 0, 2, 2, 6, 2], box(2, 2, 4, 2), [4, 4, 0, 8, 8, 8], box(3, 8, 2, 2)]],
  ['the dog', [[0, 0, 2, 2, 4, 2, 4, 4, 0, 4], box(3, 4, 6, 2), box(3, 6, 2, 2), box(7, 6, 2, 2), [9, 2, 9, 4, 7, 4]]],
  ['the whale', [[0, 4, 4, 0, 8, 4, 6, 6, 2, 6], [8, 4, 10, 2, 10, 6]]],
  ['the castle', [box(0, 0, 2, 6), box(6, 0, 2, 6), box(2, 4, 4, 2)]],
  ['the swan', [[0, 2, 2, 0, 2, 2], box(2, 0, 2, 2), box(2, 2, 2, 4), [4, 6, 8, 6, 8, 2], [4, 6, 8, 6, 8, 10], [8, 6, 10, 4, 10, 6]]],
  ['the ringed planet', [[2, 0, 4, 0, 6, 2, 6, 4, 4, 6, 2, 6, 0, 4, 0, 2], [0, 2, 0, 4, -2, 4], [6, 2, 8, 2, 6, 4]]],
  ['the bird', [[0, 2, 2, 0, 2, 2], [2, 0, 6, 4, 2, 4], [2, 4, 10, 4, 6, 8], [10, 2, 10, 4, 8, 4], [6, 8, 4, 10, 8, 10]]],
  ['the pony', [[0, 2, 2, 0, 2, 2], box(2, 0, 2, 2), box(2, 2, 6, 4), [8, 2, 10, 4, 8, 4]]],
  ['the mushroom', [[2, 0, 6, 0, 8, 2, 8, 4, 0, 4, 0, 2], box(3, 4, 2, 2)]],
  ['the crab', [[0, 0, 2, 2, 6, 2, 8, 0, 8, 4, 6, 6, 2, 6, 0, 4]]],
  ['the turtle', [[4, 0, 0, 4, 8, 4], [4, 0, 6, 0, 8, 2, 6, 2], box(8, 2, 2, 2), [0, 4, 2, 4, 0, 6], [6, 4, 8, 4, 8, 6], [2, 4, 6, 4, 4, 6]]],
  ['the star base', [[0, 4, 8, 4, 4, 0], box(0, 4, 8, 2)]],
  ['the cup', [box(0, 0, 6, 4), [6, 0, 8, 2, 6, 4], [1, 4, 5, 4, 3, 6]]],
  ['the hat', [box(2, 0, 4, 4), [1, 4, 7, 4, 9, 6, -1, 6]]],
  ['the flag', [box(0, 0, 2, 8), box(2, 0, 4, 4)]],
  ['the bow', [[0, 0, 4, 4, 0, 8], [8, 0, 8, 8, 4, 4]]],
  ['the hourglass', [[0, 0, 8, 0, 4, 4], [4, 4, 8, 8, 0, 8]]],
  ['the crystal', [[4, 0, 8, 4, 4, 8, 0, 4]]],
  ['the door', [box(0, 0, 4, 8)]],
  ['the ramp', [[0, 0, 0, 8, 8, 8]]],
].map(([name, parts]) => ({ name, parts: parts.map((p) => p.reduce((out, v, i) => { if (i % 2) out.at(-1).push(v); else out.push([v]); return out; }, [])) }));

// ---- 60 more pictures, written as rows of squares in the middle: # full, a b c d half (the right angle is bottom left, bottom right, top left, top right). ----
const HALF = { '#': box(0, 0, 2, 2), a: [0, 0, 0, 2, 2, 2], b: [2, 0, 2, 2, 0, 2], c: [0, 0, 2, 0, 0, 2], d: [0, 0, 2, 0, 2, 2] };
const drawn = (rows) => rows.split('/').flatMap((row, y) => [...row].flatMap((k, x) => (HALF[k] ? [[0, 2, 4, 6].filter((i) => i in HALF[k]).map((i) => [HALF[k][i] + 2 * x - row.length, HALF[k][i + 1] + 2 * y])] : [])));
// From many corners (easy to see where the pieces go) to few.
PICTURES.push(...[
  ['the smile', '#..#/a...b/#####'],
  ['the volcano', 'b##a/b.a/b###a'],
  ['the hook', '####/#.../#.../##../....'],
  ['the table', '#####/#.#.#'],
  ['the bench', '#/#####/#...#'],
  ['the bed', 'a...b/#####/#...#'],
  ['the circus tent', 'b.a/b###a/#ab#'],
  ['the trophy', '#ba#/####/ba'],
  ['the igloo', '##/b##a/#ba#'],
  ['the bull', 'a...b/#####/#.#'],
  ['the sofa', '#..#/####/##..'],
  ['the snake', '##../##../.###/..#.'],
  ['the plane', '.ba../b###a/.##../.ba..'],
  ['the train', '#.../#.##/####'],
  ['the pine tree', '.ba./b##a/.ba./b##a'],
  ['the key', '##.../#####/...#.'],
  ['the crane', '#####/##.../#....'],
  ['the magnet', '####/##.#/#...'],
  ['the bat', 'a...b/#####/##'],
  ['the tall tower', '.ba./.##./.##./.##./.ba.'],
  ['the stairs', '#.../##../###./##..'],
  ['the crown', 'a..b/#ab#/####'],
  ['the cow', 'a..b/####/.##./.dc.'],
  ['the car', '.b#a/####/#..#'],
  ['the tulip', 'a#b/###/d#c/.#.'],
  ['the bowl', '####/d##c/.ba.'],
  ['the shirt', '####/.##./.##./....'],
  ['the letter C', '###/##./###'],
  ['the letter F', '###/##./##./#..'],
  ['the duck', 'ba.../##..b/d####'],
  ['the pirate ship', '.b../b##./##../d##c'],
  ['the two hills', 'ba..ba/######'],
  ['the moon lander', '.ba./.##./b##a/#..#'],
  ['the steps', '##../###./.###'],
  ['the lamp', 'b##a/####/.ba.'],
  ['the bell', '#/###/b###a'],
  ['the kitten', 'a..b/####/###'],
  ['the beetle', 'b#a/#####/d.c'],
  ['the king’s crown', '#ba#/####/dc'],
  ['the moth', '#ab#/####/c..d'],
  ['the tall hat', '##/##/d###c'],
  ['the big pot', '#...#/d###c/d#c'],
  ['the steamship', '#/###/d###c'],
  ['the ferry', '#/d###c/###'],
  ['the mailbox', 'b#a/##/##/b#a'],
  ['the bitten toast', '###/###/##.'],
  ['the parrot', 'ba../##../d#a./.##a/..d.'],
  ['the funnel', '####/d##c/.#..'],
  ['the signpost', 'b###/d###/..#.'],
  ['the moon', 'b#a/##./##./d#c'],
  ['the umbrella', 'b##a/####/.#..'],
  ['the space rocket', '.ba./.##./.##./b##a'],
  ['the big fir tree', '.ba./b##a/b##a/.dc.'],
  ['the slide', 'ba.../##a../####a'],
  ['the sailboat', '.ba/.##/###/d#c'],
  ['the flying saucer', '.b#a./b###a/.d#c.'],
  ['the gem', 'b###a/d###c'],
  ['the cupcake', '.ba./####/d##c'],
  ['the leaf', 'ba../##a./d##a/.d#.'],
  ['the balloon', 'b##a/d##c/##'],
].map(([name, rows]) => ({ name, parts: drawn(rows) })));
// The 3 pictures that belong to a level.
export const pictureFor = (level, turn) => (turn ? 28 + 2 * level + turn - 1 : level - 1);
