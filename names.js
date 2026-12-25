// Funny names for the bots. Keep them to two short words, so six fit across a small phone. No real people.
const NAMES = ['Samosa Sir', 'Chai Champ', 'Pani Puri', 'Pakoda Pro', 'Jalebi Boss', 'Idli Express', 'Dosa Don', 'Vada Power', 'Biryani Boss', 'Nimbu Ninja',
  'Aloo Tiger', 'Captain Kela', 'Mango Uncle', 'Papad Punch', 'Laddoo Legend', 'Paneer Panda', 'Masala Monkey', 'Tiffin Thief', 'Pencil Chor', 'Chalk Chor',
  'Duster Dodger', 'Bunk Master', 'Proxy Present', 'Late Again', 'Sleepy Bench', 'Eraser Eater', 'Ink Blot', 'Exam Escaper', 'Zero Marks', 'Copy Master',
  'Duck Master', 'Googly Guru', 'Yorker Yaar', 'Wide Baba', 'Runout Raju', 'LBW Uncle', 'Sixer Chacha', 'Gully King', 'Free Hit', 'Rain Break'];

// A name that nobody in the room has.
function pick(players, not = []) {
  const used = [...players.map(p => p.name), ...not].map(n => n.toLowerCase()), free = NAMES.filter(n => !used.includes(n.toLowerCase()));
  return free[Math.floor(Math.random() * free.length)];
}
// New names for all the bots, for the next game.
function fresh(players) {
  const old = players.map(p => p.name);
  players.filter(p => p.bot).forEach(p => { p.name = pick(players, old); });
}
module.exports = { NAMES, pick, fresh };
