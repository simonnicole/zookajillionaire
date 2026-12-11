// Wild Acres: world state, rules for building, save format, undo
// Land heights live on tile CORNERS (vertices), so neighbouring corners differ by at most 1 step: hills, never cliffs.
import { MAP_W, MAP_H, MAXH, TERRAIN, PATHS, ITEM } from './defs.js';
import { rng } from './sprites.js';

export const SAVE_VERSION = 3;
const WATER = TERRAIN.findIndex(t => t.water);
const T = id => TERRAIN.findIndex(t => t.id === id);
export const BASE = 14; // starting ground level: room to dig 14 steps down and build 18 up

export const inB = (w, x, y) => x >= 0 && y >= 0 && x < w.W && y < w.H;
export const idx = (w, x, y) => y * w.W + x;
export const vi = (w, x, y) => y * (w.W + 1) + x;
export function corners(w, x, y) { const V = w.W + 1, i = y * V + x; return [w.v[i], w.v[i + 1], w.v[i + V + 1], w.v[i + V]]; } // top, right, bottom, left
export function tileMin(w, x, y) { const c = corners(w, x, y); return Math.min(c[0], c[1], c[2], c[3]); }
export function tileMid(w, x, y) { const c = corners(w, x, y); return (c[0] + c[1] + c[2] + c[3]) / 4; }
export function isFlat(w, x, y) { const c = corners(w, x, y); return c[0] === c[1] && c[1] === c[2] && c[2] === c[3]; }

// Push neighbours so no two adjacent corners differ by more than one step.
// dir > 0: raise corners that are too low. dir < 0: lower corners that are too high.
export function settle(w, seeds, dir) {
  const V = w.W + 1, VH = w.H + 1, v = w.v; const q = [...seeds]; const touched = new Set(seeds);
  while (q.length) {
    const i = q.pop(), x = i % V, y = (i / V) | 0;
    for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
      if (nx < 0 || ny < 0 || nx >= V || ny >= VH) continue;
      const n = ny * V + nx;
      if (dir > 0 && v[n] < v[i] - 1) { v[n] = v[i] - 1; q.push(n); touched.add(n); }
      else if (dir < 0 && v[n] > v[i] + 1) { v[n] = v[i] + 1; q.push(n); touched.add(n); }
    }
  }
  return touched;
}

export function createWorld(name, seed = (Math.random() * 1e9) | 0) {
  const W = MAP_W, H = MAP_H;
  const w = blank(name, W, H); w.seed = seed;
  const r = rng(seed);
  w.v.fill(BASE); w.t.fill(T('grass'));
  const V = W + 1;
  // rolling hills in the back corner
  const hills = [[10 + r() * 6, 10 + r() * 6, 7], [20 + r() * 6, 6 + r() * 4, 4], [6 + r() * 4, 24 + r() * 6, 3]];
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    let h = BASE; for (const [hx, hy, ht] of hills) h = Math.max(h, Math.round(BASE + ht - Math.hypot(x - hx, y - hy) * .9));
    w.v[y * V + x] = Math.min(MAXH, h);
  }
  // a pond to the right
  const px = 44 + r() * 8, py = 16 + r() * 8, pr = 3.5 + r() * 2;
  const seeds = [];
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) if (Math.hypot(x - px, y - py) < pr) { w.v[y * V + x] = BASE - 2; seeds.push(y * V + x); }
  settle(w, seeds, -1);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, c = corners(w, x, y), dp = Math.hypot(x + .5 - px, y + .5 - py);
    if (c.every(h => h === BASE - 2)) w.t[i] = WATER;
    else if (Math.max(...c) < BASE || dp < pr + 1.5) w.t[i] = T('sand');
    else if (tileMid(w, x, y) > BASE + 4 && r() < .55) w.t[i] = T('rock');
    const n = Math.sin(x * .21 + seed) + Math.cos(y * .17 - seed * .3);
    if (w.t[i] === T('grass') && n > 1.8) w.t[i] = T('dirt');
  }
  // entrance on the front-left edge, path running into the zoo
  const ex = 30, ey = H - 2;
  for (let y = ey - 16; y <= H; y++) for (let x = ex - 7; x <= ex + 10; x++) w.v[y * V + x] = BASE;
  for (let y = ey - 16; y < H; y++) for (let x = ex - 7; x < ex + 10; x++) if (w.t[y * W + x] === WATER) w.t[y * W + x] = T('grass');
  for (let y = ey - 14; y < H; y++) w.p[y * W + ex + 1] = 2;
  for (let x = ex - 6; x <= ex + 8; x++) w.p[(ey - 14) * W + x] = 2;
  w.p[ey * W + ex + 1] = 0;
  addObj(w, 'entrance', ex, ey);
  w.p[ey * W + ex + 1] = 2; // path runs under the arch
  const kinds = ['oak', 'oak', 'pine', 'bush', 'rock', 'flowers', 'pine'];
  for (let k = 0; k < 260; k++) {
    const x = (r() * W) | 0, y = (r() * H) | 0;
    const edge = Math.min(x, y, W - 1 - x, H - 1 - y);
    if (edge > 6 && r() > .12) continue;
    const id = kinds[(r() * kinds.length) | 0];
    if (canPlace(w, ITEM[id], x, y).ok) addObj(w, id, x, y);
  }
  grow(w, MARGIN, r); // the countryside goes on past your land
  return w;
}

