// "Beat my score". A finished innings is kept under a short code for 30 days, and a friend with the link bats against it whenever they want.
const { run, tidy } = require('./leaderboard');
const KEY = 'lastbench:dare:', DAYS = 30, LETTERS = 'ABCDEFGHJKMNPQRTWXY';
const code = () => Array.from({ length: 6 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
const sum = log => log.reduce((a, b) => a + b, 0);
// A name everybody with the link can read, so the same words are refused as on the leaderboard.
const nice = name => tidy(name).name || 'Your friend';
async function make({ name, game, wkts, level, log }) {
  if (!['book', 'hand'].includes(game) || !sum(log)) return { error: 'Make some runs first!' };
  const c = code();
  try { await run([['SET', KEY + c, JSON.stringify({ name: nice(name), game, wkts, level, log: log.slice(0, 400).join('') }), 'EX', DAYS * 86400]]); return { code: c, runs: sum(log) }; }
  catch (e) { console.log('Challenge not saved: ' + e.message); return { error: 'That did not work. Please try again in a minute.' }; }
}
async function get(c) {
  c = String(c || '').toUpperCase(); if (!/^[A-Z]{6}$/.test(c)) return { error: 'This challenge link is not complete.' };
  try {
    const [t] = await run([['GET', KEY + c]]); if (!t) return { error: 'This challenge is over. Challenges stay open for 30 days.' };
    const x = JSON.parse(t), log = [...x.log].map(Number); return { ...x, code: c, log, runs: sum(log) };
  } catch (e) { console.log('Challenge not read: ' + e.message); return { error: 'That did not work. Please try again in a minute.' }; }
}
module.exports = { make, get };
