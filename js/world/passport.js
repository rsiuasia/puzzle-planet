// Explorer Passport, the Earth side: the map, the countries of a continent, a country, and the story of a place.
import { h, scene, topbar, img, icon, rocket, button, speaker, feedback, speech, ask, calm, markTry, markYes } from '../ui.js';
import { register, go, bgArt, wide } from '../router.js';
import { ctx } from '../ctx.js';
import { newSeed } from '../rng.js';
import { play } from '../sound.js';
import { say, autoSay } from '../voice.js';
import { today } from './bank.data.js';
import { stamp } from './space.js';
import { CONTINENTS, makeAsk, jumps } from './passport.data.js';
import { t, join, zh } from '../i18n.js';

let data = null;
const load = async () => { data ||= await (await fetch('./content/countries.json')).json(); return data; };
const num = (n) => n.toLocaleString('en-US');
const countryOf = (id) => data.countries.find((c) => c.id === id);
const picOf = (c) => c.art || c.sites[0].art;
const got = (p, c) => c.sites.filter((s) => p.stamps[s.id]).length;

register('passport', async () => {
  await load();
  const was = wide(), p = ctx.player, been = Object.keys(p.visits).length;
  const label = ([name, color, x, y]) => {
    const c = data.countries.find((k) => k.continent === name), here = c && p.visits[c.id];
    return h('button.card.cont', { style: { '--x': x / 1016, '--y': y / 500, '--c': color }, onclick: () => { play('tap'); c ? go('countries', { continent: name }) : speech('full_Hog_happy', t('Brr! Antarctica is all ice and snow. Trips there open later.')); } },
      h('i.dot'), h('span.cname', t(name)), h('span.ccost', !c ? t('Later') : [t(c.name) + ' ', here ? h('strong', t('Free')) : [img('coin'), String(c.cost)]]));
  };
  const el = scene('ocean', 'passport', topbar(ctx, { title: t('Explorer Passport'), back: () => go('map') }),
    h('div.tabs', h('button.tab.on', { 'aria-pressed': 'true' }, t('Earth')), h('button.tab', { onclick: () => { play('tap'); go('space'); } }, t('Space'))),
    h('div.wmap', img('bd_world', '', t('World map with a pin on Taiwan')), wide() && CONTINENTS.map(label)),
    h('div.wfoot', h('span.homepin', h('i'), t('Home: Taiwan')), h('span', wide() ? t('Far away costs more coins') : t('Far = more coins')), wide() && h('span', been === 1 ? t('1 place visited') : t('{n} places visited', { n: been }))),
    !wide() && h('div.clist', CONTINENTS.map(label)));
  return { el, say: t('Where do you want to fly?'), assets: [bgArt('ocean'), 'bd_world', 'coin'], next: [bgArt('japan'), 'lm_japan', ...data.countries.slice(1).map(picOf)], resize: () => { if (wide() !== was) go('passport'); } };
});

register('countries', async ({ continent }) => {
  await load();
  const p = ctx.player, open = data.countries.filter((c) => c.continent === continent), later = data.later.filter((c) => c.continent === continent);
  const away = (c) => h('span.kmaway', t('{n} km away', { n: num(c.km) }));
  const fly = async (c) => {
    play('tap');
    if (p.visits[c.id]) return go('country', { id: c.id });
    if (p.coins < c.cost) return speech('full_Hog_happy', t('A trip to {place} costs {cost} coins. You have {have}. You need {n} more.', { place: t(c.name), cost: c.cost, have: p.coins, n: c.cost - p.coins }));
    if (!await ask(t('Fly to {place}?', { place: t(c.name) }), t('It costs {cost} coins. You will have {left} left. After that you can visit for free.', { cost: c.cost, left: p.coins - c.cost }), t('Fly for {n} coins', { n: c.cost }), t('Not now'))) return null;
    if (p.visits[c.id] || p.coins < c.cost) return null; // pays only once
    p.coins -= c.cost; p.visits[c.id] = today(); ctx.save(); play('slide');
    return go('country', { id: c.id, first: true });
  };
  const el = scene(open.some((c) => c.scene) ? 'japan' : 'ocean', 'countries.sky', topbar(ctx, { title: t(continent), back: () => go('passport') }), h('div.where', t('Where do you want to fly?')),
    h(`div.lands.scroll${later.length ? '' : '.few'}`, open.map((c) => h('button.card.land', { onclick: () => fly(c) }, img(picOf(c)), h('b', t(c.name)), away(c), p.visits[c.id] ? h('span.lfree', icon('check', 22, 5), t('Visited, free')) : h('span.lcost', img('coin'), String(c.cost)))),
      later.map((c) => h('div.card.land.shut', img(c.art), h('b', t(c.name)), away(c), h('span.llock', icon('lock', 22, 3), t('Opens later')))),
      !later.length && h('p.morelater', t('More countries open later.'))));
  return { el, say: t('Where do you want to fly?'), assets: [bgArt('japan'), bgArt('ocean'), 'coin', ...open.map(picOf), ...later.map((c) => c.art)], next: open.flatMap((c) => c.sites.map((s) => s.art)) };
});

