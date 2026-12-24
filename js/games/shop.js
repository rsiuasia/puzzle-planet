// Space Shop: add prices, give change, check bills and find every way to spend the money.
import { h, img, icon, button, markTry, markYes, speech } from '../ui.js';
import { quiz } from './quiz.js';
import { ctx } from '../ctx.js';
import { play } from '../sound.js';
import { autoSay } from '../voice.js';
import { makeShop, lookOf, wordsOf, sumOf, nameOf, same, CASH } from './shop.gen.js';
import { t, join, end } from '../i18n.js';

const ryan = () => img('head_Ryan_happy', 'ryan');
const tag = (n) => h('b.tag', '$' + n);
// Play money: notes, and a round coin for $1. It never looks like his star coins.
const cash = (n) => (n === 1 ? h('span.cash.one', h('b', '$1')) : h('span.cash.c' + n, h('b', '$' + n)));
const card = (x, extra, kind = 'div') => h(kind + '.card.scard', img(x.n), h('span.sname', nameOf(x)), h('span.sprice', tag(x.price), x.many > 1 && h('b.times', '× ' + x.many)), extra);
const NEWS = {
  start: 'Welcome to my shop! We use shop dollars here. They are play money. Your star coins stay safe.',
  budget: 'Budget Mission! Buy things until you spend exactly the right money. Then find another way, until you have them all.',
  give: 'Now you are the shopkeeper! I pay you, and you give me my change. Use as few notes and coins as you can.',
  bill: 'Oops! I made a mistake in the bill. Can you find the line that is wrong?',
};
function news(kind) {
  const p = ctx.player, k = ['start', kind].find((x) => NEWS[x] && !p.seen['shop:' + x]);
  if (!k) return;
  p.seen['shop:' + k] = 1; ctx.save();
  const text = t(NEWS[k]);
  speech('head_Ryan_happy', text, t("Let's go!"), () => { if (k === 'start') news(kind); });
  autoSay(text);
}
const LABEL = { budget: 'Budget Mission', give: 'Shopkeeper', bill: 'Check the bill' };

quiz('shop', {
  bg: 'shop', title: 'Space Shop', make: makeShop, look: lookOf,
  assets: (q) => ['head_Ryan_happy', ...q.items.map((x) => x.n)],
  build(q, st, api) {
    const view = { budget, give, bill }[q.kind] || sum;
    return { label: t(LABEL[q.kind] || 'Checkout'), first: () => news(q.kind), ...view(q, st, api) };
  },
});

// ---- Type a number ----
function sum(q, st, api) {
  const w = wordsOf(q, ctx.player.name), slot = h('span.slot'), text = () => (q.plain && !st.tries && !st.friend ? '' : sumOf(q));
  st.typed ??= '';
  const expr = h('div.expr');
  let old = !!st.tries, state = '';
  function draw() {
    slot.replaceChildren(st.typed || '?', state === 'ok' ? markYes() : state === 'out' ? markTry() : '');
    slot.className = 'slot ' + state;
    expr.replaceChildren(h('span.fit', text() ? text() + ' = ' : t('Answer: ') + '$'), slot);
  }
  const press = (n) => { if (api.busy()) return; if (old) { st.typed = ''; old = false; } state = ''; if (st.typed.length < 3) st.typed += n; api.save(); draw(); };
  const del = () => { if (api.busy()) return; old = false; state = ''; st.typed = st.typed.slice(0, -1); api.save(); draw(); };
  function check() {
    if (api.busy() || !st.typed || state) return;
    if (+st.typed === q.answer) { state = 'ok'; draw(); api.right(w.yes); return; }
    state = 'out'; old = true;
    const show = api.miss(...w.help);
    draw();
    if (show) demo();
  }
  const demo = () => { st.typed = String(q.answer); state = ''; draw(); api.demo(w.demo); };
  const key = (label, act, cls = '', aria) => h('button.key' + cls, { 'aria-label': aria, onclick: () => { play('tap'); act(); } }, label);
  const keys = h('div.keys', [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => key(String(n), () => press(n))), key(icon('del', 32, 3), del, '.del', t('Delete')), key('0', () => press(0)), key(icon('check', 36), check, '.ok', t('Check')));
  const things = h('div.scards', { style: { '--n': q.items.length + (q.pay ? 1 : 0) } }, q.items.map((x) => card(x)), q.pay && h('div.card.scard.paid', cash(q.pay), h('span.sname', t('You pay'))));
  draw();
  const friend = () => { st.friend = true; draw(); return w.help.at(-1); };
  return { ask: w.ask, demo, friend, el: (line) => [h('div.shopgrid.sums', h('div.sayrow', ryan(), line), things, expr, keys)] };
}

