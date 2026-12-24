// Shared pieces used by every screen.
import { say } from './voice.js';
import { play } from './sound.js';
import { friendName } from './store.js';
import { t } from './i18n.js';

// h('div.card', { onclick }, child, 'text')
export function h(tag, props, ...kids) {
  if (props instanceof Node || typeof props !== 'object' || Array.isArray(props)) { kids.unshift(props); props = null; }
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  if (name === 'button') el.type = 'button';
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? el.style.setProperty(a, b) : (el.style[a] = b);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat(3).filter((x) => x != null && x !== false));
  return el;
}

const PATHS = {
  back: 'M20 6L10 16l10 10', home: 'M5 15L16 6l11 9M8 14v12h16V14', close: 'M8 8l16 16M24 8L8 24',
  speaker: 'M5 13v6h5l7 6V7l-7 6ZM22 12q3 4 0 8M25 9q6 7 0 14', undo: 'M12 7L6 13l6 6M6 13h13a7 7 0 0 1 0 14h-6',
  hint: 'M12 22h8M13 27h6M16 5a8 8 0 0 0-5 14c1 1 1 2 1 3h8c0-1 0-2 1-3a8 8 0 0 0-5-14Z', check: 'M6 17l7 7L26 9',
  U: 'M16 27V6M7 14l9-9 9 9', D: 'M16 5v21M7 18l9 9 9-9', L: 'M27 16H6M14 7l-9 9 9 9', R: 'M5 16h21M18 7l9 9-9 9',
  play: 'M11 6l15 10-15 10Z', lock: 'M8 15h16v12H8ZM11 15v-4a5 5 0 0 1 10 0v4',
  turn: 'M25 9v7h-7M25 16a10 10 0 1 0-3 8', flip: 'M16 5v22M12 9L4 23h8ZM20 9l8 14h-8Z',
  del: 'M11 7h16v18H11L4 16ZM15 12l8 8M23 12l-8 8',
};
const NS = 'http://www.w3.org/2000/svg';
export function svg(markup, w, box = '0 0 32 32', cls = '') {
  const t = document.createElementNS(NS, 'svg');
  t.setAttribute('viewBox', box); t.setAttribute('aria-hidden', 'true');
  if (cls) t.setAttribute('class', cls);
  t.style.width = w / 10 + 'rem';
  const [, , bw, bh] = box.split(' ').map(Number);
  t.style.height = (w * bh) / bw / 10 + 'rem';
  t.innerHTML = markup; // only ever our own drawings
  return t;
}
export const icon = (name, size = 28, width = 4) => svg(
  `<path d="${PATHS[name]}" fill="${name === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`, size, undefined, 'ic');

export const markTry = () => svg('<circle cx="30" cy="32" r="27" fill="#D98A0B"/><circle cx="30" cy="29" r="27" fill="#FF9A3C"/><path d="M42 20v10H32M41 30a12 12 0 1 0-3 8" fill="none" stroke="#1B2559" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>', 60, '0 0 60 60', 'mark');
export const markYes = () => svg('<circle cx="30" cy="32" r="27" fill="#1F9A8B"/><circle cx="30" cy="29" r="27" fill="#2FC4B2"/><path d="M18 30l9 9 16-18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>', 60, '0 0 60 60', 'mark');

export const art = (name) => `./art/${name}.webp`;
export const img = (name, cls = '', alt = '') => h('img' + (cls ? '.' + cls : ''), { src: art(name), alt, draggable: 'false' });

export function button(label, { kind = 'white', ic, pic, onclick, cls = '', id } = {}) {
  return h(`button.btn.${kind}${cls ? '.' + cls : ''}`, { onclick: () => { play('tap'); onclick?.(); }, id },
    ic && icon(ic, ic === 'play' ? 30 : 28), pic && img(pic, 'btnpic'), label);
}
export const speaker = (text) => h('button.round.speaker', { 'aria-label': t('Say it again'), onclick: () => say(typeof text === 'function' ? text() : text) }, icon('speaker', 33));

// The player's round face (helmet layer, cropped) and whole body (suit + helmet).
export const face = (p, cls = '') => h(`span.face${cls ? '.' + cls : ''}`, h('img', { src: art('av_helmet_' + p.helmet), alt: '', draggable: 'false' }));
export const body = (p) => h('span.body', h('img', { src: art('av_suit_' + p.suit), alt: '' }), h('img', { src: art('av_helmet_' + p.helmet), alt: '' }));

// The player's real rocket: same-size layers, back to front.
export function rocket(p, cls = '', fire = true) {
  const k = p.rocket, f = fire ? '_fire' : '';
  const layers = [`rp_engine_${k.engine}${f}`, `rp_wings_${k.wings}`, `rp_body_${k.body}`, `rp_cock_${k.cock}`];
  if (k.boost > 1) layers.push(`rp_boost_${k.boost}${f}`);
  return h(`span.rocket${cls ? '.' + cls : ''}`, layers.map((n) => h('img', { src: art(n), alt: '', draggable: 'false' })));
}

