// Space Shop questions. No screen code here.
//
// kind: add, three, many, both (a few of one thing and one other thing), change, manychange  -> type a number
//       budget -> find all the ways to spend it      give -> pay the change      bill -> find the wrong line
import { rng } from '../rng.js';
import { t, join, end } from '../i18n.js';

export const ITEMS = {
  it_juice: 'Moon juice', it_cookie: 'Star cookie', it_pop: 'Comet pop', it_pizza: 'Space pizza', it_cone: 'Ice cone', it_jelly: 'Alien jelly', it_cheese: 'Moon cheese', it_noodle: 'Hot noodles',
  it_helmet: 'Helmet', it_boots: 'Moon boots', it_glove: 'Gloves', it_backpack: 'Backpack', it_tank: 'Air tank', it_goggles: 'Goggles', it_watch: 'Watch',
  it_torch: 'Flashlight', it_wrench: 'Wrench', it_map: 'Star map', it_telescope: 'Telescope', it_radio: 'Radio', it_battery: 'Battery', it_compass: 'Compass', it_lantern: 'Lantern',
  it_toyrover: 'Toy rover', it_plush: 'Alien toy', it_ball: 'Ball', it_rock: 'Moon rock', it_crystal: 'Crystal', it_flag: 'Flag', it_camera: 'Camera',
  it_apple: 'Apple', it_banana: 'Banana', it_donut: 'Donut', it_cupcake: 'Cupcake', it_burger: 'Burger', it_hotdog: 'Hot dog', it_popcorn: 'Popcorn', it_milk: 'Milk', it_melon: 'Watermelon',
  it_cake: 'Cake', it_carrot: 'Carrot', it_grapes: 'Grapes', it_robot: 'Robot', it_blocks: 'Blocks', it_teddy: 'Teddy bear', it_kite: 'Kite', it_drum: 'Drum', it_dice: 'Dice',
  it_top: 'Spinning top', it_guitar: 'Guitar', it_trumpet: 'Trumpet', it_skate: 'Skateboard', it_puzzle: 'Puzzle', it_cap: 'Cap', it_crown: 'Crown', it_scarf: 'Scarf', it_shoe: 'Shoe',
  it_sock: 'Sock', it_hat: 'Sun hat', it_shades: 'Sunglasses', it_umbrella: 'Umbrella', it_lamp: 'Lamp', it_candle: 'Candle', it_bulb: 'Light bulb', it_loupe: 'Magnifier',
  it_binoc: 'Binoculars', it_book: 'Book', it_pencil: 'Pencil', it_clock: 'Alarm clock', it_mug: 'Cup', it_bucket: 'Bucket', it_hammer: 'Hammer', it_scissors: 'Scissors',
  it_palette: 'Paint box', it_tent: 'Tent', it_magnet: 'Magnet', it_brush: 'Toothbrush', it_bell: 'Bell', it_cactus: 'Cactus', it_flower: 'Flower', it_gift: 'Present', it_bike: 'Bicycle',
};
export const CASH = [50, 20, 10, 5, 1];

const LEVELS = [
  ['add1', 'add1', 'many1'], ['add1', 'many1', 'change20'], ['add2', 'many1', 'change20'], ['add2', 'many2', 'change50'], ['add2', 'many2', 'budget'],
  ['add3', 'change50', 'budget'], ['add3', 'many2', 'budget'], ['many3', 'change50', 'budget'], ['add3', 'change100', 'budget'], ['add3', 'both1', 'budget'],
  ['change100', 'many3', 'budget'], ['add3', 'give50', 'budget'], ['give50', 'change100', 'budget'], ['bill1', 'both1', 'budget'], ['three', 'give100', 'budget'],
  ['three', 'bill1', 'budget'], ['both2', 'give100', 'budget'], ['bill1', 'manychange', 'budget'], ['three', 'give100', 'budget'], ['bill2', 'manychange', 'budget'],
  ['both2', 'give2', 'budget'], ['three2', 'bill2', 'budget'], ['manychange', 'give2', 'budget'], ['both2', 'bill2', 'budget'], ['give2', 'manychange', 'budget'],
  ['three2', 'bill2', 'budget'], ['both3', 'give2', 'budget'], ['bill2', 'manychange', 'budget'], ['both3', 'give2', 'budget'], ['bill2', 'both3', 'budget'],
];
// last level, dollars, number of things, fewest and most answers, prices are times this
const BUDGET = [[5, [10, 12, 15], 3, 2, 2, 1], [6, [20], 3, 2, 2, 1], [8, [20, 24], 3, 2, 3, 1], [9, [30], 3, 2, 3, 2], [12, [40, 50], 3, 3, 4, 2], [14, [100], 3, 3, 4, 5], [16, [90, 100], 3, 4, 5, 5], [19, [60, 80, 100], 4, 4, 6, 5], [22, [60, 80, 100], 4, 5, 7, 5], [25, [80, 100], 4, 5, 8, 5], [30, [80, 100, 120], 5, 6, 8, 5]];
export const kindsOf = (level) => LEVELS[level - 1];

