// Wild Acres: enclosures, animal behaviour, keepers and vets
import { TERRAIN, ITEM, ITEMS, FENCES, STAFF, DAY_SECONDS, HOUSES } from './defs.js';
import { SP, NAMES } from './animals.js';
import * as WD from './world.js';

const WATER = WD.WATER;
const TID = Object.fromEntries(TERRAIN.map((t, i) => [t.id, i]));
const SHELTERS = new Set(['shelter', 'hut', 'icecave']);
export const ADULT_DAYS = 120;
export const SETTLE_DAYS = 90; // an animal must live in its enclosure ~3 months before it can breed
const rnd = (a, b) => a + Math.random() * (b - a);
const pickOne = a => a[(Math.random() * a.length) | 0];

// ---------- regions and enclosures ----------
let regGen = -1;
export const R = { reg: null, list: [] }; // reg: region id per tile; list[id] = { id, tiles, enclosure, gates, minStrength, stats }
export function regions(w) {
  if (regGen === w.gen && R.w === w && R.reg) return R;
  regGen = w.gen; R.w = w; const N = w.W * w.H; const reg = new Int32Array(N).fill(-1); const list = [];
  const entr = [...w.objs.values()].find(o => o.type === 'entrance');
  const ek = entr ? WD.idx(w, entr.x + 1, entr.y) : -1;
  for (let s = 0; s < N; s++) {
    if (reg[s] >= 0) continue;
    const id = list.length, tiles = [s]; reg[s] = id;
    let gates = [], minS = 9, edge = false;
    for (let q = 0; q < tiles.length; q++) {
      const k = tiles[q], x = k % w.W, y = (k / w.W) | 0;
      if (x === 0 || y === 0 || x === w.W - 1 || y === w.H - 1) edge = true;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (!WD.inB(w, nx, ny)) continue;
        const f = WD.edgeAt(w, x, y, nx, ny), n = ny * w.W + nx;
        if (f) { minS = Math.min(minS, FENCES[f].strength); if (FENCES[f].gate) gates.push({ x, y, nx, ny }); continue; }
        if (reg[n] < 0) { reg[n] = id; tiles.push(n); }
      }
    }
    const enclosure = tiles.length >= 4 && tiles.length <= N / 3 && !tiles.includes(ek);
    list.push({ id, tiles, enclosure, gates, minStrength: minS === 9 ? 0 : minS, edge });
  }
  R.reg = reg; R.list = list;
  for (const r of list) if (r.enclosure) r.stats = encStats(w, r);
  return R;
}
export function regionAt(w, x, y) { const r = regions(w); return WD.inB(w, x, y) ? r.list[r.reg[y * w.W + x]] : null; }
function encStats(w, r) {
  const terr = {}, plants = {}; let water = 0, shelters = 0, troughs = 0, toys = 0, paths = 0, nPlants = 0, lo = 99, hi = 0;
  for (const k of r.tiles) {
    const t = TERRAIN[w.t[k]].id; terr[t] = (terr[t] || 0) + 1; if (w.t[k] === WATER) water++;
    if (w.p[k]) paths++;
    const x = k % w.W, y = (k / w.W) | 0; const m = WD.tileMid(w, x, y); lo = Math.min(lo, m); hi = Math.max(hi, m);
    const o = w.objs.get(w.o[k]); if (!o) continue; const it = ITEM[o.type];
    if (it.cat === 'scenery') { nPlants++; for (const b of it.biome) plants[b] = (plants[b] || 0) + 1; }
    if (SHELTERS.has(o.type)) shelters++; if (o.type === 'trough') troughs++; if (o.type === 'climber') toys++;
  }
  return { area: r.tiles.length, terr, plants, nPlants, water, shelters, troughs, toys, paths, relief: hi - lo };
}

