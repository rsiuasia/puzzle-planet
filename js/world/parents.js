// Grown-ups: opens after a multiplication question.
import { h, topbar, scene, face, img, icon, dialog, ask, fitText } from '../ui.js';
import { register, go } from '../router.js';
import { ctx } from '../ctx.js';
import { device, saveDevice, allPlayers, deletePlayer, makeBackup, readBackup, restoreBackup, getPlayer, FRIENDS, friendName, MAX_PLAYERS } from '../store.js';
import { say, zhVoices, findVoice, voices, chosen, choose } from '../voice.js';
import { play, unlockSound } from '../sound.js';
import { loadStories, storyOf, words } from './friends.data.js';
import { t, zh } from '../i18n.js';

export function gate(onpass) {
  let a, b, typed;
  const q = h('div.sum'), note = h('p.note', t('This part is for grown-ups.'));
  const fresh = () => { a = 12 + Math.floor(Math.random() * 8); b = 4 + Math.floor(Math.random() * 6); typed = ''; draw(); };
  const draw = () => q.replaceChildren(`${a} × ${b} = `, h('span.slot', typed || '?'));
  const check = () => {
    if (!typed) return;
    if (+typed === a * b) { d.close(); return onpass(); }
    note.textContent = t('Not quite. Here is a new one.');
    fresh();
  };
  const key = (label, act, cls = '') => h('button.key' + cls, { 'aria-label': typeof label === 'string' ? label : cls === '.ok' ? t('Check') : t('Delete'), onclick: act }, label);
  const digit = (n) => key(String(n), () => { if (typed.length < 3) typed += n; draw(); });
  const d = dialog([h('h2', t('Grown-ups')), note, q, h('div.keys', [1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit),
    key(icon('del', 32, 3), () => { typed = typed.slice(0, -1); draw(); }, '.del'), digit(0), key(icon('check', 34), check, '.ok'))], { cls: 'gate' });
  d.box.addEventListener('keydown', (e) => {
    if (/^\d$/.test(e.key) && typed.length < 3) { typed += e.key; draw(); }
    else if (e.key === 'Backspace') { typed = typed.slice(0, -1); draw(); }
    else if (e.key === 'Enter' && e.target === d.box) check();
  });
  fresh();
}

