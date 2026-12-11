// Wild Acres: guests, shops, litter, maintenance workers, zoo rating and money
import { ITEM, FENCES, SHOPS, HOUSES } from './defs.js';
import { SP, NAMES } from './animals.js';
import * as WD from './world.js';
import * as SIM from './sim.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pickOne = a => a[(Math.random() * a.length) | 0];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function ensure(w) {
  w.guests ??= []; w.litter ??= []; w.admission ??= 15; w.rating ??= 0;
  w.fin ??= { cur: blankFin(), last: null }; w.visitors ??= 0;
}
export const blankFin = () => ({ admission: 0, shops: 0, babies: 0, mixed: 0, houses: 0, wages: 0, care: 0, build: 0, animals: 0 });
export function book(w, key, amt) { ensure(w); w.fin.cur[key] = (w.fin.cur[key] || 0) + amt; }

// ---------- what each path tile can see and reach ----------
let netGen = -1, netW = null;
const NET = { view: new Map(), shops: [], houses: [], entrance: -1, gate: -1, benches: new Set() };
function network(w) {
  if (netGen === w.gen && netW === w) return NET;
  netGen = w.gen; netW = w;
  const R = SIM.regions(w); NET.view = new Map(); NET.shops = []; NET.houses = []; NET.benches = new Set(); NET.paths = []; NET.seat = new Map(); NET.rebuilt = true;
  for (let k = 0; k < w.W * w.H; k++) {
    if (!w.p[k]) continue; const x = k % w.W, y = (k / w.W) | 0; if (WD.owned(w, x, y) && !blocked(w, k) && !prop(w, k)) NET.paths.push(k);
    for (const [dx, dy] of DIRS) for (const s of [1, 2]) {
      const nx = x + dx * s, ny = y + dy * s; if (!WD.inB(w, nx, ny)) continue;
      const r = R.list[R.reg[ny * w.W + nx]];
      if (r && r.enclosure) { if (!NET.view.has(k)) NET.view.set(k, new Set()); NET.view.get(k).add(r.id); }
    }
    const o = w.objs.get(w.o[k]); if (o?.type === 'bench') { NET.benches.add(k); NET.seat.set(k, o.id); }
  }
  for (const o of w.objs.values()) {
    const it = ITEM[o.type];
    if (o.type === 'bench' || o.type === 'trash') {
      // a bench or can next to a path serves that path tile
      for (const [dx, dy] of [[0, 0], ...DIRS]) { const nx = o.x + dx, ny = o.y + dy; if (WD.inB(w, nx, ny) && w.p[ny * w.W + nx]) { if (o.type === 'bench') { NET.benches.add(ny * w.W + nx); if (!NET.seat.has(ny * w.W + nx)) NET.seat.set(ny * w.W + nx, o.id); } } }
      continue;
    }
    if (!SHOPS[o.type] && !HOUSES[o.type]) continue;
    const doors = [];
    const D = WD.dims(o.type, o.rot);
    for (let j = 0; j < D.d; j++) for (let i = 0; i < D.w; i++) for (const [dx, dy] of DIRS) {
      const nx = o.x + i + dx, ny = o.y + j + dy; if (!WD.inB(w, nx, ny)) continue; const n = ny * w.W + nx;
      if (w.p[n] && w.o[n] !== o.id) doors.push(n);
    }
    if (doors.length) { if (HOUSES[o.type]) NET.houses.push({ o, doors: new Set(doors), house: HOUSES[o.type] }); else NET.shops.push({ o, doors: new Set(doors), shop: SHOPS[o.type] }); }
  }
  const e = [...w.objs.values()].find(o => o.type === 'entrance');
  NET.entrance = e ? (e.y) * w.W + e.x + 1 : -1;
  // where the road leaves the map: guests appear there and walk in, and walk back out to it
  NET.gate = NET.entrance; if (e) { let y = e.y + 1; while (y < w.H && w.p[y * w.W + e.x + 1]) y++; if (y - 1 > e.y && !WD.owned(w, e.x + 1, y - 1)) NET.gate = (y - 1) * w.W + e.x + 1; }
  return NET;
}
// a building (not a bench, bin or lamp you can step round) standing on this path tile
function blocked(w, k) { const o = w.objs.get(w.o[k]); return !!o && !WD.WALKABLE.has(o.type) && o.type !== 'entrance'; }
// benches, planters, bins, lamps and plants standing on paving: people walk round them when there's another way
function prop(w, k) { const o = w.objs.get(w.o[k]); return !!o && WD.WALKABLE.has(o.type); }
function bfsPath(w, s, goal, maxN = 4096) { return bfsTry(w, s, goal, maxN, true) || bfsTry(w, s, goal, maxN, false); }
function bfsTry(w, s, goal, maxN, soft) {
  const N = w.W * w.H, prev = new Int32Array(N).fill(-1); prev[s] = s; const q = [s];
  for (let h = 0; h < q.length && h < maxN; h++) {
    const k = q[h], x = k % w.W, y = (k / w.W) | 0;
    if (goal(k)) { const path = []; let c = k; while (c !== s) { path.push(c); c = prev[c]; } return path.reverse(); }
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy; if (!WD.inB(w, nx, ny)) continue; const n = ny * w.W + nx;
      if (prev[n] >= 0 || !w.p[n] || WD.edgeAt(w, x, y, nx, ny) || (soft && prop(w, n))) continue;
      const o = w.objs.get(w.o[n]); if (o && !WD.WALKABLE.has(o.type) && o.type !== 'entrance') continue;
      prev[n] = k; q.push(n);
    }
  }
  return null;
}

