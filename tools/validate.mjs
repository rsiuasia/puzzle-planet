// Makes 200 puzzles for every level of every finished game and checks that each one can be solved
// (a maze has exactly one right road, an ice puzzle has the promised number of slides). Run before every push:  node tools/validate.mjs
// Only some games:  node tools/validate.mjs maze ice
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { makeMaze, mazeSpec, canMove, neighbor, DIRS, nextRoute } from '../js/games/maze.gen.js';
import { makeSlide, slideSpec, slide, startState, solveSlide, isWin, neverStuck, allMatter } from '../js/games/slide.gen.js';
import { makeSignal, fits, equal, possible } from '../js/games/signal.gen.js';
import { makeLineup, singles, NUM } from '../js/games/lineup.gen.js';
import { makeCopycat, gridOf, manyOf, kindsOf, picturesOf } from '../js/games/copycat.gen.js';
import { makeMemory, memorySpec, cardOf, value } from '../js/games/memory.gen.js';
import { makeRepair, repairSpec, nextStep, snap, polyOf } from '../js/games/repair.gen.js';
import { buddyLayers } from '../js/games/buddy.js';
import { pickFresh, mark } from '../js/games/fresh.js';
import * as LOOK from './looks.mjs';
import { PIECES, PICTURES, pictureFor, cellsOf, shared, area } from '../js/games/tangram.js';
import { makeShop, kindsOf as shopKinds, wordsOf, nameOf, ITEMS } from '../js/games/shop.gen.js';
import { SCENES } from '../js/games/jigsaw.list.js';
import { growth, takenOut, visit, openVault, inVault } from '../js/world/bank.data.js';
import { CONTINENTS, makeAsk, jumps } from '../js/world/passport.data.js';
import { pickStory, giftSize, GOOD_AT } from '../js/world/friends.data.js';
import { FRIENDS } from '../js/store.js';
import { setLang, missing, t as tr } from '../js/i18n.js';
import { ZH } from '../js/i18n.zh.js';
import { PARTS, TRIPS } from '../js/world/rocket.data.js';
import { GAMES } from '../js/levels.js';
import { NAME } from '../js/names.js';

const PER_LEVEL = 200;
let bad = 0;
const fail = (msg) => { bad++; if (bad <= 20) console.log('  FAIL', msg); };

// Counts different roads from start to the exit that never cross themselves (stops at 2).
function countRoads(p) {
  let found = 0;
  const on = new Uint8Array(p.n * p.n);
  const stack = [[p.start, 0]];
  on[p.start] = 1;
  while (stack.length && found < 2) {
    const top = stack[stack.length - 1], [c, i] = top;
    if (c === p.goal) { found++; on[c] = 0; stack.pop(); continue; }
    if (i === 4) { on[c] = 0; stack.pop(); continue; }
    top[1]++;
    const b = neighbor(p.n, c, DIRS[i]);
    if (b >= 0 && !on[b] && canMove(p, c, b, true)) { on[b] = 1; stack.push([b, 0]); }
  }
  return found;
}

// Plays the maze by always following the hint. It must pick everything up and reach the exit.
function playMaze(p) {
  let trail = [p.start];
  const got = [];
  for (let guard = 0; guard < 6; guard++) {
    const route = nextRoute(p, trail, got);
    if (!route.length) return false;
    for (const c of route.slice(1)) {
      const k = trail.indexOf(c);
      if (k >= 0) trail = trail.slice(0, k + 1);
      else {
        const hasKey = !p.gate || p.items.every((it, i) => it.t !== 'key' || got.includes(i));
        if (!canMove(p, trail[trail.length - 1], c, hasKey)) return false;
        trail.push(c);
      }
      p.items.forEach((it, i) => { if (it.c === c && !got.includes(i)) got.push(i); });
    }
    if (trail[trail.length - 1] === p.goal && got.length === p.items.length) return true;
  }
  return false;
}

