// Make a new explorer, or change one (from Grown-ups).
import { h, scene, topbar, body, icon, button, fitText } from '../ui.js';
import { register, go, bgArt } from '../router.js';
import { ctx } from '../ctx.js';
import { addPlayer, savePlayer, getPlayer, COLORS } from '../store.js';
import { t } from '../i18n.js';

const HEX = { red: '#FF6B57', teal: '#2FC4B2', yellow: '#FFC93C', blue: '#5B8DEF', pink: '#E58ACB', green: '#8FCB5E' };
let draft = null; // kept while the app is open, so a turn of the screen or a wrong tap loses nothing

register('create', ({ edit } = {}) => {
  const old = edit && getPlayer(edit);
  const d = old ? { name: old.name, helmet: old.helmet, suit: old.suit, rover: old.rover } : (draft ||= { name: '', helmet: 'red', suit: 'blue', rover: '' });
  if (!old && ['', 'Bolt', '閃電'].includes(d.rover)) d.rover = t('Bolt');
  const leave = () => go(old ? 'parents' : 'who');

  const hello = h('div.hello.fit'), who = h('div.bodybox');
  const save = button(old ? t('Save') : t('Blast off!'), { kind: 'gold', cls: 'big', onclick: () => {
    d.name = d.name.trim(); d.rover = d.rover.trim() || t('Bolt');
    if (!d.name) return name.focus();
    if (old) { savePlayer({ ...old, ...d }); return go('parents'); }
    ctx.set(addPlayer(d)); draft = null; go('map');
  } });
  const show = () => {
    hello.textContent = d.name.trim() ? t('Hello, {name}!', { name: d.name.trim() }) : t('Hello, explorer!');
    who.replaceChildren(body(d));
    save.classList.toggle('dim', !d.name.trim());
    fitText(el);
  };
  const field = (key, holder) => h('input', { type: 'text', value: d[key], maxlength: '14', placeholder: holder, autocomplete: 'off', autocorrect: 'off', autocapitalize: 'words', spellcheck: 'false', enterkeyhint: 'done',
    oninput: (e) => { d[key] = e.target.value; show(); }, onkeydown: (e) => { if (e.key === 'Enter') e.target.blur(); }, onblur: () => window.scrollTo(0, 0) });
  const name = field('name', t('Type a name')), rover = field('rover', t('Bolt'));
  const swatches = (key, label) => {
    const row = h('div.swatches', COLORS.map((c) => h('button.sw', { 'aria-label': t(c), 'aria-pressed': String(d[key] === c), onclick: (e) => {
      d[key] = c;
      for (const b of row.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      show();
    } }, h('i', { style: { background: HEX[c] } }, icon('check', 32)))));
    return h('fieldset', h('legend', label), row);
  };
  const el = scene('moon', 'create', topbar(ctx, { title: old ? t('Change explorer') : t('New explorer'), back: leave, home: false, coins: false, exit: false, cls: 'left' }),
    h('div.cols', h('div.me', who, hello), h('div.card.form', h('label', h('span', t('What should we call you?')), name),
      swatches('helmet', t('Helmet')), swatches('suit', t('Suit')), h('label', h('span', t('Name your rover')), rover)), save));
  return { el, shown: show, assets: [bgArt('moon'), 'av_helmet_' + d.helmet, 'av_suit_' + d.suit], next: COLORS.flatMap((c) => ['av_helmet_' + c, 'av_suit_' + c]) };
});