// ---------- arrivals ----------
export function attractiveness(w) {
  const kinds = new Set(w.animals.map(a => a.sp)).size + SIM.houseCount(w);
  const babies = w.animals.filter(a => a.age < SIM.ADULT_DAYS).length;
  // every enclosure where 2+ species live happily together pulls in extra visitors
  const RL = SIM.regions(w).list, byR = new Map(); for (const a of w.animals) { if (a.rid == null || !RL[a.rid]?.enclosure) continue; if (!byR.has(a.rid)) byR.set(a.rid, new Set()); byR.get(a.rid).add(a.sp); }
  let mixed = 0; for (const ids of byR.values()) if (ids.size > 1 && SIM.mixInfo([...ids]).good) mixed += ids.size - 1;
  return kinds ? (6 + w.animals.length * 1.5 + kinds * 4 + w.rating / 4 + Math.min(40, babies * 5) + Math.min(30, mixed * 6)) * 1.6 : 0; // tuned up at Nicole’s request
}
function fairPrice(w) { return 10 + w.rating / 5 + (new Set(w.animals.map(a => a.sp)).size + SIM.houseCount(w)) * 2; }
function spawn(w, ev) {
  const net = network(w); if (net.entrance < 0) return;
  const k = net.gate, x = k % w.W, y = (k / w.W) | 0;
  const g = { id: w.uid++, name: pickOne(NAMES), look: (Math.random() * (Math.random() < .25 ? 4 : 8) | 0) + (Math.random() < .25 ? 8 : 0),
    x: x + .5, y: y + .5, path: [], wait: 0, face: 1, anim: 0, ox: rnd(-.3, .3), oy: rnd(-.3, .3), pause: 0, cute: 0, lookCd: 0,
    happy: 70, hunger: rnd(55, 100), thirst: rnd(55, 100), bladder: rnd(60, 100), energy: rnd(70, 100), cash: Math.round(rnd(25, 80)),
    seen: [], thoughts: [], age: 0, stay: rnd(80, 110) + Math.abs(y - Math.floor(net.entrance / w.W)) / .95, // the walk in along the road doesn't eat into their visit
    trash: 0, bought: [] };
  w.guests.push(g); w.visitors++;
  w.money += w.admission; book(w, 'admission', w.admission);
  if (w.admission > fairPrice(w) * 1.4) think(g, 'The ticket was expensive'); else if (w.admission < fairPrice(w) * .6) think(g, 'What a bargain!');
}
function think(g, t) { if (g.thoughts[0] === t) return; g.thoughts.unshift(t); g.thoughts.length = Math.min(g.thoughts.length, 6); }

