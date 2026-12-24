// What every screen needs: the current player and the ways out.
import { go } from './router.js';
import { device, saveDevice, getPlayer, savePlayer } from './store.js';

let id = null;
export const ctx = {
  get player() { return id ? getPlayer(id) : null; },
  set(player) { id = player ? player.id : null; },
  save() { if (this.player) savePlayer(this.player); },
  // Remembers the open puzzle, so the game comes back to it if the app is closed.
  remember(game, level) { device.resume = game ? { id, game, level } : null; saveDevice(); },
  home: () => { ctx.remember(null); return ctx.player ? go('map') : go('who'); },
  exit: () => { ctx.save(); ctx.remember(null); ctx.set(null); return go('who'); },
};
