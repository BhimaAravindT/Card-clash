// Book cricket. Each player has a log of balls: the runs scored, or 0 for a wicket.
const runs = p => p.log.reduce((a, b) => a + b, 0);
const done = (p, wkts) => p.log.filter(b => !b).length >= wkts;
// The last digit of the left page: 0 is out, 8 is one run, 2, 4 and 6 are what they say.
const score = page => page % 10 === 8 ? 1 : page % 10;
const randomPage = (rnd = Math.random) => 2 * (1 + Math.floor(rnd() * 150));
// Who bats next, or who won. No turn and no winner means a draw.
function next(players, turn, wkts) {
  const here = players.filter(p => !p.out), toBat = here.filter(p => !done(p, wkts));
  if (here.length < 2) return { winner: here[0] };
  const chased = toBat.length === 1 && here.every(p => p === toBat[0] || runs(p) < runs(toBat[0]));
  if (!toBat.length || chased) {
    const most = Math.max(...here.map(runs)), top = here.filter(p => runs(p) === most);
    return { winner: top.length === 1 ? top[0] : undefined };
  }
  while (!toBat.includes(players[turn])) turn = (turn + 1) % players.length;
  return { turn };
}
module.exports = { score, randomPage, next };