// ---------- per-frame ----------
let EV = [], CROWD = new Map();
export function step(w, dt, ev) {
  ensure(w); EV = ev; const net = network(w);
  // new guests
  const target = Math.min(260, attractiveness(w) * 1.8), want = target - w.guests.length;
  const priceOk = Math.max(.1, Math.min(1.4, 1.6 - w.admission / fairPrice(w) * .6));
  if (want > 0 && net.entrance >= 0 && Math.random() < dt * .9 * priceOk * Math.min(1, want / 5 + .2)) spawn(w, ev);
  const loose = w.animals.filter(a => { const r = SIM.regionAt(w, Math.floor(a.x), Math.floor(a.y)); return !r || !r.enclosure; });
  // where everyone is headed, so newcomers pick exhibits and corners that aren't crowded
  CROWD = new Map(); for (const g of w.guests) if (g.tgt != null && (g.path.length || g.wait > 0)) CROWD.set(g.tgt, (CROWD.get(g.tgt) || 0) + 1);
  if (net.rebuilt) { net.rebuilt = false; for (const g of w.guests) if (g.path.some(k => !w.p[k] || blocked(w, k))) { g.path = []; g.goal = null; g.tgt = null; g.wait = 0; if (g.sit) standUp(w, g); } }
  for (const g of w.guests) guest(w, g, dt, net, loose);
  w.guests = w.guests.filter(g => !g.gone);
  for (const s of w.staff) if (s.kind === 'maint') maint(w, s, dt);
}
function guest(w, g, dt, net, loose) {
  g.age += dt;
  if (g.inside > 0) { g.inside -= dt; }
  if (g.full > 0) g.full -= dt;
  // visits are about twice as long as they used to be (so people get round the whole zoo), so needs build up half as fast
  g.hunger = Math.max(0, g.hunger - (g.full > 0 ? .15 : .55) * dt); g.thirst = Math.max(0, g.thirst - .7 * dt); g.bladder = Math.max(0, g.bladder - .45 * dt); g.energy = Math.max(0, g.energy - .3 * dt);
  for (const [v, t] of [[g.hunger, 'I’m hungry'], [g.thirst, 'I’m thirsty'], [g.bladder, 'I need a restroom!'], [g.energy, 'My feet hurt']]) if (v < 15 && !g.leaving) { g.happy -= 1.2 * dt; if (Math.random() < dt * .3) think(g, t); }
  // a loose animal nearby: run!
  if (!g.panic && loose.some(a => Math.hypot(a.x - g.x, a.y - g.y) < 5)) { g.panic = true; g.happy -= 30; g.leaving = true; g.path = []; think(g, `Help! A loose ${SP[loose[0].sp].name.toLowerCase()}!`); }
  if (g.cute > 0) g.cute -= dt;
  // a cheetah tearing past: stop and cheer
  if (!g.panic && !(g.inside > 0) && !(g.cute > 0) && w.animals.some(a => a.state === 'sprint' && a.path.length && Math.hypot(a.x - g.x, a.y - g.y) < 7)) {
    g.cute = rnd(2, 3); g.pause = Math.max(g.pause || 0, g.cute); if (Math.random() < .5) think(g, pickOne(['Whoa, look at that cheetah go!', 'So fast!!', 'Did you see that?!'])); }
  if (g.sit) { // step over to the seat, sit a while, step back onto the path
    const S2 = g.sit, gone = !w.objs.has(S2.id) || g.panic;
    if (S2.ph === 'sit' && (gone || g.wait <= 0)) S2.ph = 'out';
    if (S2.ph === 'in' && gone) S2.ph = 'out';
    if (S2.ph === 'sit') { g.wait -= dt; g.energy = Math.min(100, g.energy + 9 * dt); return; }
    const [tx, ty] = S2.ph === 'in' ? [S2.sx, S2.sy] : [S2.fx, S2.fy], dx = tx - g.x, dy = ty - g.y, d = Math.hypot(dx, dy), st = .8 * dt;
    g.anim += dt * 9; if (dx - dy) g.face = dx - dy > 0 ? 1 : -1;
    if (d > st) { g.x += dx / d * st; g.y += dy / d * st; return; }
    g.x = tx; g.y = ty;
    if (S2.ph === 'in') { S2.ph = 'sit'; g.face = S2.face; return; }
    g.sit = null; g.wait = rnd(.3, .8); g.energy = Math.max(g.energy, 90);
  }
  if (g.path.length) {
    // stopped to watch an animal close to the path
    if (g.pause > 0 && !g.panic) { g.pause -= dt; return; }
    const k = g.path[0];
    if (moveAlong(g, dt * (g.panic ? 2.2 : 1), w)) arrive(w, g, net);
    else if (k !== g.lastTile) { g.lastTile = k;
      // drift a little to one side or the other, so people spread out across the path
      g.ox = Math.max(-.32, Math.min(.32, (g.ox || 0) + rnd(-.14, .14))); g.oy = Math.max(-.32, Math.min(.32, (g.oy || 0) + rnd(-.14, .14)));
      if (!g.panic && !g.leaving && g.age > g.lookCd) lookNearby(w, g); if (w.litter.some(l => l.y * w.W + l.x === k) && Math.random() < .3) { g.happy -= 2; think(g, 'This path is dirty'); } }
    return;
  }
  g.wait -= dt; if (g.wait > 0) return;
  const here = Math.floor(g.y) * w.W + Math.floor(g.x);
  g.tgt = null;
  if (g.happy < 15 || g.age > g.stay || g.energy < 3) { if (!g.leaving) think(g, g.happy < 25 ? 'I want to go home' : 'What a great day!'); g.leaving = true; }
  if (g.leaving) {
    if (!g.giftDone && g.happy > 55 && g.cash >= SHOPS.gifts.price && !g.panic) { g.giftDone = true; const p = goShop(w, g, net, here, 'gift'); if (p) return; }
    if (here === net.gate) { g.gone = true; return; }
    const p = bfsPath(w, here, k => k === net.gate, 6000); if (p) { g.path = p; return; }
    g.gone = true; return; // stranded: they find their own way out
  }
  // needs first
  if (g.bladder < 35 && goShop(w, g, net, here, 'bladder')) return;
  if (g.thirst < 40 && goShop(w, g, net, here, 'thirst')) return;
  if (g.hunger < 40 && goShop(w, g, net, here, 'hunger')) return;
  // a proper sit-down meal appeals before they're starving, if they can afford it
  if (g.hunger < 62 && !g.dined && g.cash >= SHOPS.restaurant.price && net.shops.some(s => s.o.type === 'restaurant') && goShop(w, g, net, here, 'meal')) return;
  // tired feet: find a bench (and sometimes just stop for a sit when one is handy)
  if (g.energy < 40 || (g.energy < 75 && Math.random() < .12 && !g.sat)) { const p = bfsPath(w, here, k => net.benches.has(k) && !seatTaken(w, net.seat.get(k)), g.energy < 40 ? 1500 : 120); if (p) { g.path = p; g.goal = { kind: 'bench' }; if (!p.length) arrive(w, g, net); return; } else if (Math.random() < .3) think(g, 'I wish there were more benches'); }
  // see an exhibit they haven't seen yet: not always the nearest one, and not where everyone else is going
  const pv = pickView(w, g, net, here);
  if (pv) { g.path = pv.path; g.tgt = pv.tgt; g.goal = { kind: 'view' }; if (!pv.path.length) arrive(w, g, net); return; }
  if (!g.seen.length && g.age > 20 && Math.random() < .5) think(g, 'Where are all the animals?');
  // seen it all: wander off to a quieter corner of the zoo
  let best = null, bs = -1e9;
  for (let i = 0; i < 12 && net.paths.length; i++) { const k = net.paths[(Math.random() * net.paths.length) | 0]; const d = Math.hypot(k % w.W - g.x, ((k / w.W) | 0) - g.y);
    const sc = Math.min(d, 30) - (CROWD.get('p' + (k >> 3)) || 0) * 6 + rnd(0, 10); if (sc > bs) { bs = sc; best = k; } }
  const s = best != null ? bfsPath(w, here, k => k === best, 9000) : null;
  g.path = s || []; g.tgt = best != null ? 'p' + (best >> 3) : null; g.goal = null; g.wait = rnd(.5, 2);
  if (!s) g.wait = 2;
}
// one sweep over the paths: score every unseen exhibit by walking distance, how busy it is, and a bit of whim
function pickView(w, g, net, here) { return viewTry(w, g, net, here, true) || viewTry(w, g, net, here, false); }
function viewTry(w, g, net, here, soft) {
  const N = w.W * w.H, prev = new Int32Array(N).fill(-1), dist = new Int32Array(N); prev[here] = here; const q = [here];
  const unseenH = net.houses.filter(h => !g.seen.includes('h' + h.o.id)), found = new Map();
  for (let h = 0; h < q.length && h < 9000; h++) {
    const k = q[h], x = k % w.W, y = (k / w.W) | 0;
    for (const hs of unseenH) if (hs.doors.has(k) && !found.has('h' + hs.o.id)) found.set('h' + hs.o.id, k);
    const v = net.view.get(k); if (v) for (const id of v) if (!found.has(id) && !g.seen.includes(id) && hasAnimals(w, id)) found.set(id, k);
    for (const [dx, dy] of DIRS) {
      const nx = x + dx, ny = y + dy; if (!WD.inB(w, nx, ny)) continue; const n = ny * w.W + nx;
      if (prev[n] >= 0 || !w.p[n] || WD.edgeAt(w, x, y, nx, ny) || (soft && prop(w, n))) continue;
      const o = w.objs.get(w.o[n]); if (o && !WD.WALKABLE.has(o.type) && o.type !== 'entrance') continue;
      prev[n] = k; dist[n] = dist[k] + 1; q.push(n);
    }
  }
  let best = null, bs = 1e9;
  for (const [tgt, k] of found) { const sc = dist[k] + (CROWD.get(tgt) || 0) * 3 + rnd(0, 8); if (sc < bs) { bs = sc; best = [tgt, k]; } }
  if (!best) return null;
  const path = []; let c = best[1]; while (c !== here) { path.push(c); c = prev[c]; }
  CROWD.set(best[0], (CROWD.get(best[0]) || 0) + 1);
  return { tgt: best[0], path: path.reverse() };
}
// an animal right by the path: stop for a few seconds to watch; babies get guests hopping with excitement
function lookNearby(w, g) {
  let best = null, bd = 2.6;
  for (const a of w.animals) { if (a.loose) continue; const d = Math.hypot(a.x - g.x, a.y - g.y); if (d < bd) { bd = d; best = a; } }
  if (!best || Math.random() < .3) return;
  g.pause = rnd(2.5, 4.5); g.lookCd = g.age + rnd(8, 16); g.face = (best.x - g.x) - (best.y - g.y) >= 0 ? 1 : -1;
  if (best.age < SIM.ADULT_DAYS) { g.cute = g.pause; if (Math.random() < .5) think(g, pickOne([`Aww, a baby ${SP[best.sp].name.toLowerCase()}!`, 'Look at the baby!', 'So cute!!'])); }
}
function hasAnimals(w, rid) { const R = SIM.regions(w); return w.animals.some(a => R.reg[Math.floor(a.y) * w.W + Math.floor(a.x)] === rid); }
function goShop(w, g, net, here, need) {
  const opts = net.shops.filter(s => need === 'meal' ? s.o.type === 'restaurant' : s.shop.serves.includes(need));
  if (!opts.length) { if (Math.random() < .4) think(g, need === 'bladder' ? 'I can’t find a restroom' : need === 'thirst' ? 'I can’t find anything to drink' : need === 'hunger' ? 'I can’t find any food' : 'No gift shop?'); g.happy -= need === 'gift' ? 0 : 3; return false; }
  const p = bfsPath(w, here, k => opts.some(s => s.doors.has(k)));
  if (!p) return false;
  const k = p.length ? p[p.length - 1] : here; const shop = opts.find(s => s.doors.has(k));
  g.path = p; g.goal = { kind: 'shop', id: shop.o.id }; if (!p.length) arrive(w, g, net); return true;
}
function moveAlong(e, dt, w) {
  const k = e.path[0]; let ox = 0, oy = 0;
  // the spot inside the next tile is chosen once, when it becomes the next step (choosing it every frame made people jitter on the spot)
  if (!e.kind && e.pk === k) { ox = e.pox; oy = e.poy; }
  else if (!e.kind) { const x = k % w.W, y = (k / w.W) | 0, open = (nx, ny) => WD.inB(w, nx, ny) && w.p[ny * w.W + nx] && !blocked(w, ny * w.W + nx) && !prop(w, ny * w.W + nx) && !WD.edgeAt(w, x, y, nx, ny);
    ox = Math.max(open(x - 1, y) ? -.32 : -.1, Math.min(open(x + 1, y) ? .32 : .1, e.ox || 0));
    oy = Math.max(open(x, y - 1) ? -.32 : -.1, Math.min(open(x, y + 1) ? .32 : .1, e.oy || 0));
    // a bench, bin or lamp on the path: pass it at the side, not through it
    const o = w.objs.get(w.o[k]); if (o && o.type !== 'entrance') { const fromX = Math.abs(e.x - (x + .5)) > Math.abs(e.y - (y + .5)); if (fromX) oy = (oy < 0 ? -1 : 1) * .38; else ox = (ox < 0 ? -1 : 1) * .38; }
    e.pk = k; e.pox = ox; e.poy = oy; }
  const tx = (k % w.W) + .5 + ox, ty = ((k / w.W) | 0) + .5 + oy;
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy), st = (e.kind ? 1.5 : .95) * dt; // guests stroll; staff walk briskly
  if (dx - dy) e.face = dx - dy > 0 ? 1 : -1;
  e.anim += dt * 9;
  if (d <= st) { e.x = tx; e.y = ty; e.path.shift(); return !e.path.length; }
  e.x += dx / d * st; e.y += dy / d * st; return false;
}
function seatTaken(w, id) { return id == null || w.guests.filter(q => q.sit && q.sit.id === id).length >= 2; }
function standUp(w, g) { g.x = g.sit.fx; g.y = g.sit.fy; g.sit = null; g.wait = rnd(.3, .8); g.energy = Math.max(g.energy, 90); } // only when the path is rebuilt under them
function arrive(w, g, net) {
  const goal = g.goal; g.goal = null; g.wait = rnd(.6, 1.6);
  const here = Math.floor(g.y) * w.W + Math.floor(g.x);
  if (g.leaving && here === net.gate) { g.gone = true; return; }
  if (!goal) return;
  if (goal.kind === 'view') {
    // an indoor exhibit right here: step inside for a look
    const hs = net.houses.find(h => h.doors.has(here) && !g.seen.includes('h' + h.o.id));
    if (hs) {
      const H = hs.house; g.seen.push('h' + hs.o.id); g.inside = H.outdoor ? 0 : H.visit; g.where = (H.outdoor ? 'looking at the ' : 'visiting the ') + H.name.toLowerCase(); g.wait = H.visit; g.happy += H.joy; g.stay = Math.min(g.stay + 10, 340);
      w.money += H.gift; book(w, 'houses', H.gift); EV.push({ type: 'babycash', x: g.x, y: g.y, amt: H.gift });
      think(g, H.says[(Math.random() * H.says.length) | 0]); return;
    }
    const R = SIM.regions(w);
    for (const rid of net.view.get(here) || []) {
      if (g.seen.includes(rid)) continue; g.seen.push(rid);
      const as = w.animals.filter(a => R.reg[Math.floor(a.y) * w.W + Math.floor(a.x)] === rid); if (!as.length) continue;
      const kinds = [...new Set(as.map(a => a.sp))], mood = as.reduce((t, a) => t + a.happy, 0) / as.length;
      const nb = as.filter(a => a.age < SIM.ADULT_DAYS).length, babies = nb > 0;
      // babies draw a crowd: every visitor drops extra money in the box, more for more babies
      if (nb) { const amt = Math.min(8, nb) * 5; w.money += amt; book(w, 'babies', amt); EV.push({ type: 'babycash', x: g.x, y: g.y, amt }); }
      // a happy mixed exhibit (species that get along) earns extra from every visitor; hunters loose among prey upset people
      const mix = kinds.length > 1 ? SIM.mixInfo(kinds) : null, mixed = mix?.good;
      if (mixed) { const amt = Math.min(4, kinds.length - 1) * 4; w.money += amt; book(w, 'mixed', amt); EV.push({ type: 'babycash', x: g.x, y: g.y + (nb ? .6 : 0), amt }); }
      g.happy += 8 + kinds.length * 3 + (mood - 50) / 6 + (babies ? 6 : 0) + (mixed ? 6 : 0) - (mix?.danger.length || mix?.fight.length ? 10 : 0);
      const nm = SP[kinds[0]].name.toLowerCase();
      think(g, mix?.danger.length ? `Yikes! The ${SP[mix.danger[0][0]].name.toLowerCase()}s are after the ${SP[mix.danger[0][1]].name.toLowerCase()}s!` : mixed && !babies && Math.random() < .5 ? `${SP[kinds[0]].name}s and ${SP[kinds[1]].name.toLowerCase()}s together!` : babies ? `Aww, a baby ${nm}!` : mood > 70 ? `I love the ${nm}s!` : mood < 40 ? `The ${nm}s look sad` : `I saw the ${nm}s`);
      g.wait = rnd(2, 4); g.watching = kinds[0]; if (babies) g.cute = g.wait; g.stay = Math.min(g.stay + 10, 340);
    }
    return;
  }
  if (goal.kind === 'bench') {
    const b = w.objs.get(net.seat.get(here)); if (!b || seatTaken(w, b.id)) { g.energy = Math.min(100, g.energy + 15); return; }
    // two seats on every bench, side by side along it
    const slot = w.guests.some(q => q.sit && q.sit.id === b.id && q.sit.slot === 0) ? 1 : 0, along = (slot ? .17 : -.17);
    g.sit = { id: b.id, slot, ph: 'in', fx: g.x, fy: g.y, sx: b.x + .5 + (b.rot & 1 ? 0 : along), sy: b.y + .5 + (b.rot & 1 ? along : 0), face: (b.rot & 2) ? -1 : 1 }; g.wait = rnd(6, 11); g.sat = true; think(g, 'Nice to sit down'); return; }
  if (goal.kind === 'shop') {
    const o = w.objs.get(goal.id); if (!o) return; const s = SHOPS[o.type];
    if (s.need === 'bladder') { g.bladder = 100; g.wait = 2; return; }
    if (g.cash < s.price) { think(g, 'I can’t afford that'); return; }
    g.cash -= s.price; w.money += s.price - s.cost; book(w, 'shops', s.price - s.cost);
    if (s.need === 'gift') { g.happy += 10; think(g, 'I bought a souvenir!'); }
    else {
      g.hunger = Math.min(100, g.hunger + (s.need === 'hunger' ? s.fill : s.alsoHunger || 0)); g.thirst = Math.min(100, g.thirst + (s.need === 'thirst' ? s.fill : s.alsoThirst || 0));
      if (s.energy) g.energy = Math.min(100, g.energy + s.energy);
      if (s.full) g.full = s.full;
      if (s.joy) g.happy += s.joy;
      if (s.dine) { g.inside = s.dine; g.where = 'eating in the restaurant'; g.wait = s.dine; g.dined = true; think(g, g.cash < 10 ? 'Delicious, but pricey' : 'What a lovely meal!'); }
      else { g.trash++; if (o.type === 'vending') think(g, 'A quick snack from the machine'); }
    }
    g.happy += 3; g.bought.push(o.type);
    // throw it away: a trash can within a few steps, or on the ground
    if (g.trash) {
      const can = [...w.objs.values()].find(c => c.type === 'trash' && Math.abs(c.x + .5 - g.x) + Math.abs(c.y + .5 - g.y) < 5 && (c.fill || 0) < 12);
      if (can) { can.fill = (can.fill || 0) + 1; g.trash = 0; }
      else if (Math.random() < .7) { w.litter.push({ x: Math.floor(g.x), y: Math.floor(g.y) }); g.trash = 0; }
      if (w.litter.length > 400) w.litter.shift();
    }
  }
}