function checkMaze(level, seed, device) {
  const p = makeMaze(level, seed, device), tag = `maze ${device} level ${level} seed ${seed}`;
  const spec = mazeSpec(level, device);
  if (p.n !== spec.n) fail(`${tag}: wrong size`);
  if (countRoads(p) !== 1) fail(`${tag}: not exactly one road`);
  if (!playMaze(p)) fail(`${tag}: cannot be finished`);
  const want = { gems: 3, key: 1 };
  for (const [k, t] of [['gems', 'gem'], ['key', 'key']]) {
    if (p.items.filter((i) => i.t === t).length !== (spec.extras.includes(k) ? want[k] : 0)) fail(`${tag}: wrong ${k}`);
  }
  if (p.gate) { // the gate must really block the road until the key is found
    const seen = new Set([p.start]);
    for (const c of seen) for (const d of DIRS) { const b = neighbor(p.n, c, d); if (b >= 0 && canMove(p, c, b, false)) seen.add(b); }
    if (seen.has(p.goal)) fail(`${tag}: gate can be skipped`);
    if (!seen.has(p.items.find((i) => i.t === 'key').c)) fail(`${tag}: key is behind the gate`);
  }
  if (JSON.stringify(makeMaze(level, seed, device)) !== JSON.stringify(p)) fail(`${tag}: seed does not repeat`);
}

function checkSlide(level, seed) {
  const p = makeSlide(level, seed), spec = slideSpec(level), tag = `slide level ${level} seed ${seed}`;
  const ways = solveSlide(p);
  if (!ways) return fail(`${tag}: no answer`);
  if (ways.length !== p.best || p.best < spec.min || p.best > spec.max) fail(`${tag}: wrong length ${ways.length}`);
  const end = ways.reduce((s, w) => slide(p, s, w), startState(p)); // play the answer
  if (!isWin(p, end)) fail(`${tag}: answer does not reach the crystal`);
  const extras = [...Object.keys(p.turns).map(Number), ...p.cracks, ...(p.wrench == null ? [] : [p.wrench])];
  if ((p.wrench != null) !== spec.extras.includes('w') || !!Object.keys(p.turns).length !== spec.extras.includes('t') || !!p.cracks.length !== spec.extras.includes('c')) fail(`${tag}: wrong things on the ice`);
  const cells = [p.start, p.goal, ...p.rocks, ...extras];
  if (new Set(cells).size !== cells.length || cells.some((c) => c < 0 || c >= p.n * p.n)) fail(`${tag}: two things in one place`);
  if (!allMatter(p)) fail(`${tag}: something on the ice is not needed`);
  if (level <= 6 && !neverStuck(p)) fail(`${tag}: can get stuck`);
  if (JSON.stringify(makeSlide(level, seed)) !== JSON.stringify(p)) fail(`${tag}: seed does not repeat`);
  return null;
}

// Signal Station: 3 questions. Only one of the 3 answers may fit any rule he could think of.
function checkSignal(level, seed) {
  const kinds = new Set();
  for (let turn = 0; turn < 3; turn++) {
    const q = makeSignal(level, seed, turn, seed % 2), tag = `signal level ${level} seed ${seed} question ${turn + 1}`;
    kinds.add(q.kind);
    if (q.cells.length !== 6 || !fits(q.cells)) fail(`${tag}: the row follows no rule`);
    q.gaps.forEach((g, k) => {
      if (g.options.length !== 3 || new Set(g.options.map((o) => JSON.stringify(o))).size !== 3) fail(`${tag}: needs 3 different answers`);
      if (q.words) { // read the rules in words and try them
        const works = g.options.map((t) => {
          const f = t.split(', then ').map((s) => { const n = +s.match(/\d+/)?.[0]; return /^double/i.test(s) ? (v) => v * 2 : /take/i.test(s) ? (v) => v - n : (v) => v + n; });
          const both = /^Double/.test(t) ? [(v) => f[1](f[0](v))] : f;
          return q.cells.every((v, i) => !i || both[(i - 1) % both.length](q.cells[i - 1]) === v);
        });
        if (works.filter(Boolean).length !== 1 || !works[g.right]) fail(`${tag}: not exactly one right rule`);
        return;
      }
      if (!equal(g.options[g.right], q.cells[g.i])) fail(`${tag}: wrong answer marked right`);
      const other = q.gaps[k + 1]?.i, right = g.options.filter((o) => possible(q, g.i, o, other));
      if (right.length !== 1) fail(`${tag}: ${right.length} right answers`);
    });
    if (q.gaps.length !== (level >= 26 && !q.words ? 2 : 1)) fail(`${tag}: wrong number of gaps`);
    if (JSON.stringify(makeSignal(level, seed, turn, seed % 2)) !== JSON.stringify(q)) fail(`${tag}: seed does not repeat`);
  }
  if (kinds.size !== 3) fail(`signal level ${level} seed ${seed}: pictures, shapes and numbers must all be there`);
}

