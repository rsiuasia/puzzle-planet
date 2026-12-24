// The 8 games. `ready` turns a game on. x and y are its place on the wide star map.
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

const MEMORY_NEXT = [[4, 'remember the pairs'], [8, 'pictures and shadows'], [12, 'look-alikes'], [14, 'pictures and words'], [16, 'sums and answers'], [20, 'three of a kind'], [24, 'cards that trade places'], [30, 'for memory masters']];
const REPAIR_NEXT = [[4, 'find the right place'], [8, 'turn the pieces'], [10, 'all 7 pieces'], [18, 'no lines to help you'], [24, 'only the outside shape'], [30, 'turn and flip']];
const SHOP_NEXT = [[4, 'add, multiply and give change'], [11, 'Budget Mission'], [13, 'be the shopkeeper'], [16, 'find the mistake'], [21, 'bigger shopping'], [30, 'for shop masters']];

export const GAMES = [
  { id: 'maze', name: 'Maze Moon', bg: 'maze', friend: 'Zoe', x: 0, y: 14, ready: true, count: ['{n} maze solved', '{n} mazes solved'], about: mazeNext },
  { id: 'slide', name: 'Ice Slide', bg: 'ice', friend: 'Pluto', x: 226, y: 30, ready: true, count: ['{n} puzzle solved', '{n} puzzles solved'], about: (l) => t(SLIDE_NEXT[slideSpec(l).kind]) },
  { id: 'signal', name: 'Signal Station', bg: 'signal', friend: 'Mona', x: 14, y: 304, ready: true, count: SETS, about: band(SIGNAL_NEXT) },
  { id: 'lineup', name: 'Alien Lineup', bg: 'green', friend: 'Elena', x: 882, y: 26, ready: true, count: SETS, about: band(LINEUP_NEXT) },
  { id: 'copycat', name: 'Copycat Comet', bg: 'comet', friend: 'Isaac', x: 456, y: 8, ready: true, count: SETS, about: band(COPYCAT_NEXT) },
  { id: 'memory', name: 'Memory Planet', bg: 'mars', x: 246, y: 306, ready: true, count: SETS, about: band(MEMORY_NEXT) },
  { id: 'repair', name: 'Rocket Repair', bg: 'dock', friend: 'Hazel', x: 476, y: 296, ready: true, count: ['{n} thing fixed', '{n} things fixed'], about: band(REPAIR_NEXT) },
  { id: 'shop', name: 'Space Shop', bg: 'shop', friend: 'Ryan', x: 872, y: 304, ready: true, count: SETS, about: band(SHOP_NEXT) },
];
export const gameOf = (id) => GAMES.find((g) => g.id === id);
