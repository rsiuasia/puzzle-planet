// Small drawings for the choices in the friend stories. Names with it_, head_ or face_ are pictures in art/.
import { img, svg } from '../ui.js';

const line = (d, w = 5, c = '#5B8DEF') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const bubble = '<path d="M14 12h52q8 0 8 8v26q0 8-8 8H38L22 70V54h-8q-8 0-8-8V20q0-8 8-8Z" fill="#5B8DEF"/>';
const heart = (x, y, k, c = '#E8483F') => `<path transform="translate(${x} ${y}) scale(${k})" d="M12 21C4 15 1 11 1 7a6 6 0 0 1 11-3.500A6 6 0 0 1 23 7c0 4-3 8-11 14Z" fill="${c}"/>`;
const person = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFD9B8"/><path d="M${x - r * 1.5} 72v-${70 - y - r * 1.1}q0-${r} ${r * 1.5}-${r}t${r * 1.5} ${r}v${70 - y - r * 1.1}Z" fill="${c}"/>`;
const DRAWN = {
  soup: '<path d="M28 14q-6 7 0 13M42 10q-6 8 0 15M56 14q-6 7 0 13" fill="none" stroke="#C9D3F2" stroke-width="4" stroke-linecap="round"/><path d="M8 36h64q-2 34-32 34T8 36Z" fill="#FF9A3C"/><path d="M40 36h32q-2 34-32 34 14-10 0-34Z" fill="#E87E1E"/><ellipse cx="40" cy="36" rx="32" ry="7" fill="#FFE08A"/>',
  card: '<rect x="10" y="14" width="60" height="52" rx="7" fill="#FFF" stroke="#AEBBE6" stroke-width="4"/><path d="M40 56C26 46 21 40 21 33a9.500 9.500 0 0 1 19-4 9.500 9.500 0 0 1 19 4c0 7-5 13-19 23Z" fill="#E8483F"/>',
  book: '<path d="M40 22Q24 10 6 16v46q18-6 34 6 16-12 34-6V16Q56 10 40 22Z" fill="#5B8DEF"/><path d="M40 22Q26 13 12 18v38q15-4 28 5 13-9 28-5V18Q54 13 40 22Z" fill="#FFF"/><path d="M40 22v39M19 28q8-1 14 3M19 38q8-1 14 3M61 28q-8-1-14 3M61 38q-8-1-14 3" fill="none" stroke="#AEBBE6" stroke-width="3" stroke-linecap="round"/>',
  ball: '<circle cx="40" cy="42" r="30" fill="#5B8DEF"/><path d="M12 32q28 16 56 0M12 54q28-16 56 0" fill="none" stroke="#FFF" stroke-width="6"/><path d="M40 12q14 30 0 60" fill="none" stroke="#FFC93C" stroke-width="6"/>',
  listen: bubble + heart(26, 20, 1.15, '#FFF'),
  talk: bubble + '<g fill="#FFF"><circle cx="25" cy="33" r="5"/><circle cx="40" cy="33" r="5"/><circle cx="55" cy="33" r="5"/></g>',
  shout: '<path d="M8 32h14l30-18v46L22 44H8Z" fill="#FF9A3C"/><path d="M14 44h10l4 20H18Z" fill="#E87E1E"/>' + line('M62 24l10-6M64 37h11M62 50l10 6', 5, '#4A5796'),
  sit: person(26, 28, 12, '#5B8DEF') + person(56, 28, 12, '#FFC93C') + heart(32, 4, 0.7),
  grownup: person(30, 20, 13, '#5B8DEF') + person(62, 40, 9, '#FF9A3C'),
  room: '<circle cx="40" cy="40" r="25" fill="none" stroke="#C9D3F2" stroke-width="5"/><g fill="#5B8DEF"><circle cx="40" cy="14" r="9"/><circle cx="64" cy="31" r="9"/><circle cx="16" cy="31" r="9"/><circle cx="25" cy="61" r="9"/></g><circle cx="55" cy="61" r="9" fill="#FFC93C"/>',
  point: '<circle cx="40" cy="40" r="28" fill="#C9D3F2"/>' + line('M28 50q12-10 24 0', 5, '#4A5796') + '<circle cx="30" cy="33" r="4" fill="#4A5796"/><circle cx="50" cy="33" r="4" fill="#4A5796"/>',
  breathe: line('M8 30h40q10 0 10-9t-9-9-9 8') + line('M8 43h54q10 0 10 9t-9 9-9-8') + line('M8 56h30', 5, '#A9C4F7'),
  blocks: '<rect x="10" y="44" width="28" height="28" rx="5" fill="#5B8DEF"/><rect x="42" y="44" width="28" height="28" rx="5" fill="#FF9A3C"/><rect x="26" y="13" width="28" height="28" rx="5" fill="#FFC93C"/>',
  pencil: '<rect x="8" y="16" width="50" height="54" rx="6" fill="#FFF" stroke="#AEBBE6" stroke-width="4"/>' + line('M18 56q8-18 16-6t14-12', 4) + '<path d="M44 40L66 12l9 7-22 28-11 4Z" fill="#FFC93C"/><path d="M44 40l9 7-11 4Z" fill="#4A5796"/>',
  paper: '<path d="M16 8h34l16 16v48H16Z" fill="#FFF" stroke="#AEBBE6" stroke-width="4" stroke-linejoin="round"/><path d="M50 8v16h16Z" fill="#C9D3F2"/>',
  sign: '<rect x="36" y="44" width="8" height="30" rx="3" fill="#A56A3A"/><rect x="6" y="10" width="68" height="38" rx="7" fill="#FFC93C"/>' + line('M18 23h44M18 35h28', 5, '#4A5796'),
  water: '<path d="M18 10h44l-6 60H24Z" fill="#EAF3FF" stroke="#AEBBE6" stroke-width="4" stroke-linejoin="round"/><path d="M22 30q9-6 18 0t18 0l-4 37H26Z" fill="#5BB7EF"/>',
  clean: '<path d="M20 38h40l-5 34H25Z" fill="#5B8DEF"/><path d="M22 38q18-34 36 0" fill="none" stroke="#AEBBE6" stroke-width="4"/><g fill="#EAF3FF" stroke="#AEBBE6" stroke-width="2"><circle cx="28" cy="35" r="8"/><circle cx="42" cy="32" r="10"/><circle cx="54" cy="36" r="7"/></g>',
  note: '<path d="M30 18l36-8v42a10 8 0 1 1-7-8V25l-22 5v31a10 8 0 1 1-7-8Z" fill="#5B8DEF"/>',
  heart: heart(8, 9, 2.7),
  bolt: '<path d="M18 40a13 13 0 0 1 3-26 18 18 0 0 1 34 2 12 12 0 0 1 6 24Z" fill="#8FA0D0"/><path d="M42 32L26 54h11l-5 20 19-27H40l8-15Z" fill="#FFC93C"/>',
  ghost: '<path d="M14 70V36a26 26 0 0 1 52 0v34l-9-7-8 7-9-7-9 7-8-7Z" fill="#C9D3F2"/><circle cx="32" cy="34" r="4.500" fill="#4A5796"/><circle cx="49" cy="34" r="4.500" fill="#4A5796"/><ellipse cx="40" cy="47" rx="5" ry="7" fill="#4A5796"/>',
};
export const isDrawn = (name) => name in DRAWN;
export const choicePic = (name) => (DRAWN[name] ? svg(DRAWN[name], 84, '0 0 80 80', 'cpic2') : img(name, 'cpic2'));
export const heartRow = (n, label, fresh = -1) => {
  const el = document.createElement('span');
  el.className = 'hearts'; el.setAttribute('role', 'img'); el.setAttribute('aria-label', label);
  for (let i = 0; i < 5; i++) el.append(svg(`<path d="M12 21C4 15 1 11 1 7a6 6 0 0 1 11-3.500A6 6 0 0 1 23 7c0 4-3 8-11 14Z" fill="${i < n ? '#E8483F' : '#E3D3C6'}"/>`, 22, '0 0 24 22', i === fresh ? 'fresh' : ''));
  return el;
};
