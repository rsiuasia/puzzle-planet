// Reads text aloud with a voice that lives on the device. Voices that need the internet are not used.
import { device } from './store.js';

const synth = window.speechSynthesis;
let voice = null;

function find() {
  const list = (synth?.getVoices() || []).filter((v) => v.localService && /^en/i.test(v.lang));
  const us = list.filter((v) => /^en[-_]US/i.test(v.lang));
  voice = us.find((v) => /samantha|ava|allison|zira|aria/i.test(v.name)) || us.find((v) => v.default) || us[0] || list[0] || null;
  document.documentElement.classList.toggle('no-voice', !voice);
}

export function startVoice() {
  if (!synth) { document.documentElement.classList.add('no-voice'); return; }
  // iOS fills the list a little late, so look a few times before hiding the speaker buttons.
  let tries = 0;
  const look = () => { find(); if (!voice && tries++ < 20) setTimeout(look, 300); };
  if (synth.getVoices().length) find(); else setTimeout(look, 300);
  synth.addEventListener?.('voiceschanged', find);
}

export function say(text) {
  if (!synth || !text) return;
  if (!voice) find();
  if (!voice) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/×/g, ' by '));
  u.voice = voice; u.lang = voice.lang; u.rate = device.rate;
  synth.speak(u);
}
export const autoSay = (text) => { if (device.voice) say(text); };
export const hush = () => synth?.cancel();

// iOS only speaks after a tap. A silent word on the first tap opens the way for automatic reading.
export function unlockVoice() {
  if (!synth || !device.voice) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  synth.speak(u);
}
