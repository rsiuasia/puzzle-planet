// The 7 games. `ready` turns a game on. x and y are its place on the wide star map.
import { mazeSpec } from './games/maze.gen.js';
import { roverSpec } from './games/rover.gen.js';

export const isPhone = () => Math.min(screen.width, screen.height) < 700;
export const mazeDevice = () => (isPhone() ? 'phone' : 'pad');

function mazeNext(level) {
  const { n, extras } = mazeSpec(level, mazeDevice());
  if (extras.length === 3) return 'crystals, a gate and doors';
  if (extras.includes('key')) return extras.includes('gems') ? 'crystals and a gate' : 'open the gate';
  if (extras.includes('gems')) return 'collect 3 crystals';
  if (extras.includes('doors')) return 'one-way doors';
  return `a ${n >= 16 ? 'big ' : ''}${n} × ${n} maze`;
}
const ROVER_NEXT = { trace: 'where will it stop?', plan: 'plan your steps', fix: 'fix the mistake', jobs: 'two jobs', repeat: 'the 3 times card', wall: 'drive until a wall' };

export const GAMES = [
  { id: 'maze', name: 'Maze Moon', bg: 'maze', friend: 'Zoe', x: 0, y: 14, ready: true, count: ['maze solved', 'mazes solved'], about: mazeNext },
  { id: 'rover', name: 'Robot Rover', bg: 'mars', friend: 'Pluto', x: 262, y: 168, ready: true, count: ['trip finished', 'trips finished'], about: (l) => ROVER_NEXT[roverSpec(l).kind] },
  { id: 'signal', name: 'Signal Station', bg: 'signal', friend: 'Mona', x: 20, y: 308 },
  { id: 'lineup', name: 'Alien Lineup', bg: 'green', friend: 'Elena', x: 850, y: 34 },
  { id: 'copycat', name: 'Copycat Comet', bg: 'comet', friend: 'Isaac', x: 444, y: 26 },
  { id: 'repair', name: 'Rocket Repair', bg: 'dock', friend: 'Hazel', x: 560, y: 288 },
  { id: 'shop', name: 'Space Shop', bg: 'shop', friend: 'Ryan', x: 860, y: 302 },
];
export const gameOf = (id) => GAMES.find((g) => g.id === id);