function blank(name, W, H) {
  return { v: new Uint8Array((W + 1) * (H + 1)), name, money: 75000, day: 0, W, H,
    t: new Uint8Array(W * H), p: new Uint8Array(W * H), o: new Int32Array(W * H),
    objs: new Map(), nextId: 1, seed: 0,
    fx: new Uint8Array((W + 1) * H), fy: new Uint8Array(W * (H + 1)), // fences on tile edges
    animals: [], staff: [], food: [], dung: [], uid: 1, gen: 0 };
}
// fence on the edge you cross moving from (x,y) to the neighbour (nx,ny)
export function edgeAt(w, x, y, nx, ny) {
  if (nx === x + 1) return w.fx[y * (w.W + 1) + x + 1];
  if (nx === x - 1) return w.fx[y * (w.W + 1) + x];
  if (ny === y + 1) return w.fy[(y + 1) * w.W + x];
  return w.fy[y * w.W + x];
}
export const fxi = (w, x, y) => y * (w.W + 1) + x; // vertical edge at x, row y
export const fyi = (w, x, y) => y * w.W + x;       // horizontal edge at y, column x

// footprint of a placed object: turning it a quarter (odd rot) swaps width and depth
export const dims = (type, rot = 0) => { const it = ITEM[type]; return rot & 1 ? { w: it.d, d: it.w } : { w: it.w, d: it.d }; };
export function addObj(w, type, x, y, rot = 0) {
  const it = dims(type, rot); const id = w.nextId++;
  const o = { id, type, x, y, rot };
  w.objs.set(id, o);
  for (let j = 0; j < it.d; j++) for (let i = 0; i < it.w; i++) w.o[idx(w, x + i, y + j)] = id;
  return o;
}
export function removeObj(w, id) {
  const o = w.objs.get(id); if (!o) return null; const it = dims(o.type, o.rot);
  for (let j = 0; j < it.d; j++) for (let i = 0; i < it.w; i++) w.o[idx(w, o.x + i, o.y + j)] = 0;
  w.objs.delete(id); return o;
}
export const objAt = (w, x, y) => inB(w, x, y) ? w.objs.get(w.o[idx(w, x, y)]) : null;
export const needsFlat = it => it.cat === 'building' || it.cat === 'special';

