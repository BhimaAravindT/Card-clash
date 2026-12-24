// The daily challenge: one pack and one deal for everybody, eight rounds against the computer. It changes at midnight India time.
const PACKS = ['odi', 'wwe', 'test', 't20', 'cur'], ROUNDS = 8;
const today = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
const deck = day => PACKS[Math.round(Date.parse(day) / 86400000) % PACKS.length];
// Random numbers that always come out the same for the same words, so the deal and the computer's choices are fair to all.
function seeded(words) {
  let a = 2166136261; for (const c of words) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function deal(cards, day) {
  const a = cards.slice(), r = seeded(day);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, ROUNDS * 2);
}
const info = () => { const day = today(); return { day, deck: deck(day), rounds: ROUNDS }; };
module.exports = { ROUNDS, today, deck, seeded, deal, info };
