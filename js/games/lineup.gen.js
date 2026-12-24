// Alien Lineup puzzles. No screen code here. The pictures and their tags are in data/lineup.json.
//
// A question: cards [4] (picture names or numbers), odd (place of the odd one), rule [tag ids],
// reasons [{ say, icon }] with right = place of the true one, nice { place: words } for a clever other choice.
// A tag can be "maybe" for a picture. Such a picture never decides a puzzle.
import { rng } from '../rng.js';
import { t as tr } from '../i18n.js';

const num = (say, no, ask, icon, test, strong = 1) => ({ say, no, ask, icon, test, strong });
export const NUM = {
  even: num('All the others are even', 'is odd', 'Can you share each one between two friends?', '2 4 6', (v) => v % 2 === 0),
  odd: num('All the others are odd', 'is even', 'Can you share each one between two friends?', '1 3 5', (v) => v % 2 === 1),
  t3: num('All the others are in the 3 times table', 'is not in the 3 times table', 'Think of the times tables.', '×3', (v) => v % 3 === 0),
  t4: num('All the others are in the 4 times table', 'is not in the 4 times table', 'Think of the times tables.', '×4', (v) => v % 4 === 0),
  t5: num('All the others are in the 5 times table', 'is not in the 5 times table', 'Look at the last digit.', '×5', (v) => v % 5 === 0),
  t7: num('All the others are in the 7 times table', 'is not in the 7 times table', 'Think of the times tables.', '×7', (v) => v % 7 === 0),
  big: num('All the others are bigger than 50', 'is smaller than 50', 'Which are big and which are small?', '>50', (v) => v > 50),
  small: num('All the others are smaller than 50', 'is bigger than 50', 'Which are big and which are small?', '<50', (v) => v < 50),
  twin: num('All the others have two equal digits', 'has two different digits', 'Look at the two digits.', '3 3', (v) => v % 11 === 0),
  ten: num('The digits of all the others make 10', 'has digits that do not make 10', 'Add the two digits.', '6+4', (v) => Math.floor(v / 10) + (v % 10) === 10),
};
const OPPOSITE = { even: 'odd', odd: 'even', big: 'small', small: 'big' };

// What the level asks about: [last level, rules]. "n:" are numbers. "+" joins two rules.
const BANDS = [
  [2, ['blue', 'red', 'yellow', 'green', 'animal']],
  [5, ['blue', 'red', 'round', 'star', 'face', 'yellow', 'green', 'pink', 'orange']],
  [8, ['food', 'wear', 'toy', 'animal', 'sky', 'fruit', 'wheels']],
  [11, ['food', 'wear', 'toy', 'sky', 'planet', 'star', 'fruit', 'ride', 'animal']],
  [14, ['fly', 'light', 'look', 'planet', 'sea', 'wear', 'sky', 'ride', 'wheels', 'fruit']],
  [17, ['fly', 'light', 'look', 'planet', 'wear', 'sea', 'ride', 'wheels', 'toy', 'n:even', 'n:odd', 'n:big', 'n:t5']],
  [20, ['n:even', 'n:odd', 'n:big', 'n:small', 'n:t5', 'n:t3']],
  [24, ['n:t3', 'n:t4', 'n:t5', 'n:twin', 'n:big', 'planet', 'sea', 'fly']],
  [27, ['n:t3+even', 'n:t5+big', 'n:big+even', 'n:small+odd', 'n:ten', 'n:t7', 'sky+round']],
  [30, ['n:t3+odd', 'n:t3+big', 'n:t4+small', 'n:t5+odd', 'n:t7+even', 'n:ten+even', 'n:t3+even', 'sky+round', 'n:big+odd']],
];

export function makeLineup(level, seed, turn, redo, data) {
  const order = rng(seed).shuffle(BANDS.find(([to]) => level <= to)[1]); // three different rules in a level
  for (let t = 0; t < 3000; t++) {
    const R = rng(seed + turn * 7717 + redo * 1299709 + t * 104729);
    const q = attempt(order[t < 1500 ? turn : 3 + (turn % Math.max(1, order.length - 3))], level, R, data);
    if (q) return q;
  }
  throw new Error(`no lineup puzzle: level ${level} seed ${seed}`);
}

// true, false or null (maybe)
const has = (tags, data, card, id) => (tags === NUM ? NUM[id].test(card) : data.pictures[card].yes.includes(id) || (data.pictures[card].maybe.includes(id) ? null : false));

// Can this tag make place i the odd one?
// 'no' = the other three have it and this one does not. 'only' = only this one has it. 'perhaps' = only this one, maybe.
export function singles(tags, data, cards, i, id) {
  const v = cards.map((c) => has(tags, data, c, id)), others = v.filter((_, k) => k !== i);
  if (v[i] !== true && others.every((x) => x !== false)) return 'no';
  if (v[i] === true && others.every((x) => x !== true)) return 'only';
  return v[i] === null && others.every((x) => x === false) ? 'perhaps' : null;
}

