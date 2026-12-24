// Memory Planet: turn cards over and find the ones that belong together.
import { h, scene, topbar, img, button, speaker, feedback, speech, calm } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { roundOf, dots, solved } from './rounds.js';
import { pickFresh } from './fresh.js';
import { buddyLayers } from './buddy.js';
import { buddyEl } from './buddy.el.js';
import { autoSay } from '../voice.js';
import { play } from '../sound.js';
import { cap } from '../names.js';
import { shipLayers } from './copycat.gen.js';
import { makeMemory, memorySpec, lookOf, cardOf } from './memory.gen.js';
import { askButton, friendHelps, friendBar } from '../world/friends.js';
import { t, join, end } from '../i18n.js';

const COLS = { wide: { 6: 3, 8: 4, 10: 5, 12: 4, 14: 5, 15: 5, 16: 6, 18: 6, 20: 7 }, tall: { 6: 2, 8: 2, 10: 4, 12: 3, 14: 4, 15: 3, 16: 4, 18: 4, 20: 4 } };
const TASK = {
  same: 'Find the pairs', shadow: 'Match each picture with its shadow', faces: 'Same friend, same face!', ships: 'Match the rockets that are the same', word: 'Match each picture with its word', buddies: 'Match the space buddies that are the same', threebuddies: 'Find three space buddies that are the same',
  sum: 'Match each sum with its answer', times: 'Match each sum with its answer', twins: 'Match the sums that make the same number', three: 'Find three of a kind', threefaces: 'Find three faces that are the same', mix: 'Pictures, shadows, words and sums!',
};
const INTRO = {
  same: 'Turn over two cards. If they are the same, they stay open. Remember where the others are!', three: 'Now you need three cards that are the same. Turn over three each time!',
  twins: 'Two different sums can make the same number. Find the ones that belong together!', swap: 'Careful! When you miss, two cards trade places. Watch where they go!',
};

function good(s, level) { // a saved board is used only if every part makes sense
  const { groups, size } = memorySpec(level), n = groups * size, int = (v, max) => Number.isInteger(v) && v >= 0 && v < max;
  return !!s && s.v === 2 && int(s.seed, 4294967297) && int(s.turns, 1e6) && Array.isArray(s.order) && s.order.length === n && new Set(s.order).size === n && s.order.every((k) => int(k, n))
    && Array.isArray(s.done) && s.done.every((g) => int(g, groups)) && new Set(s.done).size === s.done.length;
}