// Alien Lineup: one odd card, one true reason, and no other card that could be the odd one.
const lineup = JSON.parse(readFileSync(new URL('../data/lineup.json', import.meta.url), 'utf8'));
for (const name of Object.keys(lineup.pictures)) if (!NAME[name] || !existsSync(new URL(`../art/${name}.webp`, import.meta.url))) fail(`lineup.json: ${name} has no name or picture`);
function checkLineup(level, seed) {
  const rules = new Set();
  for (let turn = 0; turn < 3; turn++) {
    const q = makeLineup(level, seed, turn, seed % 2, lineup), tag = `lineup level ${level} seed ${seed} question ${turn + 1}`, tags = q.numbers ? NUM : lineup.tags;
    const sure = (c, id) => (q.numbers ? tags[id].test(c) : lineup.pictures[c].yes.includes(id)), maybe = (c, id) => !q.numbers && lineup.pictures[c].maybe.includes(id);
    rules.add(q.rule.join('+'));
    if (new Set(q.cards).size !== 4) fail(`${tag}: needs 4 different cards`);
    q.cards.forEach((c, i) => {
      const all = q.rule.every((id) => sure(c, id)), none = q.rule.some((id) => !sure(c, id) && !maybe(c, id));
      if (i === q.odd ? !none : !all) fail(`${tag}: ${c} breaks the rule`);
      if (i !== q.odd) for (const id of Object.keys(tags)) { const s = singles(tags, lineup, q.cards, i, id); if (s === 'no' || (s === 'only' && tags[id].strong)) fail(`${tag}: ${c} could be the odd one (${id})`); }
    });
    if (q.reasons.length !== 3 || new Set(q.reasons.map((r) => r.say)).size !== 3) fail(`${tag}: needs 3 different reasons`);
    q.wrong.forEach((ids, k) => { // could this reason be true for the other three?
      const holds = q.cards.every((c, i) => i === q.odd || ids.every((id) => sure(c, id) || maybe(c, id)));
      if (holds !== (k === q.right)) fail(`${tag}: reason ${k + 1} is ${holds ? 'also true' : 'false'}`);
    });
  }
  if (rules.size !== 3) fail(`lineup level ${level} seed ${seed}: the same rule twice`);
}

