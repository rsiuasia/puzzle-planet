// Signal Station puzzles. No screen code here.
//
// A question q: cells [6], gaps [{ i, options [3], right }], kind 'pic' | 'tri' | 'num', and the words for help.
// A cell is a number, or a picture { n name, s size 0-2, r quarter turns, c color 0-1 }.
// In the last levels a question can be { rule: true }: all six are shown and the options are rules in words.
import { rng } from '../rng.js';
import { NAME, cap } from '../names.js';
import { t as tr, join, list, end } from '../i18n.js';

const PICS = ['it_airplane', 'it_ball', 'it_balloon', 'it_camera', 'it_cheese', 'it_compass', 'it_cone', 'it_cookie', 'it_crystal', 'it_flag', 'it_helmet', 'it_jelly', 'it_juice', 'it_lantern', 'it_pizza', 'it_planet', 'it_pop', 'it_radio', 'it_rocket', 'it_sailboat', 'it_star', 'it_toyrover', 'it_watch', 'it_wrench',
  ...['it_apple', 'it_banana', 'it_carrot', 'it_melon', 'it_berry', 'it_grapes', 'it_orange', 'it_lemon', 'it_pear', 'it_cherry', 'it_donut', 'it_cake', 'it_cupcake', 'it_burger', 'it_egg', 'it_broccoli', 'it_corn', 'it_popcorn', 'it_milk', 'it_fish', 'it_turtle', 'it_bee', 'it_ladybug', 'it_butterfly', 'it_snail', 'it_frog', 'it_duck', 'it_penguin', 'it_whale', 'it_octopus', 'it_crab', 'it_pig', 'it_bird', 'it_dino', 'it_owl', 'it_car', 'it_bus', 'it_train', 'it_ufo', 'it_heli', 'it_sub', 'it_tractor', 'it_truck', 'it_bike', 'it_robot', 'it_blocks', 'it_teddy', 'it_kite', 'it_drum', 'it_dice', 'it_top', 'it_puzzle', 'it_guitar', 'it_cap', 'it_crown', 'it_scarf', 'it_shoe', 'it_sock', 'it_hat', 'it_umbrella', 'it_lamp', 'it_candle', 'it_bulb', 'it_signal', 'it_loupe', 'it_binoc', 'it_sun', 'it_crescent', 'it_cloud', 'it_comet', 'it_earth', 'it_key', 'it_bell', 'it_book', 'it_pencil', 'it_clock', 'it_mug', 'it_gift', 'it_bucket', 'it_hammer', 'it_palette', 'it_anchor', 'it_heart', 'it_tree', 'it_flower', 'it_cactus', 'it_mushroom', 'it_snowman', 'it_tent', 'it_trophy', 'it_phone', 'it_magnet']];
const POINTY = ['it_rocket', 'it_cone', 'it_pizza', 'it_crystal', 'it_pop', 'it_flag', 'it_juice',
  ...['it_carrot', 'it_cupcake', 'it_bulb', 'it_trophy', 'it_umbrella', 'it_candle', 'it_cactus', 'it_tree', 'it_penguin', 'it_guitar', 'it_bell', 'it_lamp', 'it_snowman', 'it_robot', 'it_flower', 'it_anchor', 'it_mushroom', 'it_crown', 'it_owl', 'it_popcorn', 'it_corn', 'it_berry', 'it_milk']]; // easy to see which way they point
const SIX = [0, 1, 2, 3, 4, 5];
const TURN = ['', 'quarter turn', 'half turn', 'quarter turn back'];

