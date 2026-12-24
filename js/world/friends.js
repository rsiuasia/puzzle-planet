// Friends: the friends page, a story (Look, Ask, Help), the gift stories, and asking a friend for help with a puzzle.
import { h, scene, topbar, img, icon, button, speaker, speech } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { FRIENDS, friendName, PART_COST } from '../store.js';
import { gameOf } from '../levels.js';
import { rng } from '../rng.js';
import { play } from '../sound.js';
import { autoSay } from '../voice.js';
import { today } from './bank.data.js';
import { partOf, partPic } from './rocket.data.js';
import { choicePic, heartRow, isDrawn } from './friends.art.js';
import { PLANET, GOOD_AT, ENOUGH, MOST, loadStories, storyOf, words, hearts, giftSize, needsHelp, resting, lastHelp } from './friends.data.js';
import { t, join } from '../i18n.js';

const head = (f, mood) => `head_${f}_${mood}`;
const row = (p, f, fresh) => heartRow(hearts(p, f), t('{n} of 5 hearts', { n: hearts(p, f) }), fresh);
export const openStory = () => go(storyOf(ctx.player.help.id).feeling === 'gift' ? 'gift' : 'story');

// ---- My friends ----
register('friends', async () => {
  await loadStories();
  const p = ctx.player, now = needsHelp(p), need = now && storyOf(now.id);
  ctx.save();
  const mood = (f) => (need?.friend !== f ? 'happy' : { sick: 'sick', angry: 'angry', scared: 'scared' }[need.feeling] || 'sad');
  const tap = (f) => {
    play('tap');
    if (need?.friend === f) return openStory();
    const n = hearts(p, f), text = join(t('Hi, {name}!', { name: p.name }), n >= ENOUGH ? t('Is a puzzle hard? Tap Ask a friend. I will help you!') : t('Come and play at {planet}!', { planet: t(gameOf(PLANET[f]).name) }));
    speech(head(f, 'happy'), text); autoSay(text);
    return null;
  };
  const card = (f) => h('button.card.fcard', { onclick: () => tap(f) }, img(head(f, mood(f))), h('span.fname', h('b', friendName(f)), h('small', t(gameOf(PLANET[f]).name))), row(p, f), need?.friend === f && h('span.fneeds', t('Needs help')));
  return {
    el: scene('meadow', 'friendly.fpage', topbar(ctx, { title: t('My friends'), back: () => go('map') }), h('div.fgrid', FRIENDS.map(card))),
    say: t('My friends'), assets: [bgArt('meadow'), 'coin', ...FRIENDS.map((f) => head(f, mood(f)))],
  };
});

// ---- One story ----
const FACES = { sad: ['sad', 'angry', 'scared', 'happy'], left: ['left', 'angry', 'scared', 'happy'], sick: ['sick', 'angry', 'scared', 'happy'] };
const FEEL = { sad: 'Sad', angry: 'Angry', scared: 'Scared', happy: 'Happy', sick: 'Sick', left: 'Left out' };
const facesOf = (s) => FACES[s.feeling === 'long' ? 'sad' : s.feeling] || FACES.sad;
const faceArt = (s, x) => (s.feeling === 'sick' ? head(s.friend, x) : 'face_' + (x === 'left' ? 'sad' : x));
export function bigArt(s) { // the friend in the story
  if (s.id === 'isaac_game') return 'full_Isaac_down'; // without the ice cone
  if (s.id === 'elena_sick') return 'full_Elena_sick';
  return ['angry', 'scared', 'sick'].includes(s.feeling) ? head(s.friend, s.feeling) : `full_${s.friend}_sad`;
}
const sayCard = (text, extra) => h('div.card.fsay', speaker(text), h('span', text, extra));
const picture = (name, alt) => h('div.fpic' + (name.startsWith('head_') ? '.fhead' : ''), img(name, '', alt));
const steps = (now) => h('div.fsteps', [t('Look'), t('Ask'), t('Help')].map((x, i) => h('span' + (i < now ? '.past' : i === now ? '.now' : ''), i < now && icon('check', 20, 5), x)));

