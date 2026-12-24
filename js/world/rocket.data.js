// The parts of the rocket and the places it can fly to.
import { PART_COST } from '../store.js';
import { t as tr } from '../i18n.js';

export { PART_COST };
export const POWER = [0, 1, 2, 4, 7, 11]; // by level
export const PARTS = [
  { id: 'engine', name: 'Engine', title: 'Engine upgrades', kinds: ['Spark engine', 'Flame engine', 'Twin engine', 'Ion engine', 'Star drive'] },
  { id: 'boost', name: 'Boosters', title: 'Booster upgrades', kinds: ['No boosters yet', 'Mini boosters', 'Tall boosters', 'Gold boosters', 'Double boosters'] },
  { id: 'body', name: 'Body', title: 'Body upgrades', kinds: ['Light body', 'Gold ring body', 'Blue belt body', 'Strong body', 'Star body'] },
  { id: 'wings', name: 'Wings', title: 'Wing upgrades', kinds: ['Glider wings', 'Wide wings', 'Gold wings', 'Swift wings', 'Beacon wings'] },
  { id: 'cock', name: 'Cockpit', title: 'Cockpit upgrades', kinds: ['Round window', 'Gold window', 'Wide window', 'Radio cockpit', 'Star cockpit'] },
];
export const partOf = (id) => PARTS.find((p) => p.id === id) || PARTS[0];
export const partPic = (id, level) => (id === 'engine' ? `eng_${level}` : id === 'boost' && level === 1 ? 'pt_boost' : `up_${id}_${level}`);
export const powerOf = (rocket) => PARTS.reduce((sum, p) => sum + POWER[rocket[p.id]], 0);

// gas: there is no ground, so the rocket floats above the clouds.
export const TRIPS = [
  { id: 'moon', name: 'the Moon', label: 'Moon', power: 8, facts: ['There is no wind on the Moon, so footprints can stay for millions of years.', 'The Moon goes around Earth in about 27 days.', 'You weigh much less here. You could jump six times as high!'] },
  { id: 'mars', name: 'Mars', label: 'Mars', power: 15, facts: ['Mars is red because its dust is full of rust.', 'Mars has the tallest volcano we know. It is about 22 km high.', 'A day on Mars is only about 40 minutes longer than a day on Earth.'] },
  { id: 'jupiter', name: 'Jupiter', label: 'Jupiter', power: 25, gas: true, facts: ['Jupiter is the biggest planet. More than 1,000 Earths could fit inside.', 'The red spot is a giant storm. It is bigger than Earth!', 'Jupiter spins fast. A day here is only about 10 hours.'] },
  { id: 'saturn', name: 'Saturn', label: 'Saturn', power: 35, gas: true, facts: ["Saturn's rings are made of pieces of ice and rock.", 'Saturn needs about 29 years to go around the Sun once.', 'Saturn is so light for its size that it would float in water.'] },
  { id: 'neptune', name: 'Neptune', label: 'Neptune', power: 50, gas: true, facts: ['Neptune is the planet farthest from the Sun.', 'One year on Neptune is about 165 years on Earth.', 'Neptune has the fastest winds of all the planets, over 2,000 km an hour.'] },
];
export const tripOf = (id) => TRIPS.find((t) => t.id === id);
// The place to aim for: the first one he has not visited yet.
export const nextTrip = (p) => TRIPS.find((t) => !p.trips[t.id]);
export const The = (t) => { const name = tr(t.name); return name[0].toUpperCase() + name.slice(1); };
