// Quick check of the packs. Run: node test.js
const assert = require('assert'), fs = require('fs'), decks = require('./decks');
for (const [k, d] of Object.entries(decks)) {
  assert.equal(d.cards.length, 50, k + ' needs 50 cards');
  assert.equal(new Set(d.cards.map(c => c.n)).size, 50, k + ' has the same name twice');
  assert.deepEqual(d.cards.filter(c => c.p < 0).map(c => c.n), [], k + ' has cards without a photo');
  assert.ok(fs.existsSync(`${__dirname}/public/photos/${k}.webp`), k + ' photo file is missing');
}
// Book cricket: scoring, passing the bat, a chase, a draw and a player who leaves.
const book = require('./book'), P = (log, out) => ({ log, out });
assert.deepEqual([120, 12, 34, 56, 78].map(book.score), [0, 2, 4, 6, 1]);
for (let i = 0; i < 5000; i++) { const p = book.randomPage(); assert.ok(p % 2 === 0 && p >= 2 && p <= 300); }
assert.deepEqual(book.next([P([4, 0]), P([])], 0, 1), { turn: 1 });
assert.deepEqual(book.next([P([4, 0]), P([4])], 1, 1), { turn: 1 });
let pl = [P([4, 0]), P([4, 1])]; assert.equal(book.next(pl, 1, 1).winner, pl[1]);
pl = [P([4, 0]), P([2, 0])]; assert.equal(book.next(pl, 1, 1).winner, pl[0]);
assert.deepEqual(book.next([P([4, 0]), P([4, 0])], 1, 1), { winner: undefined });
assert.deepEqual(book.next([P([0]), P([6], true), P([])], 1, 1), { turn: 2 });
pl = [P([], true), P([])]; assert.equal(book.next(pl, 0, 1).winner, pl[1]);
console.log('Book cricket rules are right');
// Hand cricket: the same number is out, and a person is part of every ball.
const hand = require('./hand');
assert.deepEqual([[4, 4], [6, 1], [1, 6]].map(x => hand.score(...x)), [0, 6, 1]);
for (let i = 0; i < 500; i++) assert.ok([1, 2, 3, 4, 5, 6].includes(hand.throwOf()));
const Q = (bot, away, out) => ({ bot, away, out });
assert.equal(hand.bowler([Q(true), Q(true), Q(false)], 0), 2); assert.equal(hand.bowler([Q(true), Q(true), Q(false, true)], 1), 2);
assert.equal(hand.bowler([Q(false), Q(false, true), Q(true)], 0), 2); assert.equal(hand.bowler([Q(false), Q(false, false, true), Q(false)], 0), 2);
console.log('Hand cricket rules are right');
// Pen fight: pens never pass through each other or stop on top of each other, every move ends, and the last pen wins.
const pen = require('./pen');
let two = [pen.start(0, 2), pen.start(1, 2)], hit = pen.flick(two, 0, { at: 0, dx: 0, dy: -1 });
assert.ok(hit.hits.length && hit.pens[1] === null || hit.pens[1].y < two[1].y - 5, 'a straight flick must move the other pen');
assert.equal(pen.flick(two, 0, { at: 0, dx: 1, dy: 0 }).pens[0], null); assert.ok(pen.flick(two, 0, { at: 0, dx: 0.2, dy: 0 }).pens[0]);
for (let g = 0; g < 15; g++) {
  const n = 2 + g % 5, players = Array.from({ length: n }, () => ({ lives: 2 })); let pens = players.map((_, i) => pen.start(i, n)), turn = 0, flicks = 0, r;
  do {
    const f = pen.flick(pens, turn, pen.choose(pens, turn, 1 + g % 3)); flicks++;
    f.pens.forEach((p, i) => f.pens.forEach((q, j) => { if (p && q && i < j) assert.ok(pen.near(p, q).far > 2 * pen.R - 1, 'two pens lie on top of each other'); }));
    assert.ok(JSON.stringify(f).length < 30000 && !JSON.stringify(f.frames).includes('NaN')); pens = f.pens;
    f.fell.forEach(x => { if (--players[x.i].lives) pens[x.i] = pen.back(pens, x.i, n); });
    r = pen.next(players, (turn + 1) % n, flicks); turn = r.turn;
  } while (turn !== undefined);
  assert.ok(flicks <= 100);
}
console.log('Pen fight rules are right');
// Bots: they never repeat the stat of the round before, never call a zero, and Hard picks the strongest stat that is left.
const bot = require('./bot');
for (const [k, d] of Object.entries(decks)) for (const card of d.cards) for (const level of [1, 2, 3]) for (let last = 0; last < d.stats.length; last++) {
  const i = bot.choose(d, [card], level, last); assert.ok(d.stats[i] && i !== last, `${k} bot repeated a stat`); assert.ok(card.s[i] !== 0, `${k} bot called a zero on ${card.n}`);
}
const toy = { stats: [{}, {}, { lower: true }], cards: [{ s: [9, 5, 1] }, { s: [1, 4, 5] }, { s: [2, 6, 6] }] };
assert.equal(bot.choose(toy, [toy.cards[0]], 3, null) !== 1, true); assert.equal(bot.choose(toy, [toy.cards[0]], 3, 0), 2);
console.log('Bots never repeat a stat or call a zero');
// Daily challenge: the same day gives everybody the same cards and the same computer, and the next day is different.
const daily = require('./daily'), names = a => a.map(c => c.n).join();
for (let i = 0; i < 400; i++) {
  const day = new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10), next = new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10), d = decks[daily.deck(day)], a = daily.deal(d.cards, day);
  assert.ok(d, 'no pack for ' + day); assert.equal(new Set(a).size, 16); assert.equal(names(a), names(daily.deal(d.cards, day)));
  assert.notEqual(names(a), names(daily.deal(d.cards, next))); assert.notEqual(daily.deck(day), daily.deck(next));
  const wwe = daily.deal(decks.wwe.cards, day); assert.equal(new Set(wwe).size, 16); assert.notEqual(names(wwe), names(daily.deal(decks.wwe.cards, next)));
  assert.equal(bot.choose(d, a.slice(8), 2, 0, daily.seeded(day)), bot.choose(d, a.slice(8), 2, 0, daily.seeded(day)));
}
assert.deepEqual(['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30'].map(daily.deck), ['test', 't20', 'cur', 'ipl', 'odi', 'test']);
assert.deepEqual(['2027-01-03', '2027-01-04', '2027-01-05', '2027-01-10'].map(daily.deck), ['odi', 'women', 'ipl', 'women']);
daily.GAMES.forEach(k => { const g = daily.setup('2026-12-25', k); assert.ok(decks[g.deckKey]); assert.equal(g.dailyGame, k); });
{
  const b = require('./book'), h = require('./hand'), pf = require('./pen'), two = f => { const x = f(daily.seeded('a')), y = f(daily.seeded('a')); assert.deepEqual(x, y); };
  two(r => [1, 2, 3, 4].map(() => b.randomPage(r))); two(r => [1, 2, 3, 4].map(() => h.throwOf(r))); two(r => pf.choose([pf.start(0, 2), pf.start(1, 2)], 1, 2, r));
}
console.log('The daily challenge is the same for everybody');
// Bot names: short, all different, and new for every game.
const nick = require('./names');
assert.equal(new Set(nick.NAMES).size, nick.NAMES.length); nick.NAMES.forEach(n => assert.ok(n.length <= 13, n));
for (let i = 0; i < 300; i++) {
  const room = [{ name: 'samosa sir' }]; for (let j = 0; j < 5; j++) room.push({ bot: true, name: nick.pick(room) });
  const one = room.map(p => p.name); nick.fresh(room); const two = room.map(p => p.name);
  assert.equal(new Set(one.map(n => n.toLowerCase())).size, 6); assert.equal(new Set(two).size, 6); assert.equal(two[0], 'samosa sir'); assert.ok(two.slice(1).every(n => !one.includes(n)));
}
// The leaderboard: only people who join are on it, points and high scores add up, and leaving removes everything.
async function boardTest(lb) {
  const id = n => 'test-person-number-' + n, win = { name: 'Player', kind: 'bots', won: true, runs: 0, game: 'cards' }, one = async n => (await lb.board(id(n))).lists;
  for (const ok of ['Harshit', 'Nazia', 'Akshita', 'Aparna', 'Randhir', 'Claudia', 'Draper', 'रवि', 'O\'Neil 7']) assert.equal(lb.tidy(ok).error, undefined, ok);
  for (const no of ['', 'x', 'Player', '123', 'f u c k', 'FuCk1', 'sh1t', '9876543210 a']) assert.ok(lb.tidy(no).error, no);
  assert.equal(lb.tidy('<b>Asha</b>').name, 'bAshab');
  assert.equal(await lb.result(id(1), { ...win, won: false }), null);
  assert.deepEqual(await lb.result(id(1), { ...win, game: 'book', runs: 30 }), { joined: false, game: 'book', add: 1, runs: 30 });
  assert.equal((await one(1)).week.length, 0); // nothing is public yet
  const j = await lb.join(id(1), 'Asha'); assert.equal(j.got.add, 1); assert.equal(j.got.best, 30); assert.equal(j.got.rank, 1);
  await lb.join(id(2), 'Ravi'); assert.equal((await lb.result(id(2), { ...win, kind: 'friends' })).add, 2);
  const d = { kind: 'daily', won: false, key: 'pen', day: '2026-12-27', runs: 0, game: 'pen' };
  assert.equal((await lb.result(id(2), d)).add, 0); assert.equal((await lb.result(id(2), { ...d, won: true })).add, 0); // only the first try counts
  assert.equal((await lb.result(id(2), { ...d, key: 'wwe', won: true })).add, 3);
  assert.equal((await lb.result(id(1), { ...win, won: false, game: 'book', runs: 12 })).best, undefined);
  let l = await one(1); assert.deepEqual(l.week, [{ name: 'Ravi', score: 5, place: 1, you: false }, { name: 'Asha', score: 1, place: 2, you: true }]); assert.deepEqual(l.all, l.week); assert.deepEqual(l.book, [{ name: 'Asha', score: 30, place: 1, you: true }]);
  for (let i = 0; i < 30; i++) await lb.result(id(1), win);
  assert.equal((await one(1)).week[0].score, 20); // the most in one day from normal games
  for (let i = 10; i < 40; i++) { await lb.join(id(i), 'P' + i); await lb.result(id(i), { ...d, won: true, key: 'book' }); await lb.result(id(i), { ...d, won: true, key: 'hand' }); }
  const b = await lb.board(id(2)); assert.equal(b.lists.week.length, 20); assert.deepEqual(b.me.week, { place: 32, score: 5 }); assert.equal(b.lists.week[5].place, 2);
  await lb.quit(id(1)); l = await lb.board(id(1)); assert.equal(l.name, null); assert.equal(l.off, true); assert.equal(await lb.result(id(1), { ...win, name: 'Asha' }), null); l = await lb.board(id(1)); assert.ok(!JSON.stringify(l).includes('Asha'));
  assert.ok(!JSON.stringify(l).includes('test-person'));
  // A person with a name goes on the board without doing anything. The board follows the name they play with, until they choose one there.
  assert.equal(await lb.result(id(50), { ...win, name: 'Nila', won: false }), null); assert.equal((await lb.board(id(50))).name, null);
  assert.equal((await lb.result(id(50), { ...win, name: 'Nila', game: 'hand', runs: 99 })).name, 'Nila'); assert.equal((await one(50)).hand[0].name, 'Nila');
  assert.equal((await lb.result(id(50), { ...win, name: 'Mala' })).name, 'Mala'); assert.equal((await lb.result(id(50), win)).name, 'Mala'); assert.equal((await one(50)).hand[0].name, 'Mala');
  await lb.join(id(50), 'Star'); assert.equal((await lb.result(id(50), { ...win, name: 'Mala' })).name, 'Star'); assert.equal((await one(50)).hand[0].name, 'Star');
  assert.equal((await lb.result(id(51), { ...win, name: 'sh1t' })).joined, false);
}
// Hard bots: the memory always has the real top card in its list, and it never needs to look at the pile.
{ const d = decks.test;
  for (let g = 0; g < 30; g++) { const m = bot.memory(), all = d.cards.slice().sort(() => Math.random() - 0.5), h = [all.slice(0, 16), all.slice(16, 32), all.slice(32, 48)]; let pot = all.slice(48);
    for (let r = 0; r < 60; r++) { const on = [0, 1, 2].filter(x => h[x].length); if (on.length < 2) break;
      for (const x of on) for (const y of on) if (x !== y) assert.ok(bot.maybe(m, d, h[x], y, h[y].length).includes(h[y][0]), 'the memory lost a card');
      const c = on.map(x => [x, h[x].shift()]), took = c.map(x => x[1]).concat(pot).sort(() => Math.random() - 0.5);
      if (Math.random() < 0.2) { pot.push(...c.map(x => x[1])); bot.note(m, c); } else { const w = on[Math.floor(Math.random() * on.length)]; h[w].push(...took); pot = []; bot.note(m, c, w, took); } } } }
