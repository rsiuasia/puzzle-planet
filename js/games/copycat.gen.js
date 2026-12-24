// Copycat Comet puzzles. No screen code here.
//
// A question: n cards that all show `card`, except odd [{ at, card, where, yes }] (one, two or three of them).
// A card is a list of things { n picture, p place, k smaller, flip, deg } on `of` places (1: one big picture) or { ship: { engine, wings, body, cock, boost } }.
// spin [deg] turns every whole card, nudge [[x, y]] moves it a little. order: which wrong cards a hint takes away first.
//
// Four kinds: 'scene' many things on one card, 'ship' a rocket built from parts, 'spin' everything is turned and one is mirrored, 'pic' faces drawn with one small change.
import { rng } from '../rng.js';
import { NAME } from '../names.js';
import { t } from '../i18n.js';

// ---- Faces drawn in pairs, from a big change to a tiny one ----
const PAIRS = [
  ['cc_cat', 'odd_cat_bow', 'Look at the ears!', 'Yes! This one has a red bow.'],
  ['cc_alien', 'odd_alien_tip', 'Look at the antennas!', 'Yes! This one has a red tip.'],
  ['cc_cat', 'odd_cat_star', 'Look above the nose!', 'Yes! This one has a star.'],
  ['cc_alien', 'odd_alien_star', 'Look above the eyes!', 'Yes! This one has a star.'],
  ['cc_alien', 'odd_alien_spot', 'Look above the eyes!', 'Yes! This one has one more spot.'],
  ['cc_cat', 'odd_cat_nose', 'Look at the nose!', 'Yes! This one has a blue nose.'],
  ['cc_alien', 'cc_alien_tooth', 'Look at the teeth!', 'Yes! The tooth is on the other side.'],
  ['cc_alien', 'odd_alien_teeth', 'Look at the teeth!', 'Yes! This one has two teeth.'],
  ['cc_alien', 'odd_alien_mole', 'Look near the mouth!', 'Yes! This one has a small spot.'],
];

// ---- Rockets: changes [part, level, level] that can be seen on a small card, from big to small ----
const SWAPS = [
  'e13 e14 e15 e24 e25 e35 e45 o12 o13 o14 o15 o25 o35 o45 w15 w25',
  'e23 e34 w14 w24 w34 w35 w45 b13 b14 b15 b23 b24 b25 o24 o34',
  'e12 w13 w23 b12 c12 c13 c14 c15 c23 c24 c25 c34 c35 o23 b35 b45',
].map((s) => s.split(' ').map((x) => [{ e: 'engine', w: 'wings', b: 'body', c: 'cock', o: 'boost' }[x[0]], +x[1], +x[2]]));
const SHIP_WORDS = {
  engine: ['Look at the engines!', 'Yes! This rocket has a different engine.'], wings: ['Look at the wings!', 'Yes! This rocket has different wings.'],
  body: ['Look at the belt around the rocket!', 'Yes! This rocket has a different belt.'], cock: ['Look at the window and the top!', 'Yes! This rocket has a different cockpit.'],
  boost: ['Look at the sides of the rocket!', 'Yes! This rocket has different boosters.'],
};

// ---- Things for scenes ----
const FLIP = ['it_airplane', 'it_cheese', 'it_flag', 'it_juice', 'it_radio', 'it_telescope', 'it_torch', 'it_toyrover', 'it_wrench', 'it_noodle', 'rover']; // easy to tell from their mirror image
const LEAN = ['it_airplane', 'it_flag', 'it_juice', 'it_radio', 'it_toyrover', 'it_rocket', 'it_cone', 'it_backpack', 'it_battery', 'it_lantern', 'it_sailboat', 'it_plush', 'it_camera', 'rover'];
const LIKE = [['it_cone', 'it_pop'], ['it_camera', 'it_radio'], ['it_compass', 'it_watch'], ['it_cookie', 'it_pizza'], ['it_tank', 'it_battery'], ['it_ball', 'it_planet'], ['sp_moon', 'sp_mars'],
  ['av_helmet_red', 'av_helmet_pink'], ['av_helmet_teal', 'av_helmet_blue'], ['av_helmet_teal', 'av_helmet_green'], ['it_lantern', 'it_tank'], ['sp_jupiter', 'sp_mars'], ['it_plush', 'it_jelly']];
