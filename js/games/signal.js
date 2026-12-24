// Signal Station: six signals in a row, one is missing.
import { h, img, markTry, markYes } from '../ui.js';
import { quiz } from './quiz.js';
import { play } from '../sound.js';
import { NAME, cap } from '../names.js';
import { makeSignal, lookOf } from './signal.gen.js';
import { t, join } from '../i18n.js';

const SCALE = [0.46, 0.7, 1];
const word = (v) => {
  if (typeof v !== 'object') return String(v);
  const thing = t(NAME[v.n]);
  return [t('small {thing}', { thing }), t('middle {thing}', { thing }), thing][v.s] + ['', t(', turned right'), t(', upside down'), t(', turned left')][v.r];
};
const show = (v) => (typeof v === 'object'
  ? h('span.sig', { style: { '--s': SCALE[v.s], '--r': v.r * 90 + 'deg' } }, img(v.n, v.c ? 'orange' : '', word(v)))
  : typeof v === 'number' ? h(`b.num${v > 99 ? '.n3' : ''}`, String(v)) : h('b.rule', v));
const signed = (d) => (d < 0 ? `−${-d}` : `+${d}`);

quiz('signal', {
  bg: 'signal', title: 'Signal Station', make: makeSignal, look: lookOf,
  assets: (q) => ['pl_signal', 'head_Mona_happy', ...new Set([...q.cells, ...q.gaps.flatMap((g) => g.options)].map((c) => c.n).filter(Boolean))],
  build(q, st, api) {
    st.at ??= 0; st.out ??= []; // which gap, and the wrong cards he already tried
    if (!(st.at in q.gaps)) { st.at = 0; st.out = []; }
    st.gone ??= []; // wrong cards a friend took away
    const many = q.gaps.length > 1, open = (i) => q.gaps.some((g, k) => g.i === i && k >= st.at);
    const what = q.words ? t('What is the rule?') : q.kind === 'num' ? t('Which number is missing?') : t('Which picture is missing?');
    const panel = h('div.signals'), cards = h(`div.choices${q.words ? '.words' : ''}`);
    let help = 0;

    function drawPanel(done) {
      panel.replaceChildren(...q.cells.map((v, i) => {
        const now = many && q.gaps[st.at]?.i === i, hidden = open(i) && !done, filled = q.gaps.some((g) => g.i === i) && !hidden;
        const ring = !help ? -1 : q.group ? Math.floor(i / q.group) % 2 : q.woven ? i % 2 : -1;
        const cell = h(`div.signal${hidden ? '.gap' : ''}${now && !done ? '.now' : ''}${filled ? '.got' : ''}${ring === 0 ? '.ringa' : ring === 1 ? '.ringb' : ''}`,
          { 'aria-label': hidden ? t('Missing') : word(v) }, hidden ? '?' : show(v));
        if (filled) cell.append(markYes());
        // Jumps between neighbors. The jumps next to the gap stay open until the stronger hint.
        if (help && q.step && i) { const d = q.step(i - 1), known = help > 1 || (!open(i) && !open(i - 1)); cell.append(h(`span.jump${known ? '' : '.unknown'}`, known ? signed(d) : '?')); }
        return cell;
      }));
    }
    function drawCards(win) {
      const g = q.gaps[Math.min(st.at, q.gaps.length - 1)];
      cards.replaceChildren(...g.options.map((v, k) => {
        const out = st.out.includes(k), ok = win && k === g.right, gone = !out && st.gone.includes(k);
        return h(`button.choice${out ? '.out' : ''}${ok ? '.ok' : win || gone ? '.fade' : ''}`, { 'aria-label': cap(word(v)) + (out ? t(', not this one') : ''), onclick: () => pick(k) }, show(v), out && markTry());
      }));
    }
    function pick(k) {
      if (api.busy() || st.out.includes(k) || st.gone.includes(k)) return;
      const g = q.gaps[st.at];
      if (k !== g.right) {
        st.out.push(k);
        const show = api.miss(join(t('Not that one.'), q.hint));
        help = 1; drawCards(); drawPanel();
        if (show) demo();
        return;
      }
      if (st.at < q.gaps.length - 1) { // one more gap to fill
        play('pick'); st.at++; st.out = []; st.gone = []; st.tries = 0; help = 0; api.save();
        drawPanel(); drawCards(); api.ask(t('Good! Now the other one.'));
        return;
      }
      st.at++; help = 0;
      drawPanel(true); drawCards(true); if (q.words) panel.classList.add('all');
      api.right(join(t('Yes!'), q.yes));
    }
    function demo() { // fill the gap and say why
      help = 3; st.at = Math.min(st.at, q.gaps.length - 1);
      drawPanel(true); drawCards(true);
      api.demo(join(t('Look:'), q.hint2, !q.words && (many ? t('So the answer is here now.') : t('So the answer is {x}.', { x: word(q.cells[q.gaps[0].i]) }))));
    }
    if (st.tries) help = st.tries;
    function friend() { // takes one wrong card away and shows the jumps
      const g = q.gaps[st.at], left = g.options.map((_, k) => k).filter((k) => k !== g.right && !st.out.includes(k) && !st.gone.includes(k));
      if (left.length > 1) st.gone.push(left[0]);
      help = 2; drawPanel(); drawCards();
      return q.hint2;
    }
    drawPanel(); drawCards();
    return {
      ask: many ? t('Two are missing. Start with the gold one.') : what, demo, friend,
      el: (line) => [h('div.friends.tallonly', img('pl_signal'), img('head_Mona_happy')), panel, h('div.grow.tallonly'), line, h('div.pickrow', img('pl_signal', 'wideonly pl'), cards, img('head_Mona_happy', 'wideonly mona')), h('div.grow.tallonly')],
    };
  },
});
