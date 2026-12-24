// The 7 games. `ready` turns a game on. x and y are its place on the wide star map.
import { mazeSpec } from './games/maze.gen.js';
import { slideSpec } from './games/slide.gen.js';
import { t } from './i18n.js';

export const isPhone = () => Math.min(screen.width, screen.height) < 700;
export const mazeDevice = () => (isPhone() ? 'phone' : 'pad');

function mazeNext(level) {
  const { n, extras } = mazeSpec(level, mazeDevice());
  if (extras.length === 3) return t('crystals, a gate and doors');
  if (extras.includes('key')) return extras.includes('gems') ? t('crystals and a gate') : t('open the gate');
  if (extras.includes('gems')) return t('collect 3 crystals');
  if (extras.includes('doors')) return t('one-way doors');
  return n >= 16 ? t('a big {n} × {n} maze', { n }) : t('a {n} × {n} maze', { n });
}
const SLIDE_NEXT = { plain: 'stop on the crystal', wrench: 'find the wrench', turn: 'arrows that turn you', crack: 'ice that breaks', mix: 'everything together' };

const SETS = ['{n} level finished', '{n} levels finished'];
// [last level, words]
const band = (list) => (level) => t(list.find(([to]) => level <= to)[1]);
const SIGNAL_NEXT = [[5, 'patterns and counting'], [10, 'things that turn'], [15, 'two changes at once'], [20, 'patterns that grow'], [25, 'times tables'], [30, 'two gaps and secret rules']];
const LINEUP_NEXT = [[5, 'colors and shapes'], [11, 'what they are'], [17, 'what they do'], [24, 'numbers'], [30, 'two rules at once']];
const COPYCAT_NEXT = [[2, 'find the odd one'], [5, '9 look-alikes'], [13, '12 look-alikes'], [23, 'two are different'], [30, 'three are different']];

export const GAMES = [
  { id: 'maze', name: 'Maze Moon', bg: 'maze', friend: 'Zoe', x: 0, y: 14, ready: true, count: ['{n} maze solved', '{n} mazes solved'], about: mazeNext },
  { id: 'slide', name: 'Ice Slide', bg: 'ice', friend: 'Pluto', x: 262, y: 168, ready: true, count: ['{n} puzzle solved', '{n} puzzles solved'], about: (l) => t(SLIDE_NEXT[slideSpec(l).kind]) },
  { id: 'signal', name: 'Signal Station', bg: 'signal', friend: 'Mona', x: 20, y: 308, ready: true, count: SETS, about: band(SIGNAL_NEXT) },
  { id: 'lineup', name: 'Alien Lineup', bg: 'green', friend: 'Elena', x: 850, y: 34, ready: true, count: SETS, about: band(LINEUP_NEXT) },
  { id: 'copycat', name: 'Copycat Comet', bg: 'comet', friend: 'Isaac', x: 444, y: 26, ready: true, count: SETS, about: band(COPYCAT_NEXT) },
  { id: 'repair', name: 'Rocket Repair', bg: 'dock', friend: 'Hazel', x: 560, y: 288 },
  { id: 'shop', name: 'Space Shop', bg: 'shop', friend: 'Ryan', x: 860, y: 302 },
];
export const gameOf = (id) => GAMES.find((g) => g.id === id);