// ---- Which rules can a row follow? Used to make sure that only one answer is right. ----
const repeats = (a) => [1, 2, 3].some((p) => a.every((v, i) => i < p || v === a[i - p]));
const strands = (a, even) => [0, 1].every((o) => even(a[o + 2] - a[o], a[o + 4] - a[o + 2])); // every second one
const same = (x, y) => x === y;
const same4 = (x, y) => (x - y) % 4 === 0;
export function fitsNumbers(a) {
  const d = a.slice(1).map((v, i) => v - a[i]);
  const steady = d.every((v, i) => i < 2 || v - d[i - 1] === d[1] - d[0]); // the same step, or a step that grows evenly
  return steady || strands(a, same) || d.every((v, i) => !i || (v === 2 * d[i - 1] && v)); // or steps that double
}
export function fitsPictures(a) {
  const get = (k) => a.map((x) => x[k]);
  const flat = (v) => repeats(v) || strands(v, (x, y) => x === 0 && y === 0);
  const turns = get('r');
  const names = [...new Set(get('n'))], n = get('n').map((x) => names.indexOf(x));
  return flat(n) && flat(get('c')) && (repeats(get('s')) || strands(get('s'), same))
    && (repeats(turns) || turns.every((v, i) => !i || same4(v - turns[i - 1], turns[1] - turns[0])) || strands(turns, same4));
}
export const fits = (a) => (typeof a[0] === 'number' ? fitsNumbers(a) : fitsPictures(a));
export const equal = (a, b) => (typeof a === 'number' ? a === b : a.n === b.n && a.s === b.s && a.r === b.r && a.c === b.c);

const each = (what) => cap(tr('{what} each time.', { what })), Each = (what) => tr('{what} each time', { what: cap(what) });
const beats = (what) => tr('It goes {what}, again and again.', { what });

// ---- Numbers ----
const run = (a, ...steps) => SIX.map((i) => { let v = a; for (let k = 0; k < i; k++) v += steps[k % steps.length]; return v; });
const signed = (d) => (d < 0 ? `−${-d}` : `+${d}`);
const word = (d) => (d < 0 ? tr('take away {n}', { n: -d }) : tr('add {n}', { n: d }));

