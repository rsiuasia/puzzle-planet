// Rocket Repair: drag, turn and flip the 7 pieces until the picture is full.
import { h, scene, topbar, icon, button, speaker, feedback, speech, calm } from '../ui.js';
import { register, go, bgArt, wide } from '../router.js';
import { ctx } from '../ctx.js';
import { roundOf, dots, solved } from './rounds.js';
import { seenBefore, remember } from './fresh.js';
import { newSeed } from '../rng.js';
import { autoSay } from '../voice.js';
import { play } from '../sound.js';
import { PIECES, PICTURES, TURNS, lines, pictureFor } from './tangram.js';
import { makeRepair, repairSpec, polyOf, snap, flip, nextStep, sameTurn } from './repair.gen.js';
import { askButton, friendHelps, friendBar } from '../world/friends.js';
import { t, join } from '../i18n.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...kids) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v); e.append(...kids); return e; };
const NAMES = { big: 'big triangle', mid: 'middle triangle', small: 'small triangle', square: 'square', slant: 'slanted piece' };
const WIDEST = { big: 5.66, mid: 4, small: 2.83, square: 2.83, slant: 4.48 }; // in units, any way it is turned

// A saved puzzle is used only if every part makes sense.
function good(p) {
  const int = (v, max) => Number.isInteger(v) && v >= 0 && v < max, fin = Number.isFinite;
  return !!p && int(p.seed, 4294967297) && int(p.picture, PICTURES.length) && Array.isArray(p.pieces) && p.pieces.length === 7 && p.pieces.every((x) => x && int(x.r, 8) && typeof x.f === 'boolean' && fin(x.x) && fin(x.y) && typeof x.on === 'boolean') && Array.isArray(p.last) && p.last.every((i) => int(i, 7));
}
// Moves every side of a piece inward by d, so its round edge stays inside its place.
function inset(p, d) {
  const n = p.length, turn = Math.sign(p.reduce((a, [x, y], i) => { const [u, v] = p[(i + 1) % n]; return a + x * v - u * y; }, 0));
  const side = p.map((a, i) => { const b = p[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * turn, ny = ((b[0] - a[0]) / l) * turn; return { x: a[0] + nx * d, y: a[1] + ny * d, dx: b[0] - a[0], dy: b[1] - a[1], nx, ny }; });
  return side.map((b, i) => { const a = side.at(i - 1), k = ((b.x - a.x) * b.dy - (b.y - a.y) * b.dx) / (a.dx * b.dy - a.dy * b.dx); return [a.x + a.dx * k, a.y + a.dy * k, b.nx, b.ny]; });
}
const pts = (p) => p.map(([x, y]) => `${x.toFixed(3)},${y.toFixed(3)}`).join(' ');

register('repair', ({ level, help }) => {
  const player = ctx.player, key = `repair:${level}`;
  let g = player.puzzles[key];
  const turn = roundOf(g);
  if (!good(g)) {
    // Every level has its own 3 pictures. Later he gets ones he has not had, and when he had them all, the oldest one.
    const seed = newSeed(), own = pictureFor(level, turn), when = PICTURES.map((x) => seenBefore(player, 'repair', x.name)), old = Math.min(...when), rest = when.flatMap((w, i) => (w === old ? [i] : []));
    const picture = when[own] < 0 && !player.levels.repair?.[level] ? own : rest[Math.floor(Math.random() * rest.length)];
    g = player.puzzles[key] = { turn, seed, picture, pieces: makeRepair(level, seed, picture).start, last: [] };
    remember(player, 'repair', PICTURES[picture].name);
  }
  const q = makeRepair(level, g.seed, g.picture), pieces = g.pieces, spec = repairSpec(level), save = () => ctx.save();
  save(); ctx.remember('repair', level);
  const task = t('Drag the pieces to fix {thing}', { thing: t(q.name) });
  let dead = false, over = false, picked = q.open.find((i) => !pieces[i].on) ?? q.open[0], drag = null, misses = 0, ghost = null;
  const timers = [], later = (ms, f) => timers.push(setTimeout(() => { if (!dead) f(); }, ms));

  const line = h('div.qline'), board = h('div.rboard'), tray = h('div.card.rtray');
  const askEl = () => h('div.ask', speaker(task), h('span', task));
  const quiet = () => line.replaceChildren(askEl());
  const tell = (ok, text) => { const b = feedback(ok, text); b.querySelector('.mark').remove(); line.replaceChildren(b); autoSay(text); };
  const turnB = button(t('Turn'), { kind: 'gold', ic: 'turn', onclick: () => change('turn') }), flipB = button(t('Flip'), { ic: 'flip', onclick: () => change('flip') });
  const hintB = h('button.round.hintr', { 'aria-label': t('Hint'), onclick: () => { play('tap'); hint(); } }, icon('hint', 33));
  const layer = s('svg', { class: 'rlayer' }), under = s('g'), ghostG = s('g'), top = s('g');
  layer.append(under, ghostG, top);

  // ---- The pieces ----
  const nodes = PIECES.map((p, i) => {
    const turnG = s('g', { class: 'rturn' }), e = s('g', { class: 'rpiece' + (q.open.includes(i) ? '' : ' fixed'), 'data-id': i, 'aria-label': t(NAMES[p.shape]) }, turnG);
    if (q.open.includes(i)) { e.addEventListener('pointerdown', (ev) => grab(ev, i)); e.setAttribute('role', 'button'); }
    top.append(e);
    return { e, turnG };
  });
  function paint(i) {
    const { color, dark } = PIECES[i], p = polyOf(i, { ...pieces[i], x: 0, y: 0 }), a = inset(p, 0.13), b = inset(p, 0.24), n = p.length, light = [];
    a.forEach((_, k) => { const [, , nx, ny] = a[k]; if (nx * 0.5 + ny * 0.86 > 0.25) light.push(`M${b[k][0].toFixed(3)} ${b[k][1].toFixed(3)}L${b[(k + 1) % n][0].toFixed(3)} ${b[(k + 1) % n][1].toFixed(3)}`); });
    nodes[i].turnG.replaceChildren(
      s('polygon', { points: pts(p), class: 'rhit' }), s('polygon', { points: pts(p), class: 'rglow' }),
      s('polygon', { points: pts(a), fill: dark, stroke: dark, 'stroke-width': 0.2, 'stroke-linejoin': 'round', transform: 'translate(0 .09)' }),
      s('polygon', { points: pts(a), fill: color, stroke: color, 'stroke-width': 0.2, 'stroke-linejoin': 'round' }),
      s('path', { d: light.join(''), stroke: '#fff', 'stroke-opacity': 0.6, 'stroke-width': 0.08, 'stroke-linecap': 'round', fill: 'none' }));
  }

  // ---- Where everything is on the screen ----
  let u = 30, ox = 0, oy = 0, slots = {}, trayBox = null;
  function measure() {
    const all = layer.getBoundingClientRect(), b = board.getBoundingClientRect(), r = tray.getBoundingClientRect(), [x0, y0, x1, y1] = q.box, rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    if (!b.width) return;
    layer.setAttribute('viewBox', `0 0 ${all.width} ${all.height}`);
    u = Math.min((b.width - 6) / (x1 - x0), (b.height - 8) / (y1 - y0), 5.8 * rem);
    ox = b.left - all.left + b.width / 2 - ((x0 + x1) / 2) * u; oy = b.top - all.top + b.height / 2 - ((y0 + y1) / 2) * u;
    trayBox = { x: r.left - all.left, y: r.top - all.top, w: r.width, h: r.height };
    const n = q.open.length, cols = wide() ? (n > 3 ? 2 : 1) : n > 4 ? 4 : n, rows = Math.ceil(n / cols), pad = rem, cw = (r.width - pad * 2) / cols, ch = (r.height - pad * 2) / rows;
    slots = {};
    // big pieces first, so they never share a small corner
    q.open.forEach((id, k) => {
      const row = Math.floor(k / cols), inRow = Math.min(cols, n - row * cols), base = Math.min(cw / 5.8, ch / 4.6), max = Math.min(cw * 0.98, ch * 0.98) / WIDEST[PIECES[id].shape];
      slots[id] = { x: trayBox.x + pad + (k % cols + 0.5 + (cols - inRow) / 2) * cw, y: trayBox.y + pad + (row + 0.5) * ch, k: Math.min(u, max, base * 1.4), w: cw, h: ch };
    });
    drawPicture();
    pieces.forEach((_, i) => place(i, false));
    drawGhost();
  }
  function drawPicture() {
    const polys = q.answer.map((a) => polyOf(a.id, a)), at = `translate(${ox} ${oy}) scale(${u})`, d = lines(polys, spec.inner).map(({ u: a, v: b }) => { const p = (k) => `${(a[0] + (b[0] - a[0]) * k).toFixed(3)} ${(a[1] + (b[1] - a[1]) * k).toFixed(3)}`; return `M${p(0.2)}L${p(0.8)}`; }).join('');
    under.setAttribute('transform', at);
    under.replaceChildren(...polys.map((p) => s('polygon', { points: pts(p), fill: '#22357F', stroke: '#22357F', 'stroke-width': 0.04 })), s('path', { d, stroke: '#C3D2FF', 'stroke-width': 0.13, 'stroke-linecap': 'round', fill: 'none' }));
  }
  function place(i, move = true) {
    const p = pieces[i], { e } = nodes[i];
    let x, y, k;
    if (drag?.i === i && drag.moved) { x = drag.x; y = drag.y; k = u; } else if (p.on) { x = ox + p.x * u; y = oy + p.y * u; k = u; } else ({ x, y, k } = slots[i]);
    e.style.transition = move && !calm() && drag?.i !== i ? 'transform .18s ease-out' : 'none';
    e.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
    e.classList.toggle('picked', i === picked && !over); e.classList.toggle('intray', !p.on);
    const hit = e.querySelector('.rhit'); // in the tray the whole slot can be tapped
    if (hit) hit.setAttribute('stroke-width', p.on ? 0.1 : Math.max(0.1, (Math.min(slots[i].w, slots[i].h, 90) / k - WIDEST[PIECES[i].shape] * 0.6)).toFixed(2));
  }
  const drawAll = () => { pieces.forEach((_, i) => place(i)); };
  function pick(i) { if (picked !== i) { picked = i; drawAll(); } }

  // ---- Drag ----
  function grab(ev, i) {
    if (over || drag) return;
    ev.preventDefault();
    const box = layer.getBoundingClientRect(), p = pieces[i], home = p.on ? { x: ox + p.x * u, y: oy + p.y * u } : slots[i], was = picked === i;
    pick(i); top.append(nodes[i].e);
    drag = { i, id: ev.pointerId, moved: false, was, sx: ev.clientX, sy: ev.clientY, dx: p.on ? home.x - (ev.clientX - box.left) : 0, dy: p.on ? home.y - (ev.clientY - box.top) : 0, box, lift: ev.pointerType === 'touch' ? u * 0.9 : 0, from: { ...p } };
  }
  function move(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const far = Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy);
    if (!drag.moved) { if (far < 7) return; drag.moved = true; pieces[drag.i].on = false; play('step'); nodes[drag.i].e.classList.add('held'); }
    drag.x = ev.clientX - drag.box.left + drag.dx; drag.y = ev.clientY - drag.box.top + drag.dy - Math.min(drag.lift, far * 0.6); // stay above the finger
    place(drag.i);
  }
  function drop(ev) {
    if (!drag || ev.pointerId !== drag.id) return;
    const d = drag, p = pieces[d.i];
    drag = null; nodes[d.i].e.classList.remove('held');
    if (ev.type === 'pointercancel') { Object.assign(p, d.from); return place(d.i); }
    if (!d.moved) { if (d.was) change('turn'); else play('tap'); return null; } // a second tap turns it
    const at = { ...p, x: (d.x - ox) / u, y: (d.y - oy) / u }, to = snap(q, d.i, at, pieces);
    if (to) return settle(d.i, to);
    place(d.i); save();
    const [x0, y0, x1, y1] = q.box, near = at.x > x0 - 1 && at.x < x1 + 1 && at.y > y0 - 1 && at.y < y1 + 1;
    if (near) { play('tryagain'); if (++misses % 3 === 0) tell(false, t('It does not fit there. Try Turn or Flip.')); }
    return null;
  }
  function settle(i, to) {
    Object.assign(pieces[i], { x: to.x, y: to.y, on: true });
    g.last = [...g.last.filter((k) => k !== i), i]; misses = 0; ghost = null; drawGhost();
    if (line.querySelector('.bar')) quiet();
    place(i);
    if (pieces.every((p) => p.on)) return win();
    play('pick');
    const next = q.open.find((k) => !pieces[k].on);
    if (next != null) pick(next);
    save();
    return null;
  }
  function change(how) {
    if (over || drag) return;
    const i = picked, p = pieces[i], shape = PIECES[i].shape, old = { ...p };
    Object.assign(p, how === 'turn' ? { r: (p.r + 1) % 8 } : flip(shape, p));
    if (p.on) { // it lies in the picture: keep it there only if it still fits
      p.on = false;
      const to = snap(q, i, { ...p, x: old.x, y: old.y }, pieces, 0.8);
      if (to) Object.assign(p, { x: to.x, y: to.y, on: true });
    }
    play('step'); paint(i); place(i); save(); drawGhost();
    if (!calm() && !sameTurn(shape, p, old)) nodes[i].turnG.animate([{ transform: how === 'turn' ? 'rotate(-45deg)' : 'scaleX(-1)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
    if (pieces.every((x) => x.on)) win();
  }

  // ---- Hint: the place of one piece, or the piece that is in the way ----
  function hint() {
    if (over || drag) return;
    const step = nextStep(q, pieces, g.last, picked);
    if (!step) return;
    if (step.move != null) { pick(step.move); nodes[step.move].e.classList.add('look'); later(2400, () => nodes[step.move].e.classList.remove('look')); tell(false, t('This piece needs another place. Take it out first.')); return; }
    pick(step.id); ghost = step; drawGhost();
    const { shape } = PIECES[step.id], p = pieces[step.id], turned = Array.from({ length: TURNS[shape] }, (_, r) => r).some((r) => sameTurn(shape, { r, f: p.f }, step.at));
    tell(false, sameTurn(shape, p, step.at) ? t('This piece goes here.') : turned ? t('This piece goes here. Turn it until it looks the same.') : t('This piece goes here. Flip it first, then turn it.'));
  }
  // A friend puts one piece in its place. The last piece is always for him.
  function friendHint() {
    if (over || drag) return;
    let step = nextStep(q, pieces, g.last, picked);
    for (let i = 0; step?.move != null && i < 7; i++) { pieces[step.move].on = false; step = nextStep(q, pieces, g.last, step.move); }
    if (!step || step.move != null) return;
    const text = pieces.filter((x) => !x.on).length > 1 ? t('I put one piece in for you.') : t('This piece goes here. Turn it until it looks the same.');
    if (pieces.filter((x) => !x.on).length > 1) {
      Object.assign(pieces[step.id], { r: step.at.r, f: step.at.f }); paint(step.id); settle(step.id, step.at); drawAll();
    } else { pick(step.id); ghost = step; drawAll(); drawGhost(); }
    line.replaceChildren(friendBar(help, text)); autoSay(text);
  }
  function drawGhost() {
    ghostG.replaceChildren();
    if (!ghost || pieces[ghost.id].on) return;
    ghostG.setAttribute('transform', `translate(${ox} ${oy}) scale(${u})`);
    ghostG.append(s('polygon', { points: pts(inset(polyOf(ghost.id, ghost.at), 0.1)), fill: PIECES[ghost.id].color, 'fill-opacity': 0.42, stroke: '#FFC93C', 'stroke-width': 0.2, 'stroke-linejoin': 'round', class: 'rghost' }));
  }

  function win() {
    over = true; picked = -1;
    const next = solved(player, 'repair', level, turn);
    dotBox.replaceWith(dots(turn, true));
    drawAll(); layer.classList.add('fixedup'); play('win');
    tell(true, join(t('Yes!'), t('You fixed {thing}!', { thing: t(q.name) })));
    let gone = false;
    const on = () => { if (gone || dead) return; gone = true; next(); };
    later(2400, on); later(700, () => el.addEventListener('pointerdown', on, { once: true }));
  }

  const dotBox = dots(turn);
  const el = scene('dock', 'repair', topbar(ctx, { title: t('Rocket Repair'), sub: [t('Level {n}', { n: level }), dotBox], friend: askButton('repair', level, () => over || !!drag), back: () => { ctx.remember(null); go('levels', { game: 'repair' }); } }),
    h('div.rplay', board, h('div.rside', h('div.bask', line, hintB), tray, h('div.sbtns', turnB, flipB))));
  el.append(layer);
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  quiet(); PIECES.forEach((_, i) => paint(i));
  const watch = new ResizeObserver(measure);
  return {
    el, say: help ? '' : task, assets: [bgArt('dock'), 'coin', 'full_Hog_happy'], next: [bgArt('moon')], resize: measure,
    shown: () => {
      measure(); watch.observe(board); watch.observe(tray);
      const news = !player.seen['repair:start'] ? 'start' : spec.turned && !player.seen['repair:turn'] ? 'turn' : '';
      if (help) friendHelps(help, () => { if (!dead) friendHint(); });
      if (!news || help) return;
      player.seen['repair:' + news] = 1; save();
      const text = news === 'start' ? t('Drag each piece into the picture. When it is close to its place, it snaps in.') : t('Now the pieces are turned. Pick a piece and tap Turn. You can also tap the piece again.');
      speech('head_Hazel_happy', text, t("Let's go!")); autoSay(text);
    },
    left: () => { dead = true; watch.disconnect(); timers.forEach(clearTimeout); if (!over) save(); },
  };
});