// ---- Shopkeeper: give the change with the fewest notes and coins ----
function give(q, st, api) {
  st.out ??= [];
  const total = () => st.out.reduce((a, b) => a + b, 0), box = h('div.tray'), amount = h('b.amount');
  function draw() {
    box.replaceChildren(...st.out.map((c, i) => h('button.tcash', { 'aria-label': t('Take back ${n}', { n: c }), onclick: () => { if (api.busy()) return; play('tap'); st.out.splice(i, 1); api.save(); draw(); } }, cash(c))));
    if (!st.out.length) box.append(h('span.empty', t('Tap the money to give it.')));
    amount.textContent = '$' + total();
  }
  const add = (c) => { if (api.busy() || st.out.length >= 12) return; st.out.push(c); st.out.sort((a, b) => b - a); play('step'); api.save(); draw(); };
  function check() {
    if (api.busy() || !st.out.length) return;
    if (total() === q.answer && st.out.length === q.coins.length) { api.right(join(t('Yes!'), t('{sum}. Thank you!', { sum: `$${q.pay} − $${q.total} = $${q.answer}` }))); return; }
    if (total() === q.answer) { // the right money, but too many pieces: not a mistake
      st.near = (st.near || 0) + 1; api.save(); play('tap');
      api.note(st.near > 1 ? t('The money is right! You can do it with only {n}. Start with ${c}.', { n: q.coins.length, c: q.coins[0] }) : t('The money is right! Can you use fewer notes and coins?'), true);
      return;
    }
    const more = total() > q.answer, first = q.items.length > 1 ? join(t('It costs {sum}.', { sum: `$${q.items.map((x) => x.price).join(' + $')} = $${q.total}` }), t('Count up from {a} to {b}.', { a: q.total, b: q.pay })) : t('Count up from {a} to {b}.', { a: q.total, b: q.pay });
    if (api.miss(join(more ? t('That is too much.') : t('That is not enough.'), first), t('{sum}. Now make it with notes and coins.', { sum: `${q.pay} − ${q.total} = ${q.answer}` }))) demo();
  }
  function demo() { st.out = q.coins.slice(); draw(); api.demo(join(t('Look:'), end(`${q.pay} − ${q.total} = ${q.answer}`), end(q.coins.map((c) => '$' + c).join(' + ')))); }
  const undo = () => { if (api.busy()) return; st.out.pop(); api.save(); draw(); };
  draw();
  return {
    ask: t('Here is ${n}. Can you give me my change?', { n: q.pay }), demo,
    friend: () => { st.out = [q.coins[0]]; draw(); return join(end(`${q.pay} − ${q.total} = ${q.answer}`), t('Start with ${c}.', { c: q.coins[0] })); },
    el: (line) => [h('div.shopgrid.gives', h('div.sayrow', ryan(), line), h('div.scards', { style: { '--n': q.items.length + 1 } }, q.items.map((x) => card(x)), h('div.card.scard.paid', cash(q.pay), h('span.sname', t('Ryan pays')))),
      h('div.card.traybox', box, amount), h('div.money', CASH.filter((c) => c < q.pay).map((c) => h('button.mbtn', { 'aria-label': '$' + c, onclick: () => add(c) }, cash(c)))),
      h('div.sbtns', button(t('Undo'), { ic: 'undo', onclick: undo }), button(t('Give change'), { kind: 'gold', onclick: check })))],
  };
}

// ---- Find the wrong line in Ryan's bill ----
function bill(q, st, api) {
  st.out ??= [];
  const box = h('div.card.bill');
  const truth = (i) => (i === 3 ? `${q.said.slice(0, 3).join(' + ')} = ${q.said[0] + q.said[1] + q.said[2]}` : `${q.items[i].many} × ${q.items[i].price} = ${q.right[i]}`);
  function draw(win) {
    box.replaceChildren(...q.said.map((n, i) => {
      const out = st.out.includes(i), ok = win && i === q.wrong, x = q.items[i];
      return h(`button.bline${out ? '.out' : ''}${ok ? '.ok' : ''}${i === 3 ? '.total' : ''}`, { onclick: () => tap(i) }, x ? img(x.n) : h('i'), h('span.bname', x ? nameOf(x) : t('Total')), h('span.bsum', x ? `${x.many} × $${x.price}` : ''), h('b', '$' + n), out && markYes(), ok && markTry());
    }));
  }
  function tap(i) {
    if (api.busy() || st.out.includes(i)) return;
    if (i === q.wrong) { draw(true); api.right(join(t('Yes!'), t('{sum}, not {n}.', { sum: truth(i), n: q.said[i] }))); return; }
    st.out.push(i);
    const text = join(t('This line is right.'), end(truth(i))), show = api.miss(text, text);
    draw();
    if (show) demo();
  }
  function friend() { // two lines that are right go away
    const left = q.said.map((_, i) => i).filter((i) => i !== q.wrong && !st.out.includes(i));
    st.out.push(...left.slice(0, Math.max(0, left.length - 1))); draw();
    return t('I checked some lines for you. Check the ones that are left.');
  }
  const demo = () => { draw(true); api.demo(join(t('Look:'), t('{sum}, not {n}.', { sum: truth(q.wrong), n: q.said[q.wrong] }))); };
  draw();
  return { ask: t('One line of my bill is wrong. Which one?'), demo, friend, el: (line) => [h('div.shopgrid.bills', h('div.sayrow', ryan(), line), box)] };
}

