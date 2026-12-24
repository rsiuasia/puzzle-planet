// Robot Rover: line up steps, press Go!, fix the step that glows.
import { h, scene, topbar, img, icon, svg, button, speaker, feedback, speech, markTry, markYes, calm } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { finishLevel } from '../store.js';
import { newSeed } from '../rng.js';
import { autoSay } from '../voice.js';
import { play } from '../sound.js';
import { makeRover, run, solve, extraCards, isArrow, ARROWS, WAY_NAME } from './rover.gen.js';

const CARD_NAME = { ...WAY_NAME, x3: '3 times', wall: 'until a wall' };
const LEAD = {
  trace: 'Tap where the rover will stop', plan: 'Line up the steps to the crystal', fix: 'One step is wrong. Fix it!',
  jobs: 'Get the wrench, then the crystal', repeat: 'Use the 3 times card', wall: 'Use the wall card',
};
const INTRO = {
  trace: (r) => `Read the arrows one by one. Where will ${r} stop? Tap that square.`,
  plan: (r) => `Now you are the boss! Tap arrows to line up the steps. Then press Go!`,
  fix: (r) => `Someone made this plan, but one step is wrong. Tap a step to take it out. Then add a better one.`,
  jobs: (r) => `Two jobs today. ${r} needs the wrench first. Then drive to the crystal.`,
  repeat: () => `New card! Put 3 times before an arrow. That arrow works 3 times.`,
  wall: () => `New card! Put the wall card before an arrow. The rover drives that way until a rock or the edge stops it.`,
};
const face = (c, size) => (c === 'x3' ? h('span.x3', '×3') : icon(c, size));

function good(s) {
  try {
    const { p } = s, ok = (c) => Number.isInteger(c) && c >= 0 && c < p.n * p.n;
    return ok(p.start) && p.rocks.every(ok) && LEAD[p.kind] && Array.isArray(s.prog) && s.prog.every((c) => CARD_NAME[c]) && s.prog.length <= p.slots;
  } catch { return false; }
}