function numbers(level, R) {
  const steady = (d, lo, hi) => { // counts up or down by d and never goes below 0
    const a = d < 0 ? R.range(Math.max(lo, -5 * d), Math.max(hi, -5 * d + 9)) : R.range(lo, hi);
    return { cells: run(a, d), yes: each(word(d)), hint: tr('Look at the jumps between neighbors.'), hint2: tr('Every jump is {d}.', { d: signed(d) }), step: () => d, rule: [d] };
  };
  if (level <= 5) return steady(R.pick([[1, 2], [2, 5], [5, 10], [2, 5, 10], [5, 10]][level - 1]), level < 3 ? 1 : 3, level < 3 ? 12 : 40);
  if (level <= 10) return steady(R.pick([[3], [3, 4], [-1, -2, 4], [-3, 4, -5], [-3, -4, -10]][level - 6]), 2, 30);
  if (level <= 15) return steady(R.pick([[11, 12], [12, 15], [-11, -12], [-12, -15, 14], [16, 18, -13, -14]][level - 11]), 4, 40);
  if (level <= 20) {
    const kind = R.pick([['grow'], ['grow', 'double'], ['double', 'woven'], ['woven', 'grow'], ['woven']][level - 16]);
    if (kind === 'grow') {
      const a = R.range(1, 12), first = R.range(1, 3), by = level > 18 ? R.range(1, 2) : 1, cells = [a];
      for (let i = 0; i < 5; i++) cells.push(cells[i] + first + by * i);
      return { cells, yes: tr('The jump grows each time.'), hint: tr('Look at the jumps. Do they stay the same?'), hint2: tr('The jumps grow: {list}…', { list: list([signed(first), signed(first + by), signed(first + 2 * by)]) }), step: (i) => first + by * i };
    }
    if (kind === 'double') {
      const a = R.pick([1, 2, 3, 4, 5, 6]), cells = SIX.map((i) => a * 2 ** i);
      return { cells, yes: tr('Double each time.'), hint: tr('How do you get from one number to the next?'), hint2: tr('Each number is double: {sum}.', { sum: `${cells[0]} + ${cells[0]} = ${cells[1]}` }), step: (i) => cells[i] };
    }
    const x = R.range(2, 5), y = R.pick([-1, -2, -3, 5, 10]), a = R.range(1, 9), b = R.range(20, 40), first = R.int(2);
    const cells = SIX.map((i) => (i % 2 === first ? a + x * (i >> 1) : b + y * (i >> 1)));
    return { cells, woven: true, yes: tr('Two patterns take turns: {x} and {y}.', { x: signed(x), y: signed(y) }), hint: tr('Two patterns take turns. Look at every second number.'), hint2: tr('One pattern goes {x}. The other goes {y}.', { x: signed(x), y: signed(y) }) };
  }
  if (level <= 25) {
    const t = R.pick([[3, 4, 6], [6, 7], [6, 8, 9], [7, 8, 9], [7, 8, 9, 12]][level - 21]), from = R.range(2, t > 10 ? 5 : 5), back = level > 22 && R.int(2);
    const cells = SIX.map((i) => t * (from + (back ? 5 - i : i)));
    return { cells, yes: back ? tr('This is the {t} times table, backward.', { t }) : tr('This is the {t} times table.', { t }), hint: tr('These numbers are from one times table. Which one?'), hint2: join(tr('It is the {t} times table.', { t }), tr('Every jump is {d}.', { d: signed(back ? -t : t) })), step: () => (back ? -t : t) };
  }
  if (level >= 29 && R.int(3) === 0) {
    const a = R.range(1, 4), c = R.pick([1, -1]) * (a === 1 ? 1 : R.range(1, 2)), cells = [a];
    if (a + c > 0) {
      for (let i = 0; i < 5; i++) cells.push(cells[i] * 2 + c);
      return { cells, yes: end(tr('Double it, then {what}', { what: word(c) })), hint: tr('The jumps grow fast. Think of doubles.'), hint2: tr('Double {a} is {b}. Then {what}.', { a: cells[1], b: cells[1] * 2, what: word(c) }), step: (i) => cells[i] + c, rule: ['x2', c] };
    }
  }
  const p = R.range(3, level > 27 ? 12 : 6), m = level > 27 && R.int(3) === 0 ? R.range(1, p - 1) : -R.range(1, p - 1);
  const flip = m < 0 && R.int(2) ? [m, p] : [p, m];
  return { cells: run(R.range(12, 30), ...flip), yes: end(tr('{a}, then {b}', { a: cap(word(flip[0])), b: word(flip[1]) })), hint: tr('Two different jumps take turns.'), hint2: tr('The jumps are {list}…', { list: list([signed(flip[0]), signed(flip[1]), signed(flip[0])]) }), step: (i) => flip[i % 2], rule: flip };
}

// Rules in words, one right and two that almost fit.
function rules(q, R) {
  const [a, b] = q.rule;
  const text = (x, y) => (x === 'x2' ? tr('Double it, then {what}', { what: word(y) }) : y == null ? Each(word(x)) : tr('{a}, then {b}', { a: cap(word(x)), b: word(y) }));
  const near = a === 'x2' ? [['x2', -b], ['x2', b > 0 ? b + 1 : b - 1], [q.cells[1] - q.cells[0]]]
    : [[a, b > 0 ? b + 1 : b - 1], [a + (a > 0 ? 1 : -1), b], [a + b], [b, a], [a, -b]];
  const works = ([x, y]) => q.cells.every((v, i) => !i || v === (x === 'x2' ? q.cells[i - 1] * 2 + y : q.cells[i - 1] + (y == null || i % 2 ? x : y)));
  const seen = new Set([text(a, b)]), wrong = [];
  for (const w of R.shuffle(near)) { const t = text(...w); if (!works(w) && !seen.has(t) && !w.includes(0)) { seen.add(t); wrong.push(t); } }
  const options = R.shuffle([text(a, b), ...wrong.slice(0, 2)]);
  return { i: -1, options, right: options.indexOf(text(a, b)) };
}