const THINGS = [...new Set([...FLIP, ...LEAN, ...LIKE.flat(), 'it_crystal', 'it_boots', 'it_helmet', 'it_balloon', 'it_star', 'it_goggles', 'it_map', 'sp_saturn', 'sp_neptune'])];
const FRIENDS = ['Zoe', 'Elena', 'Hazel', 'Mona', 'Ryan', 'Isaac', 'Pluto'];
// Places [x, y, size] for 3, 4, 5 and 6 things. SQUARE is for square cards, WIDE for wide ones (size is a part of the height).
export const SQUARE = {
  3: [[0.5, 0.27, 0.54], [0.25, 0.74, 0.5], [0.75, 0.74, 0.5]],
  4: [[0.26, 0.26, 0.5], [0.74, 0.26, 0.5], [0.26, 0.75, 0.5], [0.74, 0.75, 0.5]],
  5: [[0.22, 0.22, 0.45], [0.78, 0.22, 0.45], [0.5, 0.5, 0.42], [0.22, 0.79, 0.45], [0.78, 0.79, 0.45]],
  6: [[0.2, 0.2, 0.43], [0.65, 0.17, 0.43], [0.35, 0.5, 0.42], [0.8, 0.5, 0.42], [0.2, 0.81, 0.43], [0.65, 0.83, 0.43]],
};
export const WIDE = {
  3: [[0.5, 0.29, 0.54], [0.2, 0.7, 0.54], [0.8, 0.7, 0.54]],
  4: [[0.27, 0.26, 0.52], [0.73, 0.26, 0.52], [0.27, 0.75, 0.52], [0.73, 0.75, 0.52]],
  5: [[0.17, 0.26, 0.5], [0.5, 0.26, 0.5], [0.83, 0.26, 0.5], [0.33, 0.75, 0.5], [0.67, 0.75, 0.5]],
  6: [[0.17, 0.26, 0.5], [0.5, 0.26, 0.5], [0.83, 0.26, 0.5], [0.17, 0.75, 0.5], [0.5, 0.75, 0.5], [0.83, 0.75, 0.5]],
};
// Raised arms, tails and wheels: turned as you like, these never look like their mirror image.
const SPIN = ['full_Elena_happy', 'full_Zoe_happy', 'full_Hazel_happy', 'full_Ryan_happy', 'full_Mona_happy', 'full_Pluto_happy', 'full_Isaac_happy', 'rover', 'rover_broken', 'it_airplane', 'it_toyrover', 'house', 'it_flag', 'site_launch', 'site_nile'];

export const manyOf = (level) => (level < 14 ? 1 : level < 24 ? 2 : 3);
export function gridOf(level, device, kind) {
  if (level === 1) return 6;
  if (level <= 5) return 9;
  if (level < 14) return 12;
  if (device === 'phone') return kind === 'spin' ? 16 : 12;
  return level >= 24 && kind !== 'scene' ? 18 : 15;
}
export const kindsOf = (level, seed) => { // three different kinds in every level, always with one scene
  const R = rng(seed);
  return R.shuffle(['scene', ...R.shuffle(level < 3 ? ['ship', 'pic'] : ['ship', 'spin', 'pic']).slice(0, 2)]);
};

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function pics(level, R, many, device) {
  const pairs = device === 'phone' ? PAIRS.slice(0, 7) : PAIRS; // the last two are too tiny on a phone
  const lo = Math.min(5, Math.floor(level / 3)), first = R.pick(pairs.slice(lo, lo + 4).filter((p) => many === 1 || p[0] === 'cc_alien')); // the cat has too few small changes
  const rest = R.shuffle(pairs.filter((p) => p[0] === first[0] && p !== first)).sort((a, b) => (PAIRS.indexOf(b) >= lo) - (PAIRS.indexOf(a) >= lo));
  const one = (n) => [{ n }];
  return { card: one(first[0]), odd: [first, ...rest].slice(0, many).map(([, n, where, yes]) => ({ card: one(n), where: t(where), yes: t(yes) })) };
}

