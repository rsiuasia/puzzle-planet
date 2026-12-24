// The star map, the level page and "You did it".
import { h, scene, topbar, img, svg, icon, rocket, button, soon, speech, calm, art } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { GAMES, gameOf } from '../levels.js';
import { doneCount, isDone, openLevels, canPlay, friendName, PART_COST } from '../store.js';
import { play } from '../sound.js';
import { autoSay } from '../voice.js';
import { today } from './bank.data.js';
import { PARTS } from './rocket.data.js';
import { bankOpen, bankShut } from './bank.js';
import { loadStories, storyOf, needsHelp, thinksOf, words, PLANET } from './friends.data.js';
import { openStory } from './friends.js';
import { t, join } from '../i18n.js';

const passport = () => svg('<rect x="3" y="2" width="42" height="54" rx="7" fill="#D94A37"/><circle cx="24" cy="24" r="12" fill="none" stroke="#FFE08A" stroke-width="3.5"/><path d="M12 24h24M24 12q-8 12 0 24M24 12q8 12 0 24" fill="none" stroke="#FFE08A" stroke-width="2.5"/><path d="M14 46h20" stroke="#FFE08A" stroke-width="4"/>', 48, '0 0 48 58', 'dockpic');
const bank = () => svg('<path d="M3 22L29 5l26 17Z" fill="#FFC93C"/><path d="M7 24h10v22H7ZM24 24h10v22H24ZM41 24h10v22H41Z" fill="#5B8DEF"/><rect x="2" y="46" width="54" height="9" rx="4" fill="#4A5796"/><circle cx="29" cy="15" r="4" fill="#fff"/>', 58, '0 0 58 58', 'dockpic');

register('map', async () => {
  await loadStories();
  const p = ctx.player, now = needsHelp(p), need = now && storyOf(now.id).friend;
  ctx.save();
  const title = t('Where to, {name}?', { name: p.name });
  const mood = need && ({ sick: 'sick', angry: 'angry', scared: 'scared' }[storyOf(now.id).feeling] || 'sad');
  const bubble = (g) => need && PLANET[need] === g.id && h('button.bubble', { 'aria-label': t('{name} needs help', { name: friendName(need) }), style: { '--x': g.x, '--y': g.y }, onclick: () => { play('tap'); openStory(); } }, img(`head_${need}_${mood}`));
  const planet = (g, i) => h('div.plbox', h('button.planet', { style: { '--x': g.x, '--y': g.y, '--i': i }, onclick: () => { play('tap'); g.ready ? go('levels', { game: g.id }) : soon(t(g.name), g.friend); } },
    h('span.orb', img('pl_' + g.id)), h('span.plname', t(g.name)), h('span.plcount', t('{n} of 30', { n: doneCount(p, g.id) }))), bubble(g));
  const dock = (label, pic, to) => h('button.dockb', { onclick: () => { play('tap'); to ? go(to) : soon(label); } }, pic, label);
  const el = scene('space', 'map', topbar(ctx, { title, back: () => ctx.exit() }),
    h('div.sky', h('div.skybox', GAMES.map(planet), h('button.myrocket', { 'aria-label': t('My rocket'), onclick: () => { play('tap'); go('hangar'); } }, rocket(p)))),
    h('nav.card.dock', dock(t('Friends'), h('span.duo', img('head_Zoe_happy'), img('head_Isaac_happy')), 'friends'), dock(t('My rocket'), rocket(p), 'hangar'), dock(t('Passport'), passport(), 'passport'), h('button.dockb', { onclick: () => { play('tap'); bankOpen(p) ? go('bank') : bankShut(); } }, bank(), t('Space Bank'))));
  return {
    el, say: title,
    assets: [bgArt('space'), 'coin', ...(need ? [`head_${need}_${mood}`] : []), ...GAMES.map((g) => 'pl_' + g.id), 'head_Zoe_happy', 'head_Isaac_happy', `rp_engine_${p.rocket.engine}_fire`, `rp_wings_${p.rocket.wings}`, `rp_body_${p.rocket.body}`, `rp_cock_${p.rocket.cock}`],
    next: [bgArt('maze'), bgArt('ice')],
    shown: () => { // the first time after the Moon landing, then a word from a friend
      if (bankOpen(p) && !p.seen.bank) {
        p.seen.bank = 1; ctx.save();
        speech('full_Hog_happy', t('The Space Bank is open now! Save some coins there and they grow.'));
        return;
      }
      if (need && !p.seen.friends) {
        p.seen.friends = 1; ctx.save();
        const text = t('A friend needs help today. Tap the round picture when you want to visit. You can also do it later.');
        speech('full_Hog_happy', text); autoSay(text);
        return;
      }
      const s = thinksOf(p); // a friend remembers his help
      if (!s) return;
      p.waves[s.id] = today(); ctx.save();
      const text = join(t('Hi, {name}!', { name: p.name }), words(s.back), t('I was thinking of you today. Thank you!'));
      speech(`head_${s.friend}_happy`, text); autoSay(text);
    },
  };
});