register('story', async () => {
  await loadStories();
  const p = ctx.player, st = p.help, s = storyOf(st.id), f = s.friend, name = friendName(f), look = words(s.look), feel = s.feeling === 'long' ? 'sad' : s.feeling;
  const mix = (list, k) => rng(+st.day.replaceAll('-', '') + k * 7 + s.id.length).shuffle(list.map((_, i) => i)); // the same order all day
  const right = h('div.fcol'), title = h('h1.fit'), sub = h('div.sub');
  let line = look;
  const bar = topbar(ctx, { title: name, sub: 'x', back: () => go('friends') });
  bar.querySelector('.title').replaceChildren(title, sub);
  const later = () => { play('tap'); st.later = true; ctx.save(); go('map'); }; // always fine
  const out = (i) => st.out.includes(i);
  const wrong = (i, text) => { st.out.push(i); play('tryagain'); ctx.save(); draw(text); autoSay(text); };
  const forward = (text) => { st.step++; st.out = []; play('pick'); ctx.save(); draw(text); autoSay(join(text, right.querySelector('.fask').textContent)); };

  function draw(text) {
    line = text || line;
    title.textContent = st.step ? words(s.title) : name;
    sub.replaceChildren(steps(st.step));
    const view = [lookAt, askIt, helpIt][st.step]();
    right.replaceChildren(sayCard(line), h('div.fask', view.ask), view.el, h('button.notnow', { onclick: later }, t('Not now')));
    if (st.step === 1) right.classList.add('asks'); else right.classList.remove('asks');
  }
  function lookAt() {
    const tap = (x, i) => (x === feel ? forward(look) : wrong(i, st.out.length ? join(look, t('How does that feel?')) : t('Look at the face again. {look}', { look })));
    return { ask: t('How does {name} feel?', { name }), el: h('div.fpicks.faces', facesOf(s).map((x, i) => h('button.card.fpick' + (out(i) ? '.gone' : ''), { disabled: out(i), onclick: () => tap(x, i) }, img(faceArt(s, x), 'cface'), t(FEEL[x])))) };
  }
  function askIt() {
    const tap = (i) => { const a = s.ask[i], text = words(a.reply); if (!a.kind) return wrong(i, text); st.told = i; return forward(text); };
    return { ask: t('What will you ask {name}?', { name }), el: h('div.fasks', mix(s.ask, 1).map((i) => h('button.card.fpick' + (out(i) ? '.gone' : ''), { disabled: out(i), onclick: () => tap(i) }, words(s.ask[i].text)))) };
  }
  function helpIt() {
    const tap = (i) => {
      const a = s.help[i];
      if (!a.ok) return wrong(i, words(a.reply));
      p.hearts[f] = Math.min(MOST, hearts(p, f) + 1); p.tales[s.id] = today(); p.talk = { id: s.id, day: today() }; st.done = true;
      ctx.save(); play('heart');
      return go('helped', { id: s.id, k: i });
    };
    return { ask: st.out.length ? words(s.hint) : t('What could you do for {name}?', { name }),
      el: h('div.fpicks', mix(s.help, 2).map((i) => h('button.card.fpick' + (out(i) ? '.gone' : ''), { disabled: out(i), onclick: () => tap(i) }, choicePic(s.help[i].pic), words(s.help[i].text)))) };
  }
  if (st.step === 2) line = words(s.ask[st.told].reply);
  draw();
  const pics = [...s.help.map((x) => x.pic).filter((x) => !isDrawn(x)), ...facesOf(s).map((x) => faceArt(s, x))];
  return {
    el: scene('meadow', 'friendly.story', bar, h('div.fcols', picture(bigArt(s), name), right)),
    say: join(line, right.querySelector('.fask').textContent), assets: [bgArt('meadow'), 'coin', bigArt(s), ...pics], next: [`full_${f}_happy`],
  };
});

register('helped', async ({ id, k }) => {
  await loadStories();
  const p = ctx.player, s = storyOf(id), f = s.friend, name = friendName(f), text = words(s.help[k].reply), n = hearts(p, f);
  const pic = s.feeling === 'long' ? head(f, 'calm') : id === 'elena_sick' && k === 0 ? 'full_Elena_calm' : `full_${f}_happy`;
  const trust = t('{name} trusts you more', { name });
  return {
    el: scene('meadow', 'friendly.helped', topbar(ctx, { title: words(s.end), back: () => go('map') }), h('div.fcols', picture(pic, name), h('div.fcol', sayCard(text),
      s.note && h('div.card.fnote', words(s.note)), h('div.card.ftrust', row(p, f, n - 1), trust), button(t('Back to the stars'), { kind: 'gold', cls: 'big', onclick: () => go('map') })))),
    say: join(text, s.note && words(s.note)), assets: [bgArt('meadow'), 'coin', pic],
  };
});

// ---- A friend needs something big: both choices are okay ----
register('gift', async () => {
  await loadStories();
  const p = ctx.player, s = storyOf(p.help.id), f = s.friend, name = friendName(f), n = s.coins ? giftSize(p.coins) : 0, text = words(s.look);
  const part = partOf(p.rocket.goal), to = p.rocket[part.id] + 1, cost = PART_COST[to];
  const result = (who, have) => [
    h('div.fres', img(head(f, 'happy')), h('span', who)),
    s.coins && h('div.fres', img('coin'), h('span', have === p.coins ? t('You keep {n} coins', { n: have }) : t('You will have {n} coins', { n: have }))),
    s.coins && cost && h('div.fres', img(partPic(part.id, to)), h('span', have < cost ? t('{part}: {n} more to go', { part: t(part.name), n: cost - have }) : t('{part}: you have enough', { part: t(part.name) }))),
  ];
  const choose = (gave) => {
    if (p.help.done) return;
    if (gave) p.coins -= n;
    p.help.done = true; p.talk = { id: s.id, day: today() };
    ctx.save(); play('pick');
    go('gave', { id: s.id, gave, n });
  };
  const side = (who, have, label, gave) => h('div.card.fside', h('div.fresults', result(who, have)), button(label, { kind: 'dark', onclick: () => choose(gave) }));
  const big = `full_${f}_sad`, art = f === 'Isaac' ? 'full_Isaac_down' : big, thing = { ryan_rover: 'rover_broken', elena_telescope: 'it_telescope' }[s.id];
  return {
    el: scene('meadow', 'friendly.gift', topbar(ctx, { title: words(s.title), back: () => go('friends') }), h('div.fcols', h('div.fpic.fduo', img(art, '', name), thing && img(thing, 'thing')), h('div.fcol', sayCard(text), h('div.fask', t('Both choices are okay. You decide.')),
      h('div.fsides', side(words(s.yes), p.coins - n, words(s.give, n), true), side(words(s.no), p.coins, t('Not this time'), false))))),
    say: join(text, t('Both choices are okay. You decide.')), assets: [bgArt('meadow'), 'coin', art, head(f, 'happy'), thing, cost && partPic(part.id, to)].filter(Boolean), next: [bgArt('night'), 'house', `full_${f}_happy`, 'face_happy', 'face_calm', 'face_sad'],
  };
});

