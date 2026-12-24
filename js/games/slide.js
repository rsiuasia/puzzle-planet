// Ice Slide: push the rover. It slides until something stops it. Stop on the crystal.
import { h, scene, topbar, img, svg, icon, button, speaker, feedback, speech, calm } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { roundOf, dots as roundDots, solved } from './rounds.js';
import { pickFresh } from './fresh.js';
import { autoSay } from '../voice.js';
import { play } from '../sound.js';
import { makeSlide, lookOf, slideSpec, slide, startState, solveSlide, isWin, WAYS, WAY_NAME } from './slide.gen.js';
import { askButton, friendHelps } from '../world/friends.js';
import { t, join } from '../i18n.js';

const TASK = {
  plain: 'Stop on the crystal', wrench: 'Get the wrench, then the crystal', turn: 'Green arrows turn the rover',
  crack: 'Cracked ice breaks after you', mix: 'Get the crystal. Watch the ice!',
};
const LONG = {
  plain: (rover) => t('Swipe to push {rover}. Find what can stop you on the crystal.', { rover }),
  wrench: () => t('Slide over the wrench first. Then stop on the crystal.'),
  turn: (rover) => t('Green arrows turn {rover}. Stop on the crystal.', { rover }),
  crack: (rover) => t('Cracked ice breaks after you cross it. The hole can stop {rover}.', { rover }),
  mix: (_, x) => join(x.includes('w') && t('Get the wrench first.'), t('Stop on the crystal.'), x.includes('c') ? t('Watch the cracked ice!') : t('Watch the arrows!')),
};
const INTRO = {
  plain: (rover) => t('This planet is all ice! Swipe to push {rover}. {rover} slides until something stops it. Can you stop on the crystal?', { rover }),
  wrench: (rover) => t('The crystal is frozen in the ice. {rover} needs the wrench first. Slide over the wrench to pick it up.', { rover }),
  turn: (rover) => t('Look, green arrows! When {rover} slides onto one, {rover} turns that way and keeps going.', { rover }),
  crack: (rover) => t('Careful! Cracked ice breaks after you cross it. {rover} will not fall in. The hole stops {rover}, like a rock.', { rover }),
  mix: () => t('Now everything comes together. Look at the whole ice first, then make a plan.'),
};
const TURN = { U: 0, R: 90, D: 180, L: 270 };

function good(s, level) { // a saved puzzle is used only if every part makes sense
  try {
    const { p } = s, ok = (c) => Number.isInteger(c) && c >= 0 && c < p.n * p.n;
    return p.n === slideSpec(level).n && ok(p.start) && ok(p.goal) && p.rocks.every(ok) && p.cracks.every(ok) && p.best > 0
      && (p.wrench == null || ok(p.wrench)) && Object.entries(p.turns).every(([c, w]) => ok(+c) && WAYS.includes(w)) && s.moves.every((w) => WAYS.includes(w));
  } catch { return false; }
}