function ships(level, R, many, device) {
  const base = { engine: R.range(1, 5), wings: R.range(2, 5), body: R.range(1, 5), cock: R.range(1, 5), boost: R.range(1, 4) }; // the widest boosters would hide the wings
  const tiers = level < 4 ? [0] : level < 9 ? [0, 1] : level < 15 ? [1, 2] : [2, 1];
  const use = [], odd = [];
  for (const tier of [...tiers, 1, 0]) for (const [part, a, b] of R.shuffle(SWAPS[tier])) {
    if (odd.length === many || use.includes(part)) continue;
    const to = base[part] === a ? b : base[part] === b ? a : 0;
    if (device === 'phone' && part === 'body' && a > 2) continue; // only a tiny star on the belt
    if (!to || (part === 'wings' && base.boost > 2 && Math.min(a, b) < 2)) continue;
    use.push(part);
    odd.push({ card: [{ ship: { ...base, [part]: to } }], where: t(SHIP_WORDS[part][0]), yes: t(SHIP_WORDS[part][1]) });
  }
  return { card: [{ ship: base }], odd };
}

function spins(level, R, many) {
  const n = R.pick(SPIN), one = (flip) => [{ n, ...(flip && { flip }) }];
  return { card: one(false), wide: level < 7 ? 50 : level < 13 ? 100 : 180, odd: Array.from({ length: many }, () => ({ card: one(true), where: t('Turn each one in your head. One is a mirror picture!'), yes: t('Yes! This one is the mirror picture.') })) };
}

