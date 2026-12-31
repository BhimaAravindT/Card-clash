// Pen fight. Each player flicks their own pen in turn. A pen whose middle leaves the desk falls. The last pen on the desk wins.
// The server works out every move, so all players see the same thing. The desk is 100 wide and 130 long.
const W = 100, H = 130, HALF = 14, R = 2.2, FLICKS = 100;
const SPEED = 175, SLOW = 115, SPIN = 15, SPIN_SLOW = 14, STEP = 1 / 240, EVERY = 8, LONGEST = 4;
const TURN = HALF * HALF / 3; // how hard a pen is to spin
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Where the pens start: on a ring around the middle of the desk.
function start(i, n) { const t = Math.PI / 2 + i * 2 * Math.PI / n; return { x: W / 2 + Math.cos(t) * 28, y: H / 2 + Math.sin(t) * 42, a: 0 }; }
// The closest points of two pens. Pens are straight lines with round ends.
function near(p, q) {
  const ux = Math.cos(p.a), uy = Math.sin(p.a), vx = Math.cos(q.a), vy = Math.sin(q.a), dx = p.x - q.x, dy = p.y - q.y;
  const b = ux * vx + uy * vy, d = ux * dx + uy * dy, e = vx * dx + vy * dy, k = 1 - b * b;
  let s = k > 1e-6 ? clamp((b * e - d) / k, -HALF, HALF) : clamp(-d, -HALF, HALF), t = clamp(b * s + e, -HALF, HALF);
  s = clamp(b * t - d, -HALF, HALF);
  const ax = p.x + ux * s, ay = p.y + uy * s, bx = q.x + vx * t, by = q.y + vy * t;
  return { ax, ay, bx, by, far: Math.hypot(ax - bx, ay - by) };
}
function bump(p, q) {
  const c = near(p, q); if (c.far >= 2 * R) return 0;
  let nx = c.ax - c.bx, ny = c.ay - c.by, l = c.far;
  if (l < 1e-6) { nx = p.x - q.x; ny = p.y - q.y; l = Math.hypot(nx, ny) || 1; if (!nx && !ny) nx = 1; }
  nx /= l; ny /= l;
  const push = (2 * R - c.far) / 2; p.x += nx * push; p.y += ny * push; q.x -= nx * push; q.y -= ny * push;
  const mx = (c.ax + c.bx) / 2, my = (c.ay + c.by) / 2, rx = mx - p.x, ry = my - p.y, sx = mx - q.x, sy = my - q.y;
  const v = (p.vx - p.w * ry - q.vx + q.w * sy) * nx + (p.vy + p.w * rx - q.vy - q.w * sx) * ny;
  if (v >= 0) return 0;
  const cp = rx * ny - ry * nx, cq = sx * ny - sy * nx, j = -1.6 * v / (2 + cp * cp / TURN + cq * cq / TURN);
  p.vx += j * nx; p.vy += j * ny; p.w += cp * j / TURN; q.vx -= j * nx; q.vy -= j * ny; q.w -= cq * j / TURN;
  return -v;
}
// One flick. at: where on the pen, from -1 to 1. dx, dy: direction and strength, at most 1 long.
// Gives the pens after the move, 30 pictures a second for the screen, who fell and when, and when pens hit.
function flick(pens, who, { at, dx, dy }) {
  const ps = pens.map(p => p && { ...p, vx: 0, vy: 0, w: 0 }), me = ps[who], long = Math.hypot(dx, dy), k = long > 1 ? 1 / long : 1;
  dx *= k; dy *= k; at = clamp(at, -1, 1);
  const side = Math.cos(me.a) * dy - Math.sin(me.a) * dx, fly = SPEED * (1 - 0.3 * Math.abs(at * side));
  me.vx = dx * fly; me.vy = dy * fly; me.w = at * side * SPIN;
  const round = v => Math.round(v * 100) / 100, shot = () => ps.map(p => p && [round(p.x), round(p.y), round(p.a)]), frames = [shot()], fell = [], hits = [];
  for (let n = 1; n <= LONGEST / STEP; n++) {
    let moving = false;
    ps.forEach(p => {
      if (!p) return;
      const v = Math.hypot(p.vx, p.vy), left = Math.max(0, v - SLOW * STEP); if (v) { p.vx *= left / v; p.vy *= left / v; }
      p.w = Math.sign(p.w) * Math.max(0, Math.abs(p.w) - SPIN_SLOW * STEP);
      p.x += p.vx * STEP; p.y += p.vy * STEP; p.a += p.w * STEP; if (left || p.w) moving = true;
    });
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (ps[i] && ps[j]) { const h = bump(ps[i], ps[j]); if (h > 6) hits.push([Math.ceil(n / EVERY), Math.min(1, round(h / 150))]); if (h) moving = true; }
    ps.forEach((p, i) => { if (p && (p.x < 0 || p.x > W || p.y < 0 || p.y > H)) { fell.push({ i, f: Math.ceil(n / EVERY), dx: round(p.vx / SPEED), dy: round(p.vy / SPEED), at: [round(p.x), round(p.y), round(p.a)] }); ps[i] = null; } });
    if (n % EVERY === 0) frames.push(shot());
    if (!moving) { frames.push(shot()); break; }
  }
  return { pens: ps.map(p => p && { x: p.x, y: p.y, a: p.a }), frames, fell, hits: hits.slice(0, 12) };
}
// A pen that comes back starts at its own place, or at the freest place when a pen is lying there.
function back(pens, i, n) {
  const room = s => Math.min(...pens.map(p => p ? near(s, p).far : 999)), own = start(i, n);
  return room(own) > 6 ? own : Array.from({ length: 12 }, (_, k) => start(k, 12)).reduce((a, b) => room(b) > room(a) ? b : a);
}
// Who flicks next, or who won. No turn and no winner means a draw.
function next(players, turn, flicks) {
  const here = players.filter(p => !p.out && p.lives > 0);
  if (here.length < 2) return { winner: here[0] };
  if (flicks >= FLICKS) { const most = Math.max(...here.map(p => p.lives)), top = here.filter(p => p.lives === most); return { winner: top.length === 1 ? top[0] : undefined, timeUp: true }; }
  while (!here.includes(players[turn])) turn = (turn + 1) % players.length;
  return { turn };
}
// A bot tries some flicks in its head and takes the best one. Its hand shakes on Easy and Medium. No bot can flick harder than a person: the full power is the same for everyone.
const TRIES = { 1: 3, 2: 8, 3: 110 }, SHAKE = { 1: 0.4, 2: 0.2, 3: 0.015 };
function choose(pens, who, level, rnd = Math.random) {
  const me = pens[who], others = pens.map((p, i) => i).filter(i => pens[i] && i !== who), edge = p => Math.min(p.x, W - p.x, p.y, H - p.y);
  const shot = (from, to, wide) => { const t = Math.atan2(to.y - from.y, to.x - from.x) + (rnd() - 0.5) * wide, power = 0.4 + rnd() * 0.6; return { at: (rnd() - 0.5) * 1.4, dx: Math.cos(t) * power, dy: Math.sin(t) * power }; };
  let found = [];
  for (let n = 0; n < TRIES[level]; n++) {
    const f = shot(me, pens[others[Math.floor(rnd() * others.length)]], 0.7), r = flick(pens, who, f);
    found.push({ f, r, points: others.reduce((s, i) => s + (r.pens[i] ? -edge(r.pens[i]) / 25 : 10), 0) + (r.pens[who] ? edge(r.pens[who]) / 40 : -12) });
  }
  found.sort((a, b) => b.points - a.points);
  // Hard also thinks one move ahead: of its best flicks it takes the one that leaves its own pen safest from the next player.
  if (level === 3) found = found.slice(0, 5).map(x => {
    const foe = others.find(i => i > who && x.r.pens[i]) ?? others.find(i => x.r.pens[i]); let hurt = 0;
    if (x.r.pens[who] && foe !== undefined) for (let n = 0; n < 10; n++) { const y = flick(x.r.pens, foe, shot(x.r.pens[foe], x.r.pens[who], 0.4)); if (!y.pens[who]) hurt += y.pens[foe] ? 1 : 0.4; }
    return { ...x, points: x.points - hurt * 0.6 };
  }).sort((a, b) => b.points - a.points);
  const best = found[0].f;
  const t = Math.atan2(best.dy, best.dx) + (rnd() - 0.5) * 2 * SHAKE[level], power = clamp(Math.hypot(best.dx, best.dy) * (1 + (rnd() - 0.5) * 2 * SHAKE[level]), 0.2, 1);
  return { at: best.at, dx: Math.cos(t) * power, dy: Math.sin(t) * power };
}
module.exports = { start, near, flick, back, next, choose, R };