// Copycat Comet: the right number of cards, the different ones really differ (and differ from each other), and every picture is there.
function checkCopycat(level, seed) {
  const kinds = kindsOf(level, seed);
  if (new Set(kinds).size !== 3 || !kinds.includes('scene')) fail(`copycat level ${level} seed ${seed}: kinds ${kinds}`);
  for (const device of ['pad', 'phone']) for (let turn = 0; turn < 3; turn++) {
    const q = makeCopycat(level, seed, turn, seed % 2, device), tag = `copycat ${device} level ${level} seed ${seed} question ${turn + 1}`, text = JSON.stringify;
    if (q.n !== gridOf(level, device, q.kind) || (device === 'phone' && q.n > 16)) fail(`${tag}: wrong size`);
    if (q.odd.length !== manyOf(level) || new Set(q.odd.map((o) => o.at)).size !== q.odd.length || q.odd.some((o) => !(o.at >= 0 && o.at < q.n))) fail(`${tag}: wrong different cards`);
    if (q.odd.some((o) => text(o.card) === text(q.card))) fail(`${tag}: nothing is different`);
    if (q.kind !== 'spin' && new Set(q.odd.map((o) => text(o.card))).size !== q.odd.length) fail(`${tag}: the same change twice`);
    if (q.odd.some((o) => !o.where || !o.yes || /undefined|\{/.test(o.where + o.yes))) fail(`${tag}: words`);
    if (q.kind === 'scene' && new Set(q.card.map((c) => c.n)).size !== q.card.length) fail(`${tag}: the same thing twice`);
    for (const n of picturesOf(q)) if (!existsSync(`art/${n}.webp`)) fail(`${tag}: no picture ${n}`);
    if (new Set(q.order).size !== q.n) fail(`${tag}: hint order`);
  }
}

// Memory Planet: the right number of cards, every card fits its own group and no other, and every picture is there.
function checkMemory(level, seed) {
  const turn = seed % 3, q = makeMemory(level, seed, turn), { groups, size } = memorySpec(level, turn), tag = `memory level ${level} seed ${seed}`;
  if (q.groups.length !== groups || q.order.length !== groups * size || new Set(q.order).size !== groups * size || groups * size > 20) fail(`${tag}: wrong number of cards`);
  const worth = [], looks = [];
  for (const g of q.groups) {
    if (g.cards.length !== size) fail(`${tag}: a group of ${g.cards.length}`);
    const nums = g.cards.filter((c) => c.num).map((c) => value(c.num));
    if (nums.length) { if (nums.length !== size || new Set(nums).size !== 1 || nums[0] < 1 || !Number.isInteger(nums[0])) fail(`${tag}: ${g.cards.map((c) => c.num)} do not match`); worth.push(nums[0]); }
    looks.push(g.cards[0].n || ((g.cards[0].ship || g.cards[0].buddy) && JSON.stringify(g.cards[0])) || g.cards[0].num);
    if (new Set(g.cards.map((c) => c.num || '')).size === 1 && nums.length) fail(`${tag}: the same sum twice`);
    for (const c of g.cards) if (c.n && !existsSync(`art/${c.n}.webp`)) fail(`${tag}: no picture ${c.n}`);
    for (const c of g.cards) if (c.buddy) for (const n of buddyLayers(c.buddy)) if (!existsSync(`art/${n}.webp`)) fail(`${tag}: no picture ${n}`);
    for (const c of g.cards) if (c.word && c.word !== NAME[g.cards[0].n]) fail(`${tag}: wrong word ${c.word}`);
  }
  if (new Set(worth).size !== worth.length) fail(`${tag}: two groups make the same number`);
  if (new Set(looks).size !== looks.length) fail(`${tag}: two groups look the same`);
  if (!cardOf(q, groups * size - 1)) fail(`${tag}: no last card`);
}

// Rocket Repair: the 7 pieces fill the picture, and following the hints from the start finishes it.
function checkRepair(level, seed) {
  const picture = seed % 4 ? pictureFor(level, seed % 3) : seed % PICTURES.length, q = makeRepair(level, seed, picture), spec = repairSpec(level), tag = `repair level ${level} seed ${seed} picture ${picture}`;
  const polys = q.answer.map((a) => polyOf(a.id, a));
  if (new Set(q.answer.map((a) => a.id)).size !== 7 || Math.abs(polys.reduce((s, p) => s + Math.abs(area(p)), 0) - 32) > 1e-6 || q.cells.length !== 128) fail(`${tag}: not all 7 pieces`);
  polys.forEach((p, i) => polys.slice(i + 1).forEach((o) => { if (shared(p, o) > 1e-6) fail(`${tag}: two pieces overlap`); }));
  if (q.start.filter((p) => !p.on).length !== spec.pieces) fail(`${tag}: wrong number of pieces to place`);
  const now = q.start.map((p) => ({ ...p }));
  for (let i = 0; i < spec.pieces; i++) {
    const step = nextStep(q, now), to = step?.at && snap(q, step.id, { ...step.at, x: step.at.x + 0.3, y: step.at.y - 0.25 }, now);
    if (!to) return fail(`${tag}: the hint does not work`);
    now[step.id] = { ...to, on: true };
  }
  return null;
}

// Space Shop: every sum is worked out again in another way, a bill has one wrong line, a budget has 2 to 8 answers.
function checkShop(level, seed) {
  for (let turn = 0; turn < 3; turn++) {
    const q = makeShop(level, seed, turn, seed % 2), tag = `shop level ${level} seed ${seed} question ${turn + 1} (${shopKinds(level)[turn]})`, bills = q.items.reduce((s, x) => { let c = s; for (let i = 0; i < x.many; i++) c += x.price; return c; }, 0);
    if (new Set(q.items.map((x) => x.n)).size !== q.items.length || q.items.some((x) => !ITEMS[x.n] || !existsSync(`art/${x.n}.webp`) || !(x.price > 0))) fail(`${tag}: things`);
    if (q.kind === 'budget') {
      let n = 0;
      const p = q.items.map((x) => x.price), ways = Array(q.money + 1).fill(0); ways[0] = 1;
      for (const x of p) for (let m = x; m <= q.money; m++) ways[m] += ways[m - x];
      n = ways[q.money];
      if (n !== q.ways.length || n < 2 || n > 8 || new Set(q.ways.map(String)).size !== n || new Set(p).size !== p.length) fail(`${tag}: ${n} answers, not ${q.ways.length}`);
      if (q.ways.some((w) => w.reduce((s, k, i) => s + k * p[i], 0) !== q.money)) fail(`${tag}: a way does not add up`);
    } else if (q.kind === 'bill') {
      const wrong = q.items.map((x, i) => x.price * x.many !== q.said[i]); wrong.push(q.said[0] + q.said[1] + q.said[2] !== q.said[3]);
      if (wrong.filter(Boolean).length !== 1 || !wrong[q.wrong]) fail(`${tag}: not exactly one wrong line`);
    } else {
      if (q.answer !== (q.pay ? q.pay - bills : bills) || q.answer < 1 || q.answer > 999) fail(`${tag}: wrong answer`);
      if (q.kind === 'give') { // the fewest pieces, found by trying all sums
        const best = [0]; for (let m = 1; m <= q.answer; m++) best[m] = 1 + Math.min(...[50, 20, 10, 5, 1].filter((c) => c <= m).map((c) => best[m - c]));
        if (q.coins.length !== best[q.answer] || q.coins.reduce((a, b) => a + b) !== q.answer || q.coins.some((c) => c >= q.pay)) fail(`${tag}: not the fewest notes`);
      }
    }
    if (JSON.stringify(makeShop(level, seed, turn, seed % 2)) !== JSON.stringify(q)) fail(`${tag}: seed does not repeat`);
  }
}

// Space Bank: the numbers of the plan, skipped days, day 8 and a clock that goes back.
function checkBank() {
  const v = openVault(100, '2026-02-26'), at = (day, from = v) => visit(from, day);
  if (growth(100).join() !== '100,110,121,133,146,160,176,193,212' || takenOut(100) !== 180) fail('bank: growth');
  if (inVault(at('2026-02-26')) !== 100 || inVault(at('2026-02-27')) !== 110 || inVault(at('2026-03-03')) !== 160 || inVault(at('2027-01-01')) !== 212) fail('bank: days');
  const later = at('2026-03-01'), back = at('2026-02-10', later);
  if (inVault(back) !== 133 || inVault(at('2026-02-10', back)) !== 133 || inVault(at('2026-02-28', later)) !== 133 || inVault(at('2026-03-01', at('2026-02-28', later))) !== 133) fail('bank: clock went back');
  console.log('ok   Space Bank');
}

// Explorer Passport: pictures are there, and every question has one right answer among three, for this year and later years.
function checkPassport() {
  const d = JSON.parse(readFileSync('content/countries.json', 'utf8')), ids = new Set(), names = CONTINENTS.map((c) => c[0]);
  const pic = (n) => { if (!existsSync(`art/${n}.webp`)) fail(`passport: no picture ${n}`); };
  for (const c of d.countries) {
    if (!names.includes(c.continent) || !(c.cost > 0) || c.sites.length !== 4 || (c.pins && c.pins.length !== 4)) fail(`passport: ${c.id}`);
    if (c.scene) pic(c.scene + '_w');
    for (const s of c.sites) {
      if (ids.has(s.id) || !/^\w+$/.test(s.id) || s.story.length !== 3) fail(`passport: ${s.id}`);
      ids.add(s.id); pic(s.art); if (s.scene) pic(s.scene + '_w');
      for (const year of [2026, 2027, 2035, 2060]) for (let seed = 1; seed <= 50; seed++) for (const extra of [0, 1, 2]) {
        const q = makeAsk(s, year, seed, extra);
        if (!(q.answer > 0) || q.from + q.answer !== q.to || q.choices.length !== 3 || new Set(q.choices).size !== 3 || q.choices.filter((n) => n === q.answer).length !== 1 || q.choices.some((n) => n < 1)) fail(`passport: question of ${s.id} in ${year}`);
        if (jumps(q).reduce((a, j) => a + j[2], 0) !== q.answer) fail(`passport: hint of ${s.id}`);
      }
    }
  }
  d.later.forEach((c) => pic(c.art));
  console.log(`ok   Explorer Passport: ${d.countries.length} countries, ${ids.size} places`);
}

// The friend stories: enough of each kind, both languages, a kind way through every story, and never more than one a day.
function checkFriends() {
  const list = JSON.parse(readFileSync('data/friends.json', 'utf8')), count = {}, ids = new Set(), art = readFileSync('js/world/friends.art.js', 'utf8');
  const two = (s, k, v) => { if (!Array.isArray(v) || v.length !== 2 || !v[0]?.trim() || !/[\u4e00-\u9fff]/.test(v[1] || '') || /[\u4e00-\u9fff]/.test(v[0]) || /[a-z]{2}/.test(v[1].replace(new RegExp(FRIENDS.join('|'), 'g'), '').replace('{n}', ''))) fail(`friends: ${s.id} ${k}`); };
  for (const s of list) {
    if (ids.has(s.id) || !/^\w+$/.test(s.id) || !FRIENDS.includes(s.friend)) fail(`friends: ${s.id}`);
    ids.add(s.id); count[s.feeling] = (count[s.feeling] || 0) + 1; count[s.friend] = (count[s.friend] || 0) + 1;
    for (const k of ['title', 'look', 'end', 'talk']) two(s, k, s[k]);
    if (s.feeling === 'gift') { for (const k of ['give', 'yes', 'no', 'gave', 'kept']) two(s, k, s[k]); if (s.coins !== s.give[0].includes('{n}')) fail(`friends: ${s.id} coins`); continue; }
    two(s, 'hint', s.hint); two(s, 'back', s.back);
    if (s.ask.length !== 3 || s.ask.filter((a) => a.kind).length < 1 || s.help.length !== 4 || s.help.filter((a) => a.ok).length < 2 || s.help.every((a) => a.ok)) fail(`friends: ${s.id} choices`);
    for (const a of [...s.ask, ...s.help]) { two(s, 'text', a.text); two(s, 'reply', a.reply); }
    for (const a of s.help) if (/_/.test(a.pic) ? !existsSync(`art/${a.pic}.webp`) : !art.includes(`\n  ${a.pic}: `)) fail(`friends: ${s.id} has no picture ${a.pic}`);
    if (s.feeling === 'long' && (!s.note || !s.help.some((a) => a.ok && /grown-up/.test(a.text[0])))) fail(`friends: ${s.id} must tell a grown-up`);
  }
  for (const k of ['sad', 'angry', 'scared', 'sick', 'left']) if (!(count[k] >= 3)) fail(`friends: too few ${k}`);
  if (!(count.long >= 2) || !(count.gift >= 4) || FRIENDS.some((f) => !(count[f] >= 3))) fail('friends: too few stories');
  // 200 days with different amounts of coins
  for (let coins = 0; coins <= 400; coins += 7) {
    if (giftSize(coins) > 20 || giftSize(coins) > coins / 4) fail(`friends: gift of ${giftSize(coins)} from ${coins}`);
    const p = { asked: {}, coins }, gifts = [], seen = new Set();
    for (let d = 0; d < 200; d++) {
      const day = new Date(Date.UTC(2026, 11, 1 + d)).toISOString().slice(0, 10), s = pickStory(list, p, day);
      p.asked[s.id] = day; seen.add(s.id); if (s.feeling === 'gift') gifts.push(d);
      if (s.coins && giftSize(coins) < 5) fail('friends: asks for coins he does not have');
    }
    if (gifts.some((d, i) => i && (d - gifts[i - 1] < 7 || d - gifts[i - 1] > 14))) fail(`friends: gift days ${gifts}`);
    if (coins >= 20 && seen.size !== list.length) fail('friends: some stories never come');
  }
  console.log(`ok   Friends: ${list.length} stories`);
}

// One player goes through all 30 levels of a game (3 questions each) again and again: nothing may come twice in the first round.
function checkFresh() {
  const slots = new Set();
  for (let l = 1; l <= 30; l++) for (let t = 0; t < 3; t++) slots.add(pictureFor(l, t));
  if (PICTURES.length !== 90 || slots.size !== 90 || [...slots].some((i) => !PICTURES[i])) fail('fresh: Rocket Repair needs 90 pictures, 3 for each level');
  const shapes = new Set(PICTURES.map((p) => { const c = p.parts.flatMap(cellsOf).map((k) => k.split(',').map(Number)), x = Math.min(...c.map((k) => k[0])), y = Math.min(...c.map((k) => k[1])); return c.map(([a, b, k]) => [a - x, b - y, k].join()).sort().join('|'); }));
  if (shapes.size !== 90 || new Set(PICTURES.map((p) => p.name)).size !== 90) fail('fresh: two tangram pictures are the same');
  for (const [game, { make, look }] of Object.entries(LOOK.games(lineup))) {
    const rounds = ['maze', 'slide'].includes(game) ? 1 : 3, again = [], things = new Set(), started = Date.now(); let worst = 0;
    for (let player = 0; player < (rounds === 1 ? 1 : 3); player++) {
      const p = {}, seen = new Set();
      for (let round = 0; round < rounds; round++) {
        again[round] ||= 0;
        for (let level = 1; level <= 30; level++) {
          const seed = (player * 7 + round) * 1000003 + level * 7919 + 1;
          for (let turn = 0; turn < 3; turn++) {
            const t0 = performance.now(), { q } = pickFresh(p, game, (n) => make(level, seed, turn, n), look, game === 'memory' ? 150 : 40), l = look(q);
            worst = Math.max(worst, performance.now() - t0);
            if (seen.has(l.id)) again[round]++;
            seen.add(l.id); (l.things || []).forEach((x) => /^(it|sp|head|cc|full|site)_/.test(x) && things.add(x));
          }
        }
      }
      if (new Set(p.fresh[game].q).size !== p.fresh[game].q.length || p.fresh[game].q.length > 600) fail(`fresh: list of ${game}`);
    }
    if (again[0]) fail(`fresh: ${game} asks ${again[0]} questions twice in the first 30 levels`);
    console.log(`     ${game}: repeats when all levels are played ${rounds} times: ${again.join(', ')}. ${things.size ? things.size + ' different pictures. ' : ''}Slowest pick ${worst.toFixed(0)} ms, ${((Date.now() - started) / 1000).toFixed(1)} s`);
  }
  if (mark('a') === mark('b')) fail('fresh: mark');
  console.log('ok   Fresh questions');
}

// Every word in the game has a Chinese one, with the same { } places. The makers run in Chinese too.
function checkWords() {
  const keys = new Set(), walk = (dir) => readdirSync(dir).forEach((f) => {
    const path = `${dir}/${f}`;
    if (statSync(path).isDirectory()) return walk(path);
    if (path.endsWith('.js') && !f.startsWith('i18n')) for (const m of readFileSync(path, 'utf8').matchAll(/(?<![\w.$])tr?\(\s*('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")/g)) keys.add(m[1].slice(1, -1));
    return null;
  });
  walk('js');
  globalThis.screen = { width: 820, height: 1180 };
  setLang('zh');
  for (const k of keys) tr(k);
  for (const g of GAMES) { tr(g.name); for (const c of g.count || []) tr(c); for (let l = 1; l <= 30 && g.about; l++) g.about(l); }
  for (const p of PARTS) [p.name, p.title, ...p.kinds].forEach((x) => tr(x));
  for (const x of TRIPS) [x.name, x.label, ...x.facts].forEach((y) => tr(y));
  for (const n of [...Object.values(NAME), ...Object.values(ITEMS), ...PICTURES.map((p) => p.name), ...SCENES.map((s) => s[1])]) tr(n);
  const world = JSON.parse(readFileSync('content/countries.json', 'utf8'));
  CONTINENTS.forEach((c) => tr(c[0])); world.later.forEach((c) => tr(c.name));
  for (const c of world.countries) { [c.name, c.capital, c.fact.label, c.fact.value, 'Capital city', 'Hello', 'From home'].forEach((x) => tr(x)); for (const s of c.sites) [s.name, s.wow, s.ask.q, ...s.story.flat().filter((x) => !/^\d+$/.test(x))].forEach((x) => tr(x)); }
  Object.values(GOOD_AT).forEach((x) => tr(x)); ['Sad', 'Angry', 'Scared', 'Happy', 'Sick', 'Left out'].forEach((x) => tr(x));
  for (const word of ['big triangle', 'middle triangle', 'small triangle', 'square', 'slanted piece', 'Checkout', 'Budget Mission', 'Shopkeeper', 'Check the bill']) tr(word);
  for (const m of readFileSync('js/games/shop.js', 'utf8').match(/const NEWS = \{[\s\S]*?\};/)[0].matchAll(/: '([^']+)'/g)) tr(m[1]);
  for (const x of [...Object.values(lineup.tags), ...Object.values(NUM)]) [x.say, x.no, x.ask].filter(Boolean).forEach((y) => tr(y));
  for (let level = 1; level <= 30; level++) for (let i = 0; i < 40; i++) for (let turn = 0; turn < 3; turn++) {
    const seed = level * 100003 + i * 7919 + 1, s = makeSignal(level, seed, turn), l = makeLineup(level, seed, turn, 0, lineup), c = makeCopycat(level, seed, turn, 0, 'pad');
    const shop = makeShop(level, seed, turn);
    if (!['budget', 'bill', 'give'].includes(shop.kind)) { const w = wordsOf(shop, '小星'); for (const x of [w.ask, w.demo, w.yes, ...w.help, ...shop.items.map(nameOf)]) if (/[A-Za-z{}]|undefined/.test(x)) fail(`words: "${x}" is not all Chinese`); }
    for (const w of [s.yes, s.hint, s.hint2, ...(s.words ? s.gaps[0].options : []), ...l.reasons.map((r) => r.say), ...c.odd.flatMap((o) => [o.where, o.yes])]) if (/[A-Za-z{}]|undefined/.test(w)) fail(`words: "${w}" is not all Chinese`);
  }
  for (const k of missing) fail(`words: no Chinese for "${k}"`);
  const holes = (x) => [...new Set(x.match(/\{\w+\}/g) || [])].sort().join();
  for (const [k, v] of Object.entries(ZH)) if (holes(k) !== holes(v)) fail(`words: different { } in "${k}"`);
  setLang('en');
  console.log(`     ${keys.size} words found in the code, ${Object.keys(ZH).length} in Chinese`);
}

// The offline list in files.js must match what is really in the folder.
function checkFiles() {
  const listed = new Set(JSON.parse(readFileSync('files.js', 'utf8').match(/\[[\s\S]*\]/)[0].replace(/,\s*\]/, ']')));
  const real = ['index.html', 'style.css', 'manifest.json'];
  const walk = (dir) => readdirSync(dir).forEach((f) => { const path = `${dir}/${f}`; statSync(path).isDirectory() ? walk(path) : real.push(path); });
  ['js', 'art', 'icons', 'fonts', 'content', 'data'].filter((d) => existsSync(d)).forEach(walk);
  const skip = (f) => /\.(txt|md)$/.test(f) || f === 'icons/icon-1024.png';
  real.filter((f) => !skip(f) && !listed.has(f)).forEach((f) => fail(`files.js is missing ${f}. Run: node tools/list-files.mjs`));
  [...listed].filter((f) => !real.includes(f)).forEach((f) => fail(`files.js lists ${f}, but it does not exist`));
}

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const games = {
  'Maze Moon (iPad)': (l, s) => checkMaze(l, s, 'pad'),
  'Maze Moon (iPhone)': (l, s) => checkMaze(l, s, 'phone'),
  'Ice Slide': checkSlide,
  'Signal Station': checkSignal,
  'Alien Lineup': checkLineup,
  'Copycat Comet': checkCopycat,
  'Memory Planet': checkMemory,
  'Rocket Repair': checkRepair,
  'Space Shop': checkShop,
};
const only = process.argv.slice(2).map((w) => w.toLowerCase());
for (const [name, check] of Object.entries(games)) {
  if (only.length && !only.some((w) => name.toLowerCase().includes(w))) continue;
  const t = Date.now(), before = bad;
  for (let level = 1; level <= 30; level++) for (let i = 0; i < PER_LEVEL; i++) check(level, level * 100003 + i * 7919 + 1);
  console.log(`${bad === before ? 'ok  ' : 'BAD '} ${name}: 30 levels x ${PER_LEVEL} puzzles, ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
if (!only.length || only.includes('bank')) checkBank();
if (!only.length || only.includes('passport')) checkPassport();
if (!only.length || only.includes('friends')) checkFriends();
if (!only.length || only.includes('fresh')) checkFresh();
if (!only.length || only.includes('words')) checkWords();
checkFiles();
console.log(bad ? `\n${bad} problems found.` : '\nAll good.');
process.exit(bad ? 1 : 0);
