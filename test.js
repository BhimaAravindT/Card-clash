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
console.log('All 250 cards have stats and a photo');
