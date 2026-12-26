// Reads text aloud with a voice that lives on the device. Voices that need the internet are not used.
import { device } from './store.js';
import { zh } from './i18n.js';

const synth = window.speechSynthesis;
let voice = null;

// Devices list robot-like and joke voices next to the good ones. More points: sounds more like a person.
const ROBOT = /^(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|fred|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox)\b/i;
const NICE = /^(microsoft )?(samantha|ava|allison|zoe|susan|nicky|aria|zira|jenny|meijia|mei-jia|sinji|sin-ji|hanhan|yating|tracy|美佳|善怡)/i;
export function points(v) {
  const id = `${v.name} ${v.voiceURI}`;
  if (ROBOT.test(v.name) || /eloquence/i.test(v.voiceURI)) return -10;
  return (/premium/i.test(id) ? 8 : /enhanced|natural|neural/i.test(id) ? 6 : /siri/i.test(id) ? 5 : 0) + (NICE.test(v.name) ? 2 : 0) + (v.default ? 1 : 0) - (/super-compact/i.test(id) ? 1 : 0);
}
const best = (list) => list.map((v, i) => [points(v), -i, v]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).map((x) => x[2]);
const here = (test) => best((synth?.getVoices() || []).filter((v) => v.localService && test.test(v.lang)));
const MANDARIN = /^(zh|cmn)[-_](Hant[-_])?TW/i, CANTONESE = /^(yue|zh[-_](Hant[-_])?HK)/i;
// The kinds of Chinese this device can read aloud.
export const zhVoices = () => [['TW', '國語', MANDARIN], ['HK', '廣東話', CANTONESE]].filter(([, , test]) => here(test).length);

function listZh() {
  const tw = here(MANDARIN), hk = here(CANTONESE), any = here(/^(zh|cmn)/i);
  if (!device.zhVoice && tw.length && hk.length) device.zhVoice = navigator.languages?.some((l) => CANTONESE.test(l)) ? 'HK' : 'TW';
  const mine = device.zhVoice === 'HK' ? [hk, tw] : [tw, hk];
  const human = (l) => l.some((v) => points(v) >= 0);
  return mine.find(human) || (human(any) ? any : mine.find((l) => l.length) || any);
}
// The voices to choose from, best first. The robots are left out when there is something better.
export function voices() {
  const us = here(/^en[-_]US/i), all = zh() ? listZh() : us.some((v) => points(v) >= 0) ? us : here(/^en/i), good = all.filter((v) => points(v) >= 0);
  return good.length ? good : all;
}
const slot = () => (zh() ? 'pickZh' : 'pickEn');
export const chosen = () => voice?.voiceURI;
export function choose(uri) { device[slot()] = uri; find(); }
function find() {
  const list = voices();
  voice = list.find((v) => v.voiceURI === device[slot()]) || list[0] || null;
  document.documentElement.classList.toggle('no-voice', !voice);
}

export const findVoice = find;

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
  const u = new SpeechSynthesisUtterance(zh() ? text.replace(/×/g, '乘').replace(/−/g, '減') : text.replace(/×/g, ' by '));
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
