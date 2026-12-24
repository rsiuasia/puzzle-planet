// "Who's flying today?"
import { h, scene, img, face, icon, svg } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { allPlayers, MAX_PLAYERS, device, saveDevice } from '../store.js';
import { useNewVersion } from '../update.js';
import { gate } from './parents.js';
import { play } from '../sound.js';
import { t, lang, setLang } from '../i18n.js';
import { findVoice } from '../voice.js';

const logo = () => svg('<circle cx="26" cy="26" r="15" fill="#FFC93C"/><path d="M26 11a15 15 0 0 1 0 30 20 20 0 0 0 0-30Z" fill="#F0A21E"/><ellipse cx="26" cy="27" rx="24" ry="6" fill="none" stroke="#6FD6FF" stroke-width="4" transform="rotate(-18 26 27)"/>', 52, '0 0 52 52', 'logo');
const plus = () => svg('<circle cx="52" cy="52" r="50" fill="#FFC93C"/><path d="M52 28v48M28 52h48" stroke="#1B2559" stroke-width="11" stroke-linecap="round"/>', 104, '0 0 104 104', 'plus');

register('who', () => {
  const players = allPlayers();
  const card = (p) => h('button.card.pcard', { onclick: () => { play('tap'); ctx.set(p); go('map'); } },
    face(p), h('span.pinfo', h('span.pname.fit', p.name), h('span.pcoins', img('coin'), String(p.coins))), icon('play', 30));
  const speak = (id, label, tag) => h('button.lang', { lang: tag, 'aria-pressed': String(lang() === id), onclick: () => {
    if (lang() === id) return;
    device.lang = id; saveDevice(); setLang(id); findVoice(); play('tap'); go('who');
  } }, label);
  const inTab = navigator.standalone === false; // Safari tab on iPhone or iPad, not the Home Screen app
  const el = scene('moon', 'who.n' + players.length,
    h('div.whotop', h('div.brand', logo(), t('Puzzle Planet')), h('div.langs', { role: 'group', 'aria-label': 'Language 語言' }, speak('en', 'English', 'en'), speak('zh', '中文', 'zh-Hant')), h('button.grown', { onclick: () => gate(() => go('parents')) }, t('Grown-ups'))),
    h('h1.whotitle', t("Who's flying today?")),
    h('div.pcards', players.map(card),
      players.length < MAX_PLAYERS && h('button.newp', { onclick: () => { play('tap'); go('create'); } }, plus(), t('New explorer'))),
    inTab && h('div.card.tabcard', img('it_rocket'), h('span', players.length ? t('Add to Home Screen to play full screen. It keeps its own players.') : t('Add to Home Screen first, then make your explorer.'))),
    h('div.whoart', img('full_Hog_happy', 'hog', t('Captain Xiao Li')), img('rover', 'rov')));
  return {
    el, assets: [bgArt('moon'), 'coin', 'full_Hog_happy', 'rover', ...players.map((p) => 'av_helmet_' + p.helmet)],
    next: [bgArt('space'), 'pl_maze', 'pl_slide', 'pl_signal', 'pl_lineup', 'pl_copycat', 'pl_repair', 'pl_shop'],
    say: t("Who's flying today?"), shown: useNewVersion,
  };
});
