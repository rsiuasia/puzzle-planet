// Copycat Comet: find the one that is different (two or three in the harder levels).
import { h, img, button, feedback, markTry, markYes } from '../ui.js';
import { quiz } from './quiz.js';
import { play } from '../sound.js';
import { autoSay } from '../voice.js';
import { mazeDevice } from '../levels.js';
import { t } from '../i18n.js';
import { buddyEl } from './buddy.el.js';
import { makeCopycat, lookOf, picturesOf, shipLayers, SQUARE, WIDE } from './copycat.gen.js';

const COLS = { wide: { 6: 3, 9: 3, 12: 4, 15: 5, 16: 4, 18: 6 }, tall: { 6: 2, 9: 3, 12: 3, 15: 3, 16: 4, 18: 3 } };

quiz('copycat', {
  bg: 'comet', title: 'Copycat Comet',
  make: (level, seed, turn, redo) => makeCopycat(level, seed, turn, redo, mazeDevice()),
  look: lookOf, assets: picturesOf,
  build(q, st, api) {
    if (st.v !== 2) { for (const k of Object.keys(st)) delete st[k]; st.v = 2; } // taps saved before the harder puzzles do not fit any more
    st.out ??= []; st.got ??= []; st.hint ??= 0;
    const many = q.odd.length, two = many > 1, oddAt = q.odd.map((o) => o.at), left = () => q.odd.filter((o) => !st.got.includes(o.at));
    const spin = q.kind === 'spin';
    const more = () => { const k = left().length; return k === 1 ? t('Good! One more to find.') : t('Good! {n} more to find.', { n: k }); };
    const grid = h('div.ccards.k-' + q.kind, { style: { '--w': COLS.wide[q.n], '--t': COLS.tall[q.n], '--wr': q.n / COLS.wide[q.n], '--tr': q.n / COLS.tall[q.n] } });
    const spot = (c) => { // its place on a square card and on a wide one
      const [x, y, w] = SQUARE[q.of]?.[c.p] || [0.5, 0.5, 1], [X, Y, W] = WIDE[q.of]?.[c.p] || [0.5, 0.5, 1], k = c.k || 1;
      return { '--x': x, '--y': y, '--s': w * k, '--wx': X, '--wy': Y, '--ws': W * k };
    };
    const thing = (c) => (c.ship ? h('span.cship', shipLayers(c.ship).map((n) => img(n))) : c.buddy ? buddyEl(c.buddy, c.flip)
      : h('span.cthing', { style: { ...spot(c), transform: `${c.deg ? `rotate(${c.deg}deg)` : ''}${c.flip ? ' scaleX(-1)' : ''}` || 'none' } }, img(c.n)));
    const picture = (o, i) => h('span.cpic', { style: { transform: `translate(${q.nudge[i][0]}%, ${q.nudge[i][1]}%) rotate(${q.spin[i]}deg)` } }, (o || q).card.map(thing));
    // Hint 1 dims half of the wrong cards. Hint 2 leaves two wrong cards.
    function dimmed() {
      if (!st.hint) return [];
      const wrong = q.order.filter((i) => !oddAt.includes(i)), keep = st.hint > 1 ? 2 : Math.ceil(wrong.length / 2);
      return wrong.slice(0, wrong.length - keep);
    }
    function draw(win) {
      const dim = dimmed();
      grid.replaceChildren(...Array.from({ length: q.n }, (_, i) => {
        const o = q.odd.find((x) => x.at === i), out = st.out.includes(i), got = st.got.includes(i) || (win && o), gone = dim.includes(i) || (win && !o);
        return h(`button.ccard${out ? '.out' : ''}${got ? '.ok' : gone ? '.gone' : ''}`, { 'aria-label': t('Card {n}', { n: i + 1 }) + (out ? t(', not this one') : got ? t(', found') : ''), onclick: () => tap(i), disabled: gone && !out }, picture(o, i), out && markTry(), got && markYes());
      }));
      hintB.classList.toggle('dim', st.hint > 1 || !!win);
    }
    const words = () => {
      const some = q.n - dimmed().length - st.got.length, where = left()[0].where;
      return `${left().length > 1 ? t('They are in these {n}.', { n: some }) : t("It's one of these {n}.", { n: some })} ${where}`;
    };
    function tap(i) {
      if (api.busy() || st.out.includes(i) || st.got.includes(i)) return;
      if (!oddAt.includes(i)) {
        st.out.push(i);
        const o = left()[0], show = api.miss(t('That one is the same as the others. Look again!'), `${t('Not that one.')} ${o.where}`);
        if (st.tries === 2 && !st.hint) { st.hint = 1; api.save(); }
        draw(); if (show || st.tries >= 3) demo();
        return;
      }
      st.got.push(i);
      if (left().length) { play('pick'); api.save(); draw(); api.ask(more()); return; }
      draw(true); api.right(!two ? q.odd[0].yes : many === 2 ? t('Yes! You found them both!') : t('Yes! You found all {n}!', { n: many }));
    }
    function hint() {
      if (api.busy() || st.hint > 1) return;
      st.hint++; api.save(); draw();
      const text = words(), bar = feedback(false, text);
      bar.querySelector('.mark').remove(); api.line.replaceChildren(bar); autoSay(text);
    }
    function demo() { draw(true); api.demo([two ? t('Here they are!') : t('Here it is!'), ...new Set(q.odd.map((o) => o.where))].slice(0, 3).join(' ')); }
    const hintB = button(t('Hint'), { kind: 'gold', ic: 'hint', cls: 'hintb', onclick: hint });
    draw();
    return {
      ask: st.got.length ? more() : spin ? (two ? t('They all turned. Find the {n} mirror pictures.', { n: many }) : t('They all turned. Find the mirror picture.'))
        : two ? t('Find the {n} that are different', { n: many }) : t('Find the one that is different'),
      demo,
      friend: () => { st.hint = 2; draw(); return words(); },
      el: (line) => [h('div.cbox', grid), h('div.crow', line, hintB)],
    };
  },
});