// ---- Pictures and the triangle ----
const beat = { AB: [0, 1], ABB: [0, 1, 1], AAB: [0, 0, 1], ABC: [0, 1, 2] };
const at = (list, i) => list[i % list.length];
const SIZE = ['small', 'middle', 'big'];

const and = (what) => tr('And {what}.', { what }), spin = (t) => tr('A {turn} each time.', { turn: tr(TURN[t]) });

function pictures(level, R) {
  const [a, b, c] = R.shuffle(PICS), set = [a, b, c], P = (n, s = 2, r = 0) => ({ n, s, r, c: 0 });
  const row = (pat) => list(pat.map((k) => tr(NAME[set[k]])));
  const plain = (key) => {
    const pat = beat[key];
    return { cells: SIX.map((i) => P(set[at(pat, i)])), group: pat.length, yes: end(cap(row(pat))), hint: tr('Look at the groups of {n}.', { n: pat.length }), hint2: beats(row(pat)), others: set };
  };
  if (level <= 5) return plain(R.pick([['AB', 'ABB'], ['ABB', 'AAB'], ['AAB', 'ABC'], ['ABC', 'ABB'], ['ABC', 'AAB']][level - 1]));
  if (level <= 7) return plain(R.pick(['ABC', 'ABB', 'AAB']));
  if (level <= 10) { // one picture that changes size
    const up = R.shuffle([0, 1, 2]);
    return { cells: SIX.map((i) => P(a, at(up, i))), group: 3, yes: end(cap(list(up.map((s) => tr(SIZE[s]))))), hint: tr('Look at the groups of 3. Look at the size.'), hint2: beats(list(up.map((s) => tr(SIZE[s])))), others: [a] };
  }
  if (level <= 15 || (level <= 23 && level > 20)) { // picture and size, each with its own beat
    const two = R.int(2), pat = two ? beat.AB : beat[R.pick(['ABC', 'ABB', 'AAB'])], sizes = two ? R.shuffle([0, 1, 2]) : R.pick([[0, 2], [2, 0]]);
    return { cells: SIX.map((i) => P(set[at(pat, i)], at(sizes, i))), group: pat.length, yes: join(end(cap(row(pat))), and(list(sizes.map((s) => tr(SIZE[s]))))), hint: tr('Two things change. Look at the picture. Then look at the size.'), hint2: tr('Pictures: {a}. Sizes: {b}.', { a: row(pat), b: list(sizes.map((s) => tr(SIZE[s]))) }), others: set };
  }
  if (level <= 20) { // two pictures take turns, one grows and one shrinks
    const up = [0, 1, 2], first = R.int(2);
    return { cells: SIX.map((i) => (i % 2 === first ? P(a, up[i >> 1]) : P(b, 2 - (i >> 1)))), woven: true, yes: tr('The {a} grows. The {b} shrinks.', { a: tr(NAME[a]), b: tr(NAME[b]) }), hint: tr('Two patterns take turns. Look at every second picture.'), hint2: tr('Look at each {a}. Then look at each {b}.', { a: tr(NAME[a]), b: tr(NAME[b]) }), others: [a, b] };
  }
  // picture and turn (and size in the last levels)
  const [d, e, f] = R.shuffle(POINTY), who = [d, e, f], pat = R.pick([beat.AB, beat.ABC, beat.ABB]), t = R.pick([1, 3]), r0 = R.int(4), sizes = level > 27 && pat.length === 3 ? R.pick([[0, 2], [2, 0]]) : [2];
  const names = list(pat.map((k) => tr(NAME[who[k]])));
  return { cells: SIX.map((i) => P(who[at(pat, i)], at(sizes, i), (r0 + t * i) % 4)), group: pat.length, yes: join(end(cap(names)), spin(t), sizes.length > 1 && and(list(sizes.map((k) => tr(SIZE[k]))))), hint: join(tr('The picture changes and it turns.'), sizes.length > 1 && tr('The size changes too.')), hint2: tr('Pictures: {a}. Each one makes a {turn}.', { a: names, turn: tr(TURN[t]) }), others: who };
}