// Every way to spend exactly `money`: a list of how many of each thing.
export function waysToSpend(prices, money) {
  const out = [], now = [];
  (function next(i, left) {
    if (i === prices.length) { if (!left) out.push(now.slice()); return; }
    for (let n = 0; n * prices[i] <= left; n++) { now[i] = n; next(i + 1, left - n * prices[i]); }
  })(0, money);
  return out;
}
// The fewest notes and coins for some change.
export function fewest(money) { const out = []; for (const c of CASH) while (money >= c) { out.push(c); money -= c; } return out; }

const carry = (a, b) => (a % 10) + (b % 10) >= 10;
export function makeShop(level, seed, turn, redo = 0) {
  const R = rng(seed + turn * 7919 + redo * 104729), word = kindsOf(level)[turn], hard = +(word.match(/\d+$/)?.[0] || 1), names = R.shuffle(Object.keys(ITEMS));
  const thing = (i, price, n = 1) => ({ n: names[i], price, many: n }), plain = level >= 20; // later he finds the sum himself
  const sum = (kind, items, extra = {}) => { const total = items.reduce((s, x) => s + x.price * x.many, 0); return { kind, items, total, answer: extra.pay ? extra.pay - total : total, plain, ...extra }; };
  if (word.startsWith('add')) {
    if (hard === 1) return sum('add', [thing(0, R.range(3, 9)), thing(1, R.range(2, 9))]);
    for (;;) { const a = R.range(hard === 2 ? 11 : 17, hard === 2 ? 35 : 58), b = R.range(hard === 2 ? 4 : 14, hard === 2 ? 28 : 47); if (a !== b && carry(a, b) === (hard === 3) && a + b <= 100) return sum('add', [thing(0, a), thing(1, b)]); }
  }
  if (word.startsWith('three')) { const big = word === 'three2'; for (;;) { const p = [0, 1, 2].map(() => R.range(big ? 16 : 8, big ? 48 : 36)); if (new Set(p).size === 3 && (big || p[0] + p[1] + p[2] <= 100)) return sum('three', p.map((x, i) => thing(i, x))); } }
  if (word === 'manychange') { const n = R.range(3, 6), price = R.range(4, 12), pay = n * price < 50 ? 50 : 100; return sum('manychange', [thing(0, price, n)], { pay }); }
  if (word.startsWith('many')) return sum('many', [thing(0, R.range([2, 3, 6][hard - 1], [5, 8, 12][hard - 1]), R.range([2, 3, 4][hard - 1], [4, 6, 9][hard - 1]))]);
  if (word.startsWith('both')) { const n = R.range(2, [3, 5, 7][hard - 1]), price = R.range(3, [9, 12, 12][hard - 1]); return sum('both', [thing(0, price, n), thing(1, R.range([5, 12, 25][hard - 1], [20, 35, 58][hard - 1]))]); }
  if (word.startsWith('change')) return sum('change', [thing(0, R.range({ 20: 3, 50: 11, 100: 23 }[hard], hard - 4))], { pay: hard });
  if (word.startsWith('give')) {
    const pay = word === 'give50' ? R.pick([20, 50]) : R.pick([50, 100]), two = word === 'give2';
    for (;;) { const p = [R.range(6, pay - 8), ...(two ? [R.range(5, 45)] : [])], total = p.reduce((a, b) => a + b, 0), left = pay - total; if (left >= 6 && fewest(left).length <= (two ? 8 : 6) && fewest(left).length >= 2) return { ...sum('give', p.map((x, i) => thing(i, x)), { pay }), coins: fewest(left) }; }
  }
  if (word.startsWith('bill')) {
    const rows = [0, 1, 2].map((i) => thing(i, R.range(3, hard > 1 ? 12 : 9), R.range(2, hard > 1 ? 7 : 4))), wrong = R.int(4), said = rows.map((x) => x.price * x.many);
    const slip = (v, step) => { const p = R.pick([v + 1, v - 1, v + 10, v - 10, v + step, v - step].filter((x) => x > 1 && x !== v)); return p; };
    if (wrong < 3) said[wrong] = slip(said[wrong], rows[wrong].price);
    const total = said[0] + said[1] + said[2];
    return { kind: 'bill', items: rows, said: [...said, wrong === 3 ? slip(total, 10) : total], right: [...rows.map((x) => x.price * x.many), total], wrong, answer: wrong };
  }
  const [, sums, count, lo, hi, step] = BUDGET.find(([to]) => level <= to), money = R.pick(sums);
  for (let i = 0; i < 20000; i++) {
    const least = Math.ceil(money / 10 / step), most = Math.floor((money * 0.6) / step), prices = [...new Set(Array.from({ length: count }, () => R.range(Math.max(least, step === 1 ? 2 : 1), most) * step))].sort((a, b) => a - b);
    if (prices.length !== count) continue;
    const ways = waysToSpend(prices, money);
    if (ways.length >= lo && ways.length <= hi && prices.every((_, k) => ways.some((w) => w[k])) && ways.every((w) => w.reduce((a, b) => a + b, 0) <= 10)) return { kind: 'budget', money, items: prices.map((p, k) => thing(k, p)), ways };
  }
  throw new Error(`no budget: level ${level} seed ${seed}`);
}

