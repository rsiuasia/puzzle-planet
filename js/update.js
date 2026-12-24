// Offline copy and updates. A new version waits until "Who's flying today?" is on screen.
let reg = null, switching = false;

export async function startOffline() {
  if (!('serviceWorker' in navigator)) return;
  try {
    reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (switching) location.reload(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch { /* the game still works, only not offline */ }
}

export function useNewVersion() {
  if (!reg?.waiting || !navigator.serviceWorker.controller || switching) return;
  switching = true;
  reg.waiting.postMessage('use-new-version');
}
