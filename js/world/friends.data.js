// Friends: which friend needs help today, and the texts of the stories (data/friends.json, English and Chinese side by side).
import { FRIENDS, friendName, doneCount } from '../store.js';
import { daysFrom, today } from './bank.data.js';
import { zh } from '../i18n.js';

export const PLANET = { Isaac: 'copycat', Zoe: 'maze', Mona: 'signal', Ryan: 'shop', Elena: 'lineup', Hazel: 'repair', Pluto: 'slide' };
export const GOOD_AT = { Isaac: 'Spots tiny things', Zoe: 'Great at mazes', Mona: 'Good at patterns', Ryan: 'Good with money', Elena: 'Finds the odd one', Hazel: 'Can fix anything', Pluto: 'Knows the ice' };
export const ENOUGH = 2, MOST = 5; // hearts to help with a puzzle, and the most a friend can have
const GIFT_DAYS = 9;

let stories = null;
export async function loadStories() {
  try { stories ||= await (await fetch('./data/friends.json')).json(); } catch { return []; } // without them the rest of the game still works
  return stories;
}
export const storyOf = (id) => stories?.find((s) => s.id === id);

// The words of a story in the language of the game, with the friends' names that the family chose.
const WHO = new RegExp(`\\b(${FRIENDS.join('|')})\\b`, 'g');
export const words = (pair, n) => pair[zh() ? 1 : 0].replace(WHO, (f) => friendName(f)).replace('{n}', n);

export const hearts = (p, friend) => p.hearts[friend] || 0;
export const giftSize = (coins) => Math.min(20, Math.floor(coins / 4)); // never more than a quarter of what he has

// Picks today's story: at most one a day, the ones he has not seen first, and a gift story every 9 days or a little more.
export function pickStory(list, p, day) {
  const old = (s) => p.asked[s.id] || '', next = (some) => some.reduce((a, b) => (!a || old(b) < old(a) ? b : a), null);
  const gifts = list.filter((s) => s.feeling === 'gift'), rest = list.filter((s) => s.feeling !== 'gift');
  const last = gifts.map(old).sort().at(-1), seen = rest.filter(old).length;
  const due = last ? daysFrom(last, day) >= GIFT_DAYS : seen >= 2;
  return (due && next(gifts.filter((s) => !s.coins || giftSize(p.coins) >= 5))) || next(rest);
}
// Who needs help now? { id, day, step, ... } or null.
export function needsHelp(p, day = today()) {
  const h = p.help;
  if (!stories?.length || !Object.keys(p.levels).some((g) => doneCount(p, g))) return null; // first he plays a little
  if (h && storyOf(h.id)) {
    if (h.day > day) h.day = day; // the clock of the device was changed
    if (h.day === day) return h.done ? null : h;
    if (!h.done && !h.later) { h.day = day; return h; } // he has not answered yet
  }
  const s = pickStory(stories, p, day);
  p.asked[s.id] = day;
  p.help = { id: s.id, day, step: 0, out: [], told: 0, done: false, later: false };
  return p.help;
}
export const resting = (p, friend, day = today()) => p.help?.day === day && storyOf(p.help.id)?.friend === friend && storyOf(p.help.id).feeling !== 'gift';

// The last story in which he helped this friend.
export const lastHelp = (p, friend) => (stories || []).filter((s) => s.friend === friend && s.back && p.tales[s.id]).sort((a, b) => (p.tales[a.id] < p.tales[b.id] ? 1 : -1))[0];
// A friend remembers his help some days later. Friends who are sad for a long time do not have to give anything back.
export function thinksOf(p, day = today()) {
  if (Object.values(p.waves).some((d) => daysFrom(d, day) < 4)) return null;
  return (stories || []).find((s) => s.back && s.feeling !== 'long' && p.tales[s.id] && !p.waves[s.id] && daysFrom(p.tales[s.id], day) >= 2) || null;
}
