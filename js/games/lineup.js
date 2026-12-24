// Alien Lineup: find the one that does not belong, then say why.
import { h, img, svg, markTry, markYes } from '../ui.js';
import { quiz } from './quiz.js';
import { play } from '../sound.js';
import { NAME, cap } from '../names.js';
import { makeLineup, lookOf, NUM } from './lineup.gen.js';
import { t, join, end, zh } from '../i18n.js';

let data = null;
const DRAWN = {
  round: '<circle cx="33" cy="33" r="22" fill="none" stroke="#5B8DEF" stroke-width="9"/>',
  face: '<circle cx="33" cy="33" r="25" fill="#FFC93C"/><circle cx="24" cy="28" r="4" fill="#1B2559"/><circle cx="42" cy="28" r="4" fill="#1B2559"/><path d="M21 39q12 13 24 0" fill="none" stroke="#1B2559" stroke-width="4.5" stroke-linecap="round"/>',
  wings: '<path d="M2 26q20-14 31 8 11-22 31-8-19 0-27 22h-8Q21 26 2 26Z" fill="#5B8DEF"/>',
  wheel: '<circle cx="33" cy="33" r="24" fill="#1B2559"/><circle cx="33" cy="33" r="10" fill="#C9D3F2"/>',
  water: '<path d="M6 26q9-11 18 0t18 0 18 0M6 44q9-11 18 0t18 0 18 0" fill="none" stroke="#5B8DEF" stroke-width="7" stroke-linecap="round"/>',
};
const pic = (i) => (/^(it|sp|head)_/.test(i) ? img(i) : i[0] === '#' ? svg(`<circle cx="33" cy="33" r="24" fill="${i}"/>`, 62, '0 0 66 66') : DRAWN[i] ? svg(DRAWN[i], 62, '0 0 66 66') : h('b.numic', i));
const name = (c) => (NAME[c] ? t(NAME[c]) : String(c));
const the = (c) => (NAME[c] ? (/^sp_(?!moon)/.test(c) ? t(NAME[c]) : t('the {thing}', { thing: t(NAME[c]) })) : String(c));

const isnt = (c, no) => end(cap(the(c)) + (zh() ? '' : ' ') + t(no)); // "The ball is not a planet."

quiz('lineup', {
  bg: 'green', title: 'Alien Lineup',
  load: async () => { data ||= await (await fetch('./data/lineup.json')).json(); },
  make: (level, seed, turn, redo) => makeLineup(level, seed, turn, redo, data), look: lookOf,
  assets: (q) => ['full_Elena_happy', ...q.cards.filter((c) => NAME[c]), ...q.reasons.flatMap((r) => r.icons).filter((i) => /^(it|sp|head)_/.test(i))],
  build(q, st, api) {
    st.out ??= []; st.nice ??= []; st.gone ??= []; // wrong cards, clever cards
    const tags = q.numbers ? NUM : data.tags, main = tags[q.rule[0]], others = q.cards.filter((_, i) => i !== q.odd);
    const has = (c, id) => (q.numbers ? NUM[id].test(c) : data.pictures[c].yes.includes(id));
    const fails = q.rule.find((id) => !has(q.cards[q.odd], id));
    const why = join(isnt(q.cards[q.odd], tags[fails].no), end(q.reasons[q.right].say));
    const row = h('div.lcards'), list = h('div.reasons'), under = h('div.under');
    let help = 0;

    function draw(win) {
      const pair = help ? others.slice(0, help > 1 ? 3 : 2) : [];
      row.replaceChildren(...q.cards.map((c, i) => {
        const out = st.out.includes(i), odd = i === q.odd && (st.found || win);
        return h(`button.lcard${out ? '.out' : ''}${odd ? '.odd' : ''}${pair.includes(c) ? '.pair' : ''}`, { 'aria-label': cap(name(c)) + (out ? t(', not this one') : ''), onclick: () => tap(i) },
          NAME[c] ? img(c) : h('b.bignum', String(c)), out && markTry(), odd && win && markYes());
      }));
      list.replaceChildren(...q.reasons.map((r, k) => {
        const out = st.rout?.includes(k), ok = win && k === q.right, gone = !out && st.gone.includes(k);
        return h(`button.reason${out ? '.out' : ''}${ok ? '.ok' : win || gone ? '.fade' : ''}`, { onclick: () => because(k) }, h('span.ricons', r.icons.map(pic)), h('span', r.say), out && markTry());
      }));
      under.classList.toggle('talk', !!st.found || !!win);
    }
    function tap(i) {
      if (api.busy() || st.found || st.out.includes(i)) return;
      if (i === q.odd) {
        st.found = true; st.tries = 0; st.rout = []; help = 0;
        play('pick'); api.save(); draw(); api.ask(t('Yes! Now tell me why'));
        return;
      }
      if (i in q.nice && !st.nice.includes(i)) { // a true reason is never wrong
        st.nice.push(i); play('tap'); api.save();
        api.note(t('Good thinking! Can you find another one?'), true);
        return;
      }
      st.out.push(i);
      const [a, b] = others, show = api.miss(join(t('Not that one.'), t(main.ask)), join(t('Three of them go together.'), t('{a} and {b} are two of them.', { a: cap(the(a)), b: the(b) })));
      if (st.tries === 2) help = 1;
      draw();
      if (show) demo();
    }
    function because(k) {
      if (api.busy() || !st.found || st.rout.includes(k) || st.gone.includes(k)) return;
      if (k === q.right) { draw(true); api.right(join(t('Yes!'), end(q.reasons[k].say))); return; }
      st.rout.push(k);
      const ids = q.wrong[k], c = others.find((x) => ids.some((id) => !has(x, id))), id = ids.find((x) => !has(c, x));
      const show = api.miss(join(t('Not quite.'), isnt(c, tags[id].no)));
      draw();
      if (show) demo();
    }
    function friend() {
      if (st.found) { // one wrong reason goes away
        const left = q.reasons.map((_, k) => k).filter((k) => k !== q.right && !st.rout.includes(k) && !st.gone.includes(k));
        if (left.length > 1) st.gone.push(left[0]);
        draw();
        return t('It is about this card. Look at each reason and check it.');
      }
      help = 1; draw();
      const [a, b] = others;
      return join(t('{a} and {b} are two of them.', { a: cap(the(a)), b: the(b) }), t(main.ask));
    }
    function demo() { help = 2; draw(true); api.demo(join(t('Look:'), why)); }
    if (st.tries > 1 && !st.found) help = 1;
    draw();
    const ask = t("Which one doesn't belong?");
    return {
      ask: st.found ? t('Yes! Now tell me why') : ask, demo, friend, own: !st.found,
      el: (line) => { under.replaceChildren(list, img('full_Elena_happy', 'elena')); return [h('div.ltop', api.askEl(ask)), row, line, under]; },
    };
  },
});
