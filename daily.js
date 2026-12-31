// The daily challenge: six small games against the computer, one of each kind, and the same for everybody. It changes at midnight India time.
const GAMES = ['cricket', 'wwe', 'book', 'hand', 'pen', 'words'], ROUNDS = 8, WICKETS = 2, PENS = 2;
// The cricket packs take turns, counted from the day in FROM. Women's Stars joined on 4 January 2027.
const TURNS = [['2027-01-04', ['women', 'ipl', 'odi', 'test', 't20', 'cur']], ['2026-12-25', ['test', 't20', 'cur', 'ipl', 'odi']]];
const today = () => new Date(Date.now() + 5.5 * 3600000).toISOString().slice(0, 10);
const deck = day => { const [FROM, PACKS] = TURNS.find(x => day >= x[0]) || TURNS[1]; const n = Math.round((Date.parse(day) - Date.parse(FROM)) / 86400000) % PACKS.length; return PACKS[(n + PACKS.length) % PACKS.length]; };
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
// What a room needs for one of the day's games.
const setup = (day, key) => ({ daily: day, dailyGame: key, deckKey: key === 'wwe' ? 'wwe' : deck(day), game: ['book', 'hand', 'pen', 'words'].includes(key) ? key : 'cards', wkts: WICKETS, lives: PENS });
const info = () => { const day = today(); return { day, deck: deck(day), rounds: ROUNDS, games: GAMES, wickets: WICKETS, pens: PENS }; };
module.exports = { GAMES, ROUNDS, today, deck, seeded, deal, setup, info };
