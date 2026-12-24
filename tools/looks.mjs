// How the games make a question and how they tell two questions apart, for validate.mjs.
import * as maze from '../js/games/maze.gen.js';
import * as slide from '../js/games/slide.gen.js';
import * as signal from '../js/games/signal.gen.js';
import * as lineup from '../js/games/lineup.gen.js';
import * as copycat from '../js/games/copycat.gen.js';
import * as memory from '../js/games/memory.gen.js';
import * as shop from '../js/games/shop.gen.js';
export const games = (data) => ({
  maze: { make: (l, s, t, n) => maze.makeMaze(l, n, 'phone'), look: maze.lookOf },
  slide: { make: (l, s, t, n) => slide.makeSlide(l, n), look: slide.lookOf },
  signal: { make: signal.makeSignal, look: signal.lookOf },
  lineup: { make: (l, s, t, n) => lineup.makeLineup(l, s, t, n, data), look: lineup.lookOf },
  copycat: { make: (l, s, t, n) => copycat.makeCopycat(l, s, t, n, 'phone'), look: copycat.lookOf },
  memory: { make: (l, s, t, n) => memory.makeMemory(l, n, t), look: memory.lookOf },
  shop: { make: shop.makeShop, look: shop.lookOf },
});
