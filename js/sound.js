// Small sounds made with Web Audio. No sound files.
import { device } from './store.js';

let ctx = null;
export function unlockSound() {
  if (!device.sound) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx ||= new AC();
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
}

function tone(freq, at, len, { type = 'sine', vol = 0.12, to = freq } = {}) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + len + 0.02);
}
const SOUNDS = {
  tap: () => tone(520, 0, 0.07, { to: 680, vol: 0.07 }),
  step: () => tone(300, 0, 0.06, { to: 360, vol: 0.05, type: 'triangle' }),
  pick: () => { tone(880, 0, 0.12); tone(1320, 0.08, 0.18); },
  slide: () => tone(640, 0, 0.26, { to: 300, vol: 0.05 }),
  stop: () => tone(170, 0, 0.12, { to: 90, type: 'triangle', vol: 0.13 }),
  crack: () => { tone(1500, 0, 0.05, { to: 700, type: 'square', vol: 0.03 }); tone(1100, 0.06, 0.07, { to: 400, type: 'square', vol: 0.03 }); },
  coin: () => { tone(988, 0, 0.08, { vol: 0.08 }); tone(1319, 0.07, 0.2, { vol: 0.08 }); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.28)),
};
export function play(name) {
  if (!device.sound) return;
  unlockSound();
  if (ctx) try { SOUNDS[name](); } catch { /* a missing sound must never stop the game */ }
}