// ---------- habitat rating for one species in one enclosure ----------
export function rateHabitat(w, sp, r, n) {
  const st = r.stats, A = st.area, tips = [];
  let diff = 0; const want = sp.terrain;
  for (const t of TERRAIN) { const have = (st.terr[t.id] || 0) / A, need = want[t.id] || 0; diff += Math.abs(have - need); }
  const terrain = Math.max(0, 1 - diff / 2);
  // biggest shortfall and biggest unwanted ground
  let short = null, extra = null;
  for (const t of TERRAIN) { const have = (st.terr[t.id] || 0) / A, need = want[t.id] || 0; const d = need - have;
    if (d > .08 && (!short || d > short.d)) short = { t, d }; if (-d > .1 && (!extra || -d > extra.d)) extra = { t, d: -d }; }
  if (short) tips.push(`More ${short.t.name.toLowerCase()} (about ${Math.round(short.d * A)} tiles)`);
  if (extra) tips.push(`Less ${extra.t.name.toLowerCase()}`);
  const liked = sp.plants.reduce((s, b) => s + (st.plants[b] || 0), 0);
  const target = sp.density * A / 10, wrong = Math.max(0, st.nPlants - liked);
  let foliage = Math.min(1, liked / Math.max(1, target)) - Math.min(.3, wrong / Math.max(4, A) * 2);
  if (liked > target * 2.2) foliage -= .15;
  foliage = Math.max(0, foliage);
  if (liked < target * .8) tips.push(`Plant ${Math.ceil(target - liked)} more: ${plantNames(sp).join(', ')}`);
  if (wrong > 3 && wrong > liked * .4) tips.push('Remove plants from other habitats');
  const space = Math.min(1, A / (sp.space * Math.max(1, n)));
  if (space < .95) tips.push(`Too crowded: needs ${Math.ceil(sp.space * n - A)} more tiles`);
  let social = 1; if (n < sp.group[0]) { social = n / sp.group[0]; tips.push(`Lonely: likes groups of ${sp.group[0]} to ${sp.group[1]}`); }
  else if (n > sp.group[1]) { social = sp.group[1] / n; tips.push(`Group too big: ${sp.group[1]} at most`); }
  const shelter = st.shelters > 0 ? 1 : .55; if (!st.shelters) tips.push('Add a shelter');
  const drink = st.water + st.troughs > 0; if (!drink) tips.push('No water to drink: add a pond or a water trough');
  if (!r.gates.length) tips.push('Add a gate so keepers can get in');
  if (r.minStrength < sp.strength) tips.push(`Fence too weak: needs ${FENCES.find(f => f && f.strength >= sp.strength && !f.gate).name.toLowerCase()} or stronger`);
  if (st.paths) tips.push('Guests’ paths inside: remove them');
  const toy = st.toys ? .05 : 0;
  const habitat = Math.min(1, .45 * terrain + .3 * foliage + .25 * shelter + toy);
  return { habitat, terrain, foliage, space, social, drink, tips };
}
function plantNames(sp) { return ITEMS.filter(i => i.cat === 'scenery' && i.biome.some(b => sp.plants.includes(b))).slice(0, 3).map(i => i.name.toLowerCase()); }

// ---------- path finding on the tile grid ----------
function bfs(w, sx, sy, goal, pass, maxN = 5000) {
  const N = w.W * w.H, prev = new Int32Array(N).fill(-1), s = sy * w.W + sx; prev[s] = s; const q = [s];
  for (let h = 0; h < q.length && h < maxN; h++) {
    const k = q[h], x = k % w.W, y = (k / w.W) | 0;
    if (goal(k, x, y)) { const path = []; let c = k; while (c !== s) { path.push(c); c = prev[c]; } return path.reverse(); }
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (!WD.inB(w, nx, ny)) continue; const n = ny * w.W + nx; if (prev[n] >= 0) continue;
      if (!pass(x, y, nx, ny, n)) continue; prev[n] = k; q.push(n);
    }
  }
  return null;
}
const blocksWalk = (w, n) => { const o = w.objs.get(w.o[n]); if (!o || WD.WALKABLE.has(o.type)) return false; const c = ITEM[o.type].cat; return c === 'building' || (c === 'animal' && o.type !== 'trough' && o.type !== 'climber'); };
const staffPass = w => (x, y, nx, ny, n) => { const f = WD.edgeAt(w, x, y, nx, ny); if (f && !FENCES[f].gate) return false; return w.t[n] !== WATER && !blocksWalk(w, n); };
const animalPass = (w, a, rid) => (x, y, nx, ny, n) => R.reg[n] === rid && !WD.edgeAt(w, x, y, nx, ny) && (SP[a.sp].swim || w.t[n] !== WATER) && !blocksWalk(w, n);

// ---------- creating ----------
export function addAnimal(w, sp, x, y, male, age = ADULT_DAYS + 60) {
  const a = { id: w.uid++, sp, name: pickOne(NAMES), male, x: x + .5, y: y + .5, age, settled: 0, home: null, hunger: 80, thirst: 80, health: 100, happy: 60, sick: false, path: [], wait: rnd(0, 2), face: 1, anim: 0, state: 'idle' };
  w.animals.push(a); return a;
}
export function hire(w, kind) {
  const e = [...w.objs.values()].find(o => o.type === 'entrance');
  const s = { id: w.uid++, kind, name: pickOne(NAMES), x: (e ? e.x + 1 : w.W / 2) + .5, y: (e ? e.y - 1 : w.H / 2) + .5, path: [], task: null, wait: 1, face: 1, anim: 0 };
  w.staff.push(s); return s;
}

