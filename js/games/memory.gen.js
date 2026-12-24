// Memory Planet boards. No screen code here.
//
// A board: size (2 for pairs, 3 for three of a kind), groups [{ cards [size], name }], goal (turns to aim for), swap (cards trade places after a miss).
// Card k belongs to group floor(k / size). A card is { n picture, dark } or { ship } or { num } or { word } (a key for t()).
// name: what to say when the group is found, { word } or { text }.
import { rng } from '../rng.js';
import { NAME } from '../names.js';
import { makeBuddy, marksFor, EYES, TOP } from './buddy.js';

// kind, groups, cards trade places
const LEVELS = [
  ['same', 3], ['same', 4], ['same', 5], ['same', 6],
  ['shadow', 5], ['shadow', 6], ['shadow', 7], ['shadow', 8],
  ['faces', 6], ['faces', 7], ['ships', 7], ['faces', 8],
  ['word', 8], ['word', 9], ['sum', 8], ['times', 9],
  ['three', 4], ['three', 5], ['three', 6], ['threefaces', 6],
  ['same', 6, 1], ['shadow', 7, 1], ['same', 8, 1], ['faces', 8, 1],
  ['twins', 8], ['three', 6, 1], ['ships', 9, 1], ['times', 10, 1], ['twins', 10], ['mix', 10, 1],
];
// A level has 3 boards. The second one of some levels shows space buddies.
const SECOND = { faces: 'buddies', ships: 'buddies', threefaces: 'threebuddies' };
export const memorySpec = (level, turn = 0) => { const [first, groups, swap = 0] = LEVELS[level - 1], kind = (turn === 1 && SECOND[first]) || first, size = kind.startsWith('three') ? 3 : 2; return { kind, groups, swap: !!swap, size, goal: size === 3 ? Math.round(groups * 2.8) : groups * 2 }; };

const PICS = ['it_airplane', 'it_backpack', 'it_ball', 'it_balloon', 'it_battery', 'it_boots', 'it_camera', 'it_cheese', 'it_compass', 'it_cone', 'it_cookie', 'it_crystal', 'it_flag', 'it_goggles', 'it_helmet', 'it_jelly', 'it_juice', 'it_lantern', 'it_map', 'it_noodle', 'it_pizza', 'it_plush', 'it_pop', 'it_radio', 'it_rocket', 'it_sailboat', 'it_star', 'it_tank', 'it_telescope', 'it_torch', 'it_toyrover', 'it_watch', 'it_wrench', 'sp_moon', 'sp_mars', 'sp_jupiter', 'sp_saturn', 'sp_neptune',
  ...['it_apple', 'it_banana', 'it_carrot', 'it_melon', 'it_berry', 'it_grapes', 'it_orange', 'it_lemon', 'it_pear', 'it_cherry', 'it_donut', 'it_cake', 'it_cupcake', 'it_burger', 'it_hotdog', 'it_egg', 'it_broccoli', 'it_corn', 'it_popcorn', 'it_milk', 'it_fish', 'it_turtle', 'it_bee', 'it_ladybug', 'it_butterfly', 'it_snail', 'it_frog', 'it_duck', 'it_penguin', 'it_whale', 'it_octopus', 'it_crab', 'it_pig', 'it_bird', 'it_dino', 'it_owl', 'it_car', 'it_bus', 'it_train', 'it_ufo', 'it_heli', 'it_sub', 'it_tractor', 'it_truck', 'it_skate', 'it_satellite', 'it_bike', 'it_robot', 'it_blocks', 'it_teddy', 'it_kite', 'it_drum', 'it_dice', 'it_top', 'it_puzzle', 'it_guitar', 'it_trumpet', 'it_cap', 'it_crown', 'it_scarf', 'it_shoe', 'it_sock', 'it_hat', 'it_shades', 'it_umbrella', 'it_lamp', 'it_candle', 'it_bulb', 'it_signal', 'it_loupe', 'it_binoc', 'it_sun', 'it_crescent', 'it_cloud', 'it_comet', 'it_earth', 'it_key', 'it_bell', 'it_book', 'it_pencil', 'it_clock', 'it_mug', 'it_gift', 'it_bucket', 'it_hammer', 'it_scissors', 'it_palette', 'it_anchor', 'it_heart', 'it_tree', 'it_flower', 'it_cactus', 'it_mushroom', 'it_snowman', 'it_tent', 'it_trophy', 'it_phone', 'it_magnet', 'it_brush']];
