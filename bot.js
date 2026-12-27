// How a bot picks a stat, the way a person would: judge every number on the card and call one of the good ones.
// It never calls a zero, and never repeats the stat of the round before, whoever chose it.
const beats = (st, a, b) => st.lower ? b - a : a - b;
// How far below its best chance a bot may go. Easy misjudges more, Hard always calls its best.
const SLACK = { 1: 0.4, 2: 0.2, 3: 0 };
// rivals: only for Hard. For each other player, the cards that can be on top of their pile, as far as a person with a perfect memory could know.
function choose(d, hand, level, last, random = Math.random, rivals) {
  const top = hand[0], all = d.stats.map((_, i) => i).filter(i => i !== last), some = all.filter(i => top.s[i] !== 0 || d.stats[i].lower);
  // Hard also remembers the cards in its own hand, so it counts only the ones it can not see.
  const rest = d.cards.filter(c => level === 3 ? !hand.includes(c) : c !== top);
  // The share of other cards this stat beats. A draw counts as half.
  const odds = i => rest.reduce((n, c) => { const b = beats(d.stats[i], top.s[i], c.s[i]); return n + (b > 0 ? 1 : b === 0 ? 0.5 : 0); }, 0) / (rest.length || 1);
  // With a list for every rival, Hard works out its chance to beat all of them together.
  const lists = rivals && rivals.length && rivals.every(x => x.length) ? rivals : null;
  const chance = i => lists.reduce((all, cards) => all * cards.reduce((n, c) => { const b = beats(d.stats[i], top.s[i], c.s[i]); return n + (b > 0 ? 1 : b === 0 ? 0.5 : 0); }, 0) / cards.length, 1);
  const rated = (some.length ? some : all).map(i => [i, lists ? chance(i) : odds(i)]), best = Math.max(...rated.map(x => x[1]));
  const good = rated.filter(x => x[1] >= best - SLACK[level]);
  return good[Math.floor(random() * good.length)][0];
}
// What everybody has seen on the desk. Each player plays the cards they were dealt first, and then the cards they won, in the order they won them.
const memory = () => ({ seen: new Set(), won: new Map() });
function note(m, played, winner, took) { // played: [[player, card]]. took: the cards the winner puts under their pile.
  played.forEach(([p, c]) => { m.seen.add(c); const w = m.won.get(p); if (w && w[0] && w[0].delete(c) && !w[0].size) w.shift(); });
  if (winner !== undefined) { if (!m.won.has(winner)) m.won.set(winner, []); m.won.get(winner).push(new Set(took)); }
}
// The cards that can be on top of a rival's pile. It never looks at the pile itself, only at how many cards are in it.
function maybe(m, d, hand, rival, count) {
  const w = m.won.get(rival) || [];
  return count > w.reduce((n, x) => n + x.size, 0) || !w.length ? d.cards.filter(c => !m.seen.has(c) && !hand.includes(c)) : [...w[0]];
}
module.exports = { beats, choose, memory, note, maybe };
