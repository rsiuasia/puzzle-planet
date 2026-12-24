// Starts the game.
import { go, relayout } from './router.js';
import { loadAll, device, warnings, getPlayer } from './store.js';
import { ctx } from './ctx.js';
import { gameOf } from './levels.js';
import { startVoice, unlockVoice, hush } from './voice.js';
import { unlockSound } from './sound.js';
import { dialog, h } from './ui.js';
import { startOffline } from './update.js';
import './world/who.js';
import './world/create.js';
import './world/map.js';
import './world/parents.js';
import './world/hangar.js';
import './world/space.js';
import './world/bank.js';
import './world/passport.js';
import './world/friends.js';
import './games/maze.js';
import './games/slide.js';
import './games/signal.js';
import './games/lineup.js';
import './games/copycat.js';
import './games/memory.js';
import './games/repair.js';
import './games/jigsaw.js';
import './games/shop.js';
import { t, setLang } from './i18n.js';

const root = document.documentElement;
function layout() {
  const w = window.innerWidth, hh = window.innerHeight;
  root.classList.toggle('wide', w > hh);
  root.classList.toggle('tall', w <= hh);
  root.classList.toggle('turned', w > hh && hh < 500);
}
layout();
let frame = 0;
const onsize = () => {
  if (/^(INPUT)$/.test(document.activeElement?.tagName) && document.activeElement.type === 'text') return; // the keyboard is open
  layout(); cancelAnimationFrame(frame); frame = requestAnimationFrame(relayout);
};
window.addEventListener('resize', onsize);

// Keep the page still: no zoom, no rubber band, no long-press menu.
const mayScroll = (t) => t.closest?.('.scroll, input');
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1 || !mayScroll(e.target)) e.preventDefault(); }, { passive: false });
for (const t of ['gesturestart', 'dblclick', 'dragstart']) document.addEventListener(t, (e) => e.preventDefault());
document.addEventListener('touchstart', () => {}, { passive: true }); // Safari shows a pressed button only when the page listens to touches
document.addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });

// iPhone and iPad allow sound only after a tap.
document.addEventListener('pointerup', () => { unlockSound(); unlockVoice(); }, { once: true });
document.addEventListener('pointerup', unlockSound);
document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });

let warned = false;
warnings.full = () => {
  if (warned) return;
  warned = true;
  const d = dialog([h('h2', t('Saving does not work')), h('p', t('This device cannot save right now. Ask a grown-up to free some space or turn off Private Browsing.')), h('div.row', h('button.plain.dark', { onclick: () => d.close() }, t('OK')))], { cls: 'confirm' });
};

loadAll();
setLang(device.lang);
startVoice();
navigator.storage?.persist?.().catch(() => {});

(async () => {
  const back = device.resume, player = back && getPlayer(back.id);
  await Promise.race([document.fonts.load('600 20px Fredoka'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  if (player && (gameOf(back.game)?.ready || back.game === 'jigsaw') && player.puzzles[`${back.game}:${back.level}`]) {
    ctx.set(player);
    await go(back.game, { level: back.level }); // the puzzle he was in when the app closed
  } else await go('who');
  await startOffline();
})();
