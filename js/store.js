import { tidyVault } from './world/bank.data.js';
// Saves players on this device only (localStorage). Nothing is ever sent anywhere.
//   pp.device        settings, the language and the list of player ids
//   pp.player.<id>   one player            pp.player.<id>.bak   the last good save before it
export const FORMAT = 1;
export const MAX_PLAYERS = 4;
export const COLORS = ['red', 'teal', 'yellow', 'blue', 'pink', 'green'];
export const FRIENDS = ['Isaac', 'Zoe', 'Mona', 'Ryan', 'Elena', 'Hazel', 'Pluto'];
export const PART_COST = [0, 0, 40, 100, 200, 400]; // cost to reach level 2, 3, 4, 5

// When the save format changes, raise FORMAT and add a step here: MIGRATE[1] turns format 1 into 2.
const MIGRATE = {};

const blankDevice = () => ({ v: FORMAT, ids: [], voice: false, sound: false, rate: 0.9, names: {}, unlockAll: false, lang: 'en', zhVoice: '', pickEn: '', pickZh: '', resume: null });
export let device = blankDevice();
const players = new Map();
export const warnings = { full: null }; // app.js shows a message when saving fails

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
function write(key, value) {
  try { localStorage.setItem(key, value); return true; } catch (err) { warnings.full?.(err); return false; }
}

const num = (v, lo, hi, or) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const text = (v, max, or) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : or);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// Brings any saved player up to date and repairs missing parts. Returns null if it is not a player.
export function tidyPlayer(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !/^[a-z0-9]{4,20}$/.test(raw.id)) return null;
  let p = structuredClone(raw);
  if (!(p.v >= 1) || p.v > FORMAT) return null;
  while (p.v < FORMAT) p = { ...MIGRATE[p.v](p), v: p.v + 1 };
  const levels = {};
  for (const [game, done] of Object.entries(obj(p.levels))) {
    levels[game] = {};
    for (const [lv, times] of Object.entries(obj(done))) if (+lv >= 1 && +lv <= 30 && times > 0) levels[game][+lv] = Math.floor(times);
  }
  const rocket = obj(p.rocket), part = (k) => Math.round(num(rocket[k], 1, 5, 1));
  const days = (o) => Object.fromEntries(Object.entries(obj(o)).filter(([k, d]) => /^\w+$/.test(k) && /^\d{4}-\d\d-\d\d$/.test(d)));
  const words = (a, n) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string' && x.length < 40).slice(-n) : []);
  const whole = (v, hi) => Math.floor(num(v, 0, hi, 0)), h = obj(p.help), day = (d) => /^\d{4}-\d\d-\d\d$/.test(d);
  return {
    ...p,
    name: text(p.name, 14, 'Explorer'),
    rover: text(p.rover, 14, 'Bolt'),
    helmet: COLORS.includes(p.helmet) ? p.helmet : 'red',
    suit: COLORS.includes(p.suit) ? p.suit : 'blue',
    coins: Math.floor(num(p.coins, 0, 1e7, 0)),
    levels,
    puzzles: obj(p.puzzles),
    rocket: { engine: part('engine'), boost: part('boost'), body: part('body'), wings: part('wings'), cock: part('cock'), goal: text(rocket.goal, 10, 'engine') },
    seen: obj(p.seen),
    fresh: Object.fromEntries(Object.entries(obj(p.fresh)).map(([g, l]) => [g, { q: words(obj(l).q, 600), t: words(obj(l).t, 70) }])), // questions and pictures he had, see js/games/fresh.js
    bank: tidyVault(p.bank), // coins in the Space Bank, or null
    visits: days(p.visits), // country: day of the first visit
    stamps: days(p.stamps), // place: day he answered its question
    hearts: Object.fromEntries(FRIENDS.map((f) => [f, whole(obj(p.hearts)[f], 5)]).filter(([, n]) => n)), // friend: 1 to 5
    asked: days(p.asked), tales: days(p.tales), waves: days(p.waves), // story: the last day it came up, he helped, the friend thanked him
    help: typeof h.id === 'string' && day(h.day) ? { id: h.id, day: h.day, step: whole(h.step, 2), told: whole(h.told, 2), out: Array.isArray(h.out) ? h.out.filter((i) => [0, 1, 2, 3].includes(i)) : [], done: !!h.done, later: !!h.later } : null, // who needs help now
    talk: typeof obj(p.talk).id === 'string' && day(p.talk.day) ? { id: p.talk.id, day: p.talk.day } : null, // the story for "Talk about it"
    trips: Object.fromEntries(Object.entries(obj(p.trips)).filter(([k, d]) => ['moon', 'mars', 'jupiter', 'saturn', 'neptune'].includes(k) && /^\d{4}-\d\d-\d\d$/.test(d))), // place: day of the first landing
  };
}