// What makes two questions the same (the numbers), and what is for sale (for fresh.js).
export const lookOf = (q) => ({ id: [q.kind, q.pay || q.money || 0, ...q.items.map((x) => `${x.price}x${x.many}`).sort()].join(), things: q.items.map((x) => x.n) });
export const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
export const nameOf = (x) => t(ITEMS[x.n]);
// The sum in signs, for example "$24 + $38".
export function sumOf(q, d = '$') {
  const one = (x) => (x.many > 1 ? `${x.many} × ${d}${x.price}` : d + x.price);
  return q.pay ? `${d}${q.pay} − ${q.items.map(one).join(' − ')}` : q.items.map(one).join(' + ');
}
// What Ryan asks and the help for number questions: { ask, help: [hint, stronger hint], demo, yes }
export function wordsOf(q, player) {
  const [x, y, z] = q.items, all = `${sumOf(q, '')} = ${q.answer}`, yes = join(t('Yes!'), end(all)), show = (...steps) => join(t('Look:'), ...steps.map((s) => end(s)));
  if (q.kind === 'add') {
    const a = Math.max(x.price, y.price), b = Math.min(x.price, y.price), at = a - (a % 10), bt = b - (b % 10);
    const small = a < 10 || !bt, step = 10 - (a % 10);
    const help = small ? [t('Start at {a} and count up {b} more.', { a, b }), b > step && step < 10 ? t('First {sum}. Then add {left} more.', { sum: `${a} + ${step} = ${a + step}`, left: b - step }) : t('Count {n} steps: {list}…', { n: b, list: Array.from({ length: b - 1 }, (_, i) => a + 1 + i).join(', ') })]
      : [t('{sum}: first {tens}, then {ones}.', { sum: `${a} + ${b}`, tens: `${at} + ${bt}`, ones: `${a % 10} + ${b % 10}` }), t('{tens} and {ones}. Now put them together.', { tens: `${at} + ${bt} = ${at + bt}`, ones: `${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}` })];
    return { ask: t('How much for both, {name}?', { name: player }), help, demo: small ? show(all) : show(`${at} + ${bt} = ${at + bt}`, `${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}`, all), yes };
  }
  if (q.kind === 'three') { const ab = `${x.price} + ${y.price} = ${x.price + y.price}`; return { ask: t('How much for all three, {name}?', { name: player }), help: [t('Add two of them first. Then add the last one.'), t('First {sum}. Then add {left} more.', { sum: ab, left: z.price })], demo: show(ab, `${x.price + y.price} + ${z.price} = ${q.answer}`), yes }; }
  const cost = x.price * x.many, times = `${x.many} × ${x.price} = ${cost}`, less = t('{sum}. Now add one more {n}.', { sum: `${x.many - 1} × ${x.price} = ${cost - x.price}`, n: x.price });
  if (q.kind === 'many') return { ask: t('How much for {n} of them, {name}?', { n: x.many, name: player }), help: [t('{sum} means {n} times the number {p}.', { sum: `${x.many} × ${x.price}`, n: x.many, p: x.price }), less], demo: show(`${x.many - 1} × ${x.price} = ${cost - x.price}`, `${cost - x.price} + ${x.price} = ${cost}`), yes };
  if (q.kind === 'both') return { ask: t('How much in all, {name}?', { name: player }), help: [t('First work out {sum}. Then add the other price.', { sum: `${x.many} × ${x.price}` }), t('First {sum}. Then add {left} more.', { sum: times, left: y.price })], demo: show(times, `${cost} + ${y.price} = ${q.answer}`), yes };
  // change
  const ten = Math.ceil(q.total / 10) * 10, count = ten > q.total && ten < q.pay ? t('{sum}. Now go from {ten} to {cost}.', { sum: `${q.total} + ${ten - q.total} = ${ten}`, ten, cost: q.pay }) : t('Take {b} away from {a}.', { a: q.pay, b: q.total });
  const ask = t('You pay with ${n}. How much change do you get?', { n: q.pay });
  if (q.kind === 'manychange') return { ask, help: [t('First work out {sum}. Then take it away from {n}.', { sum: `${x.many} × ${x.price}`, n: q.pay }), t('{sum}. Now count up from {a} to {b}.', { sum: times, a: cost, b: q.pay })], demo: show(times, `${q.pay} − ${cost} = ${q.answer}`), yes };
  return { ask, help: [t('Count up from {a} to {b}.', { a: q.total, b: q.pay }), count], demo: show(`${q.total} + ${q.answer} = ${q.pay}`, `${q.pay} − ${q.total} = ${q.answer}`), yes };
}