// ---------- maintenance workers ----------
function maint(w, s, dt) {
  if (s.path.length) { if (moveStaff(s, dt, w)) maintArrive(w, s); return; }
  s.wait -= dt; if (s.wait > 0) return;
  const here = Math.floor(s.y) * w.W + Math.floor(s.x);
  const full = [...w.objs.values()].filter(o => o.type === 'trash' && (o.fill || 0) >= 6);
  const lit = new Set(w.litter.map(l => l.y * w.W + l.x));
  const cans = new Set(); for (const o of full) for (const [dx, dy] of [[0, 0], ...DIRS]) { const nx = o.x + dx, ny = o.y + dy; if (WD.inB(w, nx, ny)) cans.add(ny * w.W + nx); }
  if (lit.size || cans.size) {
    const p = bfsPath(w, here, k => lit.has(k) || cans.has(k));
    if (p) { s.path = p; s.task = { kind: 'sweep' }; if (!p.length) maintArrive(w, s); return; }
  }
  const p = bfsPath(w, here, k => k !== here && Math.random() < .06, 600);
  s.path = p ? p.slice(0, 10) : []; s.task = null; s.wait = rnd(1, 3);
}
function moveStaff(s, dt, w) { return moveAlong(s, dt * 1.4, w); }
function maintArrive(w, s) {
  const x = Math.floor(s.x), y = Math.floor(s.y); s.wait = .7; s.task = null;
  w.litter = w.litter.filter(l => !(l.x === x && l.y === y));
  for (const o of w.objs.values()) if (o.type === 'trash' && Math.abs(o.x - x) + Math.abs(o.y - y) <= 1) o.fill = 0;
}

