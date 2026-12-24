// Memory Planet boards. No screen code here.
//
// A board: size (2 for pairs, 3 for three of a kind), groups [{ cards [size], name }], goal (turns to aim for), swap (cards trade places after a miss).
// Card k belongs to group floor(k / size). A card is { n picture, dark } or { ship } or { num } or { word } (a key for t()).
// name: what to say when the group is found, { word } or { text }.
import { rng } from '../rng.js';
import { NAME } from '../names.js';

// kind, groups, cards trade places
const LEVELS = [
  ['same', 6], ['same', 8], ['same', 9], ['same', 10],
  ['shadow', 6], ['shadow', 8], ['shadow', 9], ['shadow', 10],
  ['faces', 6], ['faces', 8], ['ships', 8], ['faces', 10],
  ['word', 8], ['word', 10], ['sum', 8], ['times', 10],
  ['three', 4], ['three', 5], ['three', 6], ['threefaces', 6],
  ['same', 8, 1], ['shadow', 8, 1], ['same', 10, 1], ['faces', 8, 1],
  ['twins', 8], ['three', 6, 1], ['ships', 10, 1], ['times', 10, 1], ['twins', 10], ['mix', 10, 1],
];
export const memorySpec = (level) => { const [kind, groups, swap = 0] = LEVELS[level - 1], size = kind.startsWith('three') ? 3 : 2; return { kind, groups, swap: !!swap, size, goal: size === 3 ? Math.round(groups * 2.8) : groups * 2 }; };

const PICS = ['it_airplane', 'it_backpack', 'it_ball', 'it_balloon', 'it_battery', 'it_boots', 'it_camera', 'it_cheese', 'it_compass', 'it_cone', 'it_cookie', 'it_crystal', 'it_flag', 'it_goggles', 'it_helmet', 'it_jelly', 'it_juice', 'it_lantern', 'it_map', 'it_noodle', 'it_pizza', 'it_plush', 'it_pop', 'it_radio', 'it_rocket', 'it_sailboat', 'it_star', 'it_tank', 'it_telescope', 'it_torch', 'it_toyrover', 'it_watch', 'it_wrench', 'sp_moon', 'sp_mars', 'sp_jupiter', 'sp_saturn', 'sp_neptune'];
const SHADOWS = ['it_airplane', 'it_backpack', 'it_balloon', 'it_boots', 'it_cheese', 'it_cone', 'it_flag', 'it_goggles', 'it_juice', 'it_lantern', 'it_noodle', 'it_plush', 'it_pop', 'it_radio', 'it_rocket', 'it_sailboat', 'it_star', 'it_telescope', 'it_toyrover', 'it_watch', 'it_wrench', 'sp_saturn']; // outlines that nothing else has
const FRIENDS = ['Zoe', 'Elena', 'Hazel', 'Mona', 'Ryan', 'Isaac', 'Pluto'], MOODS = ['happy', 'sad', 'angry', 'scared', 'sick'];

const pic = (n, dark) => ({ n, ...(dark && { dark }) }), word = (n) => ({ word: NAME[n] }), num = (x) => ({ num: String(x) });
const twice = (c, k = 2) => Array.from({ length: k }, () => c);

const KINDS = {
  same: (R, g) => R.shuffle(PICS).slice(0, g).map((n) => ({ cards: twice(pic(n)), name: word(n) })),
  three: (R, g) => R.shuffle(PICS).slice(0, g).map((n) => ({ cards: twice(pic(n), 3), name: word(n) })),
  shadow: (R, g) => R.shuffle(SHADOWS).slice(0, g).map((n) => ({ cards: [pic(n), pic(n, true)], name: word(n) })),
  word: (R, g) => R.shuffle(PICS).slice(0, g).map((n) => ({ cards: [pic(n), word(n)], name: word(n) })),
  // A few friends, each with many different faces.
  faces: (R, g, k = 2) => R.shuffle(FRIENDS).slice(0, Math.ceil(g / 4)).flatMap((f, i, all) => R.shuffle(MOODS).slice(0, Math.floor(g / all.length) + (i < g % all.length ? 1 : 0)).map((m) => ({ cards: twice(pic(`head_${f}_${m}`), k), name: { text: '' } }))),
  threefaces: (R, g) => KINDS.faces(R, g, 3),
  // Rockets that differ in one or two big parts.
  ships: (R, g) => {
    const wings = R.pick([3, 4]), cock = R.range(1, 5), all = [];
    for (const engine of [1, 3, 4, 5]) for (const body of [1, 3]) for (const boost of [1, 3]) all.push({ ship: { engine, wings, body, cock, boost } });
    return R.shuffle(all).slice(0, g).map((c) => ({ cards: twice(c), name: { text: '' } }));
  },
  sum: (R, g) => numbers(R, g, () => { const a = R.range(12, 58), b = R.range(6, 39); return R.int(2) ? [a + b, `${a} + ${b}`] : [a, `${a + b} − ${b}`]; }),
  times: (R, g) => numbers(R, g, () => { const a = R.range(3, 9), b = R.range(4, 12); return [a * b, `${a} × ${b}`]; }),
  // Two different sums that make the same number.
  twins: (R, g) => {
    const out = [], seen = new Set();
    for (let i = 0; i < 4000 && out.length < g; i++) {
      const a = R.range(2, 9), b = R.range(2, 9), v = a * b;
      if (v < 6 || seen.has(v)) continue;
      const c = R.range(3, 19), other = [2, 3, 4, 5, 6, 7, 8, 9].filter((x) => v % x === 0 && v / x <= 12 && v / x > 1 && x !== a && x !== b);
      const second = other.length && R.int(2) ? ((x) => `${x} × ${v / x}`)(R.pick(other)) : R.int(2) || v - c < 2 ? `${v + c} − ${c}` : `${v - c} + ${c}`;
      seen.add(v); out.push({ cards: [{ num: `${a} × ${b}` }, { num: second }], name: { text: `${a} × ${b} = ${second}` } });
    }
    return out;
  },
  mix: (R, g) => {
    const used = R.shuffle(SHADOWS), sums = [...KINDS.times(R, 2), ...KINDS.twins(R, 40)];
    const values = new Set(), fair = sums.filter((x) => { const v = value(x.cards[1].num); if (values.has(v)) return false; values.add(v); return true; }).slice(0, 4);
    return [...fair, ...used.slice(0, 3).map((n) => ({ cards: [pic(n), pic(n, true)], name: word(n) })), ...used.slice(3, g - fair.length).map((n) => ({ cards: [pic(n), word(n)], name: word(n) }))];
  },
};
function numbers(R, g, make) {
  const out = [], seen = new Set();
  for (let i = 0; i < 4000 && out.length < g; i++) {
    const [v, text] = make();
    if (seen.has(v)) continue;
    seen.add(v); out.push({ cards: [{ num: text }, num(v)], name: { text: `${text} = ${v}` } });
  }
  return out;
}
// What a number card is worth.
export function value(text) {
  const [a, op, b] = text.split(' ');
  return op === '+' ? +a + +b : op === '−' ? a - b : op === '×' ? a * b : +a;
}

export function makeMemory(level, seed) {
  const spec = memorySpec(level), R = rng(seed), groups = KINDS[spec.kind](R, spec.groups);
  if (groups.length !== spec.groups) throw new Error(`no memory board: level ${level} seed ${seed}`);
  return { ...spec, level, groups, order: R.shuffle(Array.from({ length: spec.groups * spec.size }, (_, i) => i)) };
}
export const cardOf = (q, k) => q.groups[Math.floor(k / q.size)].cards[k % q.size];
