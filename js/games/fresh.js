// Questions he has not had yet. Every player has a list of what he saw: q = marks of questions, t = pictures seen lately.
// A new question is never one from the list, and of several possible ones the one with the least familiar pictures wins.
import { newSeed } from '../rng.js';

const KEEP = 600, LATELY = 70;
export function mark(text) { // a short mark for a question (FNV, two rounds)
  let a = 0x811c9dc5, b = 0x1000193;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995) + a; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36).slice(0, 3);
}
const logOf = (p, game) => ((p.fresh ||= {})[game] ||= { q: [], t: [] });

// make(n) builds the question for the number n. look(question) = { id: what makes it the same question, things: [names of pictures] }.
// Returns { n, q } and remembers it.
export function pickFresh(player, game, make, look, tries = 40) {
  const log = logOf(player, game), old = new Map(log.q.map((k, i) => [k, i])), late = new Map(log.t.map((k, i) => [k, (i + 1) / log.t.length]));
  const end = performance.now() + 150; // never let him wait
  let best = null;
  for (let i = 0; i < tries || (best.old && i < tries * 6); i++) {
    const n = newSeed() % 1e6, q = make(n), { id, things = [] } = look(q), key = mark(id), was = old.has(key);
    const score = (was ? 1e6 + old.get(key) : 0) + things.reduce((s, x) => s + (late.get(x) || 0), 0); // when he has seen them all: the oldest one
    if (!best || score < best.score) best = { n, q, key, things, score, old: was };
    if (!score || (!best.old && performance.now() > end)) break;
  }
  log.q = [...log.q.filter((k) => k !== best.key), best.key].slice(-KEEP);
  log.t = [...log.t.filter((x) => !best.things.includes(x)), ...new Set(best.things)].slice(-LATELY);
  return { n: best.n, q: best.q };
}
export const seenBefore = (player, game, id) => logOf(player, game).q.indexOf(mark(id)); // -1: never
export function remember(player, game, id) { const log = logOf(player, game), key = mark(id); log.q = [...log.q.filter((k) => k !== key), key].slice(-KEEP); }