// ---- Budget Mission: find all the ways to spend exactly the money ----
function budget(q, st, api) {
  st.now ??= []; st.found ??= [];
  const spent = () => st.now.reduce((s, k) => s + q.items[k].price, 0), counts = () => q.items.map((_, k) => st.now.filter((x) => x === k).length);
  const box = h('div.basket'), amount = h('b.amount'), left = h('small'), bar = h('i'), log = h('div.log'), title = h('div.logt');
  const ask = t('Spend exactly ${n}', { n: q.money });
  const pics = (way, group) => way.flatMap((n, k) => (!n ? [] : group && n > 1 ? [h('span.grp', img(q.items[k].n), h('b', '×' + n))] : Array.from({ length: n }, () => img(q.items[k].n))));
  const addB = button(t('Add to log'), { kind: 'gold', cls: 'addlog', onclick: add });
  function draw(fresh = -1) {
    box.style.setProperty('--n', Math.max(5, st.now.length));
    box.replaceChildren(...st.now.map((k) => img(q.items[k].n)));
    amount.textContent = '$' + spent(); left.textContent = t('${n} left', { n: q.money - spent() });
    bar.style.width = (spent() / q.money) * 100 + '%';
    addB.classList.toggle('dim', spent() !== q.money);
    title.textContent = t('Mission log: {n} of {all} found', { n: st.found.length, all: q.ways.length });
    log.className = 'log' + (q.ways.length > 4 ? ' many' : '');
    log.replaceChildren(...q.ways.map((_, i) => { const way = q.ways[st.found[i]]; return way ? h('div.way' + (i === fresh ? '.fresh' : ''), icon('check', 24, 5), h('span', pics(way, q.ways.length > 4 || way.reduce((a, b) => a + b, 0) > 5))) : h('div.way.none', '?'); }));
  }
  function buy(k) {
    if (api.busy()) return;
    const over = spent() + q.items[k].price - q.money;
    if (over > 0) { play('tryagain'); api.note(over === q.items[k].price ? t('You spent it all! Tap Add to log.') : t('That is ${n} too much. Try something else, or tap Undo.', { n: over })); return; }
    st.now.push(k); play('step'); api.save(); draw();
    if (spent() === q.money) api.note(t('Exactly ${n}! Tap Add to log.', { n: q.money }), true); else calmLine();
  }
  const calmLine = () => { if (api.line.querySelector('.bar')) api.line.replaceChildren(api.askEl(ask)); };
  const undo = () => { if (api.busy() || !st.now.length) return; st.now.pop(); api.save(); draw(); calmLine(); };
  function add() {
    if (api.busy()) return;
    if (spent() !== q.money) { play('tryagain'); api.note(t('You still have ${n} to spend.', { n: q.money - spent() })); return; }
    const way = q.ways.findIndex((x) => same(x, counts()));
    if (st.found.includes(way)) { play('tryagain'); st.now = []; api.save(); draw(); api.note(t('You found that one already!')); return; }
    st.found.push(way); st.now = []; st.hint = 0;
    const todo = q.ways.length - st.found.length;
    api.save(); draw(st.found.length - 1);
    if (!todo) { api.right(t('Yes! You found all {n} ways!', { n: q.ways.length })); return; }
    play('pick'); api.note(todo === 1 ? t('Great! One more way to find.') : t('Great! {n} more ways to find.', { n: todo }), true);
  }
  // A hint names one thing of a way he has not found, then one more thing.
  function hint() {
    if (api.busy()) return;
    const way = q.ways.find((_, i) => !st.found.includes(i)), parts = way.map((n, k) => ({ n, k })).filter((x) => x.n).sort((a, b) => q.items[b.k].price - q.items[a.k].price);
    st.hint = Math.min((st.hint || 0) + 1, Math.max(1, parts.length - 1)); api.save();
    api.note(t('Try it with {things}.', { things: parts.slice(0, st.hint).map((x) => `${x.n} × ${nameOf(q.items[x.k])}`).join(' + ') }));
  }
  function friend() { // one whole way he has not found
    const way = q.ways.find((_, i) => !st.found.includes(i));
    st.now = []; draw();
    return t('Try it with {things}.', { things: way.map((n, k) => n && `${n} × ${nameOf(q.items[k])}`).filter(Boolean).join(' + ') });
  }
  draw();
  return {
    ask, friend, demo: () => {},
    el: (line) => [h('div.shopgrid.budget', h('div.bask', line, h('button.round.hintr', { 'aria-label': t('Hint'), onclick: () => { play('tap'); hint(); } }, icon('hint', 33))),
      h('div.scards' + (q.items.length > 4 ? '.five' : ''), { style: { '--n': q.items.length } }, q.items.map((x, k) => { const c = card(x, null, 'button'); c.addEventListener('click', () => buy(k)); return c; })),
      h('div.card.traybox', h('div.brow', box, h('span.spent', amount, left)), h('div.track', bar)),
      h('div.sbtns', button(t('Undo'), { ic: 'undo', onclick: undo }), addB), h('div.logbox', title, log))],
  };
}
