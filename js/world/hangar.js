// My rocket: the five parts, buying better ones, and "How many more do you need?".
import { h, scene, topbar, img, icon, rocket, button, dialog, speaker, ask, calm } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { play } from '../sound.js';
import { autoSay } from '../voice.js';
import { PARTS, PART_COST, POWER, partOf, partPic, powerOf, TRIPS, nextTrip } from './rocket.data.js';
import { t as tr, join } from '../i18n.js';

export const track = (now, all) => h('div.track', h('i', { style: { width: Math.min(100, (now / all) * 100) + '%' } }));
const coin = (n) => [img('coin'), String(n)];
const layers = (r) => [`rp_engine_${r.engine}`, `rp_wings_${r.wings}`, `rp_body_${r.body}`, `rp_cock_${r.cock}`, ...(r.boost > 1 ? [`rp_boost_${r.boost}`] : [])];

register('hangar', ({ fresh } = {}) => {
  const p = ctx.player, power = powerOf(p.rocket), aim = nextTrip(p);
  const row = (part) => {
    const lv = p.rocket[part.id], cost = PART_COST[lv + 1], goal = p.rocket.goal === part.id && cost;
    return h(`button.prow2${goal ? '.goalrow' : ''}`, { onclick: () => { play('tap'); go('upgrade', { part: part.id }); } },
      h('span.ppic', img(part.id === 'engine' ? `eng_${lv}` : `pt_${part.id}`)),
      h('span.pmain', h('span', tr(part.name)), h('span.pips', { 'aria-label': tr('Level {n} of 5', { n: lv }) }, [1, 2, 3, 4, 5].map((i) => h('i' + (i <= lv ? '.on' : ''))))),
      goal && h('span.mygoal', tr('My goal')),
      cost ? h(`span.cost${p.coins >= cost ? '.can' : ''}`, { 'aria-label': tr('Next level: {n} coins', { n: cost }) }, icon('U', 20, 5), coin(cost)) : h('span.cost.max', icon('check', 22, 5), tr('Top')));
  };
  const el = scene('hangar', 'hangar', topbar(ctx, { title: tr('My rocket'), back: () => go('map') }),
    h('div.hang', h('div.bigrocket' + (fresh ? '.fresh' : ''), rocket(p, '', false)),
      h('div.hcol',
        h('button.card.powercard', { onclick: () => { play('tap'); go('space'); } },
          h('span.pline', h('span', tr('Rocket power: {n}', { n: power })), h('span', !aim ? tr('You flew everywhere!') : power >= aim.power ? tr('Ready for {place}!', { place: tr(aim.name) }) : tr('{place} needs {n}', { place: tr(aim.label), n: aim.power }))), track(power, aim ? aim.power : 1)),
        h('div.parts', PARTS.map(row)))));
  return { el, say: tr('My rocket. Rocket power {n}.', { n: power }), assets: [bgArt('hangar'), 'coin', `eng_${p.rocket.engine}`, ...PARTS.slice(1).map((x) => 'pt_' + x.id), ...layers(p.rocket)], next: [bgArt('space'), ...[1, 2, 3, 4, 5].map((i) => `eng_${i}`)] };
});

// A small number pad for one sum.
function howMany(name, cost, have, done) {
  const need = cost - have;
  let typed = '', tries = 0;
  const text = tr('{name}: {cost} coins. You have {have}. How many more do you need?', { name, cost, have });
  const slot = h('div.slot'), note = h('p.padnote', text), draw = () => { slot.textContent = typed || '?'; };
  const key = (label, act, cls = '', aria) => h('button.key' + cls, { 'aria-label': aria, onclick: () => { play('tap'); act(); } }, label);
  const tell = (t) => { note.textContent = t; autoSay(t); };
  const digit = (n) => { if (typed.length < 3) typed += n; draw(); };
  const del = () => { typed = typed.slice(0, -1); draw(); };
  function check() {
    if (!typed) return;
    if (+typed === need) { play('pick'); d.close(); done(); return; }
    typed = ''; tries++; draw(); play('tryagain');
    const ten = Math.ceil(have / 10) * 10;
    if (tries === 1) tell(tr('Not yet. Count up from {have} to {cost}.', { have, cost }));
    else if (tries === 2 && ten > have && ten < cost) tell(tr('{sum}. Now go from {ten} to {cost}.', { sum: `${have} + ${ten - have} = ${ten}`, ten, cost }));
    else tell(tr('Look: {sum}. Now you type it.', { sum: `${cost} − ${have} = ${need}` }));
  }
  const d = dialog([h('div.padtop', speaker(() => note.textContent), note), slot, h('div.keys', [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => key(String(n), () => digit(n))),
    key(icon('del', 32, 3), del, '.del', tr('Delete')), key('0', () => digit(0)), key(icon('check', 34), check, '.ok', tr('Check')))], { cls: 'gate.pad' });
  d.box.addEventListener('keydown', (e) => { if (/^\d$/.test(e.key)) digit(e.key); else if (e.key === 'Backspace') del(); else if (e.key === 'Enter' && e.target === d.box) check(); });
  draw(); autoSay(text);
}

