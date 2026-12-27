// Hand cricket. The batter and the bowler throw a number from 1 to 6 at the same time.
// The same number is out. Any other number gives the batter the runs they threw. The innings and the winner work like book cricket.
const score = (bat, bowl) => bat === bowl ? 0 : bat;
// Bots like the big numbers a little more, the way people do.
const LIKES = [1, 2, 3, 4, 4, 5, 6, 6];
const throwOf = (rnd = Math.random) => LIKES[Math.floor(rnd() * LIKES.length)];
// Easy likes the small numbers, so it makes few runs and the big numbers are safe against it.
const SMALL = [1, 2, 2, 3, 3, 4, 5];
// Hard learns from a person's earlier throws: which numbers they like, and what they throw after what. It never sees the throw of this ball.
// past: that person's throws in this role, oldest first. batting: true when the bot bats. A wicket is worth about WORTH runs.
const WORTH = 7;
function likely(past) {
  const p = [0, 0.5, 0.5, 0.7, 0.9, 0.9, 1.1], last = past[past.length - 1];
  past.forEach((n, i) => { p[n] += 0.9 ** (past.length - 1 - i); if (i && past[i - 1] === last) p[n] += 1.2 * 0.95 ** (past.length - 1 - i); });
  const sum = p.reduce((a, b) => a + b, 0); return p.map(x => x / sum);
}
function smart(past, batting, rnd = Math.random) {
  const p = likely(past), good = [1, 2, 3, 4, 5, 6].map(n => batting ? (1 - p[n]) * n - p[n] * WORTH : p[n] * (n + WORTH)), top = Math.max(...good);
  // The best numbers come most often, but not always, so it can not be read either.
  const w = good.map(g => Math.exp((g - top) / (batting ? 0.9 : 0.35))); let r = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 6; i++) if ((r -= w[i]) < 0) return i + 1;
  return 6;
}
const botThrow = (level, past, batting) => level === 3 ? smart(past, batting) : level === 1 ? SMALL[Math.floor(Math.random() * SMALL.length)] : throwOf();
// Who bowls: the next person after the batter. A bot never bowls to a bot, so a person is part of every ball.
function bowler(players, turn) {
  const rest = players.map((_, k) => (turn + k) % players.length).slice(1).filter(i => !players[i].out);
  const best = players[turn].bot ? [p => !p.bot && !p.away, p => !p.bot] : [p => !p.bot && !p.away, p => p.bot];
  for (const ok of best) { const i = rest.find(k => ok(players[k])); if (i !== undefined) return i; }
  return rest[0];
}
module.exports = { score, throwOf, botThrow, bowler };
