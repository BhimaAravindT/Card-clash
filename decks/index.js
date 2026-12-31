// Loads every pack listed here. To add a pack, copy a pack file and add its name to this list.
const PACKS = ['test', 'odi', 't20', 'cur', 'ipl', 'women', 'wwe'];
// Which photo sits where in public/photos/<pack>.webp, ten across and five down.
const PHOTOS = require('./photos.json');

module.exports = Object.fromEntries(PACKS.map(key => {
  const d = require('./' + key), n = d.stats.length;
  const cards = d.cards.map((row, i) => {
    const s = row.slice(3, 3 + n);
    // Checked at start up so a typo in a pack file shows a clear message instead of a broken game.
    if (typeof row[0] !== 'string' || s.length !== n || s.some(v => typeof v !== 'number' || isNaN(v)))
      throw new Error(`decks/${key}.js line for card ${i + 1} (${row[0]}): expected name, colour, role and ${n} numbers`);
    const w = row[3 + n] || row[0];
    return { n: row[0], c: row[1], r: row[2], s, w, p: PHOTOS[key].indexOf(w) };
  });
  return [key, { ...d, cards }];
}));