// ---------- per-frame update ----------
// dt is game seconds (already multiplied by speed). Returns events for the UI.
let simT = 0; // seconds of game time, for herd timing
export function step(w, dt, ev) {
  simT += dt;
  regions(w);
  const dayFrac = dt / DAY_SECONDS;
  for (const a of w.animals) animal(w, a, dt, dayFrac, ev);
  for (const s of w.staff) if (s.kind !== 'maint') staff(w, s, dt, ev);
}
function moveAlong(e, dt, speed, w) {
  if (!e.path.length) return true;
  const k = e.path[0], tx = (k % w.W) + .5, ty = ((k / w.W) | 0) + .5;
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy), st = speed * dt;
  if ((dx - dy) !== 0) e.face = dx - dy > 0 ? 1 : -1;
  e.anim += dt * speed * 6;
  if (d <= st) { e.x = tx; e.y = ty; e.path.shift(); return !e.path.length; }
  e.x += dx / d * st; e.y += dy / d * st; return false;
}
function animal(w, a, dt, dayFrac, ev) {
  const sp = SP[a.sp];
  a.hunger = Math.max(0, a.hunger - 7 * dayFrac); a.thirst = Math.max(0, a.thirst - 9 * dayFrac); a.age += dayFrac;
  const tx = Math.floor(a.x), ty = Math.floor(a.y); const rid = R.reg[ty * w.W + tx]; const r = R.list[rid];
  if (a.path.length) { if (moveAlong(a, dt, sp.speed * (a.state === 'play' ? 1.6 : a.state === 'sprint' ? 5.5 : .8), w)) arrive(w, a); return; }
  a.wait -= dt; if (a.wait > 0) return;
  // decide
  if (a.thirst < 50) {
    const p = bfs(w, tx, ty, (k, x, y) => w.t[k] === WATER || w.objs.get(w.o[k])?.type === 'trough' || nearWater(w, x, y), animalPass(w, a, rid), 1500);
    if (p) { a.path = p; a.state = 'drink'; if (!p.length) arrive(w, a); return; }
  }
  if (a.hunger < 55) {
    const fp = w.food.filter(f => f.amount > 0 && R.reg[f.y * w.W + f.x] === rid && (!f.diet || f.diet === SP[a.sp].diet));
    if (fp.length) { const f = fp[0]; const p = bfs(w, tx, ty, k => k === f.y * w.W + f.x, animalPass(w, a, rid), 1500); if (p) { a.path = p; a.state = 'eat'; a.target = f; if (!p.length) arrive(w, a); return; } }
  }
  // baby mammals stay close to mum, and play with the other babies
  if (a.age < ADULT_DAYS && !sp.bird && !sp.look.kind?.match(/flamingo|ostrich/) && sp.id !== 'alligator') {
    let mom = w.animals.find(m => m.id === a.mom);
    if (!mom || mom.sp !== a.sp || R.reg[Math.floor(mom.y) * w.W + Math.floor(mom.x)] !== rid) {
      const mums = w.animals.filter(m => m.sp === a.sp && !m.male && m.age >= ADULT_DAYS && R.reg[Math.floor(m.y) * w.W + Math.floor(m.x)] === rid);
      mom = mums.sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; if (mom) a.mom = mom.id;
    }
    const pals = w.animals.filter(o => o !== a && o.age < ADULT_DAYS && o.sp === a.sp && R.reg[Math.floor(o.y) * w.W + Math.floor(o.x)] === rid);
    const roll = Math.random();
    if (pals.length && roll < .3) { // chase a sibling around
      const p = pickOne(pals), gk = Math.floor(p.y) * w.W + Math.floor(p.x);
      const path = bfs(w, tx, ty, k => k === gk, animalPass(w, a, rid), 400);
      if (path && path.length) { a.path = path; a.state = 'play'; p.state = 'play'; p.wait = Math.min(p.wait, .3); return; }
    }
    if (mom && roll < .9) { // back to mum's side
      const mx = Math.floor(mom.x), my = Math.floor(mom.y);
      if (Math.abs(mx - tx) + Math.abs(my - ty) <= 1) { a.state = mom.state === 'rest' ? 'rest' : 'idle'; a.face = mom.face; a.wait = rnd(1, 3); return; }
      const path = bfs(w, tx, ty, (k, x, y) => Math.abs(x - mx) + Math.abs(y - my) <= 1, animalPass(w, a, rid), 600);
      if (path) { a.path = path; a.state = 'walk'; if (!path.length) a.wait = 1; return; }
    }
  }
  // cheetahs now and then break into a flat-out sprint across their enclosure
  if (a.sp === 'cheetah' && a.age >= ADULT_DAYS && r && r.enclosure && a.hunger > 30 && Math.random() < .07) {
    const far = r.tiles.filter(k => Math.hypot((k % w.W) - tx, ((k / w.W) | 0) - ty) > 5); if (far.length) { const goal = pickOne(far);
      const p = bfs(w, tx, ty, k => k === goal, animalPass(w, a, rid), 3000); if (p && p.length > 4) { a.path = p; a.state = 'sprint'; return; } }
  }
  // rest a while when fed and watered
  if (a.state !== 'rest' && a.hunger > 55 && a.thirst > 50 && Math.random() < .15) { a.state = 'rest'; a.wait = rnd(8, 18); napTogether(w, a, rid); return; }
  // wander: swimmers like the water
  const tiles = r ? r.tiles : [ty * w.W + tx];
  let goal = pickOne(tiles), herd = false;
  if (sp.swim && Math.random() < .35) { const wt = tiles.filter(k => w.t[k] === WATER); if (wt.length) goal = pickOne(wt); }
  else if (r && r.enclosure && a.age >= ADULT_DAYS) { const hg = herdGoal(w, a, r, tx, ty); if (hg != null) { goal = hg; herd = true; } }
  const gx = goal % w.W, gy = (goal / w.W) | 0;
  if (!herd && Math.hypot(gx - tx, gy - ty) > 9) { a.wait = rnd(.5, 1.5); return; }
  a.path = bfs(w, tx, ty, k => k === goal, animalPass(w, a, rid), herd ? 3000 : 800) || []; a.state = 'walk';
  if (!a.path.length) a.wait = rnd(1, 3);
}
// ---------- herds ----------
// in a mixed enclosure where everyone gets along, each species roams as its own little herd
// that drifts around the enclosure; herd-mates stand close together
const HERD = new Map(); // rid -> { key, groups: [{ x, y, t }], of: Map(animal id -> group) }
function herdOf(w, r) {
  const here = w.animals.filter(b => b.age >= ADULT_DAYS && R.reg[Math.floor(b.y) * w.W + Math.floor(b.x)] === r.id);
  const kinds = [...new Set(here.map(b => b.sp))];
  if (kinds.length < 2 || !mixInfo(kinds).good) { HERD.delete(r.id); return null; }
  const key = here.map(b => b.id).sort((p, q) => p - q).join(',') + '|' + w.gen;
  let h = HERD.get(r.id);
  if (!h || h.key !== key) {
    // each species keeps to its own herd (big ones split into groups of about 6)
    const of = new Map(); let n = 0;
    for (const k of kinds) { const mine = here.filter(b => b.sp === k), m = Math.max(1, Math.round(mine.length / 6)); mine.forEach((b, j) => of.set(b.id, n + j % m)); n += m; }
    const old = h?.groups || [];
    const groups = Array.from({ length: n }, (_, g) => old[g] || (() => { const b = here.find(b => of.get(b.id) === g); return { x: Math.floor(b.x), y: Math.floor(b.y), t: 0 }; })());
    h = { key, groups, of }; HERD.set(r.id, h);
  }
  return h;
}
function herdGoal(w, a, r, tx, ty) {
  const h = herdOf(w, r); if (!h) return null;
  const gi = h.of.get(a.id); if (gi == null) return null; const g = h.groups[gi];
  const now = simT;
  const land = r.tiles.filter(k => w.t[k] !== WATER && !blocksWalk(w, k));
  if (!land.length) return null;
  // the group's meeting spot drifts to somewhere nearby every so often
  if (now >= g.t || !land.includes(g.y * w.W + g.x)) {
    const near = land.filter(k => Math.abs((k % w.W) - g.x) + Math.abs(((k / w.W) | 0) - g.y) <= 6);
    const k = pickOne(near.length ? near : land); g.x = k % w.W; g.y = (k / w.W) | 0; g.t = now + rnd(25, 45);
  }
  const roll = Math.random();
  if (roll < .5) { // go stand by a herd-mate
    const mates = w.animals.filter(b => b !== a && h.of.get(b.id) === gi && b.age >= ADULT_DAYS), m = pickOne(mates);
    if (m) { const mx = Math.floor(m.x), my = Math.floor(m.y); const spot = land.filter(k => { const d = Math.abs((k % w.W) - mx) + Math.abs(((k / w.W) | 0) - my); return d >= 1 && d <= 2; }); if (spot.length) return pickOne(spot); }
  }
  if (roll < .96) { const spot = land.filter(k => Math.hypot((k % w.W) - g.x, ((k / w.W) | 0) - g.y) <= 2); if (spot.length) return pickOne(spot); }
  return null;
}
// when one lies down for a nap, its own kind close by come and curl up beside it
function napTogether(w, a, rid) {
  const ax = Math.floor(a.x), ay = Math.floor(a.y), pass = animalPass(w, a, rid);
  for (const b of w.animals) {
    if (b === a || b.sp !== a.sp || b.age < ADULT_DAYS || b.state === 'rest' || b.state === 'sprint' || b.hunger < 45 || b.thirst < 40) continue;
    if (R.reg[Math.floor(b.y) * w.W + Math.floor(b.x)] !== rid || Math.hypot(b.x - a.x, b.y - a.y) > 7 || Math.random() < .25) continue;
    const bx = Math.floor(b.x), by = Math.floor(b.y);
    const p = bfs(w, bx, by, (k, x, y) => { const d = Math.abs(x - ax) + Math.abs(y - ay); return d >= 1 && d <= 2 && !w.animals.some(c => c !== b && Math.floor(c.x) === x && Math.floor(c.y) === y); }, pass, 400);
    if (!p) continue; b.path = p; b.state = 'gonap'; b.napWait = a.wait + rnd(-2, 3); if (!p.length) arrive(w, b);
  }
}
function nearWater(w, x, y) { for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (WD.inB(w, nx, ny) && w.t[ny * w.W + nx] === WATER && !WD.edgeAt(w, x, y, nx, ny)) return true; return false; }
function arrive(w, a) {
  if (a.state === 'drink') { a.thirst = 100; a.wait = 2; a.state = 'idle'; }
  else if (a.state === 'eat') { const f = a.target; if (f && f.amount > 0) { f.amount--; a.hunger = Math.min(100, a.hunger + 55); } w.food = w.food.filter(x => x.amount > 0); a.target = null; a.wait = 2.5; a.state = 'idle'; }
  else if (a.state === 'sprint') { a.state = 'idle'; a.wait = rnd(3, 6); }
  else if (a.state === 'gonap') { a.state = 'rest'; a.wait = Math.max(4, a.napWait || 8); }
  else a.wait = rnd(2, 5);
}