// Hard hand cricket gets somebody who always throws 6 out much more often than Medium does.
{ const h = require('./hand'), outs = l => { let n = 0; for (let i = 0; i < 2000; i++) n += h.botThrow(l, [6, 6, 6, 6, 6, 6], false) === 6; return n / 2000; };
  assert.ok(outs(3) > 0.7 && outs(2) < 0.35 && outs(1) === 0); for (const l of [1, 2, 3]) for (const b of [true, false]) for (let i = 0; i < 300; i++) assert.ok([1, 2, 3, 4, 5, 6].includes(h.botThrow(l, [], b))); }
console.log('Hard bots are right');
// Name Place Animal Thing: the bots' own words are right, wrong words are caught, and shared words give 5.
{ const w = require('./words'), good = a => a.map(text => ({ text, good: !!text }));
  for (const l of w.LETTERS) w.BOT[l].forEach((t, c) => { assert.ok(t.split(' ').length > 2); t.split(' ').forEach(x => assert.equal(w.look(l, w.CATS[c], x), 'ok', x)); });
  for (const [l, c, x, y] of [['B', 'animal', 'Dog', 'letter'], ['B', 'animal', '', 'empty'], ['B', 'thing', 'Bxq', 'odd'], ['B', 'thing', 'Baaag', 'odd'], ['B', 'animal', 'Bablu', 'new'], ['S', 'name', 'Srivalli', 'ok'], ['S', 'name', 'Sai Kumar', 'ok'], ['S', 'name', 'Sxkajd', 'new'], ['A', 'name', 'Asdfgh', 'new'], ['Q', 'name', 'Qwerty', 'new'], ['S', 'thing', 'sh1t', 'rude'], ['S', 'thing', 'Shirt', 'ok'], ['N', 'place', 'New Delhi', 'ok'], ['M', 'animal', 'monkeys', 'ok'], ['S', 'name', 'Shaurya', 'ok'], ['B', 'name', 'Bhavinesh', 'like']]) assert.equal(w.look(l, c, x), y, x);
  assert.deepEqual(w.points([good(['Ravi', 'Rajkot', 'Rat', '']), good(['ravi', 'Ranchi', 'Rat', 'Rope']), good(['Rekha', '', 'Raven', 'Ring'])]), [[5, 10, 5, 0], [5, 10, 5, 10], [10, 0, 10, 10]]);
  assert.deepEqual(w.points([[{ text: 'Rat', good: false }], [{ text: 'rat', good: true }]]), [[0], [10]]);
  assert.deepEqual(w.clean(['  <b>Ravi</b>  ', 5, null]), ['bRavib', '', '', '']); assert.deepEqual(w.clean('x'), ['', '', '', '']);
  const s = () => daily.seeded('2026-12-28 words 0'); assert.equal(w.letter([], s()), w.letter([], s())); assert.deepEqual(w.plan('B', 2, s()), w.plan('B', 2, s()));
  const used = []; for (let i = 0; i < 5; i++) used.push(w.letter(used)); assert.equal(new Set(used).size, 5); }