// ---------- once a day: rating ----------
export function daily(w) {
  ensure(w);
  const n = w.animals.length;
  const ah = n ? w.animals.reduce((t, a) => t + a.happy, 0) / n : 0;
  const gh = w.guests.length ? w.guests.reduce((t, g) => t + Math.max(0, Math.min(100, g.happy)), 0) / w.guests.length : 50;
  const kinds = new Set(w.animals.map(a => a.sp)).size + SIM.houseCount(w);
  const net = network(w), count = t => net.shops.filter(s => s.o.type === t).length, serves = need => net.shops.filter(s => s.shop.serves.includes(need)).length;
  const per = Math.max(1, w.guests.length / 40); // a stand or two per 40 guests
  const food = Math.min(100, (Math.min(1, serves('hunger') / per) * 70) + (count('restaurant') ? 30 : 0) + (count('vending') ? 0 : 0));
  const drink = Math.min(100, Math.min(1, serves('thirst') / per) * 100);
  const rest = Math.min(100, Math.min(1, serves('bladder') / Math.max(1, w.guests.length / 60)) * 60 + Math.min(1, net.benches.size / Math.max(2, w.guests.length / 12)) * 40);
  const clean = Math.max(0, 100 - w.litter.length * 3);
  const fair = fairPrice(w), value = Math.max(0, Math.min(100, 100 - Math.max(0, w.admission - fair) / fair * 120));
  const variety = Math.min(100, kinds * 11);
  w.scores = { animals: ah, guests: gh, variety, food, drink, rest, clean, value };
  const target = n ? .3 * ah + .18 * gh + .16 * variety + .09 * food + .07 * drink + .07 * rest + .08 * clean + .05 * value : 0;
  w.rating += (target - w.rating) * .25;
  for (const g of w.guests) g.happy = Math.max(0, Math.min(100, g.happy));
}
export function monthly(w, bills) {
  ensure(w); book(w, 'wages', -bills.wages); book(w, 'care', -bills.upkeep);
  w.fin.last = w.fin.cur; w.fin.cur = blankFin();
}
export { network };