// ---------- mixed exhibits ----------
// hunters never share well; other animals get along when they come from the same kind of place (shared plant biome)
const PRED = new Set(['lion', 'tiger', 'leopard', 'cheetah', 'jaguar', 'snowleopard', 'alligator', 'wolf', 'grizzly', 'polarbear', 'komodo', 'cougar', 'hyena', 'arcticfox', 'blackbear']);
export const isPred = id => PRED.has(id);
export function getsAlong(a, b) { return a === b || (!PRED.has(a) && !PRED.has(b) && SP[a].plants.some(p => SP[b].plants.includes(p))); }
export const canHunt = (pred, prey) => PRED.has(pred) && !PRED.has(prey) && SP[prey].strength < SP[pred].strength;
// sums up a set of species living together
export function mixInfo(ids) {
  ids = [...new Set(ids)]; const out = { good: ids.length > 1, clash: [], danger: [], fight: [] };
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const a = ids[i], b = ids[j]; if (getsAlong(a, b)) continue; out.good = false;
    if (PRED.has(a) && PRED.has(b)) out.fight.push([a, b]);
    else if (PRED.has(a) || PRED.has(b)) out.danger.push(PRED.has(a) ? [a, b] : [b, a]);
    else out.clash.push([a, b]);
  }
  return out;
}
// happiness change for one animal from the other species it lives with
function mixMood(id, others) {
  let m = 0, good = 0;
  for (const o of others) {
    if (getsAlong(id, o)) good++;
    else if (PRED.has(id) && PRED.has(o)) m -= 25;          // rival hunters fight
    else if (PRED.has(o)) m -= canHunt(o, id) ? 30 : 12;     // scared of the hunter next door
    else if (!PRED.has(id)) m -= 10;                         // from different parts of the world
  }
  return m + Math.min(10, good * 5);
}