register('gave', async ({ id, gave, n }) => {
  await loadStories();
  const s = storyOf(id), f = s.friend, text = words(gave ? s.gave : s.kept, n), home = id === 'ryan_rover', pic = home ? 'house' : `full_${f}_happy`;
  const part = partOf(ctx.player.rocket.goal), cost = PART_COST[ctx.player.rocket[part.id] + 1], small = gave && n && ctx.player.coins < cost ? t('Your rocket part will take a little longer.') : '';
  const feel = (x, label) => h('button.card.fpick', { onclick: () => { play('tap'); const thanks = t('Thank you for telling me. Every feeling is okay.'); speech('full_Hog_happy', thanks, t('Back to the stars'), () => go('map')); autoSay(thanks); } }, img('face_' + x, 'cface'), label);
  return {
    el: scene('night', 'gave', topbar(ctx, { title: words(s.end), back: () => go('map') }), h('div.fcols', h('div.fpic' + (home ? '.fhouse' : ''), img(pic, '', friendName(f))), h('div.fcol',
      sayCard(text, small && h('small', small)), h('div.fask', t('How do you feel now?')), h('div.ffeel', feel('happy', t('Happy')), feel('calm', t('Calm')), feel('sad', t('A bit sad')))))),
    say: join(text, small, t('How do you feel now?')), assets: [bgArt('night'), 'coin', pic, 'face_happy', 'face_calm', 'face_sad'], next: ['full_Hog_happy'],
  };
});

// ---- Ask a friend for help with a puzzle ----
register('askfriend', async ({ game, level }) => {
  await loadStories();
  const p = ctx.player, own = gameOf(game).friend, text = t('Everyone needs help sometimes. Who will you ask?');
  needsHelp(p); ctx.save();
  // The friend of this planet first, then the friends with the most hearts.
  const list = [own, ...FRIENDS.filter((f) => f !== own).sort((a, b) => hearts(p, b) - hearts(p, a))].filter(Boolean).slice(0, 4);
  const can = (f) => hearts(p, f) >= ENOUGH && !resting(p, f), best = list.find(can);
  const tap = (f) => {
    play('tap');
    if (can(f)) return go(game, { level, help: f });
    const no = resting(p, f) ? t('I need to rest today. Ask me again tomorrow!') : t('We are still getting to know each other. You can do it! Try again and look closely.');
    speech(head(f, resting(p, f) ? 'calm' : 'happy'), no); autoSay(no);
    return null;
  };
  const card = (f) => h('button.card.acard' + (f === best ? '.best' : '') + (can(f) ? '' : '.cannot'), { onclick: () => tap(f) }, img(head(f, 'happy')), h('span.fname', h('b', friendName(f)), h('small', resting(p, f) ? t('Resting today') : t(GOOD_AT[f]))), row(p, f));
  return {
    el: scene('meadow', 'friendly.askpage', topbar(ctx, { title: t('Ask a friend'), back: () => go(game, { level }) }), h('div.abox', h('div.fask', text), h('div.agrid', list.map(card)), h('div.afoot', t('Friends with 2 or more hearts can help you.')))),
    say: text, assets: [bgArt('meadow'), 'coin', ...list.map((f) => head(f, 'happy'))],
  };
});

// The button in a puzzle. busy() is true while the puzzle is finished or something moves.
export function askButton(game, level, busy) {
  return h('button.askb', { 'aria-label': t('Ask a friend'), onclick: () => { if (busy()) return; play('tap'); ctx.save(); go('askfriend', { game, level }); } }, img(head(gameOf(game).friend || 'Isaac', 'happy')), h('span.wideonly', t('Ask a friend')));
}
export async function thanksFrom(f) { await loadStories(); const s = lastHelp(ctx.player, f); return join(s && words(s.back), t('Now let me help you!')); }
// The friend says why he comes, then gives the hint.
export async function friendHelps(f, hint) { const text = await thanksFrom(f); speech(head(f, 'happy'), text, t('Thank you!'), hint); autoSay(text); }
// The talking line with the friend's face.
export const friendBar = (f, text) => h('div.bar.try.fbar', { role: 'status' }, img(head(f, 'happy'), 'hog'), h('span.bartext', text));