console.log('Name Place Animal Thing rules are right');
async function dareTest(dare) {
  const x = await dare.make({ name: 'Asha', game: 'hand', wkts: 3, level: 2, log: [6, 0, 4, 0, 0] }); assert.equal(x.runs, 10); assert.match(x.code, /^[A-Z]{6}$/);
  assert.deepEqual(await dare.get(x.code.toLowerCase()), { name: 'Asha', game: 'hand', wkts: 3, level: 2, code: x.code, log: [6, 0, 4, 0, 0], runs: 10 });
  assert.equal((await dare.get((await dare.make({ name: 'sh1t', game: 'book', wkts: 1, level: 2, log: [2, 0] })).code)).name, 'Your friend');
  for (const c of ['', 'AB', 'ABCDEFG', '../../', null]) assert.ok((await dare.get(c)).error); assert.ok((await dare.get('QQQQQQ')).error);
  assert.ok((await dare.make({ name: 'A', game: 'hand', wkts: 1, level: 2, log: [0] })).error); assert.ok((await dare.make({ name: 'A', game: 'cards', wkts: 1, level: 2, log: [4] })).error);
}
process.env.BOARD_FRESH = '0';
dareTest(require('./dare')).then(() => console.log('Challenges are right')).catch(e => { console.error(e); process.exit(1); });
boardTest(require('./leaderboard')).then(() => console.log('The leaderboard is right')).catch(e => { console.error(e); process.exit(1); });
console.log(`All ${Object.values(decks).reduce((n, d) => n + d.cards.length, 0)} cards have stats and a photo`);