export function feedback(good, text) {
  return h(`div.bar.${good ? 'good' : 'try'}`, { role: 'status' }, img('full_Hog_happy', 'hog'), h('span.bartext', text), good ? markYes() : markTry());
}

// ---- Exit: hold for one second while a ring fills ----
export function exitButton(onexit) {
  const ring = svg('<circle cx="40" cy="40" r="36" fill="none" stroke="#FF6B57" stroke-width="7" stroke-linecap="round" pathLength="100" stroke-dasharray="100" transform="rotate(-90 40 40)"/>', 80, '0 0 80 80', 'ring');
  const tip = h('span.tip', t('Hold to exit'));
  let timer = 0, tipTimer = 0;
  const el = h('button.round.exit', { 'aria-label': t('Exit, hold for one second') }, icon('close', 35), ring, tip);
  const start = (e) => {
    if (e.type === 'keydown' && (e.repeat || !['Enter', ' '].includes(e.key))) return;
    if (e.pointerId != null) el.setPointerCapture?.(e.pointerId);
    clearTimeout(timer);
    el.classList.add('holding');
    timer = setTimeout(() => { timer = 0; el.classList.remove('holding'); onexit(); }, 1000);
  };
  const stop = () => {
    if (!timer) return;
    clearTimeout(timer); timer = 0;
    el.classList.remove('holding'); el.classList.add('tipped');
    clearTimeout(tipTimer); tipTimer = setTimeout(() => el.classList.remove('tipped'), 1600);
  };
  el.addEventListener('pointerdown', start);
  el.addEventListener('keydown', start);
  for (const e of ['pointerup', 'pointercancel', 'keyup', 'blur']) el.addEventListener(e, stop);
  return el;
}

export function topbar(ctx, { title, sub, back, friend, home = true, coins = true, exit = true, cls = '' }) {
  const pill = ctx.player && coins ? h('div.pill', { 'aria-label': t('Coins') }, img('coin'), h('b', String(ctx.player.coins))) : null;
  return h('header.top' + (cls ? '.' + cls : ''),
    h('div.tl', h('button.round', { 'aria-label': t('Return'), onclick: () => { play('tap'); back(); } }, icon('back', 35)),
      home && h('button.round', { 'aria-label': t('Home, star map'), onclick: () => { play('tap'); ctx.home(); } }, icon('home', 35))),
    h('div.title', title && h('h1.fit', title), sub && h('div.sub', sub)),
    h('div.tr', friend, pill, exit && exitButton(ctx.exit)));
}

export const scene = (bg, cls, ...kids) => h(`section.screen${cls ? '.' + cls : ''}`,
  bg && h('picture.bg', h('img.bgw', { src: art(`bg_${bg}_w`), alt: '' }), h('img.bgt', { src: art(`bg_${bg}_t`), alt: '' })),
  bg && h('div.tint'), h('div.stage', ...kids));

// ---- Cards that sit on top of a screen ----
export function dialog(content, { cls = '', onclose, tapOut = true } = {}) {
  const over = document.getElementById('over');
  const last = document.activeElement;
  const box = h(`div.card.dialog${cls ? '.' + cls : ''}`, { role: 'dialog', 'aria-modal': 'true', tabindex: '-1' }, content);
  const wrap = h('div.veil', { onclick: (e) => { if (tapOut && e.target === wrap) close(); } }, box);
  let open = true;
  function close() { if (!open) return; open = false; wrap.remove(); last?.focus?.({ preventScroll: true }); onclose?.(); }
  wrap.addEventListener('keydown', (e) => { if (e.key === 'Escape' && tapOut) close(); });
  over.append(wrap);
  box.focus({ preventScroll: true });
  return { close, box };
}
export const closeDialogs = () => document.getElementById('over').replaceChildren();

export function speech(pic, text, ok = t('OK'), onclose) {
  const d = dialog([h('div.speech', img(pic, 'who'), h('p', text)), h('div.row', speaker(text), button(ok, { kind: 'gold', onclick: () => d.close() }))], { onclose });
  return d;
}
export function ask(title, text, yes, no, { danger = false } = {}) {
  return new Promise((done) => {
    let answer = false;
    const d = dialog([h('h2', title), text && h('p', text), h('div.row', h('button.plain', { onclick: () => d.close() }, no),
      h(`button.plain.${danger ? 'danger' : 'dark'}`, { onclick: () => { answer = true; d.close(); } }, yes))], { cls: 'confirm', onclose: () => done(answer) });
  });
}
export const soon = (what, friend) => speech(friend ? `head_${friend}_happy` : 'full_Hog_happy', friend ? t("Hi, I'm {friend}! {what} opens soon.", { friend: friendName(friend), what }) : t('{what} opens soon.', { what }));

// Shrinks one-line text (class "fit") until it fits its box, so long names are never cut off.
export function fitText(root) {
  for (const el of root.querySelectorAll('.fit')) {
    el.style.fontSize = '';
    let size = parseFloat(getComputedStyle(el).fontSize);
    const min = size * 0.45;
    while (el.scrollWidth > el.clientWidth + 1 && size > min) { size *= 0.95; el.style.fontSize = size + 'px'; }
  }
}
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);
