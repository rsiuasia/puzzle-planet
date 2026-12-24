// Copycat Comet puzzles. No screen code here.
//
// A question: n cards in cols, base (picture), odd [{ at, how, ... }] (one or two cards that differ), nudge [[x, y]] for every card.
// how: 'pic' another picture, 'flip' mirrored, 'turn' turned by deg, 'small' scaled by k, 'star' a star sticker of size k at x, y.
import { rng } from '../rng.js';

// Pictures that are easy to tell from their mirror image.
const FLIP = ['it_airplane', 'it_cheese', 'it_flag', 'it_juice', 'it_radio', 'it_telescope', 'it_torch', 'it_toyrover', 'it_wrench', 'it_noodle', 'it_glove', 'rover'];
const ITEMS = [...FLIP, 'it_rocket', 'it_cone', 'it_pizza', 'it_backpack', 'it_battery', 'it_lantern', 'it_sailboat', 'it_helmet', 'it_pop', 'it_crystal', 'it_boots', 'it_plush'];
const STICKY = ['it_helmet', 'it_pizza', 'it_cookie', 'it_balloon', 'it_tank', 'it_battery', 'it_cheese', 'it_boots', 'it_radio', 'sp_mars', 'sp_moon', 'sp_neptune'];
// Pictures drawn in pairs, from a big change to a tiny one.
const PAIRS = [
  { base: 'cc_cat', pic: 'odd_cat_bow', where: 'Look at the ears!', yes: 'a red bow' },
  { base: 'cc_alien', pic: 'odd_alien_tip', where: 'Look at the antennas!', yes: 'a red tip' },
  { base: 'cc_cat', pic: 'odd_cat_star', where: 'Look above the nose!', yes: 'a star' },
  { base: 'cc_alien', pic: 'odd_alien_star', where: 'Look above the eyes!', yes: 'a star' },
  { base: 'cc_alien', pic: 'odd_alien_spot', where: 'Look above the eyes!', yes: 'one more spot' },
  { base: 'cc_cat', pic: 'odd_cat_nose', where: 'Look at the nose!', yes: 'a blue nose' },
  { base: 'cc_alien', pic: 'cc_alien_tooth', where: 'Look at the teeth!', yes: 'the tooth on the other side' },
  { base: 'cc_alien', pic: 'odd_alien_teeth', where: 'Look at the teeth!', yes: 'two teeth' },
  { base: 'cc_alien', pic: 'odd_alien_mole', where: 'Look near the mouth!', yes: 'a small spot' },
];

export const gridOf = (level, device) => (level <= 4 ? 6 : level <= 9 ? 9 : level <= 16 ? 12 : level >= 24 && device === 'pad' ? 20 : 16);

export function makeCopycat(level, seed, turn, redo, device) {
  const R = rng(seed + turn * 7717 + redo * 1299709), n = gridOf(level, device), two = level >= 20;
  // Three kinds in every level: one drawn pair and two of the others.
  const kind = rng(seed).shuffle(['pic', ...rng(seed + 1).shuffle(['flip', 'turn', 'small', 'star']).slice(0, 2)])[turn];
  const hard = two ? (level - 20) / 10 : level / 19; // 0 easy ... 1 hard, starts again a little lower when two are different
  const mix = (from, to) => from + (to - from) * Math.min(1, Math.max(0, hard));
  let base, make, where, yes;
  if (kind === 'pic') {
    const lo = Math.min(6, Math.floor(mix(0, 6.9))), list = PAIRS.slice(lo, lo + 3), first = R.pick(list);
    const same = PAIRS.filter((p) => p.base === first.base && p !== first), second = R.shuffle(same.filter((p) => PAIRS.indexOf(p) >= lo - 3))[0] || same.at(-1);
    base = first.base;
    make = [first, second].map((p) => ({ how: 'pic', pic: p.pic }));
    where = [first.where, second.where]; yes = [first.yes, second.yes];
  } else {
    base = R.pick(kind === 'flip' ? FLIP : kind === 'star' ? STICKY : ITEMS);
    const side = R.pick([-1, 1]);
    const one = (s) => ({
      flip: { how: 'flip' }, turn: { how: 'turn', deg: s * Math.round(mix(34, 9)) }, small: { how: 'small', k: +mix(0.68, 0.88).toFixed(3) },
      star: { how: 'star', k: +mix(0.34, 0.15).toFixed(3), x: 0.5 + s * 0.07, y: +(0.44 + R.next() * 0.16).toFixed(3) },
    })[kind];
    make = [one(side), one(-side)];
    where = { flip: 'Which way does it point?', turn: 'Look for one that leans.', small: 'Look at the size!', star: 'Look for a small star!' }[kind];
    yes = { flip: 'looks the other way', turn: 'leans to the side', small: 'smaller', star: 'a star on it' }[kind];
    where = [where, where]; yes = [yes, yes];
  }
  const places = R.shuffle(Array.from({ length: n }, (_, i) => i)).slice(0, two ? 2 : 1);
  return {
    n, base, kind, odd: places.map((at, i) => ({ at, ...make[i], where: where[i], yes: yes[i] })),
    nudge: Array.from({ length: n }, () => [R.range(-5, 5), R.range(-5, 5)]),
    order: R.shuffle(Array.from({ length: n }, (_, i) => i)), // which wrong cards a hint takes away first
  };
}
