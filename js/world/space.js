// Explorer Passport, the Space side: five free trips, the launch, the landing with 3 facts, and the stamp.
import { h, scene, topbar, img, svg, icon, rocket, button, speaker, dialog, soon, calm } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { play } from '../sound.js';
import { say, autoSay } from '../voice.js';
import { TRIPS, tripOf, nextTrip, powerOf, The } from './rocket.data.js';
import { track } from './hangar.js';

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const stamp = (t, date) => h('div.stamp', { 'aria-label': `Stamp: ${t.label}, ${date}` },
  svg('<circle cx="60" cy="60" r="55" fill="none" stroke="currentColor" stroke-width="5"/><circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" stroke-width="2.5" stroke-dasharray="5 4"/>', 120, '0 0 120 120'),
  h('b', t.label), h('small', date.replaceAll('-', '.')));

register('space', () => {
  const p = ctx.player, power = powerOf(p.rocket), aim = nextTrip(p);
  const visit = (t) => {
    play('tap');
    if (power >= t.power) return go('trip', { to: t.id });
    const text = `${The(t)} needs power ${t.power}. Your rocket has ${power}. Make your rocket stronger!`;
    const d = dialog([h('div.speech', img('full_Hog_happy', 'who'), h('p', text)), h('div.row', speaker(text), h('button.plain', { onclick: () => d.close() }, 'Not now'), button('My rocket', { kind: 'gold', onclick: () => go('hangar') }))]);
    autoSay(text);
    return null;
  };
  const world = (t) => {
    const open = power >= t.power, been = p.trips[t.id];
    return h(`button.world${open ? '' : '.shut'}`, { 'aria-label': `${t.label}, power ${t.power}, ${been ? 'visited' : open ? 'ready to fly' : 'locked'}`, onclick: () => visit(t) },
      h('span.wpic', img('sp_' + t.id, t.id)), h('span.wname', t.label),
      h('span.wpow', been ? icon('check', 24, 5) : !open && icon('lock', 26, 3), been ? 'Visited' : open ? 'Ready!' : `Power ${t.power}`));
  };
  const text = !aim ? 'You have all 5 stamps! Fly again any time.' : power >= aim.power ? `Your rocket has power ${power}. You can fly to ${aim.name}!` : `Your rocket has power ${power}. ${The(aim)} needs ${aim.power}.`;
  const el = scene('space', 'space', topbar(ctx, { title: 'Explorer Passport', back: () => go('map') }),
    h('div.tabs', h('button.tab', { onclick: () => { play('tap'); soon('Earth'); } }, 'Earth'), h('button.tab.on', { 'aria-pressed': 'true' }, 'Space')),
    h('div.worlds', TRIPS.map(world)),
    h('button.card.powerbar', { onclick: () => { play('tap'); aim && power >= aim.power ? go('trip', { to: aim.id }) : go('hangar'); } }, rocket(p, '', false), h('span.pmain', h('span', text), track(power, aim ? aim.power : 1))));
  return { el, say: text, assets: [bgArt('space'), 'coin', ...TRIPS.map((t) => 'sp_' + t.id)], next: [bgArt('hangar'), 'full_Hog_happy'] };
});

register('trip', ({ to }) => {
  const p = ctx.player, t = tripOf(to);
  if (!t || powerOf(p.rocket) < t.power) { setTimeout(() => go('space')); return { el: h('section.screen') }; }
  let dead = false, landed = false;
  const timers = [], later = (ms, f) => timers.push(setTimeout(() => { if (!dead) f(); }, ms));
  const first = !p.trips[t.id];
  const ship = h('div.ship', h('div.shake', rocket(p, 'fire'), rocket(p, 'cold', false)));
  const title = t.gas ? `You reached ${t.name}!` : `You landed on ${t.name}!`;
  const note = t.gas ? `${t.label} has no hard ground. Your rocket floats above the clouds.` : '';
  const seal = h('div.sealbox', stamp(t, p.trips[t.id] || today()));
  const facts = h('div.card.facts', h('h2', title), note && h('p.gasnote', note),
    h('ol', t.facts.map((f, i) => h('li', h('span.fnum', String(i + 1)), h('span', f), h('button.round.speaker', { 'aria-label': 'Say it again', onclick: () => say(f) }, icon('speaker', 28))))),
    h('div.frow2', seal, button('Back to space', { kind: 'gold', onclick: () => go('space') })));
  const count = h('div.countdown', { 'aria-live': 'polite' });
  const el = scene('space', `trip.${t.gas ? 'gas' : 'solid'}.t-${t.id}`, h('div.flystars'), h('div.planetbig', img('sp_' + t.id)), ship, count, facts);
  function land() {
    if (landed || dead) return;
    landed = true;
    if (first) { p.trips[t.id] = today(); ctx.save(); } // the stamp is his as soon as he lands
    count.textContent = '';
    el.classList.remove('go'); el.classList.add('landed');
    play('stop');
    later(calm() ? 0 : 1100, () => { el.classList.add('read'); autoSay(`${title} ${note}`); });
    later(calm() ? 100 : 1900, () => { seal.classList.add('on'); play(first ? 'win' : 'pick'); });
  }
  const start = () => { count.textContent = ''; el.classList.add('go'); play('slide'); later(calm() ? 200 : 2600, land); };
  if (calm()) return { el, assets: [bgArt('space'), 'sp_' + t.id], shown: start, left: () => { dead = true; timers.forEach(clearTimeout); } };
  el.addEventListener('pointerup', () => { if (el.classList.contains('go')) land(); }); // a tap skips the flight
  return {
    el, assets: [bgArt('space'), 'sp_' + t.id, `rp_engine_${p.rocket.engine}_fire`, `rp_engine_${p.rocket.engine}`, ...(p.rocket.boost > 1 ? [`rp_boost_${p.rocket.boost}_fire`, `rp_boost_${p.rocket.boost}`] : [])],
    shown: () => { ['3', '2', '1'].forEach((n, i) => later(i * 550, () => { count.textContent = n; play('tap'); })); later(1650, start); },
    left: () => { dead = true; timers.forEach(clearTimeout); },
  };
});