register('upgrade', ({ part: id }) => {
  const p = ctx.player, part = partOf(id), lv = p.rocket[part.id], next = lv + 1, cost = PART_COST[next], left = cost - p.coins, power = powerOf(p.rocket), more = power + POWER[next] - POWER[lv];
  const kinds = part.kinds.map((k) => tr(k));
  const card = (name, i) => {
    const l = i + 1;
    return h(`div.card.upc${l === next ? '.next' : l > next ? '.later' : ''}`, h('span.upic' + (part.id === 'boost' && l === 1 ? '.none' : ''), img(partPic(part.id, l))),
      h('span.upname', h('span', name), h('small', tr('Power {n}', { n: POWER[l] }))),
      l <= lv ? h('span.have', icon('check', 24, 5), l === lv ? tr('On rocket') : tr('Got it')) : h('span.price', coin(PART_COST[l])));
  };
  let bottom;
  if (!cost) bottom = h('div.card.buy.full', h('div.binfo', h('span', tr('{name} is the best one!', { name: kinds[4] })), h('small', tr('Rocket power: {n}', { n: power }))), button(tr('My rocket'), { kind: 'gold', onclick: () => go('hangar') }));
  else {
    const name = kinds[next - 1], reach = TRIPS.filter((t) => t.power > power && t.power <= more).at(-1);
    const goalB = h('button.setgoal', {}), drawGoal = () => { const on = p.rocket.goal === part.id; goalB.replaceChildren(...(on ? [icon('check', 22, 5), tr('My goal')] : [tr('Make it my goal')])); goalB.classList.toggle('on', on); goalB.setAttribute('aria-pressed', on); };
    goalB.addEventListener('click', () => { play('tap'); p.rocket.goal = part.id; ctx.save(); drawGoal(); });
    drawGoal();
    const act = h('div.act');
    const learned = () => act.replaceChildren(h('div.needs', left === 1 ? tr('1 more coin') : tr('{n} more coins', { n: left })));
    act.append(left > 0 ? button(tr('How many more?'), { kind: 'white', cls: 'sum2', onclick: () => howMany(name, cost, p.coins, () => { learned(); autoSay(tr('Yes! {n} more.', { n: left })); }) })
      : button(tr('Put it on!'), { kind: 'gold', onclick: () => buy(name) }));
    bottom = h('div.card.buy', h('div.binfo', h('span', tr('{name}: {have} of {cost} coins', { name, have: Math.min(p.coins, cost), cost })), track(p.coins, cost), h('small', join(tr('Rocket power goes from {a} to {b}.', { a: power, b: more }), reach && tr('Enough for {place}!', { place: tr(reach.name) })))), h('div.bbtns', act, goalB));
  }
  async function buy(name) {
    if (!await ask(name, tr('Use {cost} of your {have} coins?', { cost, have: p.coins }), tr('Yes'), tr('Not now'))) return;
    if (p.coins < cost || p.rocket[part.id] !== lv) return; // never pay twice
    p.coins -= cost; p.rocket[part.id] = next; ctx.save();
    play('win');
    const reach = TRIPS.filter((t) => t.power > power && t.power <= more).at(-1), text = join(tr(/s$/.test(name) ? '{name} are on your rocket!' : '{name} is on your rocket!', { name }), tr('Rocket power: {n}.', { n: more }));
    const d = dialog([h('div.newpart', rocket(p, '', !calm())), h('h2', text), reach && h('p', tr('Now you can fly to {place}!', { place: tr(reach.name) })),
      h('div.row', reach && button(tr('Fly to {place}', { place: tr(reach.name) }), { kind: 'gold', onclick: () => { go('trip', { to: reach.id }); } }), button(tr('My rocket'), { kind: reach ? 'white' : 'gold', onclick: () => go('hangar', { fresh: true }) }))], { cls: 'bought', tapOut: false });
    autoSay(join(text, reach && tr('Now you can fly to {place}!', { place: tr(reach.name) })));
  }
  const el = scene('hangar', 'engine', topbar(ctx, { title: tr(part.title), back: () => go('hangar') }), h('div.upgrades', kinds.map(card)), h('div.grow.tallonly'), bottom);
  return { el, say: cost ? tr('{title}. Next: {name}.', { title: tr(part.title), name: kinds[next - 1] }) : tr(part.title), assets: [bgArt('hangar'), 'coin', ...[1, 2, 3, 4, 5].map((l) => partPic(part.id, l))], next: cost ? layers({ ...p.rocket, [part.id]: next }) : [] };
});
