// What the bots say. Funny, never rude, and never about the person. A bot talks now and then, not on every turn.
const LINES = {
  win: ['Homework done? No? Me neither.', 'Thank you, come again!', 'I will keep these safe.', 'My mother will be so proud.', 'Too easy. Next question?', 'I learned this in tuition.', 'Even my tiffin saw that coming.', 'One samosa for me, please!'],
  lose: ['Sir, that is cheating!', 'I was not ready!', 'The fan blew my card!', 'My pencil was not sharp.', 'I let you have that one.', 'Wait, can we start again?', 'I am telling the teacher!', 'My cat ate my best card.'],
  clash: ['Clash! Nobody breathe!', 'Oh ho! Now it is serious.', 'Copying from me, are you?', 'Great minds think alike!'],
  hit: ['That one is on the school roof!', 'Go and get the ball!', 'Did you see that? I did not.', 'Call the newspaper!'],
  out: ['The sun was in my eyes!', 'That was a no ball!', 'I slipped on a banana!', 'Umpire! Review, please!'],
  gotcha: ['Got you!', 'I read your mind!', 'Back to the pavilion!', 'Howzzat!'],
  ouch: ['Who will bring the ball back?', 'My poor bowling!', 'Slow down, please!', 'I need a water break.'],
  knock: ['Mind the gap!', 'Your pen went for lunch.', 'The desk is mine!', 'Pick it up before Sir sees!'],
  fall: ['Who moved the desk?', 'My pen can not swim!', 'It jumped. I saw it!', 'That was my exam pen!'],
  end_win: ['The bell saved you! One more game?', 'Champion of the last bench! That is me.', 'Good game! Now do my homework.', 'Same time tomorrow?'],
  end_lose: ['Okay, okay. You are the boss.', 'I want a rematch. After lunch.', 'I will practise in maths class.', 'You win. My tiffin is yours.'],
};
const any = a => a[Math.floor(Math.random() * a.length)];
// CHANCE: how often a bot talks when something happens. GAP: at least this many turns between two lines.
const CHANCE = +process.env.TALK || 0.45, GAP = 3;
const bots = r => r.players.map((p, i) => i).filter(i => r.players[i].bot && !r.players[i].ghost && !r.players[i].out);
// Puts a line on the last turn, for one of these bots.
function say(r, mood, who = bots(r)) {
  who = who.filter(i => bots(r).includes(i));
  if (!who.length || !r.last || r.seq - (r.spoke || -9) < GAP || Math.random() > CHANCE) return;
  let text = any(LINES[mood]); if (text === r.said) text = any(LINES[mood]);
  r.spoke = r.seq; r.said = text; r.last.talk = { by: any(who), text };
}
// The last word, on the result page.
function bye(r, winner) {
  const b = bots(r), by = winner && b.includes(r.players.indexOf(winner)) ? winner : r.players[any(b)];
  r.bye = winner && by ? { name: by.name, text: any(LINES[by === winner ? 'end_win' : 'end_lose']) } : null;
}
module.exports = { LINES, say, bye };
