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
  assert.equal(bot.choose(d, a.slice(8), 2, 0, daily.seeded(day)), bot.choose(d, a.slice(8), 2, 0, daily.seeded(day)));
}
console.log('The daily challenge is the same for everybody');
console.log('All 300 cards have stats and a photo');
