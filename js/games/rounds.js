// A level is 3 puzzles. The games that draw their own screen use this to go from one to the next.
import { h } from '../ui.js';
import { go } from '../router.js';
import { savePlayer, finishLevel } from '../store.js';
import { t } from '../i18n.js';

export const ROUNDS = 3;
export const roundOf = (s) => (Number.isInteger(s?.turn) && s.turn >= 0 && s.turn < ROUNDS ? s.turn : 0);
export const dots = (turn, done) => h('div.dots', { 'aria-label': t('Question {n} of {all}', { n: turn + 1, all: ROUNDS }) }, Array.from({ length: ROUNDS }, (_, i) => h('i' + (i < turn || (done && i === turn) ? '.past' : i === turn ? '.now' : ''))));
// Call it when a puzzle is solved. It counts at once, even if the app closes now. Returns the way on: the next puzzle or "You did it".
export function solved(player, game, level, turn) {
  if (turn < ROUNDS - 1) {
    player.puzzles[`${game}:${level}`] = { turn: turn + 1 };
    savePlayer(player);
    return () => go(game, { level });
  }
  const pay = finishLevel(player, game, level);
  return () => go('done', { game, level, pay });
}