register('memory', ({ level, help }) => {
  const player = ctx.player, key = `memory:${level}`;
  let s = player.puzzles[key];
  const turn = roundOf(s);
  if (!good(s, level)) { const { n: seed, q: b } = pickFresh(player, 'memory', (x) => makeMemory(level, x, turn), lookOf, 150); s = player.puzzles[key] = { v: 2, turn, seed, order: b.order, done: [], turns: 0 }; }
  const q = makeMemory(level, s.seed, turn), n = q.order.length, save = () => ctx.save();
  save();
  ctx.remember('memory', level);
  const group = (k) => Math.floor(k / q.size), task = t(TASK[q.kind]);
  let open = [], over = false, busy = false, dead = false, closing = 0;
  const timers = [], later = (ms, f) => { const id = setTimeout(() => { if (!dead) f(); }, ms); timers.push(id); return id; };

  // ---- Cards. The card at place i is s.order[i]. ----
  const face = (c) => (c.ship ? h('span.mship', shipLayers(c.ship).map((x) => img(x))) : c.buddy ? buddyEl(c.buddy) : c.n ? img(c.n, c.dark ? 'dark' : '') : h(c.num ? 'b.mnum' : 'b.mword', { style: { '--len': c.num ? c.num.length : wordLen(t(c.word)) } }, c.num || t(c.word)));
  const wordLen = (w) => Math.max(3, ...w.split(' ').map((x) => [...x].reduce((a, ch) => a + (ch > '\u2e80' ? 1.75 : 1), 0)));
  const says = (c) => (c.num ? c.num : c.word ? t(c.word) : c.dark ? t('a shadow') : c.ship ? t('rocket') : c.buddy ? t('space buddy') : '');
  const cards = s.order.map((k) => h('button.mcardb', { onclick: () => tap(k) }, h('span.flip', h('span.mback', img('it_star')), h('span.mface', face(cardOf(q, k))))));
  const nodeOf = (k) => cards[made.indexOf(k)], made = s.order.slice();
  const grid = h('div.mgrid', { style: { '--w': COLS.wide[n], '--t': COLS.tall[n], '--wr': Math.ceil(n / COLS.wide[n]), '--tr': Math.ceil(n / COLS.tall[n]) } }, cards);
  const line = h('div.qline'), count = h('div.count');

  function draw() {
    s.order.forEach((k, place) => {
      const el = nodeOf(k), got = s.done.includes(group(k)), up = got || open.includes(k);
      el.style.order = place;
      el.classList.toggle('up', up); el.classList.toggle('got', got);
      el.setAttribute('aria-label', t('Card {n}', { n: place + 1 }) + (up ? ` ${says(cardOf(q, k))}` : ''));
    });
    count.replaceChildren(h('span', t('Turns '), h('b', String(s.turns))), h('span', t('Goal '), h('b', String(q.goal))));
    hintB.classList.toggle('dim', over);
  }
  const askEl = () => h('div.ask', speaker(task), h('span', task));
  const quiet = () => line.replaceChildren(askEl());
  function tell(ok, text) { const b = feedback(ok, text); b.querySelector('.mark').remove(); line.replaceChildren(b); autoSay(text); }

  function tap(k) {
    if (over || busy) return;
    if (closing) close(); // he does not have to wait for the last cards to turn back
    if (busy || open.includes(k) || s.done.includes(group(k))) return;
    clearGlow(); clearPeek();
    open.push(k); play('step');
    if (line.querySelector('.bar') && open.length === 1) quiet();
    const same = open.every((x) => group(x) === group(open[0]));
    if (same && open.length < q.size) return draw();
    s.turns++;
    if (!same) { draw(); save(); closing = later(calm() ? 1600 : 1250, close); return null; }
    s.done.push(group(k)); open = [];
    const left = q.groups.length - s.done.length;
    if (!left) return win(k);
    save(); draw(); later(180, () => play('pick'));
    tell(true, join(found(k), left === 1 ? t('One more to go.') : t('{n} more to go.', { n: left })));
    return null;
  }
  const found = (k) => { const { word, text } = q.groups[group(k)].name; return word ? `${cap(t(word))}${t('!')}` : text ? join(t('Yes!'), end(text)) : t('Yes!'); };
  function close() { // the cards did not match: turn them back
    clearTimeout(closing); closing = 0;
    const last = open; open = []; draw();
    if (q.swap) trade(last);
  }
  // One card he just saw trades places with another closed card.
  function trade(last) {
    const free = s.order.filter((k) => !s.done.includes(group(k))), a = last[Math.floor(Math.random() * last.length)], rest = free.filter((k) => k !== a);
    const b = rest[Math.floor(Math.random() * rest.length)], els = [a, b].map(nodeOf), from = els.map((e) => e.getBoundingClientRect());
    const i = s.order.indexOf(a), j = s.order.indexOf(b);
    s.order[i] = b; s.order[j] = a; save(); draw();
    if (calm()) { els.forEach((e) => e.classList.add('glow')); later(900, clearGlow); return; }
    busy = true; play('flip');
    const runs = els.map((e, x) => {
      const to = e.getBoundingClientRect(), dx = from[x].left - to.left, dy = from[x].top - to.top;
      e.classList.add('moving');
      return e.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx / 2}px, ${dy / 2 - (x ? 12 : -12)}px) scale(1.12)` }, { transform: 'none' }], { duration: 750, delay: 260, fill: 'backwards', easing: 'ease-in-out' }).finished.catch(() => {});
    });
    Promise.all(runs).then(() => { els.forEach((e) => e.classList.remove('moving')); busy = false; });
  }
  function win(k) {
    over = true;
    const used = s.turns, next = solved(player, 'memory', level, turn);
    dotBox.replaceWith(dots(turn, true));
    draw(); grid.classList.add('won'); play('win');
    tell(true, join(found(k), used <= q.goal ? t('Wow! Only {n} turns. What a memory!', { n: used }) : t('You found them all in {n} turns!', { n: used })));
    let gone = false;
    const on = () => { if (gone || dead) return; gone = true; next(); };
    later(2600, on);
    later(700, () => el.addEventListener('pointerdown', on, { once: true }));
  }

  // ---- Hint: with a card open, three cards glow and one of them fits. With no card open, a quick look at all of them for one turn. ----
  const clearGlow = () => cards.forEach((e) => e.classList.remove('glow'));
  let peeking = 0;
  function clearPeek() { clearTimeout(peeking); peeking = 0; grid.classList.remove('peek'); }
  function hint() {
    if (over || busy || peeking) return;
    if (closing) close();
    if (busy) return;
    if (open.length) {
      const free = s.order.filter((k) => !open.includes(k) && !s.done.includes(group(k))), right = free.find((k) => group(k) === group(open[0])), others = free.filter((k) => group(k) !== group(open[0]));
      clearGlow();
      [right, ...others.sort(() => Math.random() - 0.5).slice(0, 2)].forEach((k) => nodeOf(k).classList.add('glow'));
      tell(false, t('One of the glowing cards fits.'));
      return;
    }
    s.turns++; save(); draw();
    grid.classList.add('peek'); play('flip');
    tell(false, t('Quick look! This costs one turn.'));
    peeking = later(2000, clearPeek);
  }
  // A friend shows cards that belong together. It costs no turn.
  function friendHint() {
    if (over || busy || closing || open.length) return;
    const set = s.order.filter((k) => group(k) === group(s.order.find((x) => !s.done.includes(group(x)))));
    set.forEach((k) => nodeOf(k).classList.add('up', 'glow')); play('flip');
    const text = t('Look! These belong together. Remember where they are.');
    line.replaceChildren(friendBar(help, text)); autoSay(text);
    busy = true;
    later(2600, () => { busy = false; clearGlow(); draw(); });
  }
  const hintB = button(t('Hint'), { kind: 'gold', ic: 'hint', cls: 'hintb', onclick: hint });

  const dotBox = dots(turn);
  const el = scene('mars', 'memory', topbar(ctx, { title: t('Memory Planet'), sub: [t('Level {n}', { n: level }), dotBox], friend: askButton('memory', level, () => over || busy), back: () => { ctx.remember(null); go('levels', { game: 'memory' }); } }),
    h('div.mbox', grid), h('div.mrow', line, count, hintB));
  quiet(); draw();
  const pics = new Set(q.groups.flatMap((g) => g.cards).flatMap((c) => (c.ship ? shipLayers(c.ship) : c.buddy ? buddyLayers(c.buddy) : c.n || [])));
  return {
    el, say: help ? '' : task, assets: [bgArt('mars'), 'it_star', 'coin', ...pics], next: [bgArt('moon'), 'full_Hog_happy'],
    shown: () => {
      if (s.done.length === q.groups.length) return win(0); // the app closed just before the end
      const news = [q.swap && 'swap', INTRO[q.kind] && q.kind].filter((x) => x && !player.seen['memory:' + x])[0];
      if (help) friendHelps(help, () => { if (!dead) friendHint(); });
      else if (news) { player.seen['memory:' + news] = 1; save(); const text = t(INTRO[news]); speech('full_Hog_happy', text, t("Let's go!")); autoSay(text); }
      return null;
    },
    left: () => { dead = true; timers.forEach(clearTimeout); if (!over) save(); },
  };
});
