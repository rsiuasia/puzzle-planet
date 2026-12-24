// Jigsaw: a calm extra that opens from the levels of Rocket Repair. 12 pieces on a phone, 24 on an iPad.
import { h, scene, topbar, img, icon, button, dialog, art, calm } from '../ui.js';
import { register, go, bgArt, wide } from '../router.js';
import { ctx } from '../ctx.js';
import { isPhone } from '../levels.js';
import { rng, newSeed } from '../rng.js';
import { autoSay } from '../voice.js';
import { play } from '../sound.js';
import { today } from '../world/bank.data.js';
import { SCENES } from './jigsaw.list.js';
import { t, join } from '../i18n.js';

const W = 1180, H = 820, PER_DAY = 2, PAY = 5;
const paidToday = (p) => (p.jigsaw?.day === today() ? p.jigsaw.n : 0);

register('jigsaws', () => {
  const p = ctx.player, left = PER_DAY - paidToday(p);
  const text = left > 0 ? t('The first 2 pictures each day give 5 coins.') : t('You got the coins for today. Play more just for fun!');
  const el = scene('dock', 'jigsaws', topbar(ctx, { title: t('Jigsaw'), sub: text, back: () => go('levels', { game: 'repair' }) }),
    h('div.jgrid', SCENES.map(([id, name], i) => { const s = p.puzzles[`jigsaw:${i}`]; return h('button.jpick', { 'aria-label': t(name) + (s ? ', ' + t('not finished') : ''), onclick: () => { play('tap'); go('jigsaw', { level: i }); } }, img(`bg_${id}_w`), s && h('b.jmark', `${s.done?.length || 0} / ${s.cols * s.rows || 0}`), p.seen['jigsaw:' + id] && !s && h('b.jmark.did', icon('check', 24, 5))); })));
  return { el, say: join(t('Pick a picture.'), text), assets: [bgArt('dock'), 'coin', ...SCENES.map(([id]) => `bg_${id}_w`)] };
});

function good(s) {
  const n = s?.cols * s?.rows, ok = (a) => Array.isArray(a) && a.every((k) => Number.isInteger(k) && k >= 0 && k < n) && new Set(a).size === a.length;
  return !!s && Number.isInteger(s.seed) && ((s.cols === 4 && s.rows === 3) || (s.cols === 6 && s.rows === 4)) && ok(s.order) && ok(s.done) && s.order.length + s.done.length === n && !s.order.some((k) => s.done.includes(k));
}