function scenes(level, R, many, device) {
  const count = level < 3 ? 3 : level < 9 ? 4 : level < 17 || device === 'phone' ? 5 : 6, hard = level > 8;
  const ways = R.shuffle(level < 3 ? ['gone', 'other', 'flip'] : level < 9 ? ['other', 'flip', 'face', 'trade', 'lean'] : ['like', 'flip', 'face', 'trade', 'lean', 'small', ...(device === 'phone' ? [] : ['drawn'])]);
  const place = R.shuffle(Array.from({ length: count }, (_, i) => i)), card = [], put = (n) => { card.push({ n, p: place[card.length] }); return card.length - 1; };
  const name = (n) => t(NAME[n]), fresh = (list) => R.pick(list.filter((n) => !card.some((c) => c.n === n)));
  const change = (i, to) => card.map((c, k) => (k === i ? { ...c, ...to } : c));
  const todo = []; // made after every thing has its place, so all the odd cards share the rest
  let free = []; // things nobody changes yet
  for (const way of ways) {
    if (todo.length === many) break;
    if ((way === 'face' || way === 'drawn') && card.some((c) => /^(head|cc)_/.test(c.n))) continue; // one face on a card is enough
    if (card.length === count) continue;
    if (way === 'face') {
      const f = R.pick(device === 'phone' ? FRIENDS.slice(0, -1) : FRIENDS), i = put(`head_${f}_happy`), mood = R.pick(hard ? ['sad', 'scared', 'angry'] : ['sad', 'angry']);
      todo.push(() => ({ card: change(i, { n: `head_${f}_${mood}` }), where: t('Look at the faces!'), yes: t('Yes! This one has a different face.') }));
    } else if (way === 'drawn') {
      const p = R.pick([1, 2, 3, 5].map((k) => PAIRS[k])), i = put(p[0]);
      todo.push(() => ({ card: change(i, { n: p[1] }), where: t(p[2]), yes: t(p[3]) }));
    } else if (way === 'trade') {
      if (count - card.length < 2) continue;
      const i = put(fresh(THINGS)), j = put(fresh(THINGS));
      todo.push(() => ({ card: card.map((c, k) => (k === i ? { ...c, n: card[j].n } : k === j ? { ...c, n: card[i].n } : c)), where: t('Look at the place of each thing.'), yes: t('Yes! Two things traded places.') }));
    } else {
      let n, to, words;
      if (way === 'flip') { n = fresh(FLIP); to = { flip: true }; words = 'Yes! The {thing} looks the other way.'; }
      if (way === 'lean') { n = fresh(LEAN); to = { deg: R.pick([-1, 1]) * (hard ? 24 : 34) }; words = 'Yes! The {thing} leans to the side.'; }
      if (way === 'small') { n = fresh(THINGS); to = { small: true }; words = 'Yes! The {thing} is smaller.'; }
      if (way === 'gone') { n = fresh(THINGS); to = { gone: true }; words = 'Yes! The {thing} is not there.'; }
      if (way === 'other') { n = fresh(THINGS); to = {}; words = 'Yes! Something is there instead of the {thing}.'; }
      if (way === 'like') { const pair = R.shuffle(R.pick(LIKE)); if (pair.some((x) => card.some((c) => c.n === x))) continue; n = pair[0]; to = { n: pair[1] }; words = 'Yes! Something is there instead of the {thing}.'; }
      const i = put(n), thing = name(n);
      todo.push(() => {
        if (way === 'other') to = { n: fresh(THINGS) };
        const c = to.small ? change(i, { k: 0.62 }) : to.gone ? card.filter((_, k) => k !== i) : change(i, to);
        return { card: c, where: way === 'gone' ? t('Count the things on each card.') : t('Look at the {thing}!', { thing }), yes: t(words, { thing }) };
      });
    }
  }
  free = THINGS.filter((n) => !todo.length || !LIKE.some((l) => l.includes(n) && l.some((x) => card.some((c) => c.n === x))));
  while (card.length < count) put(fresh(free));
  return { card, of: count, odd: todo.map((f) => f()) };
}

const KINDS = { scene: scenes, ship: ships, spin: spins, pic: pics };
export function makeCopycat(level, seed, turn, redo, device) {
  const kind = kindsOf(level, seed)[turn], n = gridOf(level, device, kind), many = manyOf(level);
  for (let i = 0; i < 200; i++) {
    const R = rng(seed + turn * 7717 + redo * 1299709 + i * 104729), q = KINDS[kind](level, R, many, device);
    if (q.odd.length < many || q.odd.some((o, k) => same(o.card, q.card) || (kind !== 'spin' && q.odd.slice(0, k).some((x) => same(x.card, o.card))))) continue;
    const list = () => R.shuffle(Array.from({ length: n }, (_, k) => k)), places = list();
    const move = kind === 'pic' ? 5 : 2;
    return {
      n, kind, of: q.of || 1, card: q.card, odd: q.odd.map((o, k) => ({ at: places[k], ...o })),
      nudge: Array.from({ length: n }, () => [R.range(-move, move), R.range(-move, move)]),
      spin: Array.from({ length: n }, () => (kind === 'spin' ? R.range(-q.wide, q.wide) : kind === 'pic' && level > 9 ? R.range(-18, 18) : 0)),
      order: list(),
    };
  }
  throw new Error(`no copycat puzzle: level ${level} seed ${seed} turn ${turn}`);
}
export const picturesOf = (q) => [...new Set([q.card, ...q.odd.map((o) => o.card)].flat().flatMap((c) => (c.ship ? shipLayers(c.ship) : c.n)))];
export const shipLayers = (s) => [`rp_engine_${s.engine}_fire`, `rp_wings_${s.wings}`, `rp_body_${s.body}`, `rp_cock_${s.cock}`, ...(s.boost > 1 ? [`rp_boost_${s.boost}_fire`] : [])];
