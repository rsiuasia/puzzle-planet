// My rocket: the five parts, buying better ones, and "How many more do you need?".
import { h, scene, topbar, img, icon, rocket, button, dialog, speaker, ask, calm } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { play } from '../sound.js';
import { autoSay } from '../voice.js';
import { PARTS, PART_COST, POWER, partOf, partPic, powerOf, TRIPS, nextTrip } from './rocket.data.js';

export const track = (now, all) => h('div.track', h('i', { style: { width: Math.min(100, (now / all) * 100) + '%' } }));
const coin = (n) => [img('coin'), String(n)];
const layers = (r) => [`rp_engine_${r.engine}`, `rp_wings_${r.wings}`, `rp_body_${r.body}`, `rp_cock_${r.cock}`, ...(r.boost > 1 ? [`rp_boost_${r.boost}`] : [])];

register('hangar', ({ fresh } = {}) => {
  const p = ctx.player, power = powerOf(p.rocket), aim = nextTrip(p);
  const row = (part) => {
    const lv = p.rocket[part.id], cost = PART_COST[lv + 1], goal = p.rocket.goal === part.id && cost;
    return h(`button.prow2${goal ? '.goalrow' : ''}`, { onclick: () => { play('tap'); go('upgrade', { part: part.id }); } },
      h('span.ppic', img(part.id === 'engine' ? `eng_${lv}` : `pt_${part.id}`)),
      h('span.pmain', h('span', part.name), h('span.pips', { 'aria-label': `Level ${lv} of 5` }, [1, 2, 3, 4, 5].map((i) => h('i' + (i <= lv ? '.on' : ''))))),
      goal && h('span.mygoal', 'My goal'),
      cost ? h(`span.cost${p.coins >= cost ? '.can' : ''}`, { 'aria-label': `Next level: ${cost} coins` }, icon('U', 20, 5), coin(cost)) : h('span.cost.max', icon('check', 22, 5), 'Top'));
  };
  const el = scene('hangar', 'hangar', topbar(ctx, { title: 'My rocket', back: () => go('map') }),
    h('div.hang', h('div.bigrocket' + (fresh ? '.fresh' : ''), rocket(p, '', false)),
      h('div.hcol',
        h('button.card.powercard', { onclick: () => { play('tap'); go('space'); } },
          h('span.pline', h('span', `Rocket power: ${power}`), h('span', !aim ? 'You flew everywhere!' : power >= aim.power ? `Ready for ${aim.name}!` : `${aim.label} needs ${aim.power}`)), track(power, aim ? aim.power : 1)),
        h('div.parts', PARTS.map(row)))));
  return { el, say: `My rocket. Rocket power ${power}.`, assets: [bgArt('hangar'), 'coin', `eng_${p.rocket.engine}`, ...PARTS.slice(1).map((x) => 'pt_' + x.id), ...layers(p.rocket)], next: [bgArt('space'), ...[1, 2, 3, 4, 5].map((i) => `eng_${i}`)] };
});

// A small number pad for one sum.
function howMany(name, cost, have, done) {
  const need = cost - have;
  let typed = '', tries = 0;
  const text = `${name}: ${cost} coins. You have ${have}. How many more do you need?`;
  const slot = h('div.slot'), note = h('p.padnote', text), draw = () => { slot.textContent = typed || '?'; };
  const key = (label, act, cls = '', aria) => h('button.key' + cls, { 'aria-label': aria, onclick: () => { play('tap'); act(); } }, label);
  const tell = (t) => { note.textContent = t; autoSay(t); };
  const digit = (n) => { if (typed.length < 3) typed += n; draw(); };
  const del = () => { typed = typed.slice(0, -1); draw(); };
  function check() {
    if (!typed) return;
    if (+typed === need) { play('pick'); d.close(); done(); return; }
    typed = ''; tries++; draw(); play('stop');
    const ten = Math.ceil(have / 10) * 10;
    if (tries === 1) tell(`Not yet. Count up from ${have} to ${cost}.`);
    else if (tries === 2 && ten > have && ten < cost) tell(`${have} + ${ten - have} = ${ten}. Now go from ${ten} to ${cost}.`);
    else tell(`Look: ${cost} − ${have} = ${need}. Now you type it.`);
  }
  const d = dialog([h('div.padtop', speaker(() => note.textContent), note), slot, h('div.keys', [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => key(String(n), () => digit(n))),
    key(icon('del', 32, 3), del, '.del', 'Delete'), key('0', () => digit(0)), key(icon('check', 34), check, '.ok', 'Check'))], { cls: 'gate.pad' });
  d.box.addEventListener('keydown', (e) => { if (/^\d$/.test(e.key)) digit(e.key); else if (e.key === 'Backspace') del(); else if (e.key === 'Enter' && e.target === d.box) check(); });
  draw(); autoSay(text);
}

