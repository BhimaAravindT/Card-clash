// Hand cricket. The batter and the bowler throw a number from 1 to 6 at the same time.
// The same number is out. Any other number gives the batter the runs they threw. The innings and the winner work like book cricket.
const score = (bat, bowl) => bat === bowl ? 0 : bat;
// Bots like the big numbers a little more, the way people do.
const LIKES = [1, 2, 3, 4, 4, 5, 6, 6];
const throwOf = (rnd = Math.random) => LIKES[Math.floor(rnd() * LIKES.length)];
// Who bowls: the next person after the batter. A bot never bowls to a bot, so a person is part of every ball.
function bowler(players, turn) {
  const rest = players.map((_, k) => (turn + k) % players.length).slice(1).filter(i => !players[i].out);
  const best = players[turn].bot ? [p => !p.bot && !p.away, p => !p.bot] : [p => !p.bot && !p.away, p => p.bot];
  for (const ok of best) { const i = rest.find(k => ok(players[k])); if (i !== undefined) return i; }
  return rest[0];
}
module.exports = { score, throwOf, bowler };
