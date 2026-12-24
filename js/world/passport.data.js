// The rules of the Earth side of the passport: the question at the end of a story, and its answers.
import { rng } from '../rng.js';

export const CONTINENTS = [ // name, colour on the map, place of its label on the map (1016 x 500)
  ['Asia', '#FF8A5C', 284, 82], ['Oceania', '#F09AD6', 431, 348], ['Africa', '#FFC93C', 55, 275], ['Europe', '#7FA6F5', 96, 62],
  ['North America', '#4CCFBE', 706, 88], ['South America', '#9AD66A', 842, 300], ['Antarctica', '#FFFFFF', 420, 440],
];

// site.ask: { q, since: year } counts up to this year, { q, from, to, step } counts from one number to the other.
// After three wrong tries the answer is shown, and extra = 1, 2, 3... asks a similar new one.
export function makeAsk(site, year, seed, extra = 0) {
  const R = rng(seed + extra * 101), a = site.ask, step = a.step || 1;
  let from = a.since ?? a.from, to = a.since ? year : a.to;
  if (extra) to = from + (to - from > 60 ? R.range(6, 24) * 10 + R.range(1, 9) : R.range(12, 48)) * step;
  const answer = to - from, off = (answer / step >= 10 ? [10, -10, 1, -1, ...(answer / step >= 150 ? [100, -100] : [])] : [1, -1, 2, 3]).map((x) => answer + x * step).filter((x) => x > 0);
  return { from, to, answer, step, extra, choices: R.shuffle([answer, ...R.shuffle(off).slice(0, 2)]) };
}

// Counting up in easy jumps: 1609 -> 2009 is 400, 2009 -> 2026 is 17.
export function jumps({ from, to, step }) {
  const out = [];
  let at = from;
  for (const j of [1000, 100, 10, 1].map((x) => x * step)) { const n = Math.floor((to - at) / j); if (n) { out.push([at, at + n * j, n * j]); at += n * j; } }
  return out.length > 2 ? [out[0], [out[0][1], to, to - out[0][1]]] : out;
}
