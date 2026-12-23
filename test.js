// Quick check of the packs. Run: node test.js
const assert = require('assert'), fs = require('fs'), decks = require('./decks');
for (const [k, d] of Object.entries(decks)) {
  assert.equal(d.cards.length, 50, k + ' needs 50 cards');
  assert.equal(new Set(d.cards.map(c => c.n)).size, 50, k + ' has the same name twice');
  assert.deepEqual(d.cards.filter(c => c.p < 0).map(c => c.n), [], k + ' has cards without a photo');
  assert.ok(fs.existsSync(`${__dirname}/public/photos/${k}.webp`), k + ' photo file is missing');
}
console.log('All 250 cards have stats and a photo');
