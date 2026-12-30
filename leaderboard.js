// The leaderboard. Anybody who plays with a name goes on it by themselves, and can change that name or take it off. The server counts every result itself.
// Points: a win against bots is 1, against friends 2, in the daily challenge 3. Normal games give at most 20 points a day, so nobody can win by repeating tiny games.
// High scores: the best innings in book cricket and hand cricket, in a 3 wicket game against Medium or Hard bots.
// It is kept in the same Upstash database as the totals. Without the database it still works, but starts again after each sleep.
const { createHash } = require('crypto');
const URL_ = process.env.UPSTASH_REDIS_REST_URL, TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN, P = 'lastbench:lb:', NAMES = P + 'names';
const TOP = 20, FRESH = +process.env.BOARD_FRESH || 10000, POINTS = { bots: 1, friends: 2, daily: 3 }, MOST = 20, WICKETS = 3;
// The browser keeps a secret id for the board. It is secret, so only a short code made from it is stored.
const code = id => createHash('sha256').update('board ' + id).digest('hex').slice(0, 20);
const india = () => new Date(Date.now() + 5.5 * 3600000), day = () => india().toISOString().slice(0, 10);
const week = () => { const d = india(); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }; // starts on Monday
const KEYS = () => ({ week: P + 'week:' + week(), all: P + 'all', book: P + 'book', hand: P + 'hand' });

// The few database commands used here, kept in memory, for when there is no database.
const mem = new Map(), at = (k, make) => { if (!mem.has(k)) mem.set(k, make); return mem.get(k); };
const order = k => [...at(k, new Map())].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1));
const LOCAL = {
  ZINCRBY: (k, n, m) => { const z = at(k, new Map()); z.set(m, (z.get(m) || 0) + n); return z.get(m); },
  ZADD: (k, gt, n, m) => { const z = at(k, new Map()); if (!z.has(m) || z.get(m) < n) z.set(m, n); return 0; },
  ZREM: (k, m) => +at(k, new Map()).delete(m), ZSCORE: (k, m) => at(k, new Map()).get(m) ?? null,
  ZREVRANGE: (k, a, b) => order(k).slice(a, b + 1).flat(), ZCOUNT: (k, a) => order(k).filter(x => x[1] > +a.slice(1)).length,
  HGET: (k, f) => at(k, new Map()).get(f) ?? null, HSET: (k, f, v) => { at(k, new Map()).set(f, v); return 1; }, HDEL: (k, f) => +at(k, new Map()).delete(f),
  HMGET: (k, ...f) => f.map(x => at(k, new Map()).get(x) ?? null), HINCRBY: (k, f, n) => { const h = at(k, new Map()); h.set(f, (h.get(f) || 0) + n); return h.get(f); },
  SET: (k, v) => { mem.set(k, v); return 'OK'; }, GET: k => mem.get(k) ?? null,
  SADD: (k, m) => { const s = at(k, new Set()), n = s.has(m) ? 0 : 1; s.add(m); return n; }, EXPIRE: () => 1,
};
async function run(commands) {
  if (!URL_ || !TOKEN) return commands.map(([c, ...a]) => LOCAL[c](...a));
  const r = await fetch(URL_ + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify(commands), signal: AbortSignal.timeout(8000) });
  const out = await r.json();
  if (!r.ok || out.some(x => x.error)) throw new Error('storage answered ' + r.status);
  return out.map(x => x.result);
}