// once per game day
export function daily(w, ev) {
  regions(w);
  const byReg = new Map();
  for (const a of w.animals) { const rid = R.reg[Math.floor(a.y) * w.W + Math.floor(a.x)]; a.rid = rid;
    // settling in: days lived in this enclosure (reset when it moves to another one or is loose); old saves count as settled
    { const r0 = R.list[rid]; if (!r0 || !r0.enclosure) { a.settled = 0; a.home = null; }
      else if (a.home == null || R.reg[a.home] !== rid) { a.settled = a.home == null && a.settled == null ? SETTLE_DAYS : 0; a.home = Math.floor(a.y) * w.W + Math.floor(a.x); }
      else a.settled = (a.settled ?? SETTLE_DAYS) + 1; } const key = rid + '|' + a.sp; if (!byReg.has(key)) byReg.set(key, []); byReg.get(key).push(a); }
  const dead = [];
  for (const a of w.animals) {
    const sp = SP[a.sp], r = R.list[a.rid];
    let target, rate = null;
    const needs = (a.hunger + a.thirst) / 200;
    if (r && r.enclosure) {
      const n = Math.max(1, byReg.get(a.rid + '|' + a.sp).filter(b => b.age >= ADULT_DAYS).length); rate = rateHabitat(w, sp, r, n); // babies don't count towards group size
      const dung = w.dung.filter(d => R.reg[d.y * w.W + d.x] === a.rid).length; const clean = Math.max(0, 1 - dung / Math.max(3, r.tiles.length / 8));
      const others = [...new Set(w.animals.filter(b => b.rid === a.rid && b.sp !== a.sp).map(b => b.sp))];
      target = 100 * (.38 * rate.habitat + .14 * rate.space + .14 * rate.social + .22 * needs + .12 * clean) + mixMood(a.sp, others);
      a.clean = clean; a.tips = rate.tips; a.habitat = rate.habitat;
    } else { target = 15 + 20 * needs; a.tips = ['Not in an enclosure!']; a.habitat = 0; }
    if (a.sick) target -= 20;
    a.happy = Math.max(0, Math.min(100, a.happy + (target - a.happy) * .35));
    if (a.hunger < 8 || a.thirst < 8) { a.health -= 5; if (!a.warned || w.day - a.warned > 6) { a.warned = w.day; ev.push({ type: a.thirst < 8 ? 'thirsty' : 'hungry', a }); } }
    else if (a.sick) a.health -= 4; else a.health = Math.min(100, a.health + 6);
    if ((a.clean ?? 1) < .3) a.health -= 2;
    if (!a.sick && Math.random() < .002 + (100 - a.happy) / 100 * .01) { a.sick = true; ev.push({ type: 'sick', a }); }
    if (Math.random() < .2 && w.t[Math.floor(a.y) * w.W + Math.floor(a.x)] !== WATER) w.dung.push({ x: Math.floor(a.x), y: Math.floor(a.y) });
    if (a.health <= 0 || a.age > sp.life * 360) { dead.push(a); ev.push({ type: 'death', a, old: a.health > 0 }); continue; }
    // escape through a weak fence
    if (r && r.enclosure && a.happy < 35 && r.minStrength < sp.strength && Math.random() < .12) { if (breakFence(w, r, sp.strength)) { ev.push({ type: 'escape', a }); } }
  }
  // hunters in a mixed enclosure sometimes catch a neighbour, and rival hunters fight
  for (const a of w.animals) {
    if (dead.includes(a) || !PRED.has(a.sp) || a.age < ADULT_DAYS) continue; const r = R.list[a.rid]; if (!r || !r.enclosure) continue;
    const near = w.animals.filter(b => b !== a && b.rid === a.rid && b.sp !== a.sp && !dead.includes(b));
    const prey = near.filter(b => canHunt(a.sp, b.sp));
    if (prey.length && Math.random() < .07) { const b = pickOne(prey); dead.push(b); a.hunger = 100; ev.push({ type: 'hunted', a: b, by: a }); continue; }
    const rival = near.filter(b => PRED.has(b.sp));
    if (rival.length && Math.random() < .06) { const b = pickOne(rival); for (const c of [a, b]) { c.health -= 25; if (!c.sick) c.sick = true; } ev.push({ type: 'fight', a, b }); }
  }
  w.animals = w.animals.filter(a => !dead.includes(a));
  if (w.dung.length > 600) w.dung.splice(0, w.dung.length - 600);
  // births
  for (const [key, group] of byReg) {
    const [rid, spid] = key.split('|'); const sp = SP[spid], r = R.list[+rid];
    // a full-size group (e.g. a pair of tigers) can still have young; just not too many at once
    if (!r || !r.enclosure) continue;
    if (group.filter(a => a.age >= ADULT_DAYS).length > sp.group[1] || group.filter(a => a.age < ADULT_DAYS).length >= 3) continue;
    const adults = group.filter(a => a.age >= ADULT_DAYS && a.happy >= 70 && !a.sick && (a.settled ?? SETTLE_DAYS) >= SETTLE_DAYS && w.animals.includes(a));
    // a mother waits until her last baby has grown up before she has another
    const moms = adults.filter(a => !a.male && !group.some(b => b.mom === a.id && b.age < ADULT_DAYS));
    if (adults.some(a => a.male) && moms.length && Math.random() < .008) {
      const mom = moms[(Math.random() * moms.length) | 0]; const b = addAnimal(w, spid, Math.floor(mom.x), Math.floor(mom.y), Math.random() < .5, 0);
      b.happy = mom.happy; b.mom = mom.id; b.born = true; ev.push({ type: 'birth', a: b });
    }
  }
}
function breakFence(w, r, strength) {
  const set = new Set(r.tiles);
  for (const k of r.tiles) { const x = k % w.W, y = (k / w.W) | 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (!WD.inB(w, nx, ny) || set.has(ny * w.W + nx)) continue; const f = WD.edgeAt(w, x, y, nx, ny);
      if (f && FENCES[f].strength < strength) {
        if (nx !== x) w.fx[WD.fxi(w, Math.max(x, nx), y)] = 0; else w.fy[WD.fyi(w, x, Math.max(y, ny))] = 0;
        w.gen++; return true;
      } } }
  return false;
}