register('country', async ({ id, first }) => {
  await load();
  const p = ctx.player, c = countryOf(id);
  if (!c || !p.visits[id]) { setTimeout(() => go('passport')); return { el: h('section.screen') }; }
  const n = got(p, c), title = t('Welcome to {place}!', { place: t(c.name) }), at = c.pins || [[27, 40], [73, 40], [27, 88], [73, 88]];
  const open = (s) => { play('tap'); go('site', { id, site: s.id }); };
  const facts = [['Capital city', t(c.capital)], ['Hello', c.hello], [c.fact.label, t(c.fact.value)], ['From home', t('{n} km', { n: num(c.km) })]];
  const about = join(...facts.map(([a, b]) => `${t(a)}${zh() ? '：' : ': '}${b}${zh() ? '。' : '.'}`));
  const el = scene(c.scene ? 'japan' : 'ocean', 'country.sky', topbar(ctx, { title, sub: t('{n} of 4 stamps', { n }), back: () => go('countries', { continent: c.continent }) }),
    h('div.cgrid2', h('div.cscene' + (c.scene ? '' : '.isles'), img(c.scene ? c.scene + '_w' : 'bg_ocean_w', 'cback'), !c.scene && c.sites.map((s, i) => h('button.isle', { 'aria-label': t(s.name), style: { '--k': i }, onclick: () => open(s) }, img(s.art))),
      c.sites.map((s, i) => h('button.pin', { 'aria-label': t(s.name), style: { left: at[i][0] + '%', top: at[i][1] + '%' }, onclick: () => open(s) }, String(i + 1)))),
    h('div.aboutc', h('div.ahead', speaker(about), t('About {place}', { place: t(c.name) })), h('div.cfacts', facts.map(([a, b]) => h('div.card', t(a), h('b', b))))),
    h('div.tapplace', t('Tap a place to learn its story')),
    h('div.csites', c.sites.map((s, i) => h('button.card', { onclick: () => open(s) }, h('i.no', String(i + 1)), h('span', t(s.name)), p.stamps[s.id] && h('i.gotit', { 'aria-label': t('Stamp') }, icon('check', 20, 5)))))));
  if (first && !calm()) { const r = h('div.flyover', rocket(p)); r.addEventListener('animationend', () => r.remove()); el.append(r); }
  return { el, say: title, assets: [bgArt(c.scene ? 'japan' : 'ocean'), 'coin', c.scene ? c.scene + '_w' : 'bg_ocean_w', ...c.sites.map((s) => s.art)], next: ['full_Hog_happy', ...c.sites.filter((s) => s.scene).map((s) => s.scene + '_w')] };
});

