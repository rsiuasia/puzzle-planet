// Offline copy and updates. A new version downloads quietly. Then any refresh or new start shows it,
// and "Who's flying today?" shows it by itself. A running puzzle is never interrupted.
import { currentName } from './router.js';

let reg = null, fresh = false;

export async function startOffline() {
  if (!('serviceWorker' in navigator)) return;
  let had = !!navigator.serviceWorker.controller; // false on the very first visit, when there is nothing to update
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) { had = true; return; }
    fresh = true;
    if (currentName() === 'who' && !document.getElementById('over').children.length) useNewVersion();
  });
  try {
    reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch { /* the game still works, only not offline */ }
}

// "Who's flying today?" calls this when it opens.
export function useNewVersion() {
  if (fresh) { fresh = false; location.reload(); } else reg?.update().catch(() => {});
}
