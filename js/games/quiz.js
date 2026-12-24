// The frame for games with 3 questions in a level: dots, the talking line, tries, help, saving and moving on.
//
// A game gives: bg, title, make(level, seed, turn, redo) -> question, look(question) -> { id, things } (see fresh.js), assets(question) -> pictures,
// build(question, st, api) -> { label (a line under the title), first (called when it is on the screen), ask, el(line) -> nodes, demo, friend (a stronger hint from a friend: changes the screen and returns the words), own (it shows its own question) }. st is saved after every tap, so he can leave and come back.
import { h, scene, topbar, speaker, feedback, button, img, calm } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { finishLevel } from '../store.js';
import { newSeed } from '../rng.js';
import { pickFresh } from './fresh.js';
import { autoSay, hush } from '../voice.js';
import { play } from '../sound.js';
import { askButton, friendHelps, friendBar } from '../world/friends.js';
import { t } from '../i18n.js';

const TURNS = 3;
const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
const good = (s) => !!s && int(s.seed, 4294967296) && int(s.turn, TURNS - 1) && Array.isArray(s.redo) && s.redo.length === TURNS && s.redo.every((r) => int(r, 1e6)) && !!s.st && typeof s.st === 'object';

export function quiz(game, { bg, title, load, make, look, assets, build }) {
  register(game, async ({ level, help }) => {
    await load?.();
    const player = ctx.player, key = `${game}:${level}`;
    let s = player.puzzles[key];
    // redo: a number for each of the 3 questions, chosen so that he has never seen the question before.
    const fresh = (seed, turn) => pickFresh(player, game, (n) => make(level, seed, turn, n), look).n;
    if (!good(s)) { const seed = newSeed(); s = player.puzzles[key] = { seed, turn: int(s?.turn, TURNS - 1) ? s.turn : 0, redo: Array.from({ length: TURNS }, (_, i) => fresh(seed, i)), st: {} }; }
    ctx.save(); ctx.remember(game, level);
    let dead = false, over = false, q, view;
    const timers = [], later = (ms, f) => { const t = setTimeout(() => { if (!dead) f(); }, ms); timers.push(t); return t; };
    const dots = h('div.dots'), label = h('div.qlabel'), body = h(`div.quiz.q-${game}`), line = h('div.qline');

    // ---- The line that asks, praises and helps ----
    function put(el, text) { line.replaceChildren(el); if (text) autoSay(text); }
    const say = (ok, text) => { const b = feedback(ok, text); b.querySelector('.mark').remove(); return b; }; // the mark sits on the card
    const askEl = (text) => h('div.ask', speaker(text), h('span', text));
    const api = {
      level, line, later, askEl,
      save: () => ctx.save(),
      busy: () => over,
      ask: (text) => { view.ask = text; put(askEl(text), text); },
      note: (text, ok = false) => { put(say(ok, text), text); },
      // A wrong try with its hint, then a stronger hint. Returns true when it is time to show how it works:
      // after the third one, or when there is no hint left (with 3 answers the last card would give it away).
      miss: (...texts) => {
        const n = (s.st.tries = (s.st.tries || 0) + 1);
        play('tryagain');
        if (texts[n - 1]) put(say(false, texts[n - 1]), texts[n - 1]);
        else s.st.demo = true;
        ctx.save();
        return !!s.st.demo;
      },
      // Shows how it works, then gives a new question of the same kind.
      demo: (text) => {
        over = true;
        put(h('div.bar.try.show', { role: 'status' }, img('full_Hog_happy', 'hog'), h('span.bartext', text),
          button(t('Try a new one'), { kind: 'gold', onclick: () => { s.redo[s.turn] = fresh(s.seed, s.turn); s.st = {}; ctx.save(); open(); } })), text);
      },
      right: (text) => {
        over = true;
        s.turn++; s.st = {}; // counts at once, even if the app closes now
        const last = s.turn === TURNS, pay = last ? finishLevel(player, game, level) : 0;
        if (!last) ctx.save();
        play(last ? 'win' : 'pick');
        put(say(true, text), text);
        drawDots(true);
        let gone = false;
        const on = () => { if (gone || dead) return; gone = true; el.removeEventListener('pointerdown', on); last ? go('done', { game, level, pay }) : open(); };
        later(player && document.documentElement.classList.contains('no-voice') ? 1500 : 2200, on);
        later(450, () => el.addEventListener('pointerdown', on, { once: true }));
      },
    };
    function drawDots(done) {
      const now = done ? s.turn - 1 : s.turn;
      dots.replaceChildren(...Array.from({ length: TURNS }, (_, i) => h('i' + (i < now || (done && i === now) ? '.past' : i === now ? '.now' : ''))));
      dots.setAttribute('aria-label', t('Question {n} of {all}', { n: now + 1, all: TURNS }));
    }
    function open() {
      hush(); over = false;
      q = make(level, s.seed, s.turn, s.redo[s.turn]);
      view = build(q, s.st, api);
      const show = view.el(line);
      body.replaceChildren(...show);
      if (!calm()) body.animate([{ opacity: 0, transform: 'translateY(1.2rem)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
      if (s.st.demo) view.demo(); else if (view.own) line.replaceChildren(); else line.replaceChildren(askEl(view.ask));
      view.start?.();
      label.textContent = view.label || '';
      if (started) view.first?.();
      drawDots(false);
      if (started && !s.st.demo) autoSay(view.ask);
    }
    let started = false;
    const el = scene(bg, 'quizscreen.' + game, topbar(ctx, { title: t(title), sub: [label, dots], friend: askButton(game, level, () => over), back: () => { ctx.remember(null); go('levels', { game }); } }), body);
    open();
    const pics = new Set();
    for (let t = s.turn; t < TURNS; t++) for (const n of assets(t === s.turn ? q : make(level, s.seed, t, s.redo[t]))) pics.add(n);
    return {
      el, say: s.st.demo ? '' : view.ask, assets: [bgArt(bg), 'coin', 'full_Hog_happy', ...(help ? [`head_${help}_happy`] : []), ...pics], next: ['bg_moon_w', 'bg_moon_t'],
      shown: () => {
        started = true; view.first?.();
        if (help && !over) friendHelps(help, () => { if (dead || over) return; const text = view.friend(); ctx.save(); put(friendBar(help, text), text); });
      },
      left: () => { dead = true; timers.forEach(clearTimeout); },
    };
  });
}
