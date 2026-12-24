// Robot Rover puzzles and the machine that runs a program. No screen code here.
//
// A program is a list of cards: 'U' 'D' 'L' 'R' (one step), 'x3' (do the next card 3 times)
// and 'wall' (drive the next way until a wall).
import { rng } from '../rng.js';

export const ARROWS = ['U', 'D', 'L', 'R'];
export const WAY = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };
export const WAY_NAME = { U: 'up', D: 'down', L: 'left', R: 'right' };
export const isArrow = (c) => ARROWS.includes(c);

const SPEC = {
  1: { kind: 'trace', n: 5, len: 3, rocks: 3 }, 2: { kind: 'trace', n: 5, len: 4, rocks: 4 },
  3: { kind: 'trace', n: 5, len: 5, rocks: 5 }, 4: { kind: 'trace', n: 5, len: 6, rocks: 5 },
  5: { kind: 'plan', n: 5, min: 3, max: 4, rocks: 4 }, 6: { kind: 'plan', n: 5, min: 4, max: 5, rocks: 5 },
  7: { kind: 'plan', n: 5, min: 5, max: 6, rocks: 6 }, 8: { kind: 'plan', n: 5, min: 6, max: 7, rocks: 6 },
  9: { kind: 'plan', n: 5, min: 7, max: 8, rocks: 7, detour: true }, 10: { kind: 'plan', n: 5, min: 8, max: 10, rocks: 8, detour: true },
  11: { kind: 'fix', n: 5, min: 4, max: 4, rocks: 5 }, 12: { kind: 'fix', n: 5, min: 5, max: 5, rocks: 5 },
  13: { kind: 'fix', n: 5, min: 6, max: 6, rocks: 6 }, 14: { kind: 'fix', n: 5, min: 7, max: 8, rocks: 6 },
  15: { kind: 'jobs', n: 6, min: 5, max: 6, rocks: 7 }, 16: { kind: 'jobs', n: 6, min: 7, max: 7, rocks: 8 },
  17: { kind: 'jobs', n: 6, min: 8, max: 9, rocks: 8 }, 18: { kind: 'jobs', n: 6, min: 9, max: 10, rocks: 9 },
  19: { kind: 'repeat', n: 6, min: 3, max: 3, rocks: 7 }, 20: { kind: 'repeat', n: 6, min: 4, max: 4, rocks: 8 },
  21: { kind: 'repeat', n: 6, min: 4, max: 5, rocks: 8 }, 22: { kind: 'repeat', n: 6, min: 5, max: 5, rocks: 9 },
  23: { kind: 'repeat', n: 6, min: 6, max: 6, rocks: 9 }, 24: { kind: 'repeat', n: 6, min: 6, max: 8, rocks: 10, save: 2 },
  25: { kind: 'wall', n: 7, min: 3, max: 3, rocks: 7 }, 26: { kind: 'wall', n: 7, min: 4, max: 4, rocks: 9 },
  27: { kind: 'wall', n: 7, min: 5, max: 5, rocks: 10 }, 28: { kind: 'wall', n: 7, min: 6, max: 6, rocks: 11 },
  29: { kind: 'wall', n: 7, min: 6, max: 7, rocks: 12 }, 30: { kind: 'wall', n: 7, min: 7, max: 9, rocks: 13 },
};
export const roverSpec = (level) => SPEC[level];

export function ahead(p, c, way) {
  const x = (c % p.n) + WAY[way][0], y = Math.floor(c / p.n) + WAY[way][1];
  if (x < 0 || y < 0 || x >= p.n || y >= p.n) return { hit: 'edge' };
  const to = y * p.n + x;
  return p.rocks.includes(to) ? { hit: 'rock', to } : { to };
}

// Runs a program. Returns every move and how it ended:
// win, short (stopped before the crystal), bump (rock or edge), card (a card with no arrow after it).
export function run(p, prog) {
  const moves = [];
  let at = p.start, got = !p.wrench && p.wrench !== 0;
  const step = (card, way) => {
    const a = ahead(p, at, way);
    if (a.hit) return { end: 'bump', hit: a.hit, card, way, at, got, moves };
    moves.push({ card, way, from: at, to: a.to });
    at = a.to;
    if (at === p.wrench) got = true;
    return got && at === p.goal ? { end: 'win', card, at, got, moves } : null;
  };
  for (let i = 0; i < prog.length; i++) {
    let card = prog[i], times = 1;
    if (!isArrow(card)) {
      const way = prog[i + 1];
      if (!isArrow(way)) return { end: 'card', card: i, at, got, moves };
      if (card === 'wall') {
        while (!ahead(p, at, way).hit) { const e = step(i, way); if (e) return e; }
        i++; continue;
      }
      times = 3; card = way; i++;
    }
    const shown = times === 3 ? i - 1 : i;
    for (let k = 0; k < times; k++) { const e = step(shown, card); if (e) return e; }
  }
  return { end: 'short', at, got, moves };
}