register('slide', ({ level, help }) => {
  const player = ctx.player, name = player.rover, key = `slide:${level}`;
  let s = player.puzzles[key];
  const turn = roundOf(s);
  if (!good(s, level)) s = player.puzzles[key] = { turn, p: pickFresh(player, 'slide', (n) => makeSlide(level, n), lookOf).q, moves: [] };
  const { p } = s, { kind, extras } = slideSpec(level), save = () => ctx.save();
  save();
  ctx.remember('slide', level);
  const task = t(TASK[kind]), long = LONG[kind](name, extras);

  // Where everything is after some slides from the start.
  const after = (moves) => moves.reduce((st, w) => { const e = slide(p, st, w); return e.path.length ? e : st; }, startState(p));
  let st = after(s.moves), dead = false, over = false, sliding = false, next = null, hinted = null, raf = 0;
  const timers = [], later = (ms, f) => timers.push(setTimeout(() => { if (!dead) f(); }, ms));

  // ---- Ice ----
  const at = (c) => ({ '--cx': c % p.n, '--cy': Math.floor(c / p.n) });
  const spot = (cls, c, ...kids) => h('span.on.' + cls, { style: at(c) }, kids);
  const cracks = p.cracks.map((c) => spot('crk', c, svg('<rect x="5" y="5" width="90" height="90" rx="20" fill="#F4FCFF" opacity=".75"/><path d="M50 52L22 14M50 52l34-36M50 52L12 66M50 52l14 40M50 52l38 14M33 29l-18 6M68 33l4-20M58 75l-22 13M71 60l12 24" fill="none" stroke="#3B79BE" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>', 100, '0 0 100 100', 'lines'), h('i.hole')));
  const turns = Object.entries(p.turns).map(([c, w]) => { const e = spot('trn', +c, h('i', icon('U', 40, 5))); e.firstChild.firstChild.style.rotate = TURN[w] + 'deg'; return e; });
  const wrench = p.wrench != null && spot('wr', p.wrench, h('i'), img('it_wrench', '', t('wrench')));
  const goal = spot('gm', p.goal, h('i.pad'), img('gem', '', t('crystal')));
  const trail = svg('<polyline fill="none" stroke="#4E97D6" stroke-opacity=".55" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/><polyline fill="none" stroke="#EAF8FF" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', 10, `0 0 ${p.n * 100} ${p.n * 100}`, 'trail');
  const dots = svg('', 10, `0 0 ${p.n * 100} ${p.n * 100}`, 'trail');
  const puff = spot('puff', p.start, h('i'), h('i'), h('i'));
  const rover = spot('rv', p.start, img('rover', '', name));
  const board = h('div.ice', { style: { '--n': p.n }, tabindex: '0', role: 'application', 'aria-label': t('Ice, {n} by {n}. Use the arrow keys.', { n: p.n }) },
    h('div.sheet', h('div.grid'), cracks, trail, dots, turns, goal, wrench, p.rocks.map((c) => spot('rk', c, img(`rock_ice_${((c * 7 + p.seed) % 3) + 1}`, '', t('rock')))), puff, rover));

  const mid = (c) => [(c % p.n) * 100 + 50, Math.floor(c / p.n) * 100 + 50];
  const put = (x, y) => { rover.style.setProperty('--cx', x); rover.style.setProperty('--cy', y); };
  const line = (cells) => { for (const l of trail.children) l.setAttribute('points', cells.length > 1 ? cells.map((c) => mid(c).join()).join(' ') : ''); };
  function things(state) { // wrench and holes
    if (wrench) wrench.classList.toggle('gone', state.got);
    goal.classList.toggle('frozen', !state.got);
    cracks.forEach((e, i) => e.classList.toggle('broken', !!(state.holes & (1 << i))));
  }
  function draw() { // everything at rest
    put(st.at % p.n, Math.floor(st.at / p.n));
    things(st);
    const last = s.moves.slice(0, -1), was = after(last), e = s.moves.length ? slide(p, was, s.moves.at(-1)) : null;
    line(e ? [was.at, ...e.path] : []);
    const side = s.moves.filter((w) => w === 'L' || w === 'R').at(-1);
    rover.classList.toggle('left', side === 'L');
    count.replaceChildren(h('span', t('Slides '), h('b', String(s.moves.length))), h('span', t('Shortest '), h('b', String(p.best))));
    undoB.classList.toggle('dim', !s.moves.length); againB.classList.toggle('dim', !s.moves.length);
  }

  // ---- Words ----
  const card = h('div.card.mcard'), foot = h('div.mfoot'), count = h('div.count');
  function panel(mode, text) { // null = the task, 'hint', 'note', 'win'
    undoB.classList.remove('look');
    card.classList.toggle('bare', mode === 'win');
    if (mode === 'win') { card.replaceChildren(feedback(true, text)); foot.replaceChildren(feedback(true, text)); } else if (mode) {
      const pic = mode === 'friend' ? `head_${help}_happy` : mode === 'hint' ? 'head_Pluto_happy' : 'full_Hog_happy';
      card.replaceChildren(h('div.say', img(pic, mode === 'friend' ? 'hint' : mode), h('span', text), speaker(text)));
      foot.replaceChildren(h('div.card.saycard', img(pic, mode === 'friend' ? 'hint' : mode), h('span', text)));
    } else {
      card.replaceChildren(h('strong', t('Level {n}', { n: level })), h('span', long), speaker(long));
      foot.replaceChildren(h('div.footrow', speaker(long), h('div.card.saycard.quiet', h('span', long))));
    }
    if (mode) autoSay(text);
  }

  // ---- Sliding ----
  function push(way) {
    if (over || dead) return;
    if (sliding) { next = way; return; } // remember one swipe made during a slide
    const from = st, e = slide(p, st, way);
    clearHint();
    if (way === 'L' || way === 'R') rover.classList.toggle('left', way === 'L');
    if (!e.path.length) { // something is right there
      rover.style.setProperty('--bx', { L: -1, R: 1 }[way] || 0); rover.style.setProperty('--by', { U: -1, D: 1 }[way] || 0);
      rover.classList.remove('knock'); void rover.offsetWidth; rover.classList.add('knock');
      play('step');
      return;
    }
    s.moves.push(way); st = { at: e.at, got: e.got, holes: e.holes };
    save(); // the slide counts at once, even if the app closes now
    glide(from, e, way);
  }
  function glide(from, e, way) {
    sliding = true; panel(null); play('slide');
    const road = [from.at, ...e.path], steps = e.path.length, time = calm() ? 60 : 130 + steps * 62, t0 = performance.now();
    let seen = 0, now = from, face = way;
    const tick = (t) => {
      if (dead) return;
      const k = Math.min(1, Math.max(0, (t - t0) / time)), d = (1 - (1 - k) ** 1.7) * steps, i = Math.min(steps - 1, Math.floor(d));
      const [ax, ay] = mid(road[i]), [bx, by] = mid(road[i + 1]), f = d - i, x = ax + (bx - ax) * f, y = ay + (by - ay) * f;
      put((x - 50) / 100, (y - 50) / 100);
      if (bx !== ax) face = bx < ax ? 'L' : 'R';
      rover.classList.toggle('left', face === 'L' || (rover.classList.contains('left') && face !== 'R'));
      for (const l of trail.children) l.setAttribute('points', [...road.slice(0, i + 1).map((c) => mid(c).join()), `${x},${y}`].join(' '));
      while (seen < Math.floor(d + 0.35) && seen < steps) { // things happen as the rover passes
        const c = road[seen], n = road[seen + 1], cr = p.cracks.indexOf(c);
        seen++;
        const holes = cr >= 0 ? now.holes | (1 << cr) : now.holes, got = now.got || n === p.wrench;
        if (got && !now.got) play('pick');
        if (holes !== now.holes) play('crack');
        now = { ...now, holes, got }; things(now);
      }
      if (k < 1) { raf = requestAnimationFrame(tick); return; }
      sliding = false;
      for (const [a, b] of Object.entries(at(st.at))) puff.style.setProperty(a, b);
      puff.classList.remove('show'); void puff.offsetWidth; puff.classList.add('show');
      play('stop'); draw();
      land(from, e);
    };
    raf = requestAnimationFrame(tick);
  }
  function land(from, e) {
    if (isWin(p, st)) return win();
    if (st.at === p.goal) panel('note', t('{rover} needs the wrench first.', { rover: name }));
    else if (e.got && !from.got) panel('note', t('You have the wrench! Now go to the crystal.'));
    else if (st.got && e.path.includes(p.goal)) panel('note', t('Too fast! {rover} must stop on the crystal.', { rover: name }));
    if (next) { const w = next; next = null; push(w); }
    return null;
  }
  function win() {
    over = true;
    const used = s.moves.length, text = used <= p.best ? t('Wow! {n} slides. That is the shortest way!', { n: used }) : t('Yes! You did it in {n} slides. The shortest way is {best}.', { n: used, best: p.best });
    const next = solved(player, 'slide', level, turn);
    dotBox.replaceWith(roundDots(turn, true));
    play('win'); board.classList.add('won'); goal.classList.add('taken');
    panel('win', text);
    let gone = false;
    const on = () => { if (gone || dead) return; gone = true; next(); };
    later(2100, on);
    later(400, () => el.addEventListener('pointerdown', on, { once: true }));
  }

  // ---- Help ----
  function clearHint() { hinted = null; dots.replaceChildren(); }
  function hint() {
    if (over || sliding) return;
    const ways = solveSlide(p, st);
    if (!ways) { clearHint(); panel('hint', t('There is no way from here. Go back one slide.')); undoB.classList.add('look'); return; }
    hinted = ways[0];
    showDots([st.at, ...slide(p, st, hinted).path]);
    panel('hint', ways.length === 1 ? t('Slide {way}. You will stop on the crystal!', { way: t(WAY_NAME[hinted]) }) : t('Slide {way}. {n} more after that.', { way: t(WAY_NAME[hinted]), n: ways.length - 1 }));
  }
  // A friend shows the next two slides, or how far to go back.
  function friendHint() {
    if (over || sliding) return;
    const ways = solveSlide(p, st);
    if (!ways) {
      let n = 1;
      while (n < s.moves.length && !solveSlide(p, after(s.moves.slice(0, -n)))) n++;
      clearHint(); panel('friend', n === 1 ? t('There is no way from here. Go back one slide.') : t('There is no way from here. Go back {n} slides.', { n })); undoB.classList.add('look');
      return;
    }
    const one = slide(p, st, ways[0]), two = ways[1] && slide(p, one, ways[1]);
    hinted = ways[0];
    showDots([st.at, ...one.path, ...(two ? two.path : [])]);
    panel('friend', two ? t('Slide {a}, then slide {b}.', { a: t(WAY_NAME[ways[0]]), b: t(WAY_NAME[ways[1]]) }) : t('Slide {way}. You will stop on the crystal!', { way: t(WAY_NAME[ways[0]]) }));
  }
  function showDots(cells) {
    const road = cells.map(mid);
    let out = '';
    for (let i = 1; i < road.length; i++) for (const t of [0.5, 1]) out += `<circle cx="${road[i - 1][0] + (road[i][0] - road[i - 1][0]) * t}" cy="${road[i - 1][1] + (road[i][1] - road[i - 1][1]) * t}" r="12" fill="#17A673" stroke="#fff" stroke-width="5"/>`;
    dots.innerHTML = out;
  }
  function back(all) {
    if (over || sliding || !s.moves.length) return;
    s.moves.length = all ? 0 : s.moves.length - 1;
    st = after(s.moves); next = null;
    clearHint(); panel(null); draw(); save();
  }

  // ---- Fingers and keys ----
  // A swipe pushes at once, without waiting for the finger to lift. A tap pushes toward the tapped side.
  let finger = null;
  const wayOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'L' : 'R') : (dy < 0 ? 'U' : 'D'));
  const area = h('div.boardbox', board);
  area.addEventListener('pointerdown', (e) => { if (finger) return; e.preventDefault(); board.focus({ preventScroll: true }); area.setPointerCapture(e.pointerId); finger = { id: e.pointerId, x: e.clientX, y: e.clientY, used: false }; });
  area.addEventListener('pointermove', (e) => {
    if (!finger || finger.id !== e.pointerId || finger.used) return;
    const dx = e.clientX - finger.x, dy = e.clientY - finger.y;
    if (Math.hypot(dx, dy) < 22) return;
    finger.used = true; push(wayOf(dx, dy));
  });
  area.addEventListener('pointerup', (e) => {
    if (!finger || finger.id !== e.pointerId) return;
    const { used, x, y } = finger; finger = null;
    if (used || Math.hypot(e.clientX - x, e.clientY - y) > 14) return;
    const r = rover.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2;
    if (Math.hypot(dx, dy) > r.width * 0.55) push(wayOf(dx, dy));
  });
  area.addEventListener('pointercancel', (e) => { if (finger?.id === e.pointerId) finger = null; });
  board.addEventListener('keydown', (e) => { const w = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' }[e.key]; if (w && !e.repeat) { e.preventDefault(); push(w); } });

  // ---- Screen ----
  const undoB = button(t('Undo'), { ic: 'undo', cls: 'undo', onclick: () => back(false) }), againB = button(t('Start again'), { cls: 'again', onclick: () => back(true) });
  const dotBox = roundDots(turn);
  const el = scene('ice', 'slide', topbar(ctx, { title: t('Ice Slide'), sub: [t('Level {n}', { n: level }), h('span.tallonly', t(': ') + task), dotBox], friend: askButton('slide', level, () => over || sliding), back: () => { ctx.remember(null); go('levels', { game: 'slide' }); } }),
    h('div.play', area, h('div.side', card, count, undoB, button(t('Hint'), { kind: 'gold', ic: 'hint', cls: 'hintb', onclick: hint }), againB, foot)));
  panel(null); draw();

  return {
    el, say: help ? '' : long,
    assets: [bgArt('ice'), 'rover', 'gem', 'rock_ice_1', 'rock_ice_2', 'rock_ice_3', 'coin', wrench && 'it_wrench'].filter(Boolean), next: [bgArt('moon'), 'full_Hog_happy', 'head_Pluto_happy', 'eng_2'],
    shown: () => {
      if (isWin(p, st)) return win(); // the app closed during the last slide
      if (!player.seen['slide:' + kind]) { player.seen['slide:' + kind] = 1; save(); const text = INTRO[kind](name); speech('head_Pluto_happy', text, t("Let's go!")); autoSay(text); }
      else board.focus({ preventScroll: true });
      if (help) friendHelps(help, () => { if (!dead) friendHint(); });
      return null;
    },
    left: () => { dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); if (!over) save(); },
  };
});