const SHADOWS = ['it_airplane', 'it_backpack', 'it_balloon', 'it_boots', 'it_cheese', 'it_cone', 'it_flag', 'it_goggles', 'it_juice', 'it_lantern', 'it_noodle', 'it_plush', 'it_pop', 'it_radio', 'it_rocket', 'it_sailboat', 'it_star', 'it_telescope', 'it_toyrover', 'it_watch', 'it_wrench', 'sp_saturn',
  ...['it_banana', 'it_carrot', 'it_melon', 'it_broccoli', 'it_cupcake', 'it_cherry', 'it_fish', 'it_turtle', 'it_bee', 'it_butterfly', 'it_snail', 'it_frog', 'it_duck', 'it_penguin', 'it_whale', 'it_octopus', 'it_crab', 'it_bird', 'it_dino', 'it_bus', 'it_train', 'it_heli', 'it_sub', 'it_tractor', 'it_satellite', 'it_bike', 'it_robot', 'it_kite', 'it_guitar', 'it_trumpet', 'it_cap', 'it_crown', 'it_scarf', 'it_shoe', 'it_sock', 'it_hat', 'it_umbrella', 'it_lamp', 'it_candle', 'it_loupe', 'it_crescent', 'it_comet', 'it_key', 'it_bell', 'it_clock', 'it_hammer', 'it_scissors', 'it_anchor', 'it_heart', 'it_cactus', 'it_mushroom', 'it_snowman', 'it_trophy', 'it_magnet', 'it_palette', 'it_puzzle', 'it_brush']]; // outlines that nothing else has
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
  // Space buddies of one shape and two colors. Two of them never differ only by a tooth.
  buddies: (R, g, k = 2) => {
    const one = makeBuddy(R), two = makeBuddy(R), all = [], seen = new Set();
    for (let i = 0; i < 4000 && all.length < g; i++) {
      const color = R.pick([one, two]).color, b = { shape: one.shape, color, eyes: R.pick(EYES), mouth: R.pick(['smile', 'o', 'two']), top: R.pick(TOP), mark: marksFor(color).includes(one.mark) ? one.mark : 'none' };
      const key = JSON.stringify(b);
      if (!seen.has(key)) { seen.add(key); all.push({ cards: twice({ buddy: b }, k), name: { text: '' } }); }
    }
    return all;
  },
  threebuddies: (R, g) => KINDS.buddies(R, g, 3),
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

export function makeMemory(level, seed, turn = 0) {
  const spec = memorySpec(level, turn), R = rng(seed), groups = KINDS[spec.kind](R, spec.groups);
  if (groups.length !== spec.groups) throw new Error(`no memory board: level ${level} seed ${seed}`);
  return { ...spec, level, groups, order: R.shuffle(Array.from({ length: spec.groups * spec.size }, (_, i) => i)) };
}
export const cardOf = (q, k) => q.groups[Math.floor(k / q.size)].cards[k % q.size];
// What makes two boards the same, and what is on the cards (for fresh.js).
export const lookOf = (q) => {
  const all = q.groups.map(({ cards: [c, d] }) => c.n || (c.ship || c.buddy ? JSON.stringify(c) : `${c.num}=${d.num}`));
  return { id: q.kind + all.slice().sort().join(), things: q.groups.flatMap(({ cards: [c] }) => (c.n ? [c.n] : c.buddy ? [`${c.buddy.color} ${c.buddy.shape}`] : [])) };
};