const SOON = { maze: ['rover', 'gem', 'head_Zoe_happy'], slide: ['rock_ice_1', 'rock_ice_2', 'rock_ice_3', 'rover', 'gem', 'head_Pluto_happy'], signal: ['head_Mona_happy', 'tri'], lineup: ['full_Elena_happy'], copycat: ['cc_cat', 'cc_alien'], memory: ['it_star'], repair: ['full_Hog_happy', 'head_Hazel_happy'], shop: ['head_Ryan_happy'] };
export const nextLevel = (p, game) => openLevels(p, game)[0] || 30;

register('levels', ({ game }) => {
  const p = ctx.player, g = gameOf(game), n = doneCount(p, game), next = nextLevel(p, game);
  const start = (level) => { play('tap'); go(game, { level }); };
  const dot = (_, i) => {
    const level = i + 1, done = isDone(p, game, level);
    if (level === next && !done) return h('button.lv.now', { 'aria-label': t('Level {n}, play next', { n: level }), onclick: () => start(level) }, String(level));
    if (done) return h('button.lv.done', { 'aria-label': t('Level {n}, done', { n: level }), onclick: () => start(level) }, String(level), icon('check', 22, 5));
    if (canPlay(p, game, level)) return h('button.lv', { 'aria-label': t('Level {n}', { n: level }), onclick: () => start(level) }, String(level));
    return h('button.lv.lock', { 'aria-label': t('Level {n}, locked', { n: level }), disabled: true }, icon('lock', 34, 3));
  };
  const el = scene(g.bg, 'levels', topbar(ctx, { title: t(g.name), back: () => go('map') }),
    h('div.lvhead', img('pl_' + game), h('div', h('strong', t(g.count[n === 1 ? 0 : 1], { n })), h('br'), n === 30 ? t('You finished them all!') : t('Next: {what}', { what: g.about(next) }))),
    h('div.lvgrid', Array.from({ length: 30 }, dot)), h('div.grow'),
    h('div.lvbtns', button(t('Play level {n}', { n: next }), { kind: 'gold', ic: 'play', cls: 'big.mid', onclick: () => start(next) }), game === 'repair' && button(t('Jigsaw'), { cls: 'big.mid', onclick: () => go('jigsaws') })));
  return { el, assets: [bgArt(g.bg), 'pl_' + game, 'coin'], next: SOON[game] || [] };
});

const PART_NAME = Object.fromEntries(PARTS.map((x) => [x.id, x.name]));

// A handful of small gold stars rise behind the card, once.
function stars(el) {
  if (calm()) return;
  const box = h('div.stars', Array.from({ length: 14 }, (_, i) => h('img', { src: art('it_star'), alt: '', style: { left: 2 + i * 7 + '%', '--s': 3.4 + ((i * 5) % 7) * 0.4 + 'rem', '--d': ((i * 3) % 8) * 0.09 + 's', '--r': (i % 2 ? 1 : -1) * (60 + i * 9) + 'deg', '--h': 34 + ((i * 11) % 9) * 5 + 'dvh' } })));
  el.querySelector('.stage').before(box);
  setTimeout(() => box.remove(), 3200);
}