// Fewest cards that reach the crystal. `extra` lists the special cards that may be used.
export function solve(p, extra = [], from = p.start, gotAlready = false) {
  const best = new Map(), start = { at: from, got: gotAlready || p.wrench == null };
  const id = (s) => s.at * 2 + (s.got ? 1 : 0);
  const layers = [[{ ...start, prog: [] }]];
  best.set(id(start), 0);
  for (let cost = 0; cost < 40; cost++) {
    for (const s of layers[cost] || []) {
      if (best.get(id(s)) < cost) continue;
      for (const way of ARROWS) for (const cards of [[way], ...extra.map((x) => [x, way])]) {
        const q = { ...p, start: s.at, wrench: s.got ? null : p.wrench };
        const e = run(q, cards);
        if (e.end === 'win') { (layers.wins ||= []).push([...s.prog, ...cards]); continue; }
        if (e.end !== 'short' || !e.moves.length) continue;
        const to = { at: e.at, got: e.got }, c = cost + cards.length;
        if (best.has(id(to)) && best.get(id(to)) <= c) continue;
        best.set(id(to), c);
        (layers[c] ||= []).push({ ...to, prog: [...s.prog, ...cards] });
      }
    }
    const done = (layers.wins || []).filter((w) => w.length <= cost + 1);
    if (done.length) return done.sort((a, b) => a.length - b.length)[0];
  }
  return null;
}

export const extraCards = (p) => (p.kind === 'repeat' ? ['x3'] : p.kind === 'wall' ? ['x3', 'wall'] : []);

export function makeRover(level, seed) {
  const s = SPEC[level], r = rng(seed);
  for (;;) {
    const p = attempt(r, s);
    if (p) return { ...p, level, seed };
  }
}

function attempt(r, s) {
  const { n, kind } = s;
  const cells = r.shuffle([...Array(n * n).keys()]);
  const rocks = cells.slice(0, s.rocks), free = cells.slice(s.rocks);
  const p = { kind, n, rocks, start: free[0], goal: free[1], wrench: null, slots: 10, given: null };

  if (kind === 'trace') {
    p.goal = null;
    const prog = [];
    let at = p.start;
    const seen = new Set([at]);
    while (prog.length < s.len) {
      const ways = ARROWS.filter((w) => { const a = ahead(p, at, w); return !a.hit && !seen.has(a.to); });
      if (!ways.length) return null;
      const w = r.pick(ways);
      at = ahead(p, at, w).to; seen.add(at); prog.push(w);
    }
    if (new Set(prog).size < 2) return null;
    p.given = prog; p.answer = at;
    return p;
  }

  if (kind === 'jobs') p.wrench = free[2];
  const extra = extraCards(p);
  const best = solve(p, extra);
  if (!best || best.length < s.min || best.length > s.max) return null;

  const dist = (a, b) => Math.abs((a % n) - (b % n)) + Math.abs(Math.floor(a / n) - Math.floor(b / n));
  if (s.detour && best.length <= dist(p.start, p.goal)) return null;
  if (kind === 'plan' && new Set(best).size < 2) return null;
  if (kind === 'jobs' && solve({ ...p, wrench: null }).length === best.length) return null; // the wrench must matter

  if (kind === 'repeat' || kind === 'wall') {
    // The new card must be needed: without it there are not enough spaces.
    const without = solve(p, kind === 'wall' ? ['x3'] : []);
    if (without.length < best.length + (s.save || 1)) return null;
    p.slots = best.length;
  }
  if (kind === 'fix') {
    const at = r.int(best.length);
    const bad = best.slice();
    bad[at] = r.pick(ARROWS.filter((w) => w !== best[at]));
    if (run(p, bad).end === 'win') return null;
    let fixes = 0; // exactly one step may be wrong, with one way to put it right
    for (let i = 0; i < bad.length; i++) for (const w of ARROWS) if (w !== bad[i]) {
      const t = bad.slice(); t[i] = w;
      if (run(p, t).end === 'win') fixes++;
    }
    if (fixes !== 1) return null;
    p.given = bad;
  }
  return p;
}
