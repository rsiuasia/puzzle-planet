// The rules of the Space Bank. Every full 10 coins earn 1 coin a day, for up to 8 days. No screen code here.
export const DAYS = 8, LEAST = 10;
const two = (n) => String(n).padStart(2, '0');
export const today = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; // the calendar day here
const noon = (day) => Date.parse(day + 'T12:00:00Z');
export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(noon(s));
export const daysFrom = (a, b) => Math.round((noon(b) - noon(a)) / 864e5);

// What the coins become: [day 0, day 1, ... day 8]
export function growth(coins) { const out = [coins]; for (let i = 0; i < DAYS; i++) out.push(out[i] + Math.floor(out[i] / 10)); return out; }
export const takenOut = (coins) => coins + DAYS * Math.floor(coins / 10); // when he takes the new coins out every day

// A vault is { put: coins he put in, days: days it has grown, last: the last day that counted }.
export const openVault = (coins, day = today()) => ({ put: coins, days: 0, last: day });
export const inVault = (v) => growth(v.put)[v.days];
// Counts the days since the last visit. If the clock went back, nothing is lost and nothing is added.
export function visit(v, day = today()) {
  const gone = daysFrom(v.last, day);
  if (gone > 0) return { ...v, days: Math.min(DAYS, v.days + gone), last: day };
  return gone < -1 ? { ...v, last: day } : v; // the clock was wrong before: count from here
}
export function tidyVault(v) {
  if (!v || typeof v !== 'object' || !Number.isInteger(v.put) || v.put < LEAST || v.put > 1e7 || !isDay(v.last)) return null;
  return { put: v.put, days: Number.isInteger(v.days) ? Math.min(DAYS, Math.max(0, v.days)) : 0, last: v.last };
}