register('jigsaw', ({ level: which }) => {
  const [id, name] = SCENES[which] || SCENES[0], p = ctx.player, key = `jigsaw:${which}`;
  let s = p.puzzles[key];
  if (!good(s)) {
    const [cols, rows] = isPhone() ? [4, 3] : [6, 4], seed = newSeed();
    s = p.puzzles[key] = { seed, cols, rows, order: rng(seed).shuffle(Array.from({ length: cols * rows }, (_, i) => i)), done: [] };
  }
  const { cols, rows } = s, save = () => ctx.save();
  save(); ctx.remember('jigsaw', which);
  // Which way the knobs go: knob[a][b] for every side between two pieces.
  const R = rng(s.seed + 1), right = Array.from({ length: cols * rows }, () => (R.int(2) ? 1 : -1)), down = Array.from({ length: cols * rows }, () => (R.int(2) ? 1 : -1));
  let dead = false, over = false, page = 0, drag = null, box = { x: 0, y: 0, w: 0, h: 0 }, slots = [], small = 0.6;
  const timers = [], later = (ms, f) => timers.push(setTimeout(() => { if (!dead) f(); }, ms));
  const picture = new Image(); picture.src = art(`bg_${id}_w`);

  const board = h('div.jboard'), bed = h('canvas.jbed'), tray = h('div.card.jtray'), layer = h('div.jlayer'), count = h('div.jcount');
  const moreB = button(t('More pieces'), { kind: 'gold', onclick: () => { page++; drawTray(); } }), lookB = button(t('Look'), { ic: 'hint', onclick: () => { board.classList.add('look'); later(2000, () => board.classList.remove('look')); } });
  board.append(h('img.jfull', { src: art(`bg_${id}_w`), alt: '' }), bed);
  const pieces = Array.from({ length: cols * rows }, (_, k) => { const c = h('canvas.jpiece', { 'aria-label': t('Piece {n}', { n: k + 1 }) }); c.addEventListener('pointerdown', (e) => grab(e, k)); return c; });
  layer.append(...pieces);

  // The edge of piece k, on a canvas where its cell starts at (0, 0) and is w x h.
  function road(c, k, w, hh) {
    const x = k % cols, y = Math.floor(k / cols), a = Math.min(w, hh);
    const side = (x0, y0, x1, y1, way) => { // way: 0 straight, 1 knob to the left of the walk, -1 to the right
      if (!way) return c.lineTo(x1, y1);
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = uy * way, ny = -ux * way, at = (f, n) => [x0 + dx * f + nx * n * a, y0 + dy * f + ny * n * a], e = (0.1 * a) / l, m = 0.5;
      c.lineTo(...at(m - e * 0.9, 0));
      c.bezierCurveTo(...at(m - e * 0.4, 0.06), ...at(m - e * 1.9, 0.08), ...at(m - e * 1.5, 0.16));
      c.bezierCurveTo(...at(m - e * 1.1, 0.25), ...at(m + e * 1.1, 0.25), ...at(m + e * 1.5, 0.16));
      c.bezierCurveTo(...at(m + e * 1.9, 0.08), ...at(m + e * 0.4, 0.06), ...at(m + e * 0.9, 0));
      return c.lineTo(x1, y1);
    };
    c.beginPath(); c.moveTo(0, 0);
    side(0, 0, w, 0, y ? -down[k - cols] : 0);
    side(w, 0, w, hh, x < cols - 1 ? right[k] : 0);
    side(w, hh, 0, hh, y < rows - 1 ? down[k] : 0);
    side(0, hh, 0, 0, x ? -right[k - 1] : 0);
    c.closePath();
  }
  function paint() {
    const dpr = Math.min(3, devicePixelRatio || 1), w = box.w / cols, hh = box.h / rows, pad = Math.min(w, hh) * 0.26;
    pieces.forEach((c, k) => {
      c.width = (w + pad * 2) * dpr; c.height = (hh + pad * 2) * dpr; c.style.width = w + pad * 2 + 'px'; c.style.height = hh + pad * 2 + 'px';
      const g = c.getContext('2d'), x = k % cols, y = Math.floor(k / cols);
      g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
      g.save(); road(g, k, w, hh); g.clip(); g.drawImage(picture, -x * w, -y * hh, box.w, box.h);
      road(g, k, w, hh); g.lineWidth = 5; g.strokeStyle = 'rgba(8,14,50,.28)'; g.translate(-0.8, -1.2); g.stroke(); g.translate(1.8, 2.6); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(); g.restore();
      road(g, k, w, hh); g.lineWidth = 1; g.strokeStyle = 'rgba(8,14,50,.55)'; g.stroke();
    });
    bed.width = box.w * dpr; bed.height = box.h * dpr;
    const b = bed.getContext('2d');
    for (let k = 0; k < cols * rows; k++) { b.setTransform(dpr, 0, 0, dpr, (k % cols) * w * dpr, Math.floor(k / cols) * hh * dpr); road(b, k, w, hh); b.lineWidth = 1.5; b.strokeStyle = 'rgba(27,37,89,.28)'; b.stroke(); }
  }
  function measure() {
    const all = layer.getBoundingClientRect(), b = board.getBoundingClientRect(), r = tray.getBoundingClientRect();
    if (!b.width || !picture.complete) return;
    box = { x: b.left - all.left, y: b.top - all.top, w: b.width, h: b.height };
    const [c, n] = wide() ? [2, 4] : [4, 2], pad = 8, cw = (r.width - pad * 2) / c, ch = (r.height - pad * 2) / n, w = box.w / cols, hh = box.h / rows, out = 1.5;
    small = Math.min(1, cw / (w * out), ch / (hh * out));
    slots = Array.from({ length: c * n }, (_, i) => ({ x: r.left - all.left + pad + ((i % c) + 0.5) * cw, y: r.top - all.top + pad + (Math.floor(i / c) + 0.5) * ch }));
    paint(); drawTray(false);
  }
  function put(k, x, y, scale, move = true) { // x, y: the middle of the piece
    const c = pieces[k], w = parseFloat(c.style.width), hh = parseFloat(c.style.height);
    c.style.transition = move && !calm() ? 'transform .2s ease-out' : 'none';
    c.style.transform = `translate(${x - w / 2}px, ${y - hh / 2}px) scale(${scale})`;
  }
  const home = (k) => [box.x + ((k % cols) + 0.5) * (box.w / cols), box.y + (Math.floor(k / cols) + 0.5) * (box.h / rows)];
  function drawTray(move = true) {
    const pages = Math.max(1, Math.ceil(s.order.length / slots.length)); page %= pages;
    s.done.forEach((k) => { pieces[k].className = 'jpiece in'; put(k, ...home(k), 1, move); });
    s.order.forEach((k, i) => { const at = i - page * slots.length, on = at >= 0 && at < slots.length; pieces[k].className = 'jpiece' + (on ? '' : ' away'); if (on && drag?.k !== k) put(k, slots[at].x, slots[at].y, small, move); });
    moreB.classList.toggle('dim', pages < 2);
    count.textContent = t('{n} of {all} pieces', { n: s.done.length, all: cols * rows });
  }
  function grab(e, k) {
    if (over || drag || s.done.includes(k)) return;
    e.preventDefault();
    const all = layer.getBoundingClientRect();
    drag = { k, id: e.pointerId, all, lift: e.pointerType === 'touch' ? (box.h / rows) * 0.3 : 0 };
    layer.append(pieces[k]); pieces[k].classList.add('held'); play('step'); move(e);
  }
  function move(e) { if (drag && e.pointerId === drag.id) { drag.x = e.clientX - drag.all.left; drag.y = e.clientY - drag.all.top - drag.lift; put(drag.k, drag.x, drag.y, 1, false); } }
  function drop(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const { k, x, y } = drag, [hx, hy] = home(k), near = e.type === 'pointerup' && Math.abs(x - hx) < (box.w / cols) * 0.42 && Math.abs(y - hy) < (box.h / rows) * 0.42, inside = x > box.x && x < box.x + box.w && y > box.y && y < box.y + box.h;
    drag = null; pieces[k].classList.remove('held');
    if (near) { s.order = s.order.filter((i) => i !== k); s.done.push(k); layer.prepend(pieces[k]); play('pick'); } else play(inside ? 'stop' : 'tap');
    drawTray();
    if (s.order.length) save(); else win();
  }
  function win() {
    over = true;
    const n = paidToday(p), pay = n < PER_DAY ? PAY : 0;
    if (pay) { p.jigsaw = { day: today(), n: n + 1 }; p.coins += pay; }
    p.seen['jigsaw:' + id] = 1; delete p.puzzles[key]; ctx.remember(null); save();
    board.classList.add('full'); play('win');
    const text = t('You finished the picture!');
    later(1500, () => {
      el.querySelector('.pill b').textContent = p.coins;
      const to = (where) => () => { d.close(); go(where, { game: 'repair' }); };
      const d = dialog([h('div.jwin', img(`bg_${id}_w`)), h('h2', text), pay ? h('div.plus5', img('coin'), `+${pay}`) : h('p', t('You got the coins for today. Play more just for fun!')), h('div.row', button(t('Rocket Repair'), { onclick: to('levels') }), button(t('Another picture'), { kind: 'gold', onclick: to('jigsaws') }))], { cls: 'bought', tapOut: false });
      if (pay) play('coin');
      autoSay(join(text, pay ? t('{n} coins.', { n: pay }) : ''));
    });
  }
  const el = scene('dock', 'jigsaw', topbar(ctx, { title: t('Jigsaw'), sub: count, back: () => { ctx.remember(null); go('jigsaws'); } }), h('div.jplay', h('div.jbox', board), h('div.jside', tray, h('div.sbtns', lookB, moreB))));
  el.append(layer);
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  const watch = new ResizeObserver(measure);
  return {
    el, say: t(name), assets: [bgArt('dock'), 'coin', `bg_${id}_w`], resize: measure,
    shown: () => { picture.decode().catch(() => {}).then(() => { if (dead) return; measure(); watch.observe(board); watch.observe(tray); if (!s.order.length) win(); }); },
    left: () => { dead = true; watch.disconnect(); timers.forEach(clearTimeout); },
  };
});
