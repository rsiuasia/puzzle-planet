// Maze Moon: drag the rover to the crystal.
import { h, scene, topbar, img, button, speaker, feedback, calm } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { roundOf, dots as roundDots, solved } from './rounds.js';
import { pickFresh } from './fresh.js';
import { mazeDevice } from '../levels.js';
import { autoSay } from '../voice.js';
import { play } from '../sound.js';
import { makeMaze, lookOf, canMove, openings, nextRoute, neighbor, DIRS } from './maze.gen.js';
import { MazeBoard } from './maze.draw.js';
import { thanksFrom } from '../world/friends.js';
import { t, join } from '../i18n.js';

const GOAL_ART = (p) => (p.items.some((i) => i.t === 'gem') ? 'it_flag' : 'gem');
const ITEM_ART = { gem: 'gem', key: 'it_battery' };

// A saved puzzle is used only if every part of it makes sense.
function good(s) {
  try {
    const { p, trail, got } = s, max = p.n * p.n, ok = (c) => Number.isInteger(c) && c >= 0 && c < max;
    return p.open.length === max && trail.length > 0 && trail.every(ok) && trail[0] === p.start && Array.isArray(got) && Array.isArray(p.doors) && p.items.every((i) => ok(i.c) && ITEM_ART[i.t]);
  } catch { return false; }
}

