// Name Place Animal Thing. One letter for everybody, four words, one minute.
// A word that nobody else wrote gives 10 points, a shared one 5, and a wrong or empty one 0.
const KNOWN = require('./words.json'); // the game's own word book
const { rude } = require('./leaderboard');
const CATS = ['name', 'place', 'animal', 'thing'], TIME = 60, GRACE = 5, CHECK = 60, ROUNDS = [1, 3, 5];
// What the bots write, for each letter: name, place, animal, thing.
const BOT = {
  A: ['Arjun Anita Asha Amit Anjali', 'Agra Ajmer Australia Assam America', 'Ant Alligator Antelope Ape', 'Apple Axe Almirah Agarbatti'],
  B: ['Babu Bharat Bindu Balu Bhavna', 'Bangalore Bhopal Bihar Brazil Bombay', 'Bear Buffalo Bat Bee Bull', 'Bat Ball Bottle Bucket Biscuit'],
  C: ['Chetan Chitra Charan Chandni', 'Chennai Cuttack China Canada Coimbatore', 'Cat Cow Camel Crow Cobra', 'Chair Chalk Cup Comb Chappal'],
  D: ['Deepak Divya Dinesh Durga', 'Delhi Dubai Darjeeling Dehradun', 'Dog Donkey Deer Duck Dolphin', 'Door Desk Duster Drum Dosa'],
  E: ['Esha Eshwar Ekta Eknath', 'Ernakulam Egypt England Erode', 'Elephant Eagle Eel Emu', 'Eraser Egg Envelope Earring'],
  F: ['Farhan Fatima Feroz Falguni', 'France Faridabad Finland Florida', 'Fox Fish Frog Flamingo', 'Fan Fork Football Flute'],
  G: ['Ganesh Geeta Gopal Gauri', 'Goa Gujarat Guntur Germany', 'Goat Giraffe Gorilla Goose', 'Glass Guitar Glue Gift'],
  H: ['Harish Hema Hari Harini', 'Hyderabad Haryana Hubli Hawaii', 'Horse Hen Hippo Hyena', 'Hammer Hat Harmonium House'],
  J: ['Jaya Jatin Jyoti Jagan', 'Jaipur Japan Jammu Jodhpur', 'Jackal Jaguar Jellyfish', 'Jug Jam Jacket Jalebi'],
  K: ['Kiran Kavita Karthik Kamala', 'Kolkata Kerala Kanpur Kenya', 'Kangaroo Kingfisher Koala Kite', 'Kite Key Kettle Kurta'],
  L: ['Lakshmi Lalit Lata Lokesh', 'Lucknow London Ludhiana Ladakh', 'Lion Lizard Leopard Lamb', 'Lamp Lock Ladder Lunchbox'],
  M: ['Mohan Meena Mahesh Madhu', 'Mumbai Mysore Madurai Manali', 'Monkey Mouse Mosquito Mongoose', 'Mango Mirror Mug Mat'],
  N: ['Naveen Neha Nikhil Nandini', 'Nagpur Nepal Nashik Norway', 'Nightingale Newt Narwhal', 'Notebook Needle Nail Newspaper'],
  P: ['Priya Pavan Pooja Prakash', 'Pune Patna Punjab Paris', 'Parrot Peacock Pig Panda', 'Pen Pencil Plate Pillow'],
  R: ['Ravi Radha Rahul Rekha', 'Rajkot Ranchi Russia Raipur', 'Rabbit Rat Rhinoceros Raven', 'Ruler Rope Ring Radio'],
  S: ['Suresh Sita Sanjay Sneha', 'Surat Shimla Srinagar Singapore', 'Snake Sheep Squirrel Spider', 'Spoon Samosa Soap Slate'],
  T: ['Tara Tarun Tejas Tanvi', 'Tirupati Thane Tokyo Trichy', 'Tiger Tortoise Turtle Turkey', 'Table Tiffin Top Tube'],
  W: ['Waqar Wasim Waheeda', 'Warangal Washington Wayanad Wales', 'Wolf Whale Walrus Wasp', 'Watch Wallet Window Whistle'],
};
const LETTERS = Object.keys(BOT), words = (l, c) => BOT[l][c].split(' ');
const flat = w => w.toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
// Everything the bots know is in the book too.
const book = { name: new Set(KNOWN.name.split(' ')), place: new Set(KNOWN.place.split(' ')), animal: new Set(KNOWN.animal.split(' ')), thing: new Set(KNOWN.thing.split(' ')) };
for (const l of LETTERS) CATS.forEach((c, i) => words(l, i).forEach(w => book[c].add(flat(w))));
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
// No list has every name. A name that is not in the book still counts when its letters go together the way they do in real names, so Srivalli passes and Sxkjd does not.
const threes = w => { const s = '^' + w + '$'; return Array.from({ length: s.length - 2 }, (_, i) => s.slice(i, i + 3)); }, seen = {};
for (const n of book.name) for (const t of threes(n)) seen[t] = (seen[t] || 0) + 1;
const likeName = f => f.length > 2 && f.length < 16 && threes(f).filter(t => !seen[t]).length <= (f.length > 7 ? 1 : 0);
const parts = w => w.trim().split(/[ .-]+/).map(flat).filter(Boolean);
const inBook = (cat, w) => { const f = flat(w), b = book[cat]; if (cat === 'name') return b.has(f) || parts(w).every(x => b.has(x)); return b.has(f) || f.endsWith('s') && (b.has(f.slice(0, -1)) || f.endsWith('es') && b.has(f.slice(0, -2)) || f.endsWith('ies') && b.has(f.slice(0, -3) + 'y')); };
// A letter that did not come yet in this game.
const letter = (used, rnd = Math.random) => pick(LETTERS.filter(l => !used.includes(l)), rnd);
// A bot's plan for a round: when it finishes, in seconds, and what it writes. Easy leaves gaps, Hard is quick.
const SPEED = { 1: [52, 62], 2: [38, 54], 3: [24, 36] }, GAPS = { 1: 0.35, 2: 0.12, 3: 0 };
function plan(l, level, rnd = Math.random) {
  const [a, b] = SPEED[level], text = CATS.map((_, c) => { const w = pick(words(l, c), rnd); return rnd() < GAPS[level] ? '' : w; });
  return { at: a + rnd() * (b - a), text };
}
const clean = a => CATS.map((_, i) => String(Array.isArray(a) && typeof a[i] === 'string' ? a[i] : '').replace(/[^\p{L}\p{M}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 20));
// Looks at one word: does it start with the letter, does it look like a word, and is it in the book? 'like' is a name that only looks right.
function look(l, cat, w) {
  const f = flat(w); if (!f) return w.trim() ? 'odd' : 'empty';
  if (rude(w)) return 'rude';
  if (f[0] !== l.toLowerCase()) return 'letter';
  if (f.length < 2 || !/[aeiouy]/.test(f) || /(.)\1\1/.test(f)) return 'odd';
  return inBook(cat, w) ? 'ok' : cat === 'name' && parts(w).every(x => book.name.has(x) || likeName(x)) ? 'like' : 'new';
}
// The points for a round. sheets: for each player four { text, good }.
function points(sheets) {
  return sheets.map((s, p) => s.map((x, c) => !x.good ? 0 : sheets.some((o, q) => q !== p && o[c].good && flat(o[c].text) === flat(x.text)) ? 5 : 10));
}
module.exports = { CATS, TIME, GRACE, CHECK, ROUNDS, LETTERS, BOT, letter, plan, clean, look, points, flat };