// A saved name is the last name the person played with. '=Name' is one they chose on the board, so games do not change it. '-' keeps a person off the board.
const OFF = '-', shown = v => !v || v === OFF ? null : v.replace(/^=/, '');
// Names everybody can see. Words people should not read on a school style game are refused.
// The second list has words that are also inside real names, such as Harshit and Nazia, so those are refused only as whole words.
const BAD = /fuck|bitch|cunt|nigger|nigga|faggot|penis|vagina|slut|whore|hitler|chutiy|madarch|behench|bhench|bhosd|gaandu/, BAD_WORD = /\b(shit|shitty|nazi|rape|rapist|porn|sex|sexy|dick|ass|asshole|gaand|gandu|lund|lauda|laude|lavde|randi|puka|modda|lanja|mc|bc|bsdk)\b/;
const rude = text => { const flat = text.toLowerCase().replace(/0/g, 'o').replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's'); return BAD.test(flat.replace(/[^\p{L}]/gu, '')) || BAD_WORD.test(flat); };
function tidy(name) {
  const n = String(name || '').normalize('NFKC').replace(/[^\p{L}\p{M}\p{N} ._'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
  if (n.length < 2 || !/\p{L}/u.test(n) || n.toLowerCase() === 'player') return { error: 'Write a name or a nickname.' };
  if (/\d{7}/.test(n.replace(/\D/g, ''))) return { error: 'Please do not use a phone number.' };
  return rude(n) ? { error: 'Please pick another name.' } : { name: n };
}

// The last results of people without a name, so that writing one right after a game counts that game.
const waiting = new Map();
async function give(who, { kind, won, runs, game, key, day: on }) {
  const k = KEYS(), out = { add: 0 }, today = day(), later = [];
  if (kind === 'daily') { // only the first finished try of each daily game counts
    const [first] = await run([['SADD', P + 'daily:' + on, who + ' ' + key], ['EXPIRE', P + 'daily:' + on, 259200]]);
    if (first && won) out.add = POINTS.daily;
  } else if (won) {
    const n = POINTS[kind], [sum] = await run([['HINCRBY', P + 'day:' + today, who, n], ['EXPIRE', P + 'day:' + today, 172800]]);
    out.add = Math.max(0, Math.min(n, MOST - (sum - n))); out.full = !out.add;
  }
  if (out.add) later.push(['ZINCRBY', k.week, out.add, who], ['EXPIRE', k.week, 1296000], ['ZINCRBY', k.all, out.add, who]);
  if (runs) { const [old] = await run([['ZSCORE', k[game], who]]); if (old === null || +old < runs) { out.best = runs; later.push(['ZADD', k[game], 'GT', runs, who]); } }
  if (later.length) { await run(later); tops = null; }
  if (out.add) { const [mine] = await run([['ZSCORE', k.week, who]]), [above] = await run([['ZCOUNT', k.week, '(' + mine, '+inf']]); out.rank = above + 1; } // equal scores share a place
  return out;
}
// One finished game for one person. Says what they earned, or what they would earn with a name.
async function result(id, x) {
  try {
    const who = code(id), [saved] = await run([['HGET', NAMES, who]]), t = tidy(x.name);
    if (saved === OFF || !shown(saved) && t.name && !x.won && !x.runs && x.kind !== 'daily') return null;
    if (t.name && saved !== t.name && !(saved && saved[0] === '=')) { await run([['HSET', NAMES, who, t.name]]); tops = null; }
    const name = saved && (saved[0] === '=' || !t.name) ? shown(saved) : t.name;
    if (name) return { joined: true, name, game: x.game, ...await give(who, x) };
    if (!x.won && !x.runs) return null;
    waiting.delete(who); waiting.set(who, { x, t: Date.now() }); if (waiting.size > 500) waiting.delete(waiting.keys().next().value);
    return { joined: false, game: x.game, add: x.won ? POINTS[x.kind] : 0, runs: x.runs };
  } catch (e) { console.log('Leaderboard not saved: ' + e.message); return null; }
}
async function join(id, name) {
  const t = tidy(name); if (t.error) return t;
  try {
    const who = code(id), had = waiting.get(who); await run([['HSET', NAMES, who, '=' + t.name]]); tops = null; waiting.delete(who);
    return { name: t.name, got: had && Date.now() - had.t < 1800000 ? { joined: true, name: t.name, game: had.x.game, ...await give(who, had.x) } : null };
  } catch (e) { console.log('Leaderboard not saved: ' + e.message); return { error: 'That did not work. Please try again in a minute.' }; }
}
// Taking your name off removes your scores too, and later games do not put you back.
async function quit(id) {
  try { const who = code(id), k = KEYS(); await run([['HSET', NAMES, who, OFF], ...Object.values(k).map(z => ['ZREM', z, who])]); waiting.delete(who); tops = null; return { ok: true }; }
  catch (e) { return { error: 'That did not work. Please try again in a minute.' }; }
}
// The top 20 of each list. The answer is kept for a few seconds, so many visitors do not wear out the free database.
let tops = null;
async function top() {
  if (tops && Date.now() - tops.t < FRESH) return tops.lists;
  const k = KEYS(), names = Object.keys(k), rows = await run(names.map(n => ['ZREVRANGE', k[n], 0, TOP + 9, 'WITHSCORES']));
  const lists = {}, ids = [...new Set(rows.flatMap(r => r.filter((_, i) => i % 2 === 0)))], known = {};
  if (ids.length) (await run([['HMGET', NAMES, ...ids]]))[0].forEach((n, i) => { known[ids[i]] = shown(n); });
  names.forEach((n, j) => { lists[n] = []; for (let i = 0; i < rows[j].length; i += 2) if (known[rows[j][i]] && lists[n].length < TOP) lists[n].push({ who: rows[j][i], name: known[rows[j][i]], score: +rows[j][i + 1] }); });
  tops = { t: Date.now(), lists }; return lists;
}
async function board(id) {
  try {
    const who = code(id), k = KEYS(), names = Object.keys(k), lists = await top(), mine = await run([['HGET', NAMES, who], ...names.map(n => ['ZSCORE', k[n], who])]), out = { name: shown(mine[0]), off: mine[0] === OFF, lists: {}, me: {} };
    const far = names.filter((n, i) => out.name && mine[1 + i] !== null && !lists[n].some(x => x.who === who)), score = n => mine[1 + names.indexOf(n)];
    const above = far.length ? await run(far.map(n => ['ZCOUNT', k[n], '(' + score(n), '+inf'])) : [];
    names.forEach(n => {
      // People with the same score share a place.
      out.lists[n] = lists[n].map(x => ({ name: x.name, score: x.score, place: 1 + lists[n].findIndex(y => y.score === x.score), you: x.who === who }));
    });
    far.forEach((n, i) => { out.me[n] = { place: above[i] + 1, score: +score(n) }; });
    return out;
  } catch (e) { console.log('Leaderboard not read: ' + e.message); return { error: 'The leaderboard is resting. Please try again in a minute.' }; }
}
module.exports = { run, result, join, quit, board, tidy, rude, WICKETS };