register('maze', async ({ level, help }) => {
  const thanks = help && await thanksFrom(help);
  const player = ctx.player, key = `maze:${level}`;
  let s = player.puzzles[key];
  const turn = roundOf(s);
  if (!good(s)) { const p = pickFresh(player, 'maze', (n) => makeMaze(level, n, mazeDevice()), lookOf).q; s = player.puzzles[key] = { turn, p, trail: [p.start], got: [], hint: null, moves: 0 }; }
  const p = s.p;
  const save = () => ctx.save();
  save();
  ctx.remember('maze', level);

  const has = (t) => p.items.some((i) => i.t === t);
  const left = (t) => p.items.filter((it, i) => it.t === t && !s.got.includes(i)).length;
  const hasKey = () => !p.gate || !left('key');
  const task = [has('gem') && t('Collect 3 crystals.'), has('key') && t('Get the battery. It opens the gate.'), p.doors.length && t('Green doors open one way only.')].filter(Boolean);
  const goalText = has('gem') ? t('Then drive {rover} to the flag.', { rover: player.rover }) : t('Drive {rover} to the crystal.', { rover: player.rover });
  const long = task.length ? join(...task, goalText) : join(goalText, t('Drag your finger along the path.'));
  const short = has('gem') ? (has('key') ? t('Get 3 crystals and the battery. Then drive to the flag.') : t('Get 3 crystals. Then drive to the flag.')) : has('key') ? t('Get the battery. Then drive to the crystal.') : t('Drive {rover} to the crystal', { rover: player.rover }); // phones

  // ---- Screen ----
  const cv = h('canvas', { 'aria-label': t('{n} by {n} maze', { n: p.n }), role: 'img' });
  const rover = img('rover', 'rv'), goal = img(GOAL_ART(p), 'pic');
  const items = p.items.map((it) => img(ITEM_ART[it.t], 'pic'));
  const board = h('div.mboard', cv, goal, items, rover);
  const card = h('div.card.mcard'), lead = h('div.lead'), foot = h('div.mfoot');
  const friend = () => button(t('Ask a friend'), { pic: 'head_Zoe_happy', cls: 'askf', onclick: () => { if (over) return; save(); go('askfriend', { game: 'maze', level }); } });
  const dotBox = roundDots(turn);
  const el = scene('maze', 'maze', topbar(ctx, { title: t('Maze Moon'), sub: [h('span.lvl', t('Level {n}', { n: level })), dotBox], back: () => { ctx.remember(null); go('levels', { game: 'maze' }); } }),
    lead, h('div.play', h('div.boardbox', board), h('div.side', card, button(t('Undo'), { ic: 'undo', cls: 'undo', onclick: undo }), button(t('Hint'), { kind: 'gold', ic: 'hint', cls: 'hintb', onclick: () => hint() }), foot)));

  // mode: null (the task), 'hint', 'note' (a short message), 'win'
  function panel(mode, text) {
    el.classList.toggle('talk', !!mode);
    lead.textContent = short;
    if (mode === 'win') {
      card.replaceChildren(feedback(true, text)); foot.replaceChildren(feedback(true, text)); card.classList.add('bare');
      return autoSay(text);
    }
    card.classList.remove('bare');
    if (mode) {
      const pic = mode === 'hint' ? `head_${s.friend || 'Zoe'}_happy` : 'full_Hog_happy';
      card.replaceChildren(h('div.say', img(pic, mode), h('span', text), speaker(text)));
      foot.replaceChildren(h('div.card.saycard', img(pic, mode), h('span', text)));
      return autoSay(text);
    }
    card.replaceChildren(h('strong', t('Level {n}', { n: level })), h('span', long), speaker(long));
    foot.replaceChildren(h('div.footrow', speaker(long), friend()));
    return null;
  }
  el.querySelector('.side').append(h('div.wideonly', friend()));

  // ---- Drawing ----
  const paint = new MazeBoard(p, cv);
  let unit = 1, spot = null, raf = 0, over = false;
  const here = () => s.trail[s.trail.length - 1];
  const place = (node, x, y, w, extra = '') => { node.style.width = w * unit + 'px'; node.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) ${extra}`; };
  const css = (c) => [((c % p.n) + 0.5) * unit + paint.edgeCss, (Math.floor(c / p.n) + 0.5) * unit + paint.edgeCss];

  function dots() { // green dots along the hint, three for each step
    if (!s.hint) return [];
    const out = [];
    for (let i = 1; i < s.hint.length; i++) {
      const [ax, ay] = [s.hint[i - 1] % p.n, Math.floor(s.hint[i - 1] / p.n)], [bx, by] = [s.hint[i] % p.n, Math.floor(s.hint[i] / p.n)];
      for (const t of [0.5, 1]) out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
    }
    return out;
  }
  let flip = 1;
  function render() {
    const [tx, ty] = css(here());
    if (!spot) spot = [tx, ty];
    const dx = tx - spot[0], dy = ty - spot[1], gap = Math.hypot(dx, dy);
    const jump = gap > unit * 6 || calm();
    const speed = Math.max(unit * 0.16, gap * 0.34);
    if (gap <= speed || jump) spot = [tx, ty]; else spot = [spot[0] + (dx / gap) * speed, spot[1] + (dy / gap) * speed];
    if (Math.abs(dx) > unit * 0.2) flip = dx < 0 ? -1 : 1;
    const k = paint.size / paint.cssSize, near = Math.hypot(tx - spot[0], ty - spot[1]) < unit * 1.05;
    paint.draw({ trail: s.trail, dots: dots(), hasKey: hasKey() }, near ? [spot[0] * k, spot[1] * k] : null);
    place(rover, spot[0], spot[1] - unit * 0.1, 1.25, `scaleX(${flip})`);
    raf = spot[0] === tx && spot[1] === ty ? 0 : requestAnimationFrame(render);
  }
  let sized = 0; // the finger only finds the right cell when this fits the board
  const wake = () => { if (!raf && paint.size) raf = requestAnimationFrame(render); };
  function resize() {
    const size = board.clientWidth;
    if (!size) return;
    sized = size;
    paint.resize(size);
    paint.cssSize = size; paint.edgeCss = size * 0.0076;
    unit = (size - paint.edgeCss * 2) / p.n;
    spot = null;
    place(goal, ...css(p.goal), 0.98);
    items.forEach((n, i) => { place(n, ...css(p.items[i].c), 0.86); n.classList.toggle('gone', s.got.includes(i)); });
    cancelAnimationFrame(raf); raf = 0;
    render();
  }

  const watch = new ResizeObserver(() => { if (board.clientWidth !== sized) resize(); }); // a message can make room for a bigger board
  watch.observe(board);

  // ---- Driving ----
  function drive(to) {
    const from = here(), k = s.trail.indexOf(to);
    if (k >= 0 && k !== s.trail.length - 2 && !canMove(p, from, to, hasKey())) return false;
    if (k < 0 && !canMove(p, from, to, hasKey())) return false;
    if (k >= 0) s.trail.length = k + 1; else s.trail.push(to);
    s.moves++;
    p.items.forEach((it, i) => {
      if (it.c !== to || s.got.includes(i)) return;
      s.got.push(i); items[i].classList.add('gone'); play('pick');
      if (it.t === 'key') panel('note', t('The gate is open!'));
      else panel('note', left('gem') ? t('{n} more to find.', { n: left('gem') }) : t('You have all 3! Now go to the flag.'));
    });
    if (s.hint) {
      const at = s.hint.indexOf(to);
      s.hint = at < 0 || at === s.hint.length - 1 ? null : s.hint.slice(at);
      if (!s.hint && el.classList.contains('talk') && card.querySelector('.hint')) panel(null);
    }
    if (to === p.goal) {
      if (left('gem')) panel('note', t('Find all the crystals first. {n} more.', { n: left('gem') }));
      else win();
    }
    return true;
  }
  function win() {
    over = true; dragging = null; s.hint = null;
    const on = solved(player, 'maze', level, turn);
    dotBox.replaceWith(roundDots(turn, true));
    play('win');
    panel('win', has('gem') ? t('Yes! {rover} got there with all 3.', { rover: player.rover }) : t('Yes! {rover} found the crystal.', { rover: player.rover }));
    board.classList.add('won');
    const next = () => { clearTimeout(timer); el.removeEventListener('pointerdown', next); on(); };
    timer = setTimeout(next, 1500);
    setTimeout(() => el.addEventListener('pointerdown', next), 350);
  }
  let timer = 0, dragging = null;

  // Finger position in cells (0.5 is the middle of the first cell).
  const point = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - paint.edgeCss) / unit, (e.clientY - b.top - paint.edgeCss) / unit]; };
  const mid = (c) => [(c % p.n) + 0.5, Math.floor(c / p.n) + 0.5];
  const far = (c, f) => { const [x, y] = mid(c); return Math.hypot(x - f[0], y - f[1]); };

  // Short open road (up to 3 steps) from the rover to the cell under the finger, for corners cut by the finger.
  function shortRoad(to) {
    let paths = [[here()]];
    for (let d = 0; d < 3; d++) {
      const more = [];
      for (const path of paths) for (const w of DIRS) {
        const c = path[path.length - 1], b = neighbor(p.n, c, w);
        if (b < 0 || path.includes(b) || !(canMove(p, c, b, hasKey()) || (s.trail.indexOf(b) >= 0 && s.trail.indexOf(b) === s.trail.indexOf(c) - 1))) continue;
        if (b === to) return [...path, b].slice(1);
        more.push([...path, b]);
      }
      paths = more;
    }
    return null;
  }
  function follow(f) { // f: one finger spot; the rover drives as near to it as the walls allow
    for (let guard = 0; guard < 8 && !over; guard++) {
      const now = far(here(), f);
      if (now > 2.6) return;
      const x = Math.floor(f[0]), y = Math.floor(f[1]);
      const cell = x >= 0 && y >= 0 && x < p.n && y < p.n ? y * p.n + x : -1;
      if (cell === here()) return;
      const road = cell >= 0 && shortRoad(cell);
      if (road) { for (const c of road) if (over || !drive(c)) return; return; }
      // The finger is over a wall: slide along the road if that brings the rover nearer.
      let best = -1, gain = now - 0.3;
      for (const w of DIRS) { const b = neighbor(p.n, here(), w); if (b >= 0 && far(b, f) < gain && (canMove(p, here(), b, hasKey()) || b === s.trail[s.trail.length - 2])) { best = b; gain = far(b, f); } }
      if (best < 0 || !drive(best)) return;
    }
  }
  const move = (e) => {
    if (!dragging || e.pointerId !== dragging.id || over) return;
    const before = s.moves;
    for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) {
      const f = point(q), [lx, ly] = dragging.at, steps = Math.max(1, Math.ceil(Math.hypot(f[0] - lx, f[1] - ly) / 0.25));
      for (let i = 1; i <= steps && !over; i++) follow([lx + ((f[0] - lx) * i) / steps, ly + ((f[1] - ly) * i) / steps]);
      if (!dragging) break; // the maze was solved on the way
      dragging.at = f;
    }
    if (s.moves !== before && !over) { save(); play('step'); }
    wake();
  };
  board.addEventListener('pointerdown', (e) => {
    if (over || dragging) return;
    e.preventDefault();
    const f = point(e);
    if (far(here(), f) > Math.max(1.8, 44 / unit)) { rover.classList.remove('nudge'); void rover.offsetWidth; rover.classList.add('nudge'); }
    board.setPointerCapture(e.pointerId);
    dragging = { id: e.pointerId, at: f };
  });
  board.addEventListener('pointermove', move);
  for (const t of ['pointerup', 'pointercancel']) board.addEventListener(t, (e) => { if (dragging?.id === e.pointerId) dragging = null; });

  function undo() { // back to the last place where he could choose
    if (over || s.trail.length < 2) return;
    s.trail.pop();
    while (s.trail.length > 1 && openings(p, here()) < 3) s.trail.pop();
    s.hint = null; s.moves++;
    panel(null); save(); wake();
  }
  function hint(friend) { // a friend shows twice as much of the road
    if (over) return;
    const road = nextRoute(p, s.trail, s.got);
    if (!road.length) return;
    s.friend = friend || null;
    s.hint = road.slice(0, friend ? 17 : 8); // the next 7 steps, or 16
    const back = s.trail.length > 1 && s.hint[1] === s.trail[s.trail.length - 2];
    panel('hint', join(friend && thanks, back ? t('This way is closed. Go back. Follow my green dots.') : t('Follow my green dots.')));
    save(); wake();
  }

  panel(s.hint ? 'hint' : null, t('Follow my green dots.'));
  return {
    el, say: help ? '' : long, resize, shown: () => { resize(); if (help) hint(help); },
    assets: [bgArt('maze'), 'rover', 'head_Zoe_happy', `head_${help || s.friend || 'Zoe'}_happy`, 'coin', GOAL_ART(p), ...new Set(p.items.map((i) => ITEM_ART[i.t]))], next: [bgArt('moon'), 'full_Hog_happy', 'eng_2'],
    left: () => { watch.disconnect(); cancelAnimationFrame(raf); clearTimeout(timer); save(); },
  };
});
