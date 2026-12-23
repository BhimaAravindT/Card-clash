// How a bot picks a stat. Easy: any stat. Medium: any from its stronger half. Hard: the strongest against the cards it can not see.
// No level repeats the stat of the round before, whoever chose it.
const beats = (st, a, b) => st.lower ? b - a : a - b;
function choose(d, hand, opponents, level, last) {
  const free = d.stats.map((_, i) => i).filter(i => i !== last), any = a => a[Math.floor(Math.random() * a.length)];
  if (level === 1) return any(free);
  const top = hand[0], rest = d.cards.filter(c => level === 2 ? c !== top : !hand.includes(c));
  // The share of other cards this stat beats. A draw counts as half.
  const odds = i => rest.reduce((n, c) => { const b = beats(d.stats[i], top.s[i], c.s[i]); return n + (b > 0 ? 1 : b === 0 ? 0.5 : 0); }, 0) / (rest.length || 1);
  const best = free.map(i => [i, odds(i) ** opponents]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return level === 2 ? any(best.slice(0, Math.ceil(best.length / 2))) : best[0];
}
module.exports = { beats, choose };
