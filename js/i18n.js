// The language of the game: 'en' or 'zh' (traditional Chinese). The English words are the keys, the Chinese ones are in i18n.zh.js.
import { ZH } from './i18n.zh.js';

let now = 'en';
export const missing = new Set(); // for tools/validate.mjs
export const lang = () => now;
export const zh = () => now === 'zh';
export function setLang(l) {
  now = l === 'zh' ? 'zh' : 'en';
  if (typeof document === 'undefined') return;
  document.documentElement.lang = zh() ? 'zh-Hant' : 'en';
  const turn = document.querySelector('#turn p');
  if (turn) turn.textContent = t('Turn your phone');
}

// t('Hello, {name}!', { name })
export function t(text, vars) {
  let out = text;
  if (zh()) { if (text in ZH) out = ZH[text]; else missing.add(text); }
  return vars ? out.replace(/\{(\w+)\}/g, (all, k) => (k in vars ? vars[k] : all)) : out;
}
export const join = (...parts) => parts.filter(Boolean).join(zh() ? '' : ' '); // sentences
export const list = (words) => words.join(zh() ? '、' : ', ');
export const end = (text) => text + (zh() ? '。' : '.');
