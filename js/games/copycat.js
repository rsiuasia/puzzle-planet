// Copycat Comet: find the one that is different (two in the last levels).
import { h, img, button, feedback, markTry, markYes } from '../ui.js';
import { quiz } from './quiz.js';
import { play } from '../sound.js';
import { autoSay } from '../voice.js';
import { mazeDevice } from '../levels.js';
import { makeCopycat } from './copycat.gen.js';

const COLS = { wide: { 6: 3, 9: 3, 12: 4, 16: 4, 20: 5 }, tall: { 6: 2, 9: 3, 12: 3, 16: 4, 20: 4 } };

quiz('copycat', {
  bg: 'comet', title: 'Copycat Comet',
  make: (level, seed, turn, redo) => makeCopycat(level, seed, turn, redo, mazeDevice()),
  assets: (q) => [q.base, 'it_star', ...q.odd.map((o) => o.pic).filter(Boolean)],
  build(q, st, api) {
    st.out ??= []; st.got ??= []; st.hint ??= 0;
    const two = q.odd.length > 1, oddAt = q.odd.map((o) => o.at), left = () => q.odd.filter((o) => !st.got.includes(o.at));
    const grid = h('div.ccards', { style: { '--w': COLS.wide[q.n], '--t': COLS.tall[q.n], '--wr': q.n / COLS.wide[q.n], '--tr': q.n / COLS.tall[q.n] } });
    const picture = (o, i) => {
      const [x, y] = q.nudge[i], t = [`translate(${x * 0.6}%, ${y * 0.6}%)`];
      if (o?.how === 'flip') t.push('scaleX(-1)');
      if (o?.how === 'turn') t.push(`rotate(${o.deg}deg)`);
      if (o?.how === 'small') t.push(`scale(${o.k})`);
      return h('span.cpic', { style: { transform: t.join(' ') } }, img(o?.pic || q.base),
        o?.how === 'star' && h('img.sticker', { src: './art/it_star.webp', alt: '', style: { width: o.k * 100 + '%', left: o.x * 100 + '%', top: o.y * 100 + '%' } }));
    };
    // Hint 1 dims half of the wrong cards. Hint 2 leaves 3 cards (4 when two are different).
    function dimmed() {
      if (!st.hint) return [];
      const wrong = q.order.filter((i) => !oddAt.includes(i)), keep = st.hint > 1 ? 2 : Math.ceil(wrong.length / 2);
      return wrong.slice(0, wrong.length - keep);
    }
    function draw(win) {
      const dim = dimmed();
      grid.replaceChildren(...Array.from({ length: q.n }, (_, i) => {
        const o = q.odd.find((x) => x.at === i), out = st.out.includes(i), got = st.got.includes(i) || (win && o), gone = dim.includes(i) || (win && !o);
        return h(`button.ccard${out ? '.out' : ''}${got ? '.ok' : gone ? '.gone' : ''}`, { 'aria-label': `Card ${i + 1}${out ? ', not this one' : got ? ', found' : ''}`, onclick: () => tap(i), disabled: gone && !out }, picture(o, i), out && markTry(), got && markYes());
      }));
      hintB.classList.toggle('dim', st.hint > 1 || !!win);
    }
    const words = () => { const o = left()[0], some = q.n - dimmed().length - st.got.length; return st.hint ? `${two && left().length > 1 ? 'They are' : "It's"} one of these ${some}. ${o.where}`.replace('They are one of', 'They are in') : ''; };
    function tap(i) {
      if (api.busy() || st.out.includes(i) || st.got.includes(i)) return;
      if (!oddAt.includes(i)) {
        st.out.push(i);
        const o = left()[0], show = api.miss('That one is the same as the others. Look again!', `Not that one. ${o.where}`);
        if (st.tries === 2 && !st.hint) { st.hint = 1; api.save(); }
        draw(); if (show || st.tries >= 3) demo();
        return;
      }
      st.got.push(i);
      if (left().length) { play('pick'); api.save(); draw(); api.ask('Good! One more to find.'); return; }
      draw(true); api.right(q.kind === 'pic' && !two ? `Yes! This one has ${q.odd[0].yes}.` : q.kind === 'star' ? `Yes! ${two ? 'These have' : 'This one has'} ${q.odd[0].yes}.` : two ? 'Yes! You found them both!' : q.kind === 'small' ? 'Yes! This one is smaller.' : `Yes! This one ${q.odd[0].yes}.`);
    }
    function hint() {
      if (api.busy() || st.hint > 1) return;
      st.hint++; api.save(); draw();
      const text = words(), bar = feedback(false, text);
      bar.querySelector('.mark').remove(); api.line.replaceChildren(bar); autoSay(text);
    }
    function demo() { draw(true); api.demo(`Here ${two ? 'they are' : 'it is'}! ${q.odd[0].where} ${two && q.odd[1].where !== q.odd[0].where ? q.odd[1].where : ''}`.trim()); }
    const hintB = button('Hint', { kind: 'gold', ic: 'hint', cls: 'hintb', onclick: hint });
    draw();
    return {
      ask: two ? (st.got.length ? 'Good! One more to find.' : 'Find the 2 that are different') : 'Find the one that is different', demo,
      el: (line) => [h('div.cbox', grid), h('div.crow', line, hintB)],
    };
  },
});