function flyCoins(from, to, done) {
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), layer = document.getElementById('app');
  if (calm() || !a.width) return done();
  const size = b.width;
  const runs = [0, 1, 2, 3, 4].map((i) => {
    const c = h('img.flycoin', { src: art('coin'), alt: '', style: { width: size + 'px', height: size + 'px', left: a.left + a.width / 2 - size / 2 + 'px', top: a.top + a.height / 2 - size / 2 + 'px' } });
    layer.append(c);
    const dx = b.left + b.width / 2 - a.left - a.width / 2, dy = b.top + b.height / 2 - a.top - a.height / 2;
    const run = c.animate([{ transform: 'none', opacity: 0 }, { transform: `translate(${(i - 2) * size * 0.7}px, ${-size * 1.3}px)`, opacity: 1, offset: 0.35 }, { transform: `translate(${dx}px, ${dy}px) scale(.8)`, opacity: 1 }], { duration: 850, delay: i * 90, easing: 'ease-in-out', fill: 'both' });
    return run.finished.catch(() => {}).then(() => { c.remove(); play('coin'); });
  });
  Promise.all(runs).then(done);
}

register('done', ({ game, level, pay }) => {
  const p = ctx.player, title = t('You did it, {name}!', { name: p.name });
  const key = PART_NAME[p.rocket.goal] ? p.rocket.goal : 'engine', to = p.rocket[key] + 1;
  const cost = PART_COST[to], left = cost - p.coins;
  const pic = key === 'engine' ? `eng_${Math.min(to, 5)}` : `pt_${key}`;
  const askMore = h('button.askmore', { onclick: (e) => { play('tap'); e.currentTarget.textContent = left === 1 ? t('1 more coin!') : t('{n} more coins!', { n: left }); } }, t('How many more do you need?'));
  const big = img('coin'), full = (n) => Math.min(100, (n / cost) * 100) + '%', bar = h('i', { style: { width: full(p.coins) } });
  const el = scene('moon', 'done', topbar(ctx, { back: () => go('levels', { game }) }),
    h('div.cols', img('full_Hog_happy', 'hog', t('Captain Xiao Li')), h('div.dcol',
      h('h1.big.fit', h('span', t('You did it, ')), h('span.nm', p.name + t('!'))),
      h('div.card.dcard', h('div.plus5', big, `+${pay}`),
        cost && h('div.goal', img(pic), h('div', h('span', t('{part} level {n}: {have} of {cost}', { part: t(PART_NAME[key]), n: to, have: Math.min(p.coins, cost), cost })), h('div.track', bar))),
        cost && (left > 0 ? askMore : h('div.askmore.flat', t('You have enough coins for it!')))),
      h('div.dbtns', button(t('Next puzzle'), { kind: 'gold', ic: 'play', cls: 'big', onclick: () => go(game, { level: isDone(p, game, 30) && doneCount(p, game) === 30 ? level : nextLevel(p, game) }) }),
        button(t('My rocket'), { cls: 'big.navy', onclick: () => go('hangar') })))));
  const pill = el.querySelector('.pill'), num = pill.querySelector('b');
  num.textContent = p.coins - pay;
  return {
    el, say: join(title, t('{n} coins.', { n: pay })), assets: [bgArt('moon'), 'full_Hog_happy', 'coin', 'it_star', pic], next: [bgArt(gameOf(game).bg)],
    shown: () => { play('win'); stars(el); if (!calm() && cost) bar.animate([{ width: full(p.coins - pay) }, { width: full(p.coins) }], { duration: 700, delay: 1300, easing: 'ease-out', fill: 'backwards' }); setTimeout(() => flyCoins(big, pill.querySelector('img'), () => { num.textContent = p.coins; pill.classList.add('pop'); }), calm() ? 0 : 450); },
  };
});
