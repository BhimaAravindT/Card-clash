// How a bot picks a stat, the way a person would: judge every number on the card and call one of the good ones.
// It never calls a zero, and never repeats the stat of the round before, whoever chose it.
const beats = (st, a, b) => st.lower ? b - a : a - b;
// How far below its best chance a bot may go. Easy misjudges more, Hard always calls its best.
const SLACK = { 1: 0.4, 2: 0.2, 3: 0 };
function choose(d, hand, level, last, random = Math.random) {
  const top = hand[0], all = d.stats.map((_, i) => i).filter(i => i !== last), some = all.filter(i => top.s[i] !== 0 || d.stats[i].lower);
  // Hard also remembers the cards in its own hand, so it counts only the ones it can not see.
  const rest = d.cards.filter(c => level === 3 ? !hand.includes(c) : c !== top);
  // The share of other cards this stat beats. A draw counts as half.
  const odds = i => rest.reduce((n, c) => { const b = beats(d.stats[i], top.s[i], c.s[i]); return n + (b > 0 ? 1 : b === 0 ? 0.5 : 0); }, 0) / (rest.length || 1);
  const rated = (some.length ? some : all).map(i => [i, odds(i)]), best = Math.max(...rated.map(x => x[1]));
  const good = rated.filter(x => x[1] >= best - SLACK[level]);
  return good[Math.floor(random() * good.length)][0];
}
module.exports = { beats, choose };
