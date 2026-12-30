const express = require('express'), http = require('http'), path = require('path'), { Server } = require('socket.io');
const decks = require('./decks'), book = require('./book'), hand = require('./hand'), pen = require('./pen'), bot = require('./bot'), activity = require('./activity'), daily = require('./daily'), leaderboard = require('./leaderboard'), talk = require('./talk'), dare = require('./dare'), words = require('./words');
const app = express();
// The game moved to a new link. Visitors to the old link go there, and room invites keep their code.
// Put the new link in NEW_LINK, for example 'https://last-bench.onrender.com'. While it is empty, nothing is forwarded.
const OLD_HOST = 'card-clash-i2za.onrender.com', NEW_LINK = 'https://playlastbench.onrender.com';
app.use((req, res, next) => NEW_LINK && req.hostname === OLD_HOST ? res.set('Cache-Control', 'no-store').redirect(302, NEW_LINK + req.originalUrl) : next());
app.use(express.static(path.join(__dirname, 'public')));
// What a challenge link is about, for the page that opens it.
app.get('/beat/:code', (req, res) => dare.get(req.params.code).then(({ log, ...x }) => res.set('Cache-Control', 'no-store').json(x)));
app.get('/decks.json', (req, res) => res.json(decks));
// Player counts for the owner: numbers only, no names. Bots are never counted.
// shortcut: kept in memory, so it starts again when Render sleeps or restarts. Move to a database if the history matters.
const count = { since: new Date(), people: new Set(), cards: 0, book: 0, hand: 0, pen: 0, words: 0 };
app.get('/stats', (req, res) => {
  const live = Object.values(rooms).filter(r => r.phase === 'play'), when = count.since.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
  res.set('Cache-Control', 'no-store').send(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="30"><title>Last Bench players</title>
<body style="font:20px/1.7 system-ui;max-width:460px;margin:30px auto;padding:0 20px"><h1>Last Bench players</h1>
<h2>Right now</h2>People with the game open: <b>${io.engine.clientsCount}</b><br>People in a game: <b>${live.reduce((n, r) => n + humans(r).filter(p => !p.away).length, 0)}</b><br>Games being played: <b>${live.length}</b>
<h2>Since ${when}</h2>People who played: <b>${count.people.size}</b><br>Stat card games: <b>${count.cards}</b><br>Book cricket games: <b>${count.book}</b><br>Hand cricket games: <b>${count.hand}</b><br>Pen fights: <b>${count.pen}</b><br>Name Place games: <b>${count.words}</b>
<p><small>Bots are not counted. A person who closes the game and opens it again counts again. The totals start again when the server sleeps or restarts.</small></p>`);
});
// The activity board on the first page. Opening the page adds one view, and a browser's first visit adds one visitor.
const board = res => res.set('Cache-Control', 'no-store').json({ ...activity.board(Object.values(rooms).filter(r => !r.solo).length), daily: daily.info() });
app.get('/activity', (req, res) => board(res));
app.post('/activity', (req, res) => { activity.add('views'); if (req.query.first === '1') activity.add('visitors'); board(res); });
const server = http.createServer(app), io = new Server(server);
const rooms = {};
const MAX_ROUNDS = 100;
const SIZES = [10, 20, 30, 40, 50], WICKETS = [1, 3, 5, 10], PENS = [1, 2, 3], LOOKS = 8; // LOOKS: how many pens there are to choose from in a pen fight
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const KEEP_LOBBY = +process.env.KEEP_LOBBY || 10 * 60000, KEEP_PLAY = +process.env.KEEP_PLAY || 2 * 60000;
// No 0, O, 1, I, L, 2, Z, 5, S, U or V, so a code can not be misread.
const LETTERS = 'ABCDEFGHJKMNPQRTWXY';
const newCode = () => { let c; do { c = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join(''); } while (rooms[c]); return c; };
const roomOf = id => Object.values(rooms).find(r => r.players.some(p => p.id === id && !p.left));
// In the daily challenge the computer plays the same way for everybody. n is how far the game is.
const luck = (r, n) => r.daily ? daily.seeded(`${r.daily} ${r.game} ${n}`) : undefined;
const roundsOf = r => r.game === 'words' ? r.daily ? 1 : r.rounds : r.daily ? daily.ROUNDS : MAX_ROUNDS;
const active = r => r.players.filter(p => !p.out);
const humans = r => r.players.filter(p => !p.bot && !p.left);
const names = require('./names');

function view(r, p) {
  const cur = r.players[r.turn], play = r.phase === 'play', i = r.players.indexOf(p), to = r.game === 'hand' && play ? hand.bowler(r.players, r.turn) : undefined, call = r.game === 'hand' && r.calls[p.id] || 0;
  return { code: r.code, solo: r.solo, deckKey: r.deckKey, level: r.level, size: r.size, sizes: SIZES, game: r.game, wkts: r.wkts, wickets: WICKETS, lives: r.lives, livesList: PENS, rounds: r.rounds, roundsList: words.ROUNDS, w: r.game === 'words' && play && r.w ? wordsView(r, p) : undefined, phase: r.phase, isHost: r.host === p.id,
    players: r.players.map(x => ({ name: x.name, count: x.cards.length, out: x.out, you: x.id === p.id, bot: !!x.bot, away: !!x.away, log: x.log || [], lives: x.lives, pen: x.pen, look: x.look })),
    turn: r.turn, to, call, // hand cricket: who bowls, and the number this player has thrown. The other number stays secret until both are in.
    myTurn: play && !!cur && (cur === p || to === i) && !call, turnName: cur && cur.name, top: p.cards[0] || null,
    last: r.last, pot: r.pot.length, clash: r.clash, round: r.round, maxRounds: roundsOf(r), daily: r.daily, dailyGame: r.dailyGame, winnerName: r.winnerName, timeUp: r.timeUp, bye: r.phase === 'over' ? r.bye : null, dare: r.dare };
}
// Everyone has a different pen. A new player gets the first free one, and can change it in the lobby.
const givePens = r => r.players.forEach(p => { if (p.look === undefined) p.look = [...Array(LOOKS).keys()].find(n => r.players.every(x => x.look !== n)); });
const sync = r => (givePens(r), humans(r)).forEach(p => io.to(p.id).emit('state', view(r, p)));
const fixTurn = r => { if (!active(r).length) return; while (r.players[r.turn].out) r.turn = (r.turn + 1) % r.players.length; };
// Each browser's own secret id for the leaderboard. It lasts longer than the id of a tab.
const boards = new Map();
// The leaderboard hears about a finished game once, and tells each person what they earned.
function finish(r, winner) {
  const people = humans(r), kind = r.daily ? 'daily' : people.length > 1 ? 'friends' : 'bots';
  people.forEach(p => {
    const mine = boards.get(p.id); if (!mine || people.some(x => x !== p && boards.get(x.id) === mine)) return; // no points for playing against yourself
    const runs = kind === 'bots' && ['book', 'hand'].includes(r.game) && r.wkts === leaderboard.WICKETS && (r.game === 'book' || r.level > 1) ? p.log.reduce((a, b) => a + b, 0) : 0;
    leaderboard.result(mine, { name: p.name, kind, won: p === winner, runs, game: r.game, key: r.dailyGame, day: r.daily }).then(x => x && io.to(p.id).emit('points', x));
  });
}
// byLeaving: the game ended because somebody left. That gives no points.
function checkEnd(r, byLeaving) {
  const winner = whoWon(r); if (r.phase === 'over') talk.bye(r, winner); if (r.phase === 'over' && !byLeaving) finish(r, winner);
}
function whoWon(r) {
  if (r.game === 'words') {
    const act = active(r), most = Math.max(...act.map(sum)), top = act.filter(p => sum(p) === most); if (act.length > 1 && r.w.stage !== 'end') return;
    r.phase = 'over'; r.winnerName = top.length === 1 ? top[0].name : 'Nobody'; return top.length === 1 ? top[0] : undefined;
  }
  if (r.game !== 'cards') {
    const n = r.game === 'pen' ? pen.next(r.players, r.turn, r.flicks) : book.next(r.players, r.turn, r.wkts);
    if (n.turn === undefined) { r.phase = 'over'; r.timeUp = !!n.timeUp; r.winnerName = n.winner ? n.winner.name : 'Nobody'; } else r.turn = n.turn;
    return n.winner;
  }
  r.players.forEach(p => { if (!p.cards.length) p.out = true; });
  const act = active(r);
  if (act.length <= 1) { r.phase = 'over'; r.winnerName = act[0] ? act[0].name : 'Nobody'; return act[0]; }
  else if (r.round >= roundsOf(r)) {
    const most = Math.max(...act.map(p => p.cards.length)), top = act.filter(p => p.cards.length === most);
    r.phase = 'over'; r.timeUp = true; r.winnerName = top.length === 1 ? top[0].name : 'Nobody'; return top.length === 1 ? top[0] : undefined;
  } else fixTurn(r);
}
function schedule(r) {
  clearTimeout(r.bt);
  if (r.phase !== 'play') return;
  if (r.game === 'hand') return tryThrow(r);
  if (r.game === 'words') return wordsTick(r);
  const cur = r.players[r.turn];
  if (r.game === 'pen') { if (cur.bot) r.bt = setTimeout(() => { if (r.phase === 'play' && r.players[r.turn] === cur) doFlick(r, pen.choose(r.players.map(p => p.pen), r.turn, r.level, luck(r, r.flicks))); }, r.last ? r.last.ms + 1300 : 1200); return; }
  if (cur && cur.bot) r.bt = setTimeout(() => { if (r.phase !== 'play' || r.players[r.turn] !== cur) return; r.game === 'book' ? openBook(r) : doPick(r, bot.choose(decks[r.deckKey], cur.cards, r.level, r.last && r.last.i, r.daily ? daily.seeded(`${r.daily} ${r.round}`) : undefined, r.level === 3 && !r.daily ? active(r).filter(p => p !== cur).map(p => bot.maybe(r.memory, decks[r.deckKey], cur.cards, p, p.cards.length)) : undefined)); }, r.game === 'book' ? (!r.last ? 700 : !r.players[r.last.by].bot ? 1300 : r.last.got ? 750 : 1000) : r.last ? 5200 : 1800);
}
// Name Place Animal Thing. A round has two stages: write, and check. r.w holds the round.
const sum = p => p.log.reduce((a, b) => a + b, 0), cell = (i, c) => i + '.' + c;
function wordsRound(r) {
  const rnd = luck(r, r.round) || Math.random, l = words.letter(r.used, rnd), now = Date.now();
  r.round++; r.used.push(l);
  r.w = { stage: 'write', letter: l, start: now, until: now + words.TIME * 1000, by: null, done: new Set(), ready: new Set(), claims: {}, doubts: {}, sheets: r.players.map(() => ['', '', '', '']), plans: r.players.map(p => p.bot ? words.plan(l, r.level, rnd) : null) };
}
function wordsStop(r, i) {
  const w = r.w; w.done.add(i); if (w.by !== null) return;
  w.by = i; w.until = Math.min(w.until, Date.now() + words.GRACE * 1000);
}
// Whether a word counts. A word in the book always counts, so nobody can take points away from a right word. A name that only looks right is out when more than half of the other people doubt it. A word that is not in the book counts only when more than half of the other people say it is real. Alone, only the book counts.
function counts(r, i, c) {
  const w = r.w, k = cell(i, c), why = w.why[i][c], people = humans(r).filter(p => !p.out);
  if (why === 'ok') return true;
  if (why !== 'like' && why !== 'new') return false;
  const others = people.filter(p => p !== r.players[i]), no = others.filter(p => w.doubts[k] && w.doubts[k].has(p.id)).length;
  if (no && no * 2 > others.length) return false;
  const yes = others.filter(p => w.claims[k] && w.claims[k].has(p.id)).length;
  return why === 'like' || yes * 2 > others.length;
}
const wordsPoints = r => words.points(r.w.sheets.map((s, i) => s.map((text, c) => ({ text, good: counts(r, i, c) }))));
// Nobody waits for a person who lost the connection, unless there is nobody else.
const allReady = r => { const on = humans(r).filter(p => !p.out && !p.away); return on.length > 0 && on.every(p => r.w.ready.has(p.id)); };
function wordsTick(r) {
  clearTimeout(r.bt); const w = r.w, now = Date.now(), here = r.players.map((p, i) => i).filter(i => !r.players[i].out);
  if (w.stage === 'write') {
    here.forEach(i => { const p = w.plans[i]; if (p && !w.done.has(i) && now >= w.start + p.at * 1000 && now < w.until && p.text.every(Boolean)) wordsStop(r, i); });
    if (now >= w.until || here.every(i => w.done.has(i))) {
      // A bot that is not finished has only the words it had time for.
      w.plans.forEach((p, i) => { if (p) w.sheets[i] = p.text.map((t, c) => c < Math.floor(Math.min(1, (now - w.start) / 1000 / p.at) * 4) ? t : ''); });
      w.why = w.sheets.map(s => s.map((t, c) => words.look(w.letter, words.CATS[c], t))); w.stage = 'check'; w.until = now + words.CHECK * 1000;
    }
  } else if (w.stage === 'check' && (now >= w.until || allReady(r))) {
    const pts = wordsPoints(r); r.players.forEach((p, i) => { if (!p.out) p.log.push(pts[i].reduce((a, b) => a + b, 0)); });
    if (r.round < roundsOf(r)) wordsRound(r); else { w.stage = 'end'; return checkEnd(r); }
  }
  const next = Math.min(r.w.until, ...(r.w.stage === 'write' ? r.w.plans.filter((p, i) => p && !r.w.done.has(i)).map(p => r.w.start + p.at * 1000).filter(t => t > now) : []));
  r.bt = setTimeout(() => { if (r.phase === 'play' && r.game === 'words') { wordsTick(r); sync(r); } }, Math.max(20, next - Date.now() + 5));
}
function wordsView(r, p) {
  const w = r.w, me = r.players.indexOf(p), v = { stage: w.stage, letter: w.letter, left: Math.max(0, w.until - Date.now()), by: w.by, done: [...w.done], mine: w.sheets[me] };
  if (w.stage !== 'check') return v; // while writing, nobody gets the words of the others
  const pts = wordsPoints(r);
  v.ready = r.players.map((x, i) => i).filter(i => w.ready.has(r.players[i].id));
  v.grid = r.players.map((x, i) => x.out ? null : w.sheets[i].map((text, c) => { const d = w.doubts[cell(i, c)]; return { text: w.why[i][c] === 'rude' ? '***' : text, why: w.why[i][c], pts: pts[i][c], yes: w.claims[cell(i, c)] ? w.claims[cell(i, c)].size : 0, mineYes: !!w.claims[cell(i, c)] && w.claims[cell(i, c)].has(p.id), doubts: d ? d.size : 0, mine: !!d && d.has(p.id) }; }));
  return v;
}
// Hand cricket: the ball is played when both numbers are in. A bot throws only after the person has, so nobody waits for it.
function tryThrow(r) {
  const two = [r.turn, hand.bowler(r.players, r.turn)], who = two.map(i => r.players[i]);
  if (who.some(p => !p.bot && !r.calls[p.id])) return;
  // A bot may look at what the person threw before, never at this throw. p.threw keeps both roles apart and stays for the next game in this room.
  const past = p => (p.threw = p.threw || { bat: [], bowl: [] }), roles = ['bat', 'bowl'];
  const [bat, bowl] = who.map((p, i) => !p.bot ? r.calls[p.id] : r.daily ? hand.throwOf(luck(r, r.seq)) : hand.botThrow(r.level, past(who[1 - i])[roles[1 - i]], i === 0)), got = hand.score(bat, bowl);
  who.forEach((p, i) => { const a = past(p)[roles[i]]; a.push([bat, bowl][i]); if (a.length > 60) a.shift(); });
  r.calls = {}; who[0].log.push(got);
  r.last = { seq: ++r.seq, bat, bowl, got, by: two[0], to: two[1] };
  if (who[0].bot) talk.say(r, got > 3 ? 'hit' : got ? 'win' : 'out', got && got < 4 ? [] : [two[0]]); else talk.say(r, got > 3 ? 'ouch' : 'gotcha', got && got < 4 ? [] : [two[1]]);
  checkEnd(r);
}
// Pen fight: works out one flick. ms is how long the move takes on the screen.
function doFlick(r, f) {
  const n = r.players.length, by = r.turn, { pens, frames, fell, hits } = pen.flick(r.players.map(p => p.pen), by, f);
  r.players.forEach((p, i) => { p.pen = pens[i]; });
  fell.forEach(({ i }) => { const p = r.players[i]; if (--p.lives > 0) p.pen = pen.back(r.players.map(x => x.pen), i, n); });
  r.flicks++; r.last = { seq: ++r.seq, by, frames, fell, hits, ms: Math.round(frames.length * 1000 / 30) };
  const off = fell.map(x => x.i);
  if (off.some(i => r.players[i].bot)) talk.say(r, 'fall', off); else if (off.length) talk.say(r, 'knock', [by]);
  r.turn = (by + 1) % n; checkEnd(r); sync(r); schedule(r);
}
function ball(r) {
  const p = r.players[r.turn], page = book.randomPage(p.bot ? luck(r, p.log.length) : undefined), got = book.score(page);
  p.log.push(got);
  r.last = { seq: ++r.seq, page, got, by: r.turn };
  if (p.bot) talk.say(r, got > 3 ? 'hit' : 'out', got && got < 4 ? [] : [r.turn]); else talk.say(r, got > 3 ? 'ouch' : 'gotcha', got && got < 4 ? [] : undefined);
  checkEnd(r);
}
function openBook(r) { ball(r); sync(r); schedule(r); }
// Skip: the bots play the rest of their balls at once. Only when no other person is in the game.
function skipBots(r, id) {
  if (r.game !== 'book' || r.phase !== 'play' || !r.players[r.turn].bot || !r.players.every(p => p.bot || p.out || p.id === id)) return;
  while (r.phase === 'play' && r.players[r.turn].bot) ball(r);
  sync(r); schedule(r);
}
function doPick(r, i) {
  const st = decks[r.deckKey].stats[i]; if (!st) return;
  const played = active(r).map(p => ({ p, card: p.cards.shift() }));
  const best = played.reduce((m, x) => bot.beats(st, x.card.s[i], m) > 0 ? x.card.s[i] : m, played[0].card.s[i]);
  const winners = played.filter(x => x.card.s[i] === best);
  const rows = played.map(x => ({ by: r.players.indexOf(x.p), name: x.p.name, card: x.card, won: winners.length === 1 && winners[0] === x, tie: winners.length > 1 && winners.includes(x) }));
  const all = played.map(x => x.card), pairs = played.map(x => [x.p, x.card]);
  r.seq++; r.round++;
  if (winners.length === 1) {
    const w = winners[0].p, took = all.length + r.pot.length, had = r.clash, won = shuffle(all.concat(r.pot)); w.cards.push(...won); bot.note(r.memory, pairs, w, won); r.pot = []; r.clash = []; r.turn = r.players.indexOf(w);
    r.last = { seq: r.seq, i, rows, winner: w.name, took, had };
    if (w.bot) talk.say(r, 'win', [r.turn]); else talk.say(r, 'lose', rows.map(x => x.by));
  } else { // A clash: the cards stay on the desk, where everyone can see them, until somebody wins a round.
    r.last = { seq: r.seq, i, rows, winner: null, had: r.clash };
    bot.note(r.memory, pairs); talk.say(r, 'clash', rows.filter(x => x.tie).map(x => x.by));
    r.pot.push(...all); r.clash = r.clash.concat(rows.map(({ name, card, tie }) => ({ name, card, tie, i })));
  }
  checkEnd(r); sync(r); schedule(r);
}

function newRoom(id, name, more) {
  drop(id);
  const c = newCode();
  return rooms[c] = { code: c, host: id, deckKey: 'test', level: 2, size: 50, game: 'cards', solo: true, wkts: 3, lives: 2, rounds: 3, calls: {}, chat: [], phase: 'lobby', players: [{ id, name: String(name || '').slice(0, 14) || 'Player', cards: [] }], turn: 0, pot: [], clash: [], last: null, seq: 0, round: 0, ...more };
}
function begin(r) {
  const all = decks[r.deckKey].cards, pile = r.daily ? daily.deal(all, r.daily) : shuffle(all.slice()).slice(0, r.size), n = r.players.length, per = Math.floor(pile.length / n);
  r.players.forEach((p, i) => { p.cards = pile.slice(i * per, (i + 1) * per); p.out = false; });
  if (r.game !== 'cards') { r.players.forEach((p, i) => { p.cards = []; p.log = p.ghost ? p.ghost.slice() : []; p.lives = r.game === 'pen' ? r.lives : undefined; p.pen = r.game === 'pen' ? pen.start(i, n) : undefined; }); pile.length = 0; }
  Object.assign(r, { phase: 'play', turn: r.daily && ['book', 'hand'].includes(r.game) ? 1 : 0 /* the computer bats first, so everyone chases the same way */, pot: pile.slice(n * per), clash: [], last: null, seq: 0, round: 0, flicks: 0, calls: {}, timeUp: false, memory: bot.memory(), spoke: -9, bye: null });
  r.players.forEach(p => { p.dare = null; });
  Object.assign(r, { used: [], w: null }); if (r.game === 'words') wordsRound(r);
  count[r.game]++; activity.add('games');
  humans(r).forEach(p => count.people.add(p.id));
  console.log(`GAME ${r.daily ? 'daily' : r.game}, people ${humans(r).length}, bots ${r.players.filter(p => p.bot).length}`);
  sync(r); schedule(r);
}

// Room chat. It lives only as long as the room, and only the people in the room get it.
const line = (m, id) => ({ name: m.name, text: m.text, sys: !!m.sys, you: m.from === id });
const history = (r, id) => io.to(id).emit('chat', r.chat.map(m => line(m, id)));
function post(r, m) {
  r.chat.push(m); if (r.chat.length > 40) r.chat.shift();
  humans(r).forEach(p => io.to(p.id).emit('say', line(m, p.id)));
}

// A player really leaves: the lobby seat is freed, or their cards go to the pot mid game.
function drop(id) {
  const r = roomOf(id); if (!r) return;
  const p = r.players.find(x => x.id === id); clearTimeout(p.t); p.left = true;
  if (r.phase === 'lobby') r.players = r.players.filter(x => x !== p);
  else { r.pot.push(...p.cards); p.cards = []; p.out = true; p.pen = null; r.calls = {}; if (r.phase === 'play') { checkEnd(r, true); schedule(r); } }
  if (!humans(r).length) { clearTimeout(r.bt); delete rooms[r.code]; return; }
  if (r.host === id) r.host = humans(r)[0].id;
  post(r, { sys: true, text: `${p.name} left the room.` });
  sync(r);
}

io.on('connection', socket => {
  // The browser sends its own secret id, so the same person gets the same seat back after a lost connection.
  const own = socket.handshake.auth.id, id = typeof own === 'string' && /^[\w-]{20,60}$/.test(own) ? own : socket.id;
  socket.join(id);
  const room = () => roomOf(id), back = room();
  if (back) { const p = back.players.find(x => x.id === id); clearTimeout(p.t); p.away = false; history(back, id); sync(back); } else socket.emit('gone');
  const hostLobby = () => { const r = room(); return r && r.host === id && r.phase === 'lobby' ? r : null; };
  socket.on('create', (name, bots, cb) => {
    const r = newRoom(id, name, { solo: bots > 0 });
    for (let i = 0; i < Math.min(+bots || 0, 5); i++) r.players.push({ id: 'bot' + i, bot: true, name: names.pick(r.players), cards: [] });
    if (!r.solo) activity.add('rooms');
    typeof cb === 'function' && cb({ ok: true }); history(r, id); sync(r);
  });
  socket.on('daily', (name, key, look) => {
    const r = newRoom(id, name, daily.setup(daily.today(), daily.GAMES.includes(key) ? key : 'cricket'));
    if (Number.isInteger(look) && look >= 0 && look < LOOKS) r.players[0].look = look;
    r.players.push({ id: 'bot0', bot: true, name: 'Computer', cards: [] });
    history(r, id); begin(r);
  });
  // Challenge a friend. "dare" keeps the innings this person just played, and "beat" starts a chase after somebody else's.
  socket.on('dare', cb => {
    const r = room(), p = r && r.players.find(x => x.id === id); if (typeof cb !== 'function') return;
    if (!p || r.phase !== 'over' || r.daily) return cb({ error: 'Play a game first.' });
    if (p.dare) return cb(p.dare);
    if (!calm(40)) return cb({ error: 'Please wait a minute.' });
    dare.make({ name: p.name, game: r.game, wkts: r.wkts, level: r.level, log: p.log }).then(x => { if (x.code) p.dare = x; cb(x); });
  });
  socket.on('beat', async (code, name, cb) => {
    if (typeof cb !== 'function') return; if (!calm(40)) return cb({ error: 'Please wait a minute.' });
    const x = await dare.get(code); if (x.error || !socket.connected) return cb(x);
    const r = newRoom(id, name, { game: x.game, wkts: x.wkts, level: x.level, dare: { code: x.code, runs: x.runs } }), me = r.players[0];
    // The friend's innings is over before the game starts, so this person only has to chase it.
    const ghost = [...x.log, ...Array(Math.max(0, x.wkts - x.log.filter(n => !n).length)).fill(0)];
    r.players.push({ id: 'bot0', bot: true, ghost, name: x.name.toLowerCase() === me.name.toLowerCase() ? 'Your friend' : x.name, cards: [] });
    r.dare.name = r.players[1].name; cb({ ok: true }); history(r, id); begin(r);
  });
  socket.on('join', (c, name, cb) => {
    if (typeof cb !== 'function') return;
    const r = rooms[String(c).toUpperCase().replace(/[^A-Z]/g, '')];
    if (!r) return cb({ error: 'No room has that code. Check it with your friend.' });
    if (room() === r) { cb({ ok: true }); return sync(r); }
    if (r.phase !== 'lobby') return cb({ error: 'Game already started' });
    if (r.players.length >= 6) return cb({ error: 'Room is full' });
    drop(id);
    r.players.push({ id, name: String(name).slice(0, 14) || 'Player', cards: [] });
    cb({ ok: true }); history(r, id); sync(r);
    post(r, { sys: true, text: `${r.players.find(p => p.id === id).name} came into the room!` });
  });
  // One talker can not flood the room: a short gap is needed between two messages.
  const talker = () => { const r = room(), p = r && r.players.find(x => x.id === id), t = Date.now(); if (!p || t - (p.said || 0) < 150) return null; p.said = t; return { r, p }; };
  socket.on('say', t => { const text = typeof t === 'string' ? t.trim().slice(0, 120) : '', x = text && talker(); if (x) post(x.r, { from: id, name: x.p.name, text }); });
  socket.on('fling', e => { const x = Number.isInteger(e) && e >= 0 && e < 8 && talker(); if (x) humans(x.r).forEach(p => io.to(p.id).emit('fling', { e, name: x.p.name, you: p.id === id })); });
  // The leaderboard. People go on it with the name they play with. They can change that name or take it off.
  const mine = socket.handshake.auth.board, mark = typeof mine === 'string' && /^[\w-]{20,60}$/.test(mine) ? mine : '';
  if (mark) { boards.delete(id); boards.set(id, mark); if (boards.size > 5000) boards.delete(boards.keys().next().value); }
  let asks = [];
  const calm = most => { const t = Date.now(); asks = asks.filter(x => t - x < 60000); return asks.push(t) <= most; };
  socket.on('board', cb => { if (typeof cb === 'function') calm(40) ? leaderboard.board(mark).then(cb) : cb({ error: 'Please wait a minute.' }); });
  socket.on('joinboard', (name, cb) => { if (typeof cb === 'function') !mark || !calm(8) ? cb({ error: 'Please wait a minute.' }) : leaderboard.join(mark, name).then(cb); });
  socket.on('quitboard', cb => { if (typeof cb === 'function') mark && calm(8) ? leaderboard.quit(mark).then(cb) : cb({ error: 'Please wait a minute.' }); });
  socket.on('feedback', (kind, text, cb) => {
    if (typeof cb !== 'function' || typeof text !== 'string' || !text.trim()) return;
    activity.feedback(id, ['Idea', 'Problem', 'I like it'].includes(kind) ? kind : 'Idea', text.replace(/\s+/g, ' ').trim().slice(0, 500)).then(cb);
  });
  socket.on('deck', k => { const r = hostLobby(); if (r && Object.hasOwn(decks, k)) { r.deckKey = k; sync(r); } });
  socket.on('level', l => { const r = hostLobby(); if (r && [1, 2, 3].includes(+l)) { r.level = +l; sync(r); } });
  socket.on('size', n => { const r = hostLobby(); if (r && SIZES.includes(+n)) { r.size = +n; sync(r); } });
  socket.on('game', g => { const r = hostLobby(); if (r && ['cards', 'book', 'hand', 'pen', 'words'].includes(g)) { r.game = g; sync(r); } });
  socket.on('wkts', n => { const r = hostLobby(); if (r && WICKETS.includes(+n)) { r.wkts = +n; sync(r); } });
  socket.on('lives', n => { const r = hostLobby(); if (r && PENS.includes(+n)) { r.lives = +n; sync(r); } });
  socket.on('rounds', n => { const r = hostLobby(); if (r && words.ROUNDS.includes(+n)) { r.rounds = +n; sync(r); } });
  // Name Place Animal Thing. "write" keeps what is on the paper so far, so nothing is lost when somebody shouts stop.
  const writer = stage => { const r = room(); return r && r.game === 'words' && r.phase === 'play' && r.w.stage === stage ? { r, w: r.w, i: r.players.findIndex(p => p.id === id && !p.left) } : null; };
  socket.on('write', (round, a) => { const x = writer('write'); if (x && round === x.r.round && !x.w.done.has(x.i)) x.w.sheets[x.i] = words.clean(a); });
  socket.on('stop', (round, a, cb) => {
    const x = writer('write'); if (typeof cb !== 'function' || !x || round !== x.r.round || x.w.done.has(x.i)) return;
    const s = words.clean(a), bad = s.findIndex((t, c) => !['ok', 'like', 'new'].includes(words.look(x.w.letter, words.CATS[c], t)));
    x.w.sheets[x.i] = s; if (bad >= 0) return cb({ bad, why: words.look(x.w.letter, words.CATS[bad], s[bad]) });
    cb({ ok: true }); wordsStop(x.r, x.i); schedule(x.r); sync(x.r);
  });
  // Doubt the word of a friend, or say that a word is real when the book does not know it. A second tap takes it back.
  const judge = (i, c, list, can) => {
    const x = writer('check'); if (!x || !Number.isInteger(i) || i === x.i || !x.r.players[i] || x.r.players[i].bot || !words.CATS[c] || !can.includes(x.w.why[i][c])) return;
    const d = x.w[list][cell(i, c)] = x.w[list][cell(i, c)] || new Set(); d.delete(id) || d.add(id); sync(x.r);
  };
  socket.on('doubt', (i, c) => judge(i, c, 'doubts', ['like']));
  socket.on('real', (i, c) => judge(i, c, 'claims', ['new']));
  socket.on('ready', round => { const x = writer('check'); if (x && round === x.r.round) { x.w.ready.add(id); schedule(x.r); sync(x.r); } });
  socket.on('look', n => {
    const r = room(); if (!r || r.phase !== 'lobby' || !Number.isInteger(n) || n < 0 || n >= LOOKS) return;
    givePens(r); const me = r.players.find(p => p.id === id), other = r.players.find(p => p !== me && p.look === n);
    if (other && !other.bot) return; // a friend has this pen
    if (other) other.look = me.look; // a bot swaps
    me.look = n; sync(r);
  });
  socket.on('addbot', () => { const r = hostLobby(); if (r && r.players.length < 6) { const n = r.players.filter(p => p.bot).length; r.players.push({ id: 'bot' + Date.now() + n, bot: true, name: names.pick(r.players), cards: [] }); sync(r); } });
  socket.on('rmbot', () => { const r = hostLobby(); if (r) { const i = r.players.map(p => p.bot).lastIndexOf(true); if (i >= 0) { r.players.splice(i, 1); sync(r); } } });
  socket.on('start', () => { const r = hostLobby(); if (r && r.players.length > 1) begin(r); });
  socket.on('skip', () => { const r = room(); if (r) skipBots(r, id); });
  socket.on('throw', n => {
    const r = room(); if (!r || r.game !== 'hand' || r.phase !== 'play' || ![1, 2, 3, 4, 5, 6].includes(n) || r.calls[id]) return;
    if (![r.turn, hand.bowler(r.players, r.turn)].some(i => r.players[i].id === id)) return;
    r.calls[id] = n; tryThrow(r); sync(r);
  });
  socket.on('flick', f => {
    const r = room(); if (!r || r.game !== 'pen' || r.phase !== 'play' || r.players[r.turn].id !== id || !f || ![f.at, f.dx, f.dy].every(Number.isFinite) || Math.hypot(f.dx, f.dy) < 0.05) return;
    clearTimeout(r.bt); doFlick(r, f);
  });
  socket.on('pick', i => { const r = room(); if (r && ['cards', 'book'].includes(r.game) && r.phase === 'play' && r.players[r.turn].id === id) { clearTimeout(r.bt); r.game === 'book' ? openBook(r) : doPick(r, i); } });
  socket.on('again', () => { const r = room(); if (r && r.host === id && r.phase === 'over' && !r.daily && !r.dare) { r.phase = 'lobby'; r.last = null; r.pot = []; r.clash = []; r.players = r.players.filter(p => !p.left); r.players.forEach(p => { p.cards = []; p.out = false; }); names.fresh(r.players); sync(r); } });
  socket.on('leave', cb => { drop(id); typeof cb === 'function' && cb(); });
  // Phones cut the connection when people open WhatsApp to send the code, so a seat is kept for a while.
  socket.on('disconnect', () => {
    const r = roomOf(id); if (!r || io.sockets.adapter.rooms.has(id)) return;
    const p = r.players.find(x => x.id === id); p.away = true;
    clearTimeout(p.t); p.t = setTimeout(() => drop(id), r.phase === 'lobby' ? KEEP_LOBBY : KEEP_PLAY); sync(r);
  });
});
// Render sends SIGTERM before it stops the server, so the last numbers are saved first.
process.on('SIGTERM', () => activity.save().finally(() => process.exit(0)));
server.listen(process.env.PORT || 3000, () => console.log('Running on port ' + (process.env.PORT || 3000)));