function attempt(rule, level, R, data) {
  const numbers = rule.startsWith('n:'), ids = rule.replace('n:', '').split('+'), tags = numbers ? NUM : data.tags;
  const all = numbers ? Array.from({ length: 88 }, (_, i) => i + (level > 17 ? 11 : 2)) : Object.keys(data.pictures);
  const yes = (c) => ids.every((id) => has(tags, data, c, id) === true);
  const trio = R.shuffle(all.filter(yes)).slice(0, 3);
  // With two rules the odd one follows one of them, so both must be checked.
  const out = all.filter((c) => (ids.length === 1 ? has(tags, data, c, ids[0]) === false : ids.filter((id) => has(tags, data, c, id) === true).length === 1 && ids.some((id) => has(tags, data, c, id) === false)));
  if (trio.length < 3 || !out.length) return null;
  const odd = R.pick(out), cards = R.shuffle([...trio, odd]), at = cards.indexOf(odd);
  if (numbers && Math.max(...cards) > 50 && Math.min(...cards) < 50 && cards.filter((v) => v > 50).length === 1 && cards.find((v) => v > 50) !== odd) return null;
  // Fair? No other card may stand out for a sensible reason.
  const nice = {};
  for (const id of Object.keys(tags)) for (let i = 0; i < 4; i++) {
    if (i === at) continue;
    const s = singles(tags, data, cards, i, id);
    if (s === 'no' || (s === 'only' && tags[id].strong)) return null;
    if (s) nice[i] = id;
  }
  // In harder levels the odd one looks like it belongs: it shares something with two others.
  if (!numbers && level > 4 && t2(level) && !Object.keys(tags).some((id) => !ids.includes(id) && has(tags, data, odd, id) === true && cards.filter((c) => c !== odd && has(tags, data, c, id) === true).length)) return null;

  const allHave = (list) => cards.every((c, i) => i === at || list.every((id) => has(tags, data, c, id) !== false));
  const near = (id) => cards.filter((c) => has(tags, data, c, id) === true).length;
  let wrong;
  if (ids.length > 1) {
    const [a, b] = ids, pool = Object.keys(tags).filter((x) => !ids.includes(x) && (numbers || ['yellow', 'blue', 'planet', 'red'].includes(x)) && x !== 'twin');
    wrong = [OPPOSITE[a] && [OPPOSITE[a], b], OPPOSITE[b] && [a, OPPOSITE[b]], ...R.shuffle(pool).slice(0, 5).flatMap((x) => [[a, x], [x, b]])].filter(Boolean);
    wrong = wrong.filter((w) => !(OPPOSITE[w[0]] === w[1]) && w[0] !== w[1]);
  } else wrong = Object.keys(tags).filter((x) => x !== ids[0]).map((x) => [x, near(x) + R.next()]).sort((x, y) => y[1] - x[1]).map(([x]) => [x]);
  const key = (w) => [...w].sort().join();
  wrong = wrong.filter((w, i) => !allHave(w) && key(w) !== key(ids) && wrong.findIndex((x) => key(x) === key(w)) === i).slice(0, ids.length > 1 ? 4 : 5);
  wrong = R.shuffle(wrong).slice(0, 2);
  if (wrong.length < 2) return null;
  const list = R.shuffle([ids, ...wrong]);
  return { cards, odd: at, rule: ids, numbers, reasons: list.map((r) => reason(tags, r)), wrong: list, right: list.indexOf(ids), nice };
}
const t2 = (level) => level % 3 !== 0; // every third level is a little easier

const BARE = { // short forms for two rules in one sentence
  even: 'even', odd: 'odd', big: 'bigger than 50', small: 'smaller than 50', t3: 'in the 3 times table', t4: 'in the 4 times table', t5: 'in the 5 times table', t7: 'in the 7 times table',
  sky: 'in space', round: 'round', yellow: 'yellow', blue: 'blue', red: 'red', planet: 'planets',
};
export function reason(tags, ids) {
  if (ids.length === 1) return { say: tr(tags[ids[0]].say), icons: [tags[ids[0]].icon] };
  const icons = ids.map((i) => tags[i].icon);
  if (ids.includes('ten')) return { say: tr('All the others are {a}, and their digits make 10', { a: tr(BARE[ids.find((i) => i !== 'ten')]) }), icons };
  const [a, b] = ids.map((i) => tr(BARE[i])).sort((x, y) => x.length - y.length);
  return { say: tr('All the others are {a} and {b}', { a, b }), icons };
}
// What makes two questions the same (the four cards), and what is on them (for fresh.js).
export const lookOf = (q) => ({ id: q.cards.map(String).sort().join(), things: [...q.cards.map(String), 'rule:' + q.rule.join('+')] });