function dietCount(as) { const m = new Map(); for (const a of as) { const d = SP[a.sp].diet; m.set(d, (m.get(d) || 0) + 1); } return m; }
function foodByDiet(w, rid) { const m = new Map(); for (const f of w.food) if (R.reg[f.y * w.W + f.x] === rid) m.set(f.diet, (m.get(f.diet) || 0) + f.amount); return m; }

// ---------- staff ----------
// keeper huts: keepers within HUT_R tiles of one walk faster and finish their jobs in half the time
export const HUT_R = 17; // 4 huts, one per quarter, cover the whole 64x64 map (Nicole)
let hutGen = -1, hutW = null, huts = [];
export function nearHut(w, x, y) {
  if (hutGen !== w.gen || hutW !== w) { hutGen = w.gen; hutW = w; huts = [...w.objs.values()].filter(o => o.type === 'keeper').map(o => [o.x + 1, o.y + 1]); }
  return huts.some(([hx, hy]) => Math.max(Math.abs(hx - x), Math.abs(hy - y)) <= HUT_R);
}
function staff(w, s, dt, ev) {
  const boost = s.kind === 'keeper' && nearHut(w, s.x, s.y); s.boost = boost;
  if (s.path.length) { if (moveAlong(s, dt, boost ? 4 : 2.4, w)) staffArrive(w, s, ev); return; }
  s.wait -= dt * (boost ? 2 : 1); if (s.wait > 0) return;
  const tx = Math.floor(s.x), ty = Math.floor(s.y);
  if (s.kind === 'vet') {
    const sick = w.animals.filter(a => a.sick && !w.staff.some(o => o !== s && o.task?.a === a.id));
    if (sick.length) { const a = sick[0]; const p = bfs(w, tx, ty, (k, x, y) => Math.abs(x + .5 - a.x) + Math.abs(y + .5 - a.y) < 1.6, staffPass(w), 4096);
      if (p) { s.path = p; s.task = { kind: 'heal', a: a.id }; if (!p.length) staffArrive(w, s, ev); return; } }
  } else {
    // keeper: find the enclosure that needs food or cleaning most
    let best = null;
    for (const r of R.list) {
      if (!r.enclosure) continue;
      const animals = w.animals.filter(a => a.rid === r.id || R.reg[Math.floor(a.y) * w.W + Math.floor(a.x)] === r.id); if (!animals.length) continue;
      if (w.staff.some(o => o !== s && o.task?.rid === r.id)) continue;
      const food = foodByDiet(w, r.id), dung = w.dung.filter(d => R.reg[d.y * w.W + d.x] === r.id).length;
      let hungry = 0; for (const [d, n] of dietCount(animals)) { const h = animals.filter(a => SP[a.sp].diet === d && a.hunger < 70).length; if ((food.get(d) || 0) < n) hungry += h; }
      const need = (hungry ? 10 + hungry * 3 : 0) + dung;
      if (need >= 2 && (!best || need > best.need)) best = { r, need, animals };
    }
    if (best) {
      const set = new Set(best.r.tiles);
      const p = bfs(w, tx, ty, k => set.has(k), staffPass(w), 4096);
      if (p) { s.path = p; s.task = { kind: 'enter', rid: best.r.id, diets: [...dietCount(best.animals)] }; if (!p.length) staffArrive(w, s, ev); return; }
      if (!best.r.gates.length) ev.push({ type: 'nogate', r: best.r });
    }
  }
  // idle: stroll along a nearby path
  const p = bfs(w, tx, ty, (k, x, y) => w.p[k] && Math.random() < .05, staffPass(w), 800);
  s.path = p ? p.slice(0, 12) : []; s.task = null; s.wait = rnd(1, 3);
}
function staffArrive(w, s, ev) {
  const t = s.task; s.wait = .8;
  if (!t) return;
  const tx = Math.floor(s.x), ty = Math.floor(s.y);
  if (t.kind === 'heal') { const a = w.animals.find(a => a.id === t.a); if (a && Math.hypot(a.x - s.x, a.y - s.y) < 2) { a.sick = false; a.health = Math.min(100, a.health + 40); ev.push({ type: 'healed', a }); s.task = null; } else s.task = null; return; }
  if (t.kind === 'enter') {
    const r = R.list[t.rid]; if (!r) { s.task = null; return; }
    // drop food somewhere inside, then go clean
    const dry = r.tiles.filter(k => w.t[k] !== WATER && !blocksWalk(w, k));
    const k = pickOne(dry.length ? dry : r.tiles);
    const p = bfs(w, tx, ty, q => q === k, staffPass(w), 4096) || [];
    s.path = p; s.task = { kind: 'feed', rid: t.rid, diets: t.diets || [[t.diet, t.n]] }; if (!p.length) staffArrive(w, s, ev); return;
  }
  if (t.kind === 'feed') {
    // one pile for every kind of food the animals in here eat, side by side
    const have = foodByDiet(w, t.rid); const R2 = regions(w); let i = 0;
    for (const [d, n] of t.diets || [[t.diet, t.n]]) { if ((have.get(d) || 0) >= n) continue;
      const spots = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1]].map(([dx, dy]) => [tx + dx, ty + dy]).filter(([x, y]) => WD.inB(w, x, y) && R2.reg[y * w.W + x] === t.rid && w.t[y * w.W + x] !== WATER && !w.food.some(f => f.x === x && f.y === y));
      const [x, y] = spots[0] || [tx, ty]; w.food.push({ x, y, diet: d, amount: n * 2 }); i++; }
    s.task = { kind: 'clean', rid: t.rid, left: 8 }; s.wait = 1.2; return staffArrive(w, s, ev);
  }
  if (t.kind === 'clean') {
    w.dung = w.dung.filter(d => !(d.x === tx && d.y === ty));
    const left = w.dung.filter(d => R.reg[d.y * w.W + d.x] === t.rid);
    if (!left.length || --t.left <= 0) { s.task = null; return; }
    left.sort((a, b) => Math.abs(a.x - tx) + Math.abs(a.y - ty) - Math.abs(b.x - tx) - Math.abs(b.y - ty));
    const d = left[0]; s.path = bfs(w, tx, ty, q => q === d.y * w.W + d.x, staffPass(w), 4096) || []; s.wait = .4;
    if (!s.path.length) { w.dung = w.dung.filter(x => x !== d); }
  }
}

// ---------- monthly bills ----------
export const houseUpkeep = w => [...w.objs.values()].reduce((t, o) => t + (HOUSES[o.type]?.upkeep || 0), 0);
export const houseCount = w => new Set([...w.objs.values()].filter(o => HOUSES[o.type]).map(o => o.type)).size;
export function monthly(w) {
  const wages = w.staff.reduce((t, s) => t + STAFF[s.kind].wage, 0);
  const upkeep = w.animals.reduce((t, a) => t + SP[a.sp].upkeep, 0) + houseUpkeep(w);
  w.money -= wages + upkeep; return { wages, upkeep };
}