register('rover', ({ level }) => {
  const player = ctx.player, key = `rover:${level}`;
  let s = player.puzzles[key];
  if (!good(s)) {
    const p = makeRover(level, newSeed());
    s = player.puzzles[key] = { p, prog: p.given ? p.given.slice() : [], cursor: null, flag: null, bar: null, fails: 0, at: 0, tried: [] };
  }
  const { p } = s, name = player.rover, trace = p.kind === 'trace', extras = extraCards(p);
  const save = () => ctx.save();
  save();
  ctx.remember('rover', level);
  const lead = trace ? `Tap where ${name} will stop` : LEAD[p.kind];

  let dead = false, busy = false, over = false;
  const timers = new Set();
  const wait = (ms) => new Promise((r) => { const t = setTimeout(() => { timers.delete(t); if (!dead) r(); }, ms); timers.add(t); });

  // ---- Board ----
  const pos = (c) => ({ '--cx': c % p.n, '--cy': Math.floor(c / p.n) });
  const line = svg('<polyline fill="none" stroke="#FFF3C4" stroke-width="9.5" stroke-dasharray="1 16" stroke-linecap="round"/>', 10, `0 0 ${p.n * 100} ${p.n * 100}`, 'trail');
  const rover = h('span.on.rv', { style: pos(p.start) }, img('rover', 'float0', name));
  const star = h('span.on.boom', svg('<path d="M30 0l7 17 17-9-7 18 13 10-18 4 4 18-16-11-14 13-1-19-15-3 14-11L6 10l17 7Z" fill="#FFC93C" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/>', 60, '0 0 60 60'));
  const wrench = p.wrench != null && h('span.on.wr', { style: pos(p.wrench) }, img('it_wrench', '', 'wrench'));
  const cells = Array.from({ length: p.n * p.n }, (_, c) => {
    const x = c % p.n, y = Math.floor(c / p.n), rock = p.rocks.includes(c);
    const kids = [img((x + y) % 2 ? 'tile_a' : 'tile_b', 'tile'), !rock && (x * 5 + y * 3 + p.seed) % 6 === 0 && h('i.dent'), rock && img('rock_' + ((c * 7 + p.seed) % 3 + 1), 'rock', 'rock')];
    return trace ? h('button.cell', { 'aria-label': `Square ${x + 1}, ${y + 1}`, onclick: () => guess(c), disabled: rock }, kids) : h('div.cell', kids);
  });
  const board = h('div.rboard', { style: { '--n': p.n } }, h('div.cells', cells), line, p.goal != null && h('span.on.gm', { style: pos(p.goal) }, img('gem', '', 'crystal')), wrench, rover, star);

  function put(moves, count) { // show the rover after `count` moves
    const seen = moves.slice(0, count), at = count ? moves[count - 1].to : p.start, last = seen[count - 1];
    for (const [k, v] of Object.entries(pos(at))) rover.style.setProperty(k, v);
    const side = seen.filter((m) => m.way === 'L' || m.way === 'R').pop();
    rover.classList.toggle('left', side?.way === 'L');
    const mid = (c) => `${(c % p.n) * 100 + 50},${Math.floor(c / p.n) * 100 + 50}`;
    line.firstChild.setAttribute('points', count ? [p.start, ...seen.map((m) => m.to)].map(mid).join(' ') : '');
    if (wrench) wrench.classList.toggle('gone', seen.some((m) => m.to === p.wrench));
    return last;
  }
  function crash(e) {
    const d = { U: [0, -0.45], D: [0, 0.45], L: [-0.45, 0], R: [0.45, 0] }[e.way];
    star.style.setProperty('--cx', (e.at % p.n) + d[0]); star.style.setProperty('--cy', Math.floor(e.at / p.n) + d[1]);
    rover.classList.toggle('left', e.way === 'L');
    rover.classList.add('bumped'); star.classList.add('show');
  }
  const uncrash = () => { rover.classList.remove('bumped'); star.classList.remove('show'); };

  // ---- Program ----
  const panel = h('div.prog', { style: { '--slots': p.slots } }), barbox = h('div.barbox');
  let active = -1;
  function drawProg() {
    const kids = [];
    s.prog.forEach((c, i) => {
      if (s.cursor === i && s.prog.length < p.slots) kids.push(h('div.slot.here'));
      const b = h(`button.stp.c-${c}`, { 'aria-label': `Step ${i + 1}: ${CARD_NAME[c]}${s.flag === i ? ', fix this one' : ''}`, disabled: trace }, face(c, 41));
      b.classList.toggle('flag', s.flag === i); b.classList.toggle('run', active === i);
      if (!trace) grab(b, i);
      kids.push(b);
    });
    const total = trace ? s.prog.length : p.slots;
    while (kids.length < total) kids.push(h('div.slot'));
    panel.replaceChildren(...kids);
  }
  function drawBar(speak) {
    el.classList.toggle('hasbar', !!s.bar);
    barbox.replaceChildren(...(s.bar ? [feedback(s.bar.good, s.bar.text)] : []));
    if (s.bar && speak) autoSay(s.bar.text);
  }
  const tell = (text, isGood = false) => { s.bar = { good: isGood, text }; drawBar(true); save(); };
  function edited() { // any change puts the rover back at the start
    s.at = 0; s.flag = null; s.bar = null; active = -1;
    uncrash(); put([], 0); drawBar(); drawProg(); save();
  }
  const canEdit = () => !busy && !over && !trace;

  function add(card) {
    if (!canEdit()) return;
    play('tap');
    if (s.flag != null && isArrow(card) && isArrow(s.prog[s.flag])) { s.prog[s.flag] = card; s.cursor = null; return edited(); } // fixes the glowing step
    if (s.prog.length >= p.slots) return tell('No room left. Tap a step to take it out.');
    const at = s.cursor ?? (s.flag != null && !isArrow(card) ? s.flag : s.prog.length);
    s.prog.splice(at, 0, card);
    s.cursor = at + 1 < s.prog.length ? at + 1 : null;
    edited();
  }
  function remove(i) {
    play('tap');
    s.prog.splice(i, 1);
    s.cursor = i < s.prog.length ? i : null; // the next arrow goes in the same place
    edited();
  }
  function grab(b, i) { // tap = take out, drag = move
    let from = null, moved = false;
    b.addEventListener('pointerdown', (e) => { if (!canEdit()) return; e.preventDefault(); b.setPointerCapture(e.pointerId); from = [e.clientX, e.clientY]; moved = false; });
    b.addEventListener('pointermove', (e) => {
      if (!from) return;
      const dx = e.clientX - from[0], dy = e.clientY - from[1];
      if (!moved && Math.hypot(dx, dy) < 12) return;
      moved = true; b.classList.add('drag'); b.style.transform = `translate(${dx}px, ${dy}px) scale(1.12)`;
    });
    b.addEventListener('pointerup', (e) => {
      if (!from) return;
      from = null;
      if (!moved) return remove(i);
      let to = i, best = Infinity;
      [...panel.querySelectorAll('.stp')].forEach((n, k) => {
        if (n === b) return;
        const r = n.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
        if (d < best) { best = d; to = k; }
      });
      const lastBox = panel.children[s.prog.length]?.getBoundingClientRect(); // first empty space = move to the end
      if (lastBox && Math.hypot(lastBox.left + lastBox.width / 2 - e.clientX, lastBox.top + lastBox.height / 2 - e.clientY) < best) to = s.prog.length - 1;
      if (best > b.offsetWidth * 2.5 || to === i) { b.classList.remove('drag'); b.style.transform = ''; return; }
      s.prog.splice(to, 0, s.prog.splice(i, 1)[0]); s.cursor = null;
      edited();
    });
    b.addEventListener('pointercancel', () => { from = null; b.classList.remove('drag'); b.style.transform = ''; });
    b.addEventListener('keydown', (e) => { if (canEdit() && ['Enter', ' '].includes(e.key)) { e.preventDefault(); remove(i); } });
  }

  // ---- Running ----
  const pace = () => (calm() ? 260 : 430);
  async function moveOne(e) {
    const m = e.moves[s.at];
    active = m.card; drawProg();
    s.at++; put(e.moves, s.at); play(m.to === p.wrench ? 'pick' : 'step');
    await wait(pace());
  }
  const program = () => run(trace ? { ...p, goal: -1 } : p, s.prog);
  async function start(all) {
    if (busy || over) return;
    if (!s.prog.length) return tell('Tap an arrow first.');
    busy = true;
    const e = program();
    if (all || s.flag != null || s.at >= e.moves.length) s.at = all || s.at >= e.moves.length ? 0 : s.at;
    s.bar = null; s.flag = null; s.cursor = null; uncrash(); put(e.moves, s.at); drawBar(); drawProg();
    if (all) { await wait(120); while (s.at < e.moves.length) await moveOne(e); } else if (s.at < e.moves.length) await moveOne(e);
    active = -1; busy = false;
    if (s.at < e.moves.length) { drawProg(); return save(); }
    finish(e);
  }
  function finish(e) {
    drawProg();
    if (e.end === 'win') return win();
    if (e.end === 'card') { s.flag = e.card; tell('This card needs an arrow after it.'); return drawProg(); }
    if (e.end === 'bump') {
      s.flag = e.card; s.fails++;
      crash(e); play('bump');
      const what = e.hit === 'edge' ? "That's the edge." : 'A rock is in the way.';
      tell(s.fails === 1 ? `Bump! ${what} Fix step ${e.card + 1}.` : strongHint(e));
      drawProg();
      if (s.fails >= 3) demo();
      return;
    }
    // Stopped before the crystal.
    if (s.prog.length < p.slots) return tell(p.wrench != null && !e.got ? `${name} needs the wrench first. Add more steps.` : `${name} stopped here. Add more steps.`);
    s.fails++;
    if (p.kind === 'fix') s.flag = null;
    tell(s.fails > 1 ? strongHint(e) : p.kind === 'repeat' ? 'Not there yet. Use the 3 times card to save space.' : p.kind === 'wall' ? 'Not there yet. Use the wall card to save space.' : 'Not there yet. Try a shorter way.');
    drawProg();
    if (s.fails >= 3) demo();
  }
  function strongHint(e) {
    if (s.fails >= 3) return 'Let me show you how it works.';
    if (p.kind === 'fix' && s.prog.length === p.given.length) {
      for (let i = 0; i < s.prog.length; i++) for (const w of ARROWS) {
        const t = s.prog.slice(); t[i] = w;
        if (run(p, t).end === 'win') { s.flag = i; return `Look at step ${i + 1}. Try going ${WAY_NAME[w]}.`; }
      }
    }
    if (e.end === 'bump') {
      const rest = solve({ ...p, start: e.at, wrench: e.got ? null : p.wrench }, extras);
      if (rest && e.card + rest.length <= p.slots) return `Look at step ${e.card + 1}. Try ${isArrow(rest[0]) ? 'going ' + WAY_NAME[rest[0]] : `the ${CARD_NAME[rest[0]].replace('until a ', '')} card`}.`;
    }
    const first = solve(p, extras);
    return `Try a new way. Start with ${isArrow(first[0]) ? WAY_NAME[first[0]] : `the ${CARD_NAME[first[0]].replace('until a ', '')} card and ${WAY_NAME[first[1]]}`}.`;
  }

  async function demo() { // after a third try: show it step by step, then a new puzzle like it
    busy = true; el.classList.add('demo');
    await wait(1900);
    s.prog = trace ? p.given.slice() : solve(p, extras); s.at = 0; s.flag = null; s.cursor = null; uncrash(); put([], 0); drawProg();
    tell('Watch the steps, one by one.');
    await wait(1100);
    const e = program();
    while (s.at < e.moves.length) { await moveOne(e); await wait(260); }
    active = -1; drawProg();
    if (trace) cells[p.answer].classList.add('yes');
    tell('That is how it works! Now try a new one.', true);
    await wait(2600);
    delete player.puzzles[key]; save();
    go('rover', { level });
  }

  // ---- Trace levels: tap the square ----
  async function guess(c) {
    if (busy || over) return;
    play('tap');
    if (s.tried.includes(c)) return;
    if (c === p.answer) {
      busy = true; s.bar = null; drawBar(); s.at = 0; put([], 0);
      cells[c].classList.add('yes'); cells[c].append(h('span.badge', markYes()));
      const e = program();
      await wait(250);
      while (s.at < e.moves.length) await moveOne(e);
      active = -1; drawProg();
      return win();
    }
    s.tried.push(c); s.fails++; mark(c);
    if (s.fails === 1) return tell('Not that one. Follow the arrows one by one.');
    if (s.fails === 2) {
      busy = true; tell(`Look! ${name} drives the first steps. You finish.`);
      const e = program(), half = Math.ceil(e.moves.length / 2);
      s.at = 0;
      while (s.at < half) await moveOne(e);
      active = -1; busy = false; drawProg(); return save();
    }
    tell('Let me show you how it works.');
    demo();
  }
  const mark = (c) => { cells[c].classList.add('no'); cells[c].append(h('span.badge', markTry())); };

  function win() {
    over = true; busy = true;
    const best = trace ? null : solve(p, extras);
    const shorter = best && best.length < s.prog.length;
    const text = trace ? `Yes! ${name} stops here.` : shorter ? `Yes! It works. Can you find a way with only ${best.length} steps next time?` : `Yes! ${name} got the crystal.`;
    const pay = finishLevel(player, 'rover', level);
    s.bar = { good: true, text }; drawBar(true);
    board.classList.add('won'); play('win');
    let gone = false;
    const next = () => { if (gone || dead) return; gone = true; go('done', { game: 'rover', level, pay }); };
    wait(shorter ? 3400 : 1500).then(next);
    wait(400).then(() => el.addEventListener('pointerdown', next, { once: true }));
  }

  // ---- Screen ----
  const pad = (c) => h(`button.akey.c-${c}`, { 'aria-label': `Add ${CARD_NAME[c]}`, onclick: () => add(c) }, face(c, 53));
  const el = scene('mars', `rover.k-${p.kind}`, topbar(ctx, { title: 'Robot Rover', sub: [`Level ${level}`, h('span.tallonly', `: ${lead}`)], back: () => { ctx.remember(null); go('levels', { game: 'rover' }); } }),
    h('div.play', h('div.boardbox', board), h('div.side', barbox, h('div.lead', speaker(() => (s.bar ? s.bar.text : lead)), lead),
      !trace && h('div.pad', [...ARROWS, ...extras].map(pad)), panel,
      !trace && h('div.gorow', button('Step', { ic: 'step', cls: 'brown', onclick: () => start(false) }), button('Go!', { kind: 'teal', ic: 'play', cls: 'gob', onclick: () => start(true) })))));

  // Put a saved puzzle back exactly as it was.
  drawProg(); drawBar();
  s.tried.forEach(mark);
  { const e = program(); s.at = Math.min(s.at, e.moves.length); put(e.moves, s.at); if (s.flag != null && e.end === 'bump' && s.at === e.moves.length) crash(e); }

  return {
    el, say: s.bar ? s.bar.text : lead,
    assets: [bgArt('mars'), 'tile_a', 'tile_b', 'rock_1', 'rock_2', 'rock_3', 'rover', 'coin', 'full_Hog_happy', p.goal != null && 'gem', wrench && 'it_wrench'].filter(Boolean), next: [bgArt('moon'), 'eng_2'],
    shown: () => {
      if (s.fails >= 3) return demo();
      if (!player.seen['rover:' + p.kind]) { player.seen['rover:' + p.kind] = 1; save(); const text = INTRO[p.kind](name); speech('full_Hog_happy', text, "Let's go!"); autoSay(text); }
      return null;
    },
    left: () => { dead = true; timers.forEach(clearTimeout); if (!over) save(); },
  };
});