export function loadAll() {
  const saved = read('pp.device');
  device = { ...blankDevice(), ...obj(saved) };
  device.ids = Array.isArray(device.ids) ? device.ids : [];
  // If the list itself was damaged, find the players again by their keys.
  for (let i = 0; i < localStorage.length; i++) {
    const m = /^pp\.player\.([a-z0-9]+)$/.exec(localStorage.key(i));
    if (m && !device.ids.includes(m[1])) device.ids.push(m[1]);
  }
  players.clear();
  for (const id of device.ids) {
    const p = tidyPlayer(read('pp.player.' + id)) || tidyPlayer(read(`pp.player.${id}.bak`));
    if (p) players.set(id, p);
  }
  // Ids that could not be read stay in storage untouched, but are not shown.
}
export const saveDevice = () => write('pp.device', JSON.stringify(device));

export const allPlayers = () => device.ids.map((id) => players.get(id)).filter(Boolean);
export const getPlayer = (id) => players.get(id) || null;

export function savePlayer(p) {
  const key = 'pp.player.' + p.id, old = localStorage.getItem(key), next = JSON.stringify(p);
  players.set(p.id, p);
  if (old === next) return true;
  if (old && read(key)) write(key + '.bak', old);
  return write(key, next);
}

export function addPlayer({ name, helmet, suit, rover }) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const p = tidyPlayer({ v: FORMAT, id, name, helmet, suit, rover, coins: 0, made: new Date().toISOString().slice(0, 10) });
  device.ids.push(id);
  savePlayer(p); saveDevice();
  return p;
}

export function deletePlayer(id) {
  device.ids = device.ids.filter((x) => x !== id);
  if (device.resume?.id === id) device.resume = null;
  players.delete(id);
  localStorage.removeItem('pp.player.' + id);
  localStorage.removeItem(`pp.player.${id}.bak`);
  saveDevice();
}

export const friendName = (f) => device.names[f] || f;

// ---- Backup ----
export function makeBackup() {
  return JSON.stringify({ app: 'puzzle-planet', format: FORMAT, saved: new Date().toISOString(), names: device.names, players: allPlayers() }, null, 1);
}
export function readBackup(json) {
  let b;
  try { b = JSON.parse(json); } catch { return null; }
  if (b?.app !== 'puzzle-planet' || !Array.isArray(b.players)) return null;
  const list = b.players.map(tidyPlayer).filter(Boolean).slice(0, MAX_PLAYERS);
  return list.length ? { saved: String(b.saved || ''), names: obj(b.names), players: list } : null;
}
export function restoreBackup(b) {
  for (const p of b.players) {
    if (!device.ids.includes(p.id)) device.ids.push(p.id);
    savePlayer(p);
  }
  for (const f of FRIENDS) { const n = text(b.names[f], 14, null); if (n) device.names[f] = n; }
  device.resume = null;
  saveDevice();
}

// ---- Levels and coins ----
export const doneCount = (p, game) => Object.keys(p.levels[game] || {}).length;
export const isDone = (p, game, level) => !!p.levels[game]?.[level];
export function openLevels(p, game) { // the next 3 levels he has not finished
  const out = [];
  for (let l = 1; l <= 30 && out.length < 3; l++) if (!isDone(p, game, l)) out.push(l);
  return out;
}
export const canPlay = (p, game, level) => device.unlockAll || isDone(p, game, level) || openLevels(p, game).includes(level);

// Coins for finishing a level: 5 the first time. Again: 5 for his 5 hardest finished levels, 2 for easier ones.
export function levelPay(p, game, level) {
  if (!isDone(p, game, level)) return 5;
  const hardest = Object.keys(p.levels[game]).map(Number).sort((a, b) => b - a).slice(0, 5);
  return hardest.includes(level) ? 5 : 2;
}
export function finishLevel(p, game, level) {
  const pay = levelPay(p, game, level);
  (p.levels[game] ||= {})[level] = (p.levels[game][level] || 0) + 1;
  p.coins += pay;
  delete p.puzzles[`${game}:${level}`];
  if (device.resume) { device.resume = null; saveDevice(); }
  savePlayer(p);
  return pay;
}