register('site', async ({ id, site }) => {
  await load();
  const p = ctx.player, c = countryOf(id), s = c?.sites.find((x) => x.id === site);
  if (!s || !p.visits[id]) { setTimeout(() => go('passport')); return { el: h('section.screen') }; }
  const year = new Date().getFullYear(), seed = newSeed(), name = t(s.name);
  let dead = false, timer = 0, miss = 0, q = null, busy = false;
  const cards = s.story.map(([when, what], i) => h('button.card.when', { 'aria-pressed': 'false', onclick: () => { play('tap'); light(i); say(join(t(when) + (zh() ? '，' : '.'), t(what))); } }, h('b', t(when)), h('span', t(what))));
  const light = (i) => cards.forEach((e, k) => { e.classList.toggle('lit', k === i); e.setAttribute('aria-pressed', String(k === i)); });
  const story = join(...s.story.map(([a, b]) => join(t(a) + (zh() ? '，' : '.'), t(b))), t(s.wow));
  const wow = h('div.bar.try.wow', img('full_Hog_happy', 'hog'), h('span.bartext', t(s.wow)));
  const sealed = () => p.stamps[s.id] && stamp({ label: s.name }, p.stamps[s.id]);
  const seal = h('div.sealbox' + (sealed() ? '.on' : ''), sealed());
  const foot = h('div.sfoot'), pic = h('div.spic' + (s.scene ? '' : '.isle1'), img(s.scene ? s.scene + '_w' : 'bg_ocean_w', 'cback'), !s.scene && img(s.art, 'big'), seal);
  const said = (n) => (s.ask.since || s.ask.from > 1000 && !s.ask.step ? String(n) : num(n)); // years have no comma
  const start = () => { miss = 0; q = makeAsk(s, year, seed, q ? q.extra + 1 : 0); el.classList.add('asking'); question(); };
  function reading() {
    el.classList.remove('asking'); q = null;
    foot.replaceChildren(wow, button(p.stamps[s.id] ? t('Play the question again') : t('Answer a question, get a stamp'), { kind: p.stamps[s.id] ? 'white' : 'gold', cls: 'mid', onclick: start }));
  }
  const words = () => (q.extra ? t('Here is a new one. How much is it from {a} to {b}?', { a: said(q.from), b: said(q.to) }) : s.ask.since ? join(t('This year is {n}.', { n: year }), t(s.ask.q)) : t(s.ask.q));
  const hop = () => jumps(q).map(([a, b, n]) => t('From {a} to {b} is {n}.', { a: said(a), b: said(b), n: num(n) }));
  function question() {
    const text = words(), line = h('div.sline', h('div.ask', speaker(text), h('span', text)));
    const picks = h('div.spicks', q.choices.map((n) => h('button.card.choice', { onclick: (e) => choose(n, e.currentTarget, line) }, num(n))));
    foot.replaceChildren(line, picks); busy = false; autoSay(text);
  }
  function choose(n, box, line) {
    if (busy || box.classList.contains('out')) return;
    if (n === q.answer) {
      busy = true; box.classList.add('ok'); box.append(markYes()); play('pick');
      const text = join(t('Yes!'), t('From {a} to {b} is {n}.', { a: said(q.from), b: said(q.to), n: num(q.answer) }), p.stamps[s.id] ? '' : t('You earned a stamp!'));
      line.replaceChildren(feedback(true, text)); autoSay(text);
      const fresh = !p.stamps[s.id];
      if (fresh) { p.stamps[s.id] = today(); ctx.save(); }
      timer = setTimeout(() => { if (dead) return; reading(); if (fresh) { seal.replaceChildren(sealed()); seal.classList.add('on'); play('stamp'); } }, 2600);
      return;
    }
    box.classList.add('out'); box.append(markTry()); play('tryagain'); miss++;
    const hint = miss < 2 ? t('Start at {a}. Jump up to {b}.', { a: said(q.from), b: said(q.to) }) : join(hop()[0], hop().length > 1 ? t('Now count on to {b}.', { b: said(q.to) }) : '');
    if (miss < 2 || q.choices.length - miss > 1) { line.replaceChildren(feedback(false, hint)); autoSay(hint); return; }
    busy = true; // only the right one is left: show how, then a new one
    const all = join(...hop(), hop().length > 1 ? t('Together that is {n}.', { n: num(q.answer) }) : ''), bar = feedback(false, all);
    bar.classList.add('show'); bar.querySelector('.mark').remove(); line.replaceChildren(bar); autoSay(all);
    foot.querySelector('.spicks').replaceChildren(button(t('Try a new one'), { kind: 'gold', cls: 'mid', onclick: start }));
  }
  const el = scene(c.scene ? 'japan' : 'ocean', 'site.sky', topbar(ctx, { title: name, back: () => (q ? reading() : go('country', { id })) }),
    h('div.sgrid', pic, h('div.scol', h('div.ahead', speaker(story), t('The story of this place')), h('div.whens', cards), foot)));
  reading();
  return { el, say: join(name + (zh() ? '。' : '.'), story), assets: [bgArt(c.scene ? 'japan' : 'ocean'), 'coin', 'full_Hog_happy', s.scene ? s.scene + '_w' : 'bg_ocean_w', s.art], left: () => { dead = true; clearTimeout(timer); } };
});
