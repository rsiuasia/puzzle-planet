// Space Bank: put coins in the vault and watch them grow day by day.
import { h, scene, topbar, img, button, ask, speech } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { play } from '../sound.js';
import { growth, takenOut, openVault, inVault, visit, DAYS, LEAST } from './bank.data.js';
import { tripOf } from './rocket.data.js';
import { t, join } from '../i18n.js';

export const bankOpen = (p) => !!p.trips.moon;
export function bankShut() { const text = t('The Space Bank opens after you land on the Moon. Your rocket needs power {n}.', { n: tripOf('moon').power }); return speech('full_Hog_happy', text); }

// Three amounts to choose from: a little, about half, and all full tens.
export function amounts(coins) {
  const ten = (x) => Math.max(LEAST, Math.round(x / 10) * 10), all = Math.floor(coins / 10) * 10;
  return coins < LEAST ? [] : [...new Set([ten(coins * 0.2), ten(coins * 0.5), all].map((x) => Math.min(x, all)))];
}

register('bank', ({ pick } = {}) => {
  const p = ctx.player;
  if (!bankOpen(p)) { setTimeout(() => go('map')); return { el: h('section.screen') }; }
  if (p.bank) { const now = visit(p.bank); if (now !== p.bank) { p.bank = now; ctx.save(); } }
  return p.bank ? vault(p) : saving(p, pick);
});
const top = () => topbar(ctx, { title: t('Space Bank'), back: () => go('map') });

function saving(p, pick) {
  const list = amounts(p.coins), text = list.length ? t('You have {n} coins. How many will you save?', { n: p.coins }) : t('You need 10 coins to start saving. You have {n}.', { n: p.coins });
  let now = list.includes(pick) ? pick : list[Math.min(1, list.length - 1)];
  const picks = h('div.bpicks', { style: { '--n': list.length } }), table = h('div.card.bdays'), keep = h('div.bkeep'), go1 = button('', { kind: 'gold', cls: 'big.mid', onclick: () => { // the vault takes the coins once
    if (p.bank || p.coins < now) return;
    p.coins -= now; p.bank = openVault(now); ctx.save(); play('win'); go('bank');
  } });
  function draw() {
    picks.replaceChildren(...list.map((n) => h('button.card.bpick' + (n === now ? '.sel' : ''), { 'aria-pressed': n === now, onclick: () => { now = n; play('tap'); draw(); } }, h('span.bn', img('coin'), h('b', String(n))), h('span', t('Day 8: {n}', { n: growth(n)[DAYS] })))));
    table.replaceChildren(h('strong', t('{n} coins, day by day', { n: now })), h('div.bcells', growth(now).map((n, i) => h(`div${i % 2 ? '.odd' : ''}${i === 0 || i === DAYS ? '.end' : ''}`, h('b', String(n)), h('span', String(i))))));
    keep.textContent = t('You keep {n} to spend now', { n: p.coins - now });
    go1.textContent = t('Put {n} in the bank', { n: now });
  }
  if (list.length) draw();
  const el = scene('bank', 'bank.saving', top(), h('div.bgridx', h('div.bhouse', img('bank_few')), h('div.bside', h('div.bq', text),
    list.length ? [picks, table, keep, go1] : [h('div.card.bempty', t('Every level you finish gives you coins.')), button(t('Star map'), { kind: 'gold', cls: 'big.mid', onclick: () => go('map') })])));
  return { el, say: text, assets: [bgArt('bank'), 'bank_few', 'coin'], next: ['bank_full'] };
}

function vault(p) {
  const v = p.bank, days = growth(v.put), now = inVault(v), end = days[DAYS], full = v.days >= DAYS, left = DAYS - v.days;
  const head = full ? t('Day 8. Your coins are fully grown!') : t('Day {n}. Every 10 coins earn 1 a day.', { n: v.days });
  async function take() {
    if (!full && !await ask(t('Take out {n} coins?', { n: now }), t('If you wait until day 8, you get {n}.', { n: end }), t('Take them'), t('Keep growing'))) return;
    if (p.bank !== v) return; // only once
    p.coins += now; p.bank = null; ctx.save(); play('coin');
    await go('bank');
    speech('full_Hog_happy', join(t('You took out {n} coins.', { n: now }), now > v.put ? t('The bank gave you {n} new ones!', { n: now - v.put }) : ''));
  }
  const wait = () => { go('map').then(() => speech('full_Hog_happy', left === 1 ? t('Good plan! Come back tomorrow.') : t('Good plan! Your coins grow a little every day.'))); };
  const el = scene('bank', 'bank.vault', top(), h('div.bgridx', h('div.bhouse', img(now >= 60 ? 'bank_full' : 'bank_few'), h('div.bin', t('{n} coins in the vault', { n: now }))),
    h('div.bside', h('div.card.bchart' + (end > 9999 ? '.long' : ''), h('strong', head), h('div.bbars', days.map((n, i) => h('div' + (i === v.days ? '.now' : i > v.days ? '.todo' : ''), { 'aria-label': t('Day {d}: {n}', { d: i, n }) }, h('b', String(n)), h('i', { style: { '--h': n / end } }), h('span', String(i))))),
      h('div.bnotes', h('div', t('Take new coins out each day: '), h('b', String(takenOut(v.put)))), h('div.best', t('Leave them in to grow: '), h('b', String(end))))),
    h('div.bacts', button(t('Take {n} now', { n: now }), { kind: full ? 'gold' : 'white', onclick: take }), !full && button(left === 1 ? t('Wait 1 day: {n}', { n: end }) : t('Wait {d} days: {n}', { d: left, n: end }), { kind: 'gold', onclick: wait })))));
  return { el, say: join(head, t('{n} coins in the vault', { n: now })), assets: [bgArt('bank'), 'bank_few', 'bank_full', 'coin'] };
}