register('upgrade', ({ part: id }) => {
  const p = ctx.player, part = partOf(id), lv = p.rocket[part.id], next = lv + 1, cost = PART_COST[next], left = cost - p.coins, power = powerOf(p.rocket), more = power + POWER[next] - POWER[lv];
  const card = (name, i) => {
    const l = i + 1;
    return h(`div.card.upc${l === next ? '.next' : l > next ? '.later' : ''}`, h('span.upic' + (part.id === 'boost' && l === 1 ? '.none' : ''), img(partPic(part.id, l))),
      h('span.upname', h('span', name), h('small', `Power ${POWER[l]}`)),
      l <= lv ? h('span.have', icon('check', 24, 5), l === lv ? 'On rocket' : 'Got it') : h('span.price', coin(PART_COST[l])));
  };
  let bottom;
  if (!cost) bottom = h('div.card.buy.full', h('div.binfo', h('span', `${part.kinds[4]} is the best one!`), h('small', `Rocket power: ${power}`)), button('My rocket', { kind: 'gold', onclick: () => go('hangar') }));
  else {
    const name = part.kinds[next - 1], reach = TRIPS.filter((t) => t.power > power && t.power <= more).at(-1);
    const goalB = h('button.setgoal', {}), drawGoal = () => { const on = p.rocket.goal === part.id; goalB.replaceChildren(...(on ? [icon('check', 22, 5), 'My goal'] : ['Make it my goal'])); goalB.classList.toggle('on', on); goalB.setAttribute('aria-pressed', on); };
    goalB.addEventListener('click', () => { play('tap'); p.rocket.goal = part.id; ctx.save(); drawGoal(); });
    drawGoal();
    const act = h('div.act');
    const learned = () => act.replaceChildren(h('div.needs', `${left} more ${left === 1 ? 'coin' : 'coins'}`));
    act.append(left > 0 ? button('How many more?', { kind: 'white', cls: 'sum2', onclick: () => howMany(name, cost, p.coins, () => { learned(); autoSay(`Yes! ${left} more.`); }) })
      : button('Put it on!', { kind: 'gold', onclick: () => buy(name) }));
    bottom = h('div.card.buy', h('div.binfo', h('span', `${name}: ${Math.min(p.coins, cost)} of ${cost} coins`), track(p.coins, cost), h('small', `Rocket power goes from ${power} to ${more}.${reach ? ` Enough for ${reach.name}!` : ''}`)), h('div.bbtns', act, goalB));
  }
  async function buy(name) {
    if (!await ask(name, `Use ${cost} of your ${p.coins} coins?`, 'Yes', 'Not now')) return;
    if (p.coins < cost || p.rocket[part.id] !== lv) return; // never pay twice
    p.coins -= cost; p.rocket[part.id] = next; ctx.save();
    play('win');
    const reach = TRIPS.filter((t) => t.power > power && t.power <= more).at(-1), text = `${name} ${/s$/.test(name) ? 'are' : 'is'} on your rocket! Rocket power: ${more}.`;
    const d = dialog([h('div.newpart', rocket(p, '', !calm())), h('h2', text), reach && h('p', `Now you can fly to ${reach.name}!`),
      h('div.row', reach && button(`Fly to ${reach.name}`, { kind: 'gold', onclick: () => { go('trip', { to: reach.id }); } }), button('My rocket', { kind: reach ? 'white' : 'gold', onclick: () => go('hangar', { fresh: true }) }))], { cls: 'bought', tapOut: false });
    autoSay(text + (reach ? ` Now you can fly to ${reach.name}!` : ''));
  }
  const el = scene('hangar', 'engine', topbar(ctx, { title: part.title, back: () => go('hangar') }), h('div.upgrades', part.kinds.map(card)), h('div.grow.tallonly'), bottom);
  return { el, say: cost ? `${part.title}. Next: ${part.kinds[next - 1]}.` : part.title, assets: [bgArt('hangar'), 'coin', ...[1, 2, 3, 4, 5].map((l) => partPic(part.id, l))], next: cost ? layers({ ...p.rocket, [part.id]: next }) : [] };
});