async function saveBackup() {
  const name = `puzzle-planet-backup-${new Date().toLocaleDateString('en-CA')}.json`;
  const file = new File([makeBackup()], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = h('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

const levelsDone = (p) => Object.values(p.levels).reduce((s, g) => s + Object.keys(g).length, 0);
const facts = (p) => t('{coins} coins, {levels} levels', { coins: p.coins, levels: levelsDone(p) });

async function restoreFrom(file) {
  const b = readBackup(await file.text());
  const say1 = (title, text) => { const d = dialog([h('h2', title), h('p', text), h('div.row', h('button.plain.dark', { onclick: () => d.close() }, t('OK')))], { cls: 'confirm' }); };
  if (!b) return say1(t('This file does not work'), t('It is not a Puzzle Planet backup, or it is damaged. Nothing was changed.'));
  const total = new Set([...allPlayers(), ...b.players].map((p) => p.id)).size;
  const when = new Date(b.saved);
  const row = (p) => {
    const old = getPlayer(p.id);
    return h('div.prow', face(p), h('span.grow', h('b', p.name), h('small', facts(p)), h('small', old ? t('Replaces {name} ({facts})', { name: old.name, facts: facts(old) }) : t('New on this device'))));
  };
  const full = total > MAX_PLAYERS;
  const d = dialog([h('h2', t('Restore this backup?')), !Number.isNaN(+when) && h('p', t('Saved {when}', { when: when.toLocaleString(zh() ? 'zh-TW' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }) })), h('div.scroll.short', b.players.map(row)),
    full && h('p.warn', t('That would make {total} players. There is room for {max}. Delete a player first.', { total, max: MAX_PLAYERS })),
    h('div.row', h('button.plain', { onclick: () => d.close() }, t('Cancel')), !full && h('button.plain.dark', { onclick: () => { restoreBackup(b); d.close(); go('parents'); } }, t('Restore')))], { cls: 'confirm' });
}

function editNames() {
  const field = (f) => h('label.frow', img(`head_${f}_happy`), h('input', { type: 'text', maxlength: '14', value: friendName(f), 'aria-label': f, autocomplete: 'off', spellcheck: 'false',
    onchange: (e) => { const v = e.target.value.trim(); if (v && v !== f) device.names[f] = v; else delete device.names[f]; e.target.value = friendName(f); saveDevice(); }, onblur: () => window.scrollTo(0, 0) }));
  const d = dialog([h('h2', t('Friend names')), h('div.scroll', FRIENDS.map(field)), h('div.row', h('button.plain.dark', { onclick: () => { document.activeElement?.blur?.(); d.close(); } }, t('Done')))], { cls: 'confirm', tapOut: false });
}

register('parents', async () => {
  await loadStories();
  const players = allPlayers();
  const talks = players.filter((p) => p.talk && storyOf(p.talk.id)).sort((a, b) => (a.talk.day < b.talk.day ? 1 : -1));
  const remove = async (p) => {
    if (!await ask(t('Delete {name}?', { name: p.name }), t('{facts} will be deleted from this device.', { facts: facts(p) }), t('Delete'), t('Keep'), { danger: true })) return;
    if (!await ask(t('Are you sure?'), t('This cannot be undone. Save a backup first if you may want {name} back.', { name: p.name }), t('Delete forever'), t('Keep'), { danger: true })) return;
    if (ctx.player?.id === p.id) ctx.set(null);
    deletePlayer(p.id); go('parents');
  };
  const row = (p) => h('div.prow', face(p), h('span.grow.fit', p.name), h('button.plain', { onclick: () => go('create', { edit: p.id }) }, t('Edit')), h('button.plain.danger', { onclick: () => remove(p) }, t('Delete')));
  const check = (label, key, after) => h('label.opt', label, h('input', { type: 'checkbox', checked: !!device[key], onchange: (e) => { device[key] = e.target.checked; saveDevice(); after?.(); } }));
  // Chinese can be read in Mandarin or in Cantonese, if this device has both voices.
  const kinds = zhVoices(), spoken = zh() && kinds.length > 1 && h('div.opt', t('Chinese voice'), h('span.btns', kinds.map(([id, label]) => h('button.plain' + (device.zhVoice === id ? '.dark' : ''), { onclick: () => { device.zhVoice = id; saveDevice(); findVoice(); say(t('Voice is on.')); go('parents'); } }, label))));
  // Every voice sounds different, so let them listen and choose.
  const list = voices(), who = list.length > 1 && h('label.opt', t('Who reads aloud'), h('select.plain', { onchange: (e) => { choose(e.target.value); saveDevice(); say(t('Hello! I read the puzzles to you.')); } },
    list.map((v) => h('option', { value: v.voiceURI, selected: v.voiceURI === chosen() }, v.name))));
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) restoreFrom(f); } });
  const sec = (area, title, ...kids) => h('section.' + area, h('h2', title), ...kids);

  const el = scene(null, 'parents', topbar(ctx, { title: t('Grown-ups'), back: () => go('who'), coins: false, cls: 'left' }),
    h('div.scroll.pgrid',
      h('div.pc', sec('s-players', t('Players'), players.length ? players.map(row) : h('p', t('No players yet.'))),
        sec('s-backup', t('Backup'), h('p', t('Progress stays on this device. Save a file to keep it safe or move it to your other device.')), h('div.btns', h('button.plain.dark', { onclick: saveBackup, disabled: !players.length }, t('Save backup')), h('button.plain', { onclick: () => file.click() }, t('Restore')), file))),
      h('div.pc', sec('s-talk', t('Talk about it'), talks.length ? talks.map((p) => h('p', players.length > 1 && h('b', p.name + t(': ')), words(storyOf(p.talk.id).talk))) : h('p', t('After each friend story, a question for you to talk about will show here.'))),
        sec('s-sound', t('Sound'), check(t('Voice'), 'voice', () => { if (device.voice) say(t('Voice is on.')); }), check(t('Sound effects'), 'sound', () => { unlockSound(); play('coin'); }),
          spoken, who, h('label.opt', t('Voice speed'), h('input', { type: 'range', min: '0.6', max: '1.35', step: '0.05', value: String(device.rate), onchange: (e) => { device.rate = +e.target.value; saveDevice(); say(t('This is how fast I talk.')); } }))),
        sec('s-friends', t('Friends'), h('div.prow', img('head_Isaac_happy', 'fh'), h('span.grow', t('7 friends')), h('button.plain', { onclick: editNames }, t('Edit names'))), check(t('Unlock all levels'), 'unlockAll')))));
  return { el, assets: ['head_Isaac_happy', ...players.map((p) => 'av_helmet_' + p.helmet)], next: FRIENDS.map((f) => `head_${f}_happy`), shown: () => fitText(el) };
});