function triangles(level, R) {
  const shape = R.pick(['tri', 'sh_arrow', 'sh_drop', 'sh_dart', 'sh_house', 'sh_key']), T = (r, s = 2, c = 0) => ({ n: shape, s, r: ((r % 4) + 4) % 4, c });
  const base = { others: [shape] };
  if (level <= 5) {
    const [x, y, z] = R.shuffle([0, 1, 2, 3]), set = [x, y, z], pat = beat[R.pick([['AB'], ['AB', 'ABB'], ['ABB', 'AAB'], ['AAB', 'ABC'], ['ABC']][level - 1])];
    const way = ['up', 'right', 'down', 'left'];
    return { ...base, cells: SIX.map((i) => T(set[at(pat, i)])), group: pat.length, yes: end(cap(list(pat.map((k) => tr(way[set[k]]))))), hint: tr('Look at the groups of {n}. Where does the point go?', { n: pat.length }), hint2: tr('It points {what}, again and again.', { what: list(pat.map((k) => tr(way[set[k]]))) }) };
  }
  const r0 = R.int(4), t = R.pick([1, 3]);
  if (level <= 10) return { ...base, cells: SIX.map((i) => T(r0 + t * i)), turn: true, yes: spin(t), hint: tr('It turns. Follow the red dot.'), hint2: tr('It makes a {turn} each time.', { turn: tr(TURN[t]) }) };
  if (level <= 15) {
    const s = R.pick([[0, 2], [2, 0], [0, 1, 2], [2, 1, 0]]);
    return { ...base, cells: SIX.map((i) => T(r0 + t * i, at(s, i))), group: s.length, yes: join(spin(t), and(list(s.map((k) => tr(SIZE[k]))))), hint: tr('Two things change. Follow the red dot. Then look at the size.'), hint2: tr('It makes a {turn}. The sizes go {what}.', { turn: tr(TURN[t]), what: list(s.map((k) => tr(SIZE[k]))) }) };
  }
  if (level <= 20) {
    const o = R.int(4), first = R.int(2);
    return { ...base, cells: SIX.map((i) => (i % 2 === first ? T(r0 + t * (i >> 1), 2) : T(o - t * (i >> 1), 0))), woven: true, yes: tr('The big ones turn one way. The small ones turn the other way.'), hint: tr('Two patterns take turns. Look at the big ones. Then look at the small ones.'), hint2: tr('Each big one makes a {turn}. Each small one turns the other way.', { turn: tr(TURN[t]) }) };
  }
  const c = R.pick([[0, 1], [0, 0, 1], [0, 1, 1], [1, 0]]), color = (k) => (k ? tr('orange') : tr('blue')), names = list(c.map(color));
  if (level <= 25) return { ...base, cells: SIX.map((i) => T(r0 + t * i, 2, at(c, i))), group: c.length, yes: join(spin(t), and(names)), hint: tr('It turns and it changes color. Look at one thing at a time.'), hint2: tr('It makes a {turn}. The colors go {what}.', { turn: tr(TURN[t]), what: names }) };
  const steps = R.pick([[t, 2], [2, t]]); // a quarter, then a half
  return { ...base, cells: run(r0, ...steps).map((r, i) => T(r, 2, at(c, i))), group: c.length, yes: join(tr('A {a}, then a {b}.', { a: tr(TURN[steps[0]]), b: tr(TURN[steps[1]]) }), and(names)), hint: tr('Two different turns take turns. The color changes too.'), hint2: tr('First a {a}, then a {b}. The colors go {what}.', { a: tr(TURN[steps[0]]), b: tr(TURN[steps[1]]), what: names }) };
}