export function canPlace(w, it, x, y, rot = 0) {
  let h0 = null; const D = dims(it.id, rot);
  for (let j = 0; j < D.d; j++) for (let i = 0; i < D.w; i++) {
    const X = x + i, Y = y + j;
    if (!inB(w, X, Y)) return { ok: false, why: 'Outside the zoo grounds' };
    const k = idx(w, X, Y);
    if (w.o[k]) return { ok: false, why: 'Something is already here' };
    if (w.t[k] === WATER && it.id !== 'reeds') return { ok: false, why: 'Can’t build in water' };
    if (needsFlat(it)) {
      if (!isFlat(w, X, Y)) return { ok: false, why: 'Buildings need flat ground. Use Land › Level first.' };
      const h = corners(w, X, Y)[0]; if (h0 === null) h0 = h; else if (h !== h0) return { ok: false, why: 'The ground must be flat' };
    }
  }
  return { ok: true };
}
export const WALKABLE = new Set(['bench', 'trash', 'lamp', 'flowerbed', 'tallgrass', 'flowers', 'fern']); // things people can walk past on a path tile
export function canPath(w, x, y) {
  if (!inB(w, x, y)) return false; const k = idx(w, x, y);
  const o = w.objs.get(w.o[k]);
  return (!o || WALKABLE.has(o.type)) && w.t[k] !== WATER;
}
// Corners that must not move because a building sits on them
export function lockedCorners(w) {
  const s = new Set();
  for (const o of w.objs.values()) { if (!needsFlat(ITEM[o.type])) continue; const it = dims(o.type, o.rot);
    for (let j = 0; j <= it.d; j++) for (let i = 0; i <= it.w; i++) s.add(vi(w, o.x + i, o.y + j)); }
  return s;
}

// ---------- save / load ----------
const b64 = a => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode.apply(null, a.subarray(i, i + 8192)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

export function serialize(w) {
  return { v: SAVE_VERSION, name: w.name, money: w.money, day: w.day, W: w.W, H: w.H, seed: w.seed,
    vh: b64(w.v), lv: BASE, own: w.own, expansions: w.expansions || 0, t: b64(w.t), p: b64(w.p), fx: b64(w.fx), fy: b64(w.fy),
    animals: w.animals.map(a => ({ ...a, path: undefined, target: undefined, tips: undefined })), staff: w.staff.map(a => ({ ...a, path: undefined })), food: w.food, dung: w.dung, uid: w.uid, objs: [...w.objs.values()].map(o => [o.id, o.type, o.x, o.y, o.rot || 0]), nextId: w.nextId,
    tut: w.tut, admission: w.admission, rating: w.rating, visitors: w.visitors, litter: w.litter, fin: w.fin,
    savedAt: Date.now() };
}
export function deserialize(d) {
  if (!d || typeof d !== 'object' || !(d.vh || d.h)) throw new Error('Not a Zoo Kajillionaire save');
  const w = blank(String(d.name || 'My Zoo'), d.W | 0, d.H | 0);
  w.money = +d.money || 0; w.day = d.day | 0; w.seed = d.seed | 0; w.nextId = d.nextId | 0;
  w.t.set(unb64(d.t)); w.p.set(unb64(d.p));
  if (d.fx) { w.fx.set(unb64(d.fx)); w.fy.set(unb64(d.fy)); }
  w.animals = Array.isArray(d.animals) ? d.animals.map(a => ({ ...a, path: [] })) : [];
  w.staff = Array.isArray(d.staff) ? d.staff.map(a => ({ ...a, path: [] })) : [];
  if (typeof d.tut === 'number') w.tut = d.tut;
  if (typeof d.admission === 'number') w.admission = d.admission; w.rating = +d.rating || 0; w.visitors = d.visitors | 0; w.litter = Array.isArray(d.litter) ? d.litter : []; if (d.fin?.cur) w.fin = d.fin;
  w.food = Array.isArray(d.food) ? d.food : []; w.dung = Array.isArray(d.dung) ? d.dung : []; w.uid = d.uid | 0 || 1;
  if (d.vh) { w.v.set(unb64(d.vh)); const lift = BASE - (d.lv ?? 4); if (lift > 0) for (let i = 0; i < w.v.length; i++) w.v[i] = Math.min(MAXH, w.v[i] + lift); }
  else { // version 1 stored one height per tile: turn it into smooth corners
    const th = unb64(d.h), V = w.W + 1;
    for (let y = 0; y <= w.H; y++) for (let x = 0; x <= w.W; x++) {
      let m = 0; for (const [tx, ty] of [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]]) if (inB(w, tx, ty)) m = Math.max(m, th[ty * w.W + tx]);
      w.v[y * V + x] = Math.min(MAXH, m * 2 + BASE - 4);
    }
    settle(w, [...w.v.keys()], -1);
  }
  for (const [id, type, x, y, rot] of d.objs) {
    if (!ITEM[type]) continue;
    const o = { id, type, x, y, rot: rot | 0 }; w.objs.set(id, o); const it = dims(type, rot | 0);
    for (let j = 0; j < it.d; j++) for (let i = 0; i < it.w; i++) if (inB(w, x + i, y + j)) w.o[idx(w, x + i, y + j)] = id;
    if (id >= w.nextId) w.nextId = id + 1;
  }
  if (d.own) { w.own = d.own; w.expansions = d.expansions | 0; road(w); }
  else grow(w, MARGIN, rng(w.seed || 7)); // saves from before the world went on past the zoo
  return w;
}

