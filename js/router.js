// Shows one screen at a time and loads its pictures first, so nothing pops in.
import { art, fitText, closeDialogs } from './ui.js';
import { hush, autoSay } from './voice.js';

const screens = {};
let current = null, turn = 0;
export const register = (name, make) => { screens[name] = make; };
export const currentName = () => current?.name;

const ready = new Map();
export function preload(names) {
  return Promise.all(names.map((n) => {
    if (!ready.has(n)) {
      const i = new Image();
      i.src = art(n);
      ready.set(n, i.decode().then(() => i, () => { ready.delete(n); return null; }));
    }
    return ready.get(n);
  }));
}
export const wide = () => document.documentElement.classList.contains('wide');
export const bgArt = (bg) => `bg_${bg}_${wide() ? 'w' : 't'}`;

// A screen is made by a function (params) => { el, assets, next, say, left, shown, resize }
export async function go(name, params = {}) {
  const my = ++turn;
  hush();
  const screen = await screens[name](params);
  await Promise.race([preload(screen.assets || []), new Promise((r) => setTimeout(r, 2500))]);
  if (my !== turn) { screen.left?.(); return; } // he tapped something else meanwhile
  current?.left?.();
  closeDialogs();
  current = Object.assign(screen, { name, params });
  document.getElementById('app').replaceChildren(screen.el);
  fitText(screen.el);
  screen.shown?.();
  if (screen.say) autoSay(screen.say);
  setTimeout(() => { if (my === turn) preload(screen.next || []); }, 300);
}

export function relayout() {
  if (!current) return;
  fitText(current.el);
  current.resize?.();
}