// ---- Wrong answers that look right ----
function nearNumbers(q, i, R) {
  const v = q.cells[i], d = Math.abs((q.cells[i + 1] ?? v) - v) || 1, e = Math.abs(v - (q.cells[i - 1] ?? v)) || d;
  return [...R.shuffle([v + 1, v - 1, v + d, v - e, v + 10, v - 10]), v + 2, v - 2, v + 3];
}
function nearPictures(q, i, R) {
  const v = q.cells[i], used = (k) => [...new Set(q.cells.map((c) => c[k]))], out = [];
  for (const n of q.others) if (n !== v.n) out.push({ ...v, n });
  if (used('s').length > 1) for (const s of used('s')) if (s !== v.s) out.push({ ...v, s });
  if (used('r').length > 1) for (const r of [1, 3, 2]) out.push({ ...v, r: (v.r + r) % 4 });
  if (used('c').length > 1) out.push({ ...v, c: 1 - v.c });
  return R.shuffle(out);
}

// Every way to fill the other gap, so an answer is only wrong if nothing can make it right.
function possible(q, i, value, other) {
  const row = q.cells.slice(); row[i] = value;
  if (other == null) return fits(row);
  const all = typeof value === 'number' ? Array.from({ length: 200 }, (_, k) => k)
    : q.others.flatMap((n) => [0, 1, 2].flatMap((s) => [0, 1, 2, 3].flatMap((r) => [0, 1].map((c) => ({ n, s, r, c })))));
  return all.some((x) => { row[other] = x; return fits(row); });
}
export { possible };

function gap(q, i, other, R) {
  const v = q.cells[i], wrong = [];
  for (const w of typeof v === 'number' ? nearNumbers(q, i, R) : nearPictures(q, i, R)) {
    if (wrong.length === 2) break;
    if (typeof w === 'number' && w < 0) continue;
    if (![v, ...wrong].some((x) => equal(x, w)) && !possible(q, i, w, other)) wrong.push(w);
  }
  if (wrong.length < 2) return null;
  const options = R.shuffle([v, ...wrong]);
  return { i, options, right: options.findIndex((x) => equal(x, v)) };
}

const KINDS = { pic: pictures, tri: triangles, num: numbers };
// redo > 0 gives another question of the same kind.
export function makeSignal(level, seed, turn, redo = 0) {
  const kinds = rng(seed).shuffle(['pic', 'tri', 'num']); // one of each in every level
  for (let t = 0; t < 400; t++) {
    const R = rng(seed + turn * 7717 + redo * 1299709 + t * 104729), kind = kinds[turn], q = { kind, level, ...KINDS[kind](level, R) };
    if (!fits(q.cells) || (kind === 'num' && Math.max(...q.cells) > 199)) continue;
    if (kind === 'num' && level >= 26 && q.rule && R.int(2)) { q.gaps = [rules(q, R)]; q.words = true; if (q.gaps[0].options.length === 3) return q; continue; }
    const spots = level <= 2 ? [3, 4, 5] : level <= 5 ? [2, 3, 4, 5] : level <= 10 ? [1, 2, 3, 4] : SIX;
    const i = R.pick(spots), j = level >= 26 ? R.pick(SIX.filter((k) => k !== i)) : null;
    if (j == null) q.gaps = [gap(q, i, null, R)];
    else {
      const [a, b] = [Math.min(i, j), Math.max(i, j)];
      q.gaps = [gap(q, a, b, R), gap(q, b, null, R)]; // the first gap is filled when he gets to the second
    }
    if (q.gaps.every(Boolean)) return q;
  }
  throw new Error(`no signal puzzle: level ${level} seed ${seed} turn ${turn}`);
}
// What makes two questions the same, and what is in the row (for fresh.js). The rule counts too, so the same rule does not come back at once.
export const lookOf = (q) => ({ id: JSON.stringify(q.cells), things: q.kind === 'num' ? ['rule:' + q.yes, ...q.cells.slice(0, 2).map(String)] : [...new Set(q.cells.map((c) => c.n)), 'rule:' + q.kind + (q.group || '') + q.cells.map((c) => c.s + '' + c.r + c.c)] });