// ---------- undo snapshots ----------
export function snapshot(w) {
  return { fx: w.fx.slice(), fy: w.fy.slice(), animals: w.animals.map(a => ({ ...a, path: [] })), staff: w.staff.map(a => ({ ...a, path: [] })),
    v: w.v.slice(), t: w.t.slice(), p: w.p.slice(), o: w.o.slice(), objs: [...w.objs.values()].map(o => ({ ...o })), money: w.money, nextId: w.nextId };
}
export function restore(w, s) {
  w.fx.set(s.fx); w.fy.set(s.fy); w.animals = s.animals.map(a => ({ ...a })); w.staff = s.staff.map(a => ({ ...a })); w.gen++;
  w.v.set(s.v); w.t.set(s.t); w.p.set(s.p); w.o.set(s.o); w.money = s.money; w.nextId = s.nextId;
  w.objs = new Map(s.objs.map(o => [o.id, { ...o }]));
}
export { WATER, MAXH, PATHS };

// ---------- the land you own, inside a bigger world that keeps going ----------
export const MARGIN = 24, EXPAND_STEP = 8, OWN_MAX = 160;
export const owned = (w, x, y) => { const o = w.own; return !o || (x >= o.x0 && y >= o.y0 && x < o.x1 && y < o.y1); };
export const ownedV = (w, x, y) => { const o = w.own; return !o || (x >= o.x0 && y >= o.y0 && x <= o.x1 && y <= o.y1); };
export function expandCost(w) { return 50000 * 2 ** (w.expansions || 0); }
// Pad the world by `pad` tiles on every side, moving everything in it. Mutates and returns w.
export function grow(w, pad, rnd = Math.random) {
  const W0 = w.W, H0 = w.H, W = W0 + pad * 2, H = H0 + pad * 2, V0 = W0 + 1, V = W + 1;
  const n = blank(w.name, W, H);
  n.t.fill(T('grass'));
  // new ground continues the old edge heights outward, easing back to the base level
  for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
    const ox = Math.min(W0, Math.max(0, x - pad)), oy = Math.min(H0, Math.max(0, y - pad)), d = Math.max(Math.abs(x - pad - ox), Math.abs(y - pad - oy));
    const h = w.v[oy * V0 + ox]; n.v[y * V + x] = d ? Math.round(BASE + (h - BASE) * Math.max(0, 1 - d / 6)) : h;
  }
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const a = y * W0 + x, b = (y + pad) * W + x + pad; n.t[b] = w.t[a]; n.p[b] = w.p[a]; n.o[b] = w.o[a]; }
  for (let y = 0; y < H0; y++) for (let x = 0; x <= W0; x++) n.fx[(y + pad) * V + x + pad] = w.fx[y * V0 + x];
  for (let y = 0; y <= H0; y++) for (let x = 0; x < W0; x++) n.fy[(y + pad) * W + x + pad] = w.fy[y * W0 + x];
  for (const o of w.objs.values()) { o.x += pad; o.y += pad; }
  for (const list of [w.animals, w.staff, w.food, w.dung, w.litter || [], w.guests || []]) for (const e of list) { e.x += pad; e.y += pad; if (e.path) e.path = []; }
  for (const a of w.animals) if (a.home != null) a.home = (Math.floor(a.home / W0) + pad) * W + a.home % W0 + pad; // keep 'settled in' tile
  for (const s of w.staff) s.task = null;
  w.W = W; w.H = H; w.v = n.v; w.t = n.t; w.p = n.p; w.o = n.o; w.fx = n.fx; w.fy = n.fy;
  w.own = w.own ? { x0: w.own.x0 + pad, y0: w.own.y0 + pad, x1: w.own.x1 + pad, y1: w.own.y1 + pad } : { x0: pad, y0: pad, x1: W0 + pad, y1: H0 + pad };
  // countryside in the new strip: woods and meadows, a little dirt
  const kinds = ['oak', 'oak', 'pine', 'pine', 'bush', 'rock', 'flowers', 'tallgrass'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x >= pad && y >= pad && x < W0 + pad && y < H0 + pad) continue;
    const nz = Math.sin(x * .19 + w.seed % 97) + Math.cos(y * .23 - w.seed % 53) + Math.sin((x + y) * .07);
    if (nz > 1.9) w.t[y * W + x] = T('dirt');
    if (rnd() < (nz > .6 ? .09 : .025)) { const id = kinds[(rnd() * kinds.length) | 0]; if (canPlace(w, ITEM[id], x, y).ok) addObj(w, id, x, y); }
  }
  road(w);
  w.gen = (w.gen || 0) + 1;
  return w;
}
// the road out of the entrance, running off into the countryside (guests arrive and leave along it)
export function road(w) {
  const e = [...w.objs.values()].find(o => o.type === 'entrance'); if (!e) return;
  const x = e.x + 1;
  for (let y = e.y + 1; y < w.H; y++) { const i = y * w.W + x; if (owned(w, x, y)) continue;
    const id = w.o[i]; if (id) { const o = w.objs.get(id); if (o && ITEM[o.type].cat === 'scenery') removeObj(w, id); }
    w.p[i] = 2; }
}
// buy the next ring of land; grows the world first when the edge gets close
export function expand(w) {
  const o = w.own, room = Math.min(o.x0, o.y0, w.W - o.x1, w.H - o.y1);
  if (room < MARGIN / 2 + EXPAND_STEP * 2) grow(w, MARGIN);
  // the side with the entrance stays put: the zoo grows away from it (twice as far on the far side, a bit on each flank)
  const e = EXPAND_STEP, q = w.own, ent = [...w.objs.values()].find(o => o.type === 'entrance');
  let side = 'y1';
  if (ent) { const d = { x0: ent.x - q.x0, y0: ent.y - q.y0, x1: q.x1 - 1 - ent.x, y1: q.y1 - 1 - ent.y }; side = Object.keys(d).reduce((a, b) => d[b] < d[a] ? b : a); }
  const n = { ...q };
  if (side === 'y1') { n.y0 -= 2 * e; n.x0 -= e; n.x1 += e; } else if (side === 'y0') { n.y1 += 2 * e; n.x0 -= e; n.x1 += e; }
  else if (side === 'x1') { n.x0 -= 2 * e; n.y0 -= e; n.y1 += e; } else { n.x1 += 2 * e; n.y0 -= e; n.y1 += e; }
  w.own = n;
  w.expansions = (w.expansions || 0) + 1; w.gen++;
}
