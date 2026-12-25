// The activity board on the first page: real totals only, with no names and no bots.
// Render's free plan forgets everything when it sleeps, so lasting totals are kept in a free Upstash Redis database.
// Its address and token come from Render's Environment settings. Without them the board still works, but starts again after each sleep.
const URL_ = process.env.UPSTASH_REDIS_REST_URL, TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN, KEY = 'lastbench', WAIT = +process.env.SAVE_WAIT || 5000;
const total = { games: 0, rooms: 0, visitors: 0, views: 0 }, unsaved = { ...total }, since = new Date();
let loaded = false, timer = null, busy = false;
async function redis(commands) {
  const r = await fetch(URL_ + '/pipeline', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify(commands), signal: AbortSignal.timeout(8000) });
  const out = await r.json();
  if (!r.ok || out.some(x => x.error)) throw new Error('storage answered ' + r.status);
  return out.map(x => x.result);
}
// Only the new part is sent, and the answer is the true total, so a restart or a second copy of the server never wipes numbers.
async function save() {
  clearTimeout(timer); timer = null;
  if (!URL_ || !TOKEN || busy) return;
  busy = true;
  const names = Object.keys(total), sent = { ...unsaved };
  try {
    const saved = await redis(names.map(n => ['HINCRBY', KEY, n, sent[n]]));
    names.forEach((n, i) => { unsaved[n] -= sent[n]; total[n] = saved[i] + unsaved[n]; });
    loaded = true;
  } catch (e) { console.log('Activity totals not saved, trying again later: ' + e.message); }
  busy = false;
  if (!loaded || names.some(n => unsaved[n])) later(loaded ? WAIT : 60000);
}
const later = ms => { timer = timer || setTimeout(save, ms); timer.unref(); };
const add = n => { total[n]++; unsaved[n]++; if (URL_) later(WAIT); };
// "since" is sent only when the numbers are not the full history.
const board = live => ({ ...total, live, since: loaded ? null : since });
// Feedback from players goes to its own list in the same database, newest first, and only the last 500 are kept.
// No page of the game shows it. The owner reads it in Upstash: Data Browser, then lastbench:feedback.
const sent = {};
async function feedback(id, kind, text) {
  const t = Date.now(), recent = who => (sent[who] || []).filter(x => t - x < 3600000);
  for (const k in sent) if (!recent(k).length) delete sent[k];
  if (recent(id).length >= 3 || recent('all').length >= 100) return 'many';
  if (!URL_ || !TOKEN) return 'failed';
  const when = new Date(t).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  sent[id] = [...recent(id), t]; sent.all = [...recent('all'), t];
  try { await redis([['LPUSH', KEY + ':feedback', `${when} | ${kind} | ${text}`], ['LTRIM', KEY + ':feedback', 0, 499]]); return 'ok'; }
  catch (e) { console.log('Feedback not saved: ' + e.message); return 'failed'; }
}
save();
module.exports = { add, board, save, feedback };
