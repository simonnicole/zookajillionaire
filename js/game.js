// Wild Acres: rendering, input, tools and UI
import { TW, TH, HS, MAXH, TERRAIN, PATHS, ITEMS, ITEM, MONTHS, DAY_SECONDS, FENCES, STAFF } from './defs.js';
import { SPECIES, SP, animalSprite, animalThumb, personSprite, foodSprite, dungSprite, litterSprite } from './animals.js';
import * as GU from './guests.js';
import * as SND from './sound.js';
import { SHOPS, HOUSES } from './defs.js';
import * as SIM from './sim.js';
import { terrainTex, pathTex, objectSprite, thumb } from './sprites.js';
import * as WD from './world.js';

const $ = s => document.querySelector(s);
const cv = $('#view'), ctx = cv.getContext('2d');
const mini = $('#miniC'), mctx = mini.getContext('2d');
let world = null, dpr = 1, cw = 0, ch = 0;
const cam = { x: 0, y: 0, z: 1 };
const S = { fence: 1, fmode: 'box', species: 'lion', tool: 'inspect', terrain: 0, tmode: 'paint', brush: 2, path: 2, item: 'oak', hover: null, grid: false, speed: 1, sel: null, drag: null, acc: 0 };
const undoStack = [];
const floats = [];
let miniDirty = true;

const iso = (x, y, h) => [(x - y) * TW / 2, (x + y) * TH / 2 - h * HS];
const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('en-US');

// ---------- sizing ----------
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  cw = cv.clientWidth; ch = cv.clientHeight;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  const mw = mini.clientWidth || 180, mh = mini.clientHeight || 96;
  mini.width = mw * dpr; mini.height = mh * dpr; miniDirty = true;
}
const toWorld = (sx, sy) => [(sx - cw / 2) / cam.z + cam.x, (sy - ch / 2) / cam.z + cam.y];

function tileQuad(x, y) { const c = WD.corners(world, x, y); return [iso(x, y, c[0]), iso(x + 1, y, c[1]), iso(x + 1, y + 1, c[2]), iso(x, y + 1, c[3])]; }
function inTri(px, py, a, b, c) {
  const d1 = (px - b[0]) * (a[1] - b[1]) - (a[0] - b[0]) * (py - b[1]), d2 = (px - c[0]) * (b[1] - c[1]) - (b[0] - c[0]) * (py - c[1]), d3 = (px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1]);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}
function pick(sx, sy) {
  if (!world) return null;
  const [wx, wy] = toWorld(sx, sy), w = world;
  for (let d = w.W + w.H - 2; d >= 0; d--) {
    const x0 = Math.max(0, d - w.H + 1), x1 = Math.min(w.W - 1, d);
    // quick reject on the column this diagonal can reach
    const yTop = d * TH / 2 - MAXH * HS, yBot = (d + 2) * TH / 2;
    if (wy < yTop || wy > yBot) continue;
    for (let x = x0; x <= x1; x++) {
      const y = d - x, X = (x - y) * TW / 2;
      if (wx < X - TW / 2 || wx > X + TW / 2) continue;
      const q = tileQuad(x, y);
      if (inTri(wx, wy, q[0], q[1], q[2]) || inTri(wx, wy, q[0], q[2], q[3])) return { x, y };
    }
  }
  return null;
}

// ---------- drawing ----------
let pats = null;
function patterns() {
  const mk = c => { const p = ctx.createPattern(c, 'repeat'); p.setTransform(new DOMMatrix().scale(.5)); return p; };
  pats = { t: terrainTex.map(a => a.map(mk)), p: pathTex.map(c => c && mk(c)) };
}
function quadPath(c, q) { c.moveTo(...q[0]); c.lineTo(...q[1]); c.lineTo(...q[2]); c.lineTo(...q[3]); c.closePath(); }
function diamondPath(c, x, y) { quadPath(c, tileQuad(x, y)); }
// light comes from the upper left of the screen
const LIGHT = (() => { const v = [-.35, .55, 1]; const m = Math.hypot(...v); return v.map(a => a / m); })();
const HZ = HS / (TH / 2) * .5; // height step in tile units, for shading
function shadeTri(a, b, c, ha, hb, hc) {
  // a,b,c: grid points [gx, gy]; h*: heights
  const u = [b[0] - a[0], b[1] - a[1], (hb - ha) * HZ], v = [c[0] - a[0], c[1] - a[1], (hc - ha) * HZ];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[2] < 0) n = n.map(k => -k); const m = Math.hypot(...n);
  return (n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) / m - LIGHT[2];
}
let shadeCap = .42;
function fillShade(pts, s) {
  if (Math.abs(s) < .01) return;
  ctx.beginPath(); ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.lineTo(...pts[2]); ctx.closePath();
  ctx.fillStyle = s > 0 ? `rgba(255,250,220,${Math.min(shadeCap, s * .95)})` : `rgba(10,20,0,${Math.min(.62, -s * 1.2)})`; ctx.fill();
}
function face(pts, fill) { ctx.beginPath(); ctx.moveTo(...pts[0]); for (let i = 1; i < 4; i++) ctx.lineTo(...pts[i]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }

// ---------- soft edges: a higher-priority ground type spills over into its neighbour with a wavy, fading fringe
const PRI = TERRAIN.map(t => ({ water: 0, rock: 1, dirt: 2, sand: 3, savanna: 4, forest: 5, grass: 6, snow: 7 })[t.id] ?? 3);
const BANDS = [[.42, .28], [.3, .5], [.19, .85]];
const EDGES = [[0, -1, 1, 0], [1, 0, 0, 1], [0, 1, 1, 0], [-1, 0, 0, 1]]; // dx, dy, then the direction along the edge
function bilerp(q, u, v) { const [A, B, C, D] = q, a = (1 - u) * (1 - v), b = u * (1 - v), c = u * v, d = (1 - u) * v; return [A[0] * a + B[0] * b + C[0] * c + D[0] * d, A[1] * a + B[1] * b + C[1] * c + D[1] * d]; }
const wob = (a, line) => Math.sin(a * 6.1 + line * 2.3) * .3 + Math.sin(a * 13.7 + line * 5.1) * .17 + Math.sin(a * 31.3 + line * 1.7) * .08;
// geometry is cached per tile until the world changes; each entry: [terrain, [Path2D per band], foam Path2D or null]
let blendGen = -1, blendW = null, blendCache = new Map();
function blendEdges(x, y, q, t0) {
  const w = world;
  if (blendGen !== w.gen || blendW !== w) { blendGen = w.gen; blendW = w; blendCache = new Map(); }
  const key = y * w.W + x; let list = blendCache.get(key);
  if (!list) { list = blendGeom(x, y, q, t0); blendCache.set(key, list); }
  for (const [tn, paths, foam] of list) {
    ctx.fillStyle = pats.t[tn][0];
    for (let b = 0; b < BANDS.length; b++) { ctx.globalAlpha = BANDS[b][1]; ctx.fill(paths[b]); }
    ctx.globalAlpha = 1;
    if (foam) { ctx.strokeStyle = 'rgba(235,248,255,.45)'; ctx.lineWidth = 1.1; ctx.stroke(foam); }
  }
}
function blendGeom(x, y, q, t0) {
  const w = world, my = PRI[t0], T = (tx, ty) => WD.inB(w, tx, ty) && !w.p[ty * w.W + tx] ? w.t[ty * w.W + tx] : -1;
  const by = new Map(), get = tn => { if (!by.has(tn)) by.set(tn, [tn, BANDS.map(() => new Path2D()), null]); return by.get(tn); };
  for (let e = 0; e < 4; e++) {
    const [dx, dy, ax, ay] = EDGES[e], tn = T(x + dx, y + dy);
    if (tn < 0 || tn === t0 || PRI[tn] < my) continue;
    const cont0 = T(x - ax, y - ay) === t0 && T(x - ax + dx, y - ay + dy) === tn, cont1 = T(x + ax, y + ay) === t0 && T(x + ax + dx, y + ay + dy) === tn;
    const line = (e === 0 ? y : e === 2 ? y + 1 : e === 1 ? x + 1 : x) + (ax ? 0 : 500), base = ax ? x : y;
    const s0 = cont0 ? -.04 : 0, s1 = cont1 ? 1.04 : 1, N = 10, inner = depth => { const out = []; for (let i = 0; i <= N; i++) { const s = s0 + (s1 - s0) * i / N, a = base + s;
      let d = Math.min(.62, depth * (1 + wob(a, line)));
      if (!cont0) d *= Math.sin(Math.min(1, s / .45) * Math.PI / 2); if (!cont1) d *= Math.sin(Math.min(1, (1 - s) / .45) * Math.PI / 2);
      out.push(e === 0 ? bilerp(q, s, d) : e === 1 ? bilerp(q, 1 - d, s) : e === 2 ? bilerp(q, s, 1 - d) : bilerp(q, d, s)); } return out; };
    const o = .04, at = s => e === 0 ? bilerp(q, s, -o) : e === 1 ? bilerp(q, 1 + o, s) : e === 2 ? bilerp(q, s, 1 + o) : bilerp(q, -o, s), edge0 = [at(s0), at(s1)];
    const ent = get(tn);
    BANDS.forEach(([depth], b) => {
      const pts = inner(depth), P2 = ent[1][b];
      P2.moveTo(...edge0[0]); for (const p of pts) P2.lineTo(...p); P2.lineTo(...edge0[1]); P2.closePath();
      if (b === 1 && TERRAIN[t0].water) { const f = ent[2] || (ent[2] = new Path2D()); f.moveTo(...pts[0]); for (const p of pts) f.lineTo(...p); }
    });
  }
  for (const [cu, cv, e1, e2] of [[0, 0, 0, 3], [1, 0, 0, 1], [1, 1, 1, 2], [0, 1, 2, 3]]) {
    const n1 = T(x + EDGES[e1][0], y + EDGES[e1][1]), n2 = T(x + EDGES[e2][0], y + EDGES[e2][1]);
    if (n1 < 0 || n1 !== n2 || n1 === t0 || PRI[n1] < my) continue;
    const ent = get(n1), su = cu ? -1 : 1, sv = cv ? -1 : 1;
    BANDS.forEach(([depth], b) => {
      const R = depth * 1.15, P2 = ent[1][b]; P2.moveTo(...bilerp(q, cu - su * .04, cv - sv * .04));
      for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; P2.lineTo(...bilerp(q, cu + su * Math.cos(a) * R, cv + sv * Math.sin(a) * R)); }
      P2.closePath();
    });
  }
  return [...by.values()];
}
// ---------- small 3D ground details: grass tufts, flowers, pebbles ----------
const DET = {};
function detSprite(kind, v) {
  const key = kind + v; if (DET[key]) return DET[key];
  const S2 = 2, c = document.createElement('canvas'); c.width = 24 * S2; c.height = 24 * S2; const g = c.getContext('2d'); g.scale(S2, S2); g.translate(12, 20); g.lineCap = 'round';
  const blades = (n, h, cols, spread) => { for (let k = 0; k < n; k++) { const a = (k / (n - 1) - .5) * spread + (Math.sin(v * 7 + k) * .15), hh = h * (.7 + .3 * Math.abs(Math.cos(k * 2.3 + v))); g.strokeStyle = cols[k % cols.length]; g.lineWidth = .65; g.globalAlpha = .8; g.beginPath(); g.moveTo(k * .8 - n * .4, 0); g.quadraticCurveTo(Math.sin(a) * hh * .4 + k * .8 - n * .4, -hh * .6, Math.sin(a) * hh + k * .8 - n * .4, -hh); g.stroke(); } };
  const shadow = (rx) => { g.fillStyle = 'rgba(20,30,10,.18)'; g.beginPath(); g.ellipse(0, .5, rx, rx * .4, 0, 0, 7); g.fill(); };
  if (kind === 'g') { shadow(2.2); blades(7, 2.4 + v * .35, ['#5c973a', '#79b04a', '#4c8530', '#6aa13f'], 1.1); }
  else if (kind === 'f') { shadow(1.6); blades(4, 2.4, ['#5c973a', '#6aa13f'], 1); const col = ['#f6f0e0', '#f2c94c', '#e86aa0', '#b07ae0'][v % 4]; g.globalAlpha = .9; for (const [dx, dy] of [[-1.2, -2.6], [1.1, -3]]) { g.fillStyle = col; g.beginPath(); g.arc(dx, dy, .7, 0, 7); g.fill(); } }
  else if (kind === 's') { shadow(2.6); blades(9, 4 + v * .5, ['#b09a4e', '#cdb767', '#bfa857', '#9c8642'], 1); }
  else if (kind === 'p') { for (const [dx, dy, r] of [[0, 0, 1.6], [2.4, .6, 1.1], [-2, .8, .9]].slice(0, 1 + (v % 3))) { g.fillStyle = 'rgba(30,20,10,.25)'; g.beginPath(); g.ellipse(dx + .4, dy + .5, r * 1.1, r * .55, 0, 0, 7); g.fill(); g.fillStyle = ['#8d8070', '#a39686', '#7a6e60'][v % 3]; g.beginPath(); g.ellipse(dx, dy - r * .3, r, r * .7, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(dx - r * .3, dy - r * .6, r * .4, r * .25, 0, 0, 7); g.fill(); } }
  else if (kind === 'm') { shadow(2); g.fillStyle = '#efe4cf'; g.fillRect(-.5, -2.5, 1, 2.5); g.fillStyle = v % 2 ? '#c9452f' : '#b0743a'; g.beginPath(); g.ellipse(0, -2.6, 2, 1.3, 0, Math.PI, 0); g.fill(); if (v % 2) { g.fillStyle = '#fff'; g.beginPath(); g.arc(-.6, -3.1, .35, 0, 7); g.arc(.7, -3, .3, 0, 7); g.fill(); } }
  else if (kind === 'n') { shadow(2.6); blades(7, 3.6, ['#2f6a2a', '#43803a', '#386f30'], 1.8); }
  return (DET[key] = c);
}
const DETAIL = { grass: [['g', 3], ['f', .12]], savanna: [['s', 2], ['g', .5]], dirt: [['p', 1.2]], sand: [['p', .35]], forest: [['n', 1.4], ['m', .25]], rock: [['p', 1]] };
function groundDetail(x, y, tt, c) {
  const list = DETAIL[TERRAIN[tt].id]; if (!list) return;
  let h = (x * 73856093 ^ y * 19349663) >>> 0; const r = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296);
  for (const [kind, n] of list) {
    const cnt = Math.floor(n) + (r() < n % 1 ? 1 : 0);
    for (let k = 0; k < cnt; k++) {
      const u = .15 + r() * .7, v = .15 + r() * .7, z = c[0] * (1 - u) * (1 - v) + c[1] * u * (1 - v) + c[2] * u * v + c[3] * (1 - u) * v;
      const [X, Y] = iso(x + u, y + v, z), sp = detSprite(kind, (r() * 4) | 0);
      ctx.drawImage(sp, X - 12, Y - 20, 24, 24);
    }
  }
}
const ROCK = TERRAIN.findIndex(t => t.id === 'rock'), SNOW = TERRAIN.findIndex(t => t.id === 'snow'), SNOWLINE = 33;
// ---------- cliffs ----------
// A tile whose corners fall into a high group and a low group (a gap of 3+ steps) is drawn as a real cliff:
// flat ground at the top, a sheer rock face, flat ground at the bottom, split halfway across the tile.
function drawCliffTile(x, y, h, pat) {
  const srt = [...h].sort((a, b) => a - b); let gap = 0, cut = 0;
  for (let k = 0; k < 3; k++) if (srt[k + 1] - srt[k] > gap) { gap = srt[k + 1] - srt[k]; cut = srt[k + 1]; }
  if (gap < 4) return false;
  const hiC = h.map(v => v >= cut), P4 = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
  let flips = 0; for (let k = 0; k < 4; k++) if (hiC[k] !== hiC[(k + 1) % 4]) flips++;
  if (flips !== 2) return false; // a saddle: leave it as a slope
  // only a real cut: flat-ish ground on both sides of the drop (steep mountain sides stay as rocky slopes)
  { const hiV = h.filter((v, k) => hiC[k]), loV = h.filter((v, k) => !hiC[k]); if (Math.max(...hiV) - Math.min(...hiV) > 1 || Math.max(...loV) - Math.min(...loV) > 1) return false; }
  const top = [], bot = [], mids = [];
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4, [ax, ay] = P4[k], [bx, by] = P4[n];
    (hiC[k] ? top : bot).push(iso(ax, ay, h[k]));
    if (hiC[k] !== hiC[n]) {
      const mx = (ax + bx) / 2, my = (ay + by) / 2, hH = hiC[k] ? h[k] : h[n], hL = hiC[k] ? h[n] : h[k];
      top.push(iso(mx, my, hH)); bot.push(iso(mx, my, hL)); mids.push([mx, my, hH, hL]);
    }
  }
  const poly = pts => { ctx.beginPath(); ctx.moveTo(...pts[0]); for (const q of pts.slice(1)) ctx.lineTo(...q); ctx.closePath(); };
  const fillGround = (pts, light) => { poly(pts); ctx.fillStyle = pat; ctx.fill(); if (light) { ctx.fillStyle = light; ctx.fill(); } };
  // which way the face looks: from the high side towards the low side
  let hx = 0, hy = 0, lx = 0, ly = 0, nh = 0, nl = 0; for (let k = 0; k < 4; k++) if (hiC[k]) { hx += P4[k][0]; hy += P4[k][1]; nh++; } else { lx += P4[k][0]; ly += P4[k][1]; nl++; }
  const dx = lx / nl - hx / nh, dy = ly / nl - hy / nh, facing = dx + dy > 0;
  fillGround(bot);
  if (!facing) fillGround(top);
  else {
    fillGround(top);
    const [m1, m2] = mids, face = [iso(m1[0], m1[1], m1[2]), iso(m2[0], m2[1], m2[2]), iso(m2[0], m2[1], m2[3]), iso(m1[0], m1[1], m1[3])];
    const lit = Math.abs(dy) > Math.abs(dx) ? .12 : -.16; // faces looking down-left catch the light
    poly(face); ctx.fillStyle = '#8f877a'; ctx.fill(); ctx.save(); ctx.clip(); ctx.globalAlpha = .3; ctx.fillStyle = pats.t[ROCK][0]; ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = lit > 0 ? `rgba(255,245,220,${lit})` : `rgba(20,15,5,${-lit * 1.6})`; ctx.fill();
    // rock layers and cracks
    const top1 = Math.max(m1[2], m2[2]), low1 = Math.min(m1[3], m2[3]);
    ctx.strokeStyle = 'rgba(55,45,35,.45)'; ctx.lineWidth = .9;
    for (let z = low1 + 1; z < top1; z++) { const A = iso(m1[0], m1[1], z), B = iso(m2[0], m2[1], z + ((z * 7 + x) % 3 - 1) * .15); ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(40,32,25,.35)';
    for (let k = 1; k < 4; k++) { const u = k / 4 + (((x * 13 + y * 7 + k) % 5) - 2) * .03, X = m1[0] + (m2[0] - m1[0]) * u, Y = m1[1] + (m2[1] - m1[1]) * u, zt = top1 - ((x + k) % 3), zb = zt - 2 - ((y + k) % 3);
      ctx.beginPath(); ctx.moveTo(...iso(X, Y, zt)); ctx.lineTo(...iso(X + .02, Y + .02, zb)); ctx.stroke(); }
    // a lip of shadow under the top edge
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.moveTo(...face[0]); ctx.lineTo(...face[1]); ctx.lineTo(...iso(m2[0], m2[1], m2[2] - .6)); ctx.lineTo(...iso(m1[0], m1[1], m1[2] - .6)); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(40,30,20,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...face[0]); ctx.lineTo(...face[1]); ctx.stroke();
  }
  return true;
}
// big, slow patches of darker lush grass and drier, yellower grass across the whole map, so lawns aren't one flat colour
const NATURAL = new Set(['grass', 'forest', 'savanna'].map(id => TERRAIN.findIndex(t => t.id === id)));
let tintKey = null, tintPat = null;
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) { const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy), u = fx - ix, v = fy - iy, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  const n = (i, j) => hash2(ix + i + s * 31, iy + j + s * 17); return (n(0, 0) * (1 - a) + n(1, 0) * a) * (1 - b) + (n(0, 1) * (1 - a) + n(1, 1) * a) * b; }
// one pixel per tile, stretched smoothly over the ground as a pattern, so the patches fade into each other with no tile edges
function meadowTint(x, y, q, lift) {
  const w = world, key = w.W + 'x' + w.H + ':' + (w.own?.x0 | 0) + ',' + (w.own?.y0 | 0);
  if (tintKey !== key) { tintKey = key; const c = document.createElement('canvas'); c.width = w.W; c.height = w.H; const g = c.getContext('2d'), im = g.createImageData(w.W, w.H);
    for (let j = 0; j < w.H; j++) for (let i = 0; i < w.W; i++) { const ax = i - (w.own?.x0 | 0), ay = j - (w.own?.y0 | 0), n = (vnoise(ax, ay, 12) - .5) * 1.5 + (vnoise(ax, ay, 5) - .5) * .6, o = (j * w.W + i) * 4;
      const [r, gg, b, al] = n < 0 ? [45, 74, 28, Math.min(.32, -n * .6)] : [184, 169, 94, Math.min(.3, n * .55)]; im.data[o] = r; im.data[o + 1] = gg; im.data[o + 2] = b; im.data[o + 3] = al * 255; }
    g.putImageData(im, 0, 0); tintPat = ctx.createPattern(c, 'no-repeat'); }
  // gathered per height and filled once per row of tiles (see flushTint), which is much cheaper than one fill per tile
  let pth = TINT.get(lift); if (!pth) TINT.set(lift, pth = new Path2D()); quadPath(pth, q);
}
const TINT = new Map();
function flushTint() {
  if (!TINT.size) return; ctx.fillStyle = tintPat;
  for (const [lift, pth] of TINT) { tintPat.setTransform(new DOMMatrix([TW / 2, TH / 2, -TW / 2, TH / 2, 0, -(WD.BASE + lift) * HS])); ctx.fill(pth); }
  TINT.clear();
}
function drawTile(x, y, now) {
  const w = world, i = y * w.W + x, t = TERRAIN[w.t[i]], [ha, hb, hc, hd] = WD.corners(w, x, y);
  const q = tileQuad(x, y);
  // outer walls along the front edges of the map
  const wb = Math.min(WD.BASE - 5, ha - 1, hb - 1, hc - 1, hd - 1);

  const p = w.p[i];
  const pat = p ? pats.p[p] : t.water ? pats.t[w.t[i]][(now / 500 | 0) & 3] : pats.t[w.t[i]][0];
  if (!p && !t.water && drawCliffTile(x, y, [ha, hb, hc, hd], pat)) return;
  { const cx = (q[0][0] + q[2][0]) / 2, cy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, e = .6 / cam.z;
    const g = q.map(([px, py]) => { const dx = px - cx, dy = py - cy, m = Math.hypot(dx, dy) || 1; return [px + dx / m * e, py + dy / m * e]; });
    // raised ground slides its texture up with it, so slopes don't look like see-through panes over the grass below
    const lift = Math.min(ha, hb, hc, hd) - WD.BASE, shift = lift && pat.setTransform;
    if (shift) pat.setTransform(new DOMMatrix([1, 0, 0, 1, 0, -lift * HS * 1.37]));
    ctx.beginPath(); quadPath(ctx, g); ctx.fillStyle = pat; ctx.fill();
    if (shift) pat.setTransform(new DOMMatrix()); }
  if (!p) blendEdges(x, y, q, w.t[i]);
  if (!p && NATURAL.has(w.t[i]) && Math.max(ha, hb, hc, hd) - Math.min(ha, hb, hc, hd) < 3 && Math.max(ha, hb, hc, hd) < SNOWLINE) meadowTint(x, y, q, Math.min(ha, hb, hc, hd) - WD.BASE);
  // steep ground shows bare rock with layered strata; high summits get snow
  const lo = Math.min(ha, hb, hc, hd), hi = Math.max(ha, hb, hc, hd), steep = hi - lo;
  if (!p && !t.water && steep >= 3) {
    ctx.save(); ctx.beginPath(); quadPath(ctx, q); ctx.clip();
    ctx.globalAlpha = Math.min(1, (steep - 1.5) / 2); ctx.fillStyle = '#8b857a'; ctx.fill(); ctx.globalAlpha *= .45; ctx.fillStyle = pats.t[ROCK][0]; ctx.fill(); ctx.globalAlpha = Math.min(.95, (steep - 2) / 3.5);
    ctx.globalAlpha = Math.min(.5, (steep - 2) / 8); ctx.strokeStyle = 'rgba(60,50,40,.7)'; ctx.lineWidth = 1;
    const [X0, Y0] = iso(x + .5, y + .5, lo); for (let k = 0; k < steep; k++) { ctx.beginPath(); ctx.moveTo(X0 - TW, Y0 - k * HS - 2 + (k % 2) * 2); ctx.lineTo(X0 + TW, Y0 - k * HS + 2); ctx.stroke(); }
    ctx.restore();
  }
  if (!p && !t.water && hi >= SNOWLINE) { ctx.save(); ctx.globalAlpha = Math.min(.92, .3 + (hi - SNOWLINE) * .15 + (lo >= SNOWLINE ? .3 : 0)); ctx.beginPath(); quadPath(ctx, q); ctx.fillStyle = pats.t[SNOW][0]; ctx.fill(); ctx.restore(); }
  shadeCap = steep >= 3 ? .16 : .42;
  if (!(ha === hb && hb === hc && hc === hd)) {
    if (ha === hc || (hb !== hd && Math.abs(ha - hc) <= Math.abs(hb - hd))) {
      fillShade([q[0], q[1], q[2]], shadeTri([x, y], [x + 1, y], [x + 1, y + 1], ha, hb, hc));
      fillShade([q[0], q[2], q[3]], shadeTri([x, y], [x + 1, y + 1], [x, y + 1], ha, hc, hd));
    } else {
      fillShade([q[0], q[1], q[3]], shadeTri([x, y], [x + 1, y], [x, y + 1], ha, hb, hd));
      fillShade([q[1], q[2], q[3]], shadeTri([x + 1, y], [x + 1, y + 1], [x, y + 1], hb, hc, hd));
    }
  }
  const mine = WD.owned(w, x, y);
  if (!p && !w.o[i] && cam.z >= .55 && steep < 3 && hi < SNOWLINE && (mine || ((x * 7 + y * 13) % 3 === 0))) groundDetail(x, y, w.t[i], [ha, hb, hc, hd]);
  // land you don't own is a little paler; the far edge of the world melts into haze

  if (p) {
    const same = (nx, ny) => WD.inB(w, nx, ny) && w.p[ny * w.W + nx];
    ctx.strokeStyle = PATHS[p].curb; ctx.lineWidth = 2.2; ctx.beginPath();
    const [A, B, C, D] = q;
    if (!same(x, y - 1)) { ctx.moveTo(...A); ctx.lineTo(...B); }
    if (!same(x + 1, y)) { ctx.moveTo(...B); ctx.lineTo(...C); }
    if (!same(x, y + 1)) { ctx.moveTo(...C); ctx.lineTo(...D); }
    if (!same(x - 1, y)) { ctx.moveTo(...D); ctx.lineTo(...A); }
    ctx.stroke();
  }
}
function objHeight(o) {
  const it = ITEM[o.type];
  if (it.w * it.d > 1 || !WD.inB(world, o.x, o.y)) return WD.inB(world, o.x, o.y) ? WD.tileMin(world, o.x, o.y) : 0;
  return WD.tileMid(world, o.x, o.y);
}
const FLAT_OBJ = new Set(['koi']);
const edgeFade = (x, y) => { const w = world, ed = Math.min(x, y, w.W - 1 - x, w.H - 1 - y); return ed >= 10 ? 1 : Math.max(0, 1 - Math.pow(1 - ed / 10, 1.4) * 1.05); };
function drawObj(o, alpha = 1) {
  const it = WD.dims(o.type, o.rot), s = objectSprite(o.type, o.rot || 0);
  const [X, Y] = iso(o.x + it.w / 2, o.y + it.d / 2, objHeight(o));
  ctx.globalAlpha = alpha; ctx.drawImage(s.c, X - s.ax, Y - s.ay, s.w, s.h); ctx.globalAlpha = 1;
  if (o.type === 'fountain' && alpha === 1) fountainWater(X, Y, performance.now() / 1000);
  if (o.type === 'koi' && alpha === 1) koiFish(o, objHeight(o), performance.now() / 1000);
}
// koi gliding in loops around the sunken pond, just under the surface
function koiFish(o, h, t) {
  const it = WD.dims(o.type, o.rot), cx = o.x + it.w / 2, cy = o.y + it.d / 2, long = it.w > it.d, L = Math.max(it.w, it.d) / 2 - .75, S2 = Math.min(it.w, it.d) / 2 - .5;
  const at = (a, r) => { const u = Math.cos(a) * L * r, v = Math.sin(a) * S2 * r; return long ? [cx + u, cy + v] : [cx + v, cy + u]; };
  const COL = [['#f28c28', '#fff4e0'], ['#ffffff', '#e8433a'], ['#f2b13a', '#f28c28'], ['#e8433a', '#ffffff'], ['#fff4e0', '#1d1d1d'], ['#f28c28', '#1d1d1d']];
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? 1 : -1, sp = (.028 + (i % 3) * .01) * dir, a = t * sp * 2 * Math.PI + i * 1.7, r = .35 + ((i * 37) % 10) / 16 + Math.sin(t * .4 + i) * .06;
    const [gx, gy] = at(a, r), [nx, ny] = at(a + .05 * dir, r), [X, Y] = iso(gx, gy, h), [X2, Y2] = iso(nx, ny, h), ang = Math.atan2(Y2 - Y, X2 - X), y = Y + 4 * HS / 8;
    const wig = Math.sin(t * 2.6 + i) * .25, [c1, c2] = COL[i];
    ctx.save(); ctx.translate(X, y); ctx.rotate(ang); ctx.globalAlpha = .9;
    ctx.fillStyle = 'rgba(0,20,25,.25)'; ctx.beginPath(); ctx.ellipse(1, 2, 6, 2.2, 0, 0, 7); ctx.fill();
    ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(0, 0, 6, 2.2, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-9, -2.6 + wig * 2); ctx.lineTo(-9, 2.6 + wig * 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(1.5, -.4, 2.2, 1.2, .3, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(-2.5, .3, 1.6, 1, -.2, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
// moving water: ripples in the basin, a bubbling jet, and drops arcing from the top bowl into the pool
function fountainWater(X, Y, t) {
  const by = Y - 7, ty = Y - 31;
  ctx.save(); ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) { const k = (t * .45 + i / 3) % 1; ctx.strokeStyle = `rgba(255,255,255,${.45 * (1 - k)})`; ctx.beginPath(); ctx.ellipse(X, by, 10 + k * 22, (10 + k * 22) / 2, 0, 0, 7); ctx.stroke(); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 7 + t * .3, r = 18 + Math.sin(t * 2 + i) * 4; ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(X + Math.cos(a) * r, by + Math.sin(a) * r / 2, 2, .7, 0, 0, 7); ctx.fill(); }
  // drops falling from the top bowl's rim
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, k = (t * .9 + (i * .37) % 1) % 1, r = 13 + k * 15, x = X + Math.cos(a) * r, y = ty + Math.sin(a) * r / 2 - 3 * k + 24 * k * k;
    ctx.fillStyle = `rgba(215,240,255,${.85 - k * .4})`; ctx.beginPath(); ctx.ellipse(x, y, 1.1, 2, 0, 0, 7); ctx.fill();
  }
  // the jet in the middle
  const hgt = 15 + Math.sin(t * 6) * 2 + Math.sin(t * 13) * 1;
  const gr = ctx.createLinearGradient(0, ty - hgt, 0, ty); gr.addColorStop(0, 'rgba(240,250,255,.3)'); gr.addColorStop(1, 'rgba(220,242,255,.9)');
  ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(X, ty - hgt / 2, 2.4, hgt / 2, 0, 0, 7); ctx.fill();
  for (let i = 0; i < 6; i++) { const k = (t * 1.6 + i / 6) % 1, a = i * 2.1; ctx.fillStyle = `rgba(235,248,255,${.8 - k * .6})`; ctx.beginPath(); ctx.arc(X + Math.cos(a) * k * 7, ty - hgt + k * 14 * k - k * 4, 1, 0, 7); ctx.fill(); }
  ctx.restore();
}

// ---------- fences ----------
const vH = (x, y) => world.v[WD.vi(world, x, y)];
function drawFence(o, x, y, f, alpha = 1) {
  const F = FENCES[f]; if (!F) return;
  const p0 = [x, y], p1 = o === 'x' ? [x, y + 1] : [x + 1, y];
  const a = iso(p0[0], p0[1], vH(...p0)), b = iso(p1[0], p1[1], vH(...p1)), H = F.h;
  const at = (t, z) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - z];
  const line = (t0, z0, t1, z1, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(...at(t0, z0)); ctx.lineTo(...at(t1, z1)); ctx.stroke(); };
  ctx.globalAlpha = alpha; ctx.lineCap = 'round';
  const lit = o === 'x' ? .0 : -.12;
  if (f === 1) { for (const t of [0, .5, 1]) line(t, 0, t, H, '#5c3d22', 2.6); for (const z of [H * .45, H * .9]) line(0, z, 1, z, lit ? '#8f6233' : '#a5733f', 2.2); }
  else if (f === 2) {
    ctx.fillStyle = 'rgba(200,210,215,.28)'; ctx.beginPath(); ctx.moveTo(...at(0, 0)); ctx.lineTo(...at(1, 0)); ctx.lineTo(...at(1, H)); ctx.lineTo(...at(0, H)); ctx.fill();
    ctx.strokeStyle = 'rgba(235,240,245,.45)'; ctx.lineWidth = .6; ctx.beginPath();
    // diamond mesh: wires running up to the right and up to the left, each clipped to the panel (bottom 0 to top H)
    for (let t = -1; t < 1; t += .125) {
      ctx.moveTo(...at(Math.max(0, t), t < 0 ? -t * H : 0)); ctx.lineTo(...at(Math.min(1, t + 1), t > 0 ? (1 - t) * H : H));
      ctx.moveTo(...at(Math.min(1, 1 - t), t < 0 ? -t * H : 0)); ctx.lineTo(...at(Math.max(0, -t), t > 0 ? (1 - t) * H : H)); } ctx.stroke();
    for (const t of [0, .5, 1]) line(t, 0, t, H, '#6f777d', 2); line(0, H, 1, H, '#8d959b', 1.6);
  } else if (f === 3) {
    ctx.fillStyle = lit ? '#a08866' : '#b8a07b'; ctx.beginPath(); ctx.moveTo(...at(0, 0)); ctx.lineTo(...at(1, 0)); ctx.lineTo(...at(1, H)); ctx.lineTo(...at(0, H)); ctx.fill();
    line(0, H / 3, 1, H / 3, 'rgba(70,50,30,.35)', .8); line(0, H * 2 / 3, 1, H * 2 / 3, 'rgba(70,50,30,.35)', .8);
    line(.33, 0, .33, H / 3, 'rgba(70,50,30,.3)', .8); line(.66, H / 3, .66, H * 2 / 3, 'rgba(70,50,30,.3)', .8); line(.2, H * 2 / 3, .2, H, 'rgba(70,50,30,.3)', .8);
    line(0, H + 1, 1, H + 1, '#d6c39f', 3);
  } else if (f === 4) {
    for (let t = 0; t <= 1.001; t += 1 / 8) line(t, 0, t, H, '#2d2f33', 1.2);
    line(0, H - 1, 1, H - 1, '#3b3e44', 2); line(0, 2, 1, 2, '#3b3e44', 1.6);
    for (const t of [0, 1]) line(t, 0, t, H + 3, '#24262a', 2.6);
  } else if (f === 5) {
    for (const t of [0, 1]) line(t, 0, t, H + 3, '#4a3020', 3.2);
    line(.08, H * .2, .92, H * .2, '#2f6e40', 2.4); line(.08, H * .85, .92, H * .85, '#2f6e40', 2.4); line(.08, H * .2, .92, H * .85, '#3f8a52', 1.8);
    line(.5, H * .2, .5, H * .85, '#2f6e40', 1.4);
  }
  ctx.globalAlpha = 1;
}
function groundZ(fx, fy) {
  const x = Math.min(world.W - 1, Math.max(0, Math.floor(fx))), y = Math.min(world.H - 1, Math.max(0, Math.floor(fy)));
  const u = fx - x, v = fy - y, [a, b, c, d] = WD.corners(world, x, y);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * u * v + d * (1 - u) * v;
}
function entityBuckets() {
  const m = new Map(), add = (x, y, e) => { const k = Math.floor(y) * world.W + Math.floor(x); if (!m.has(k)) m.set(k, []); m.get(k).push(e); };
  for (const d of world.dung) add(d.x + .5, d.y + .5, { k: 'dung', x: d.x + .5, y: d.y + .5 });
  for (const f of world.food) add(f.x + .5, f.y + .5, { k: 'food', x: f.x + .5, y: f.y + .5, diet: f.diet });
  for (const a of world.animals) add(a.x, a.y, { k: 'animal', x: a.x, y: a.y, a });
  for (const s of world.staff) add(s.x, s.y, { k: 'staff', x: s.x, y: s.y, s });
  for (const l of world.litter || []) { const ox = ((l.x * 7 + l.y * 3) % 5) / 10 + .25, oy = ((l.x * 3 + l.y * 5) % 5) / 10 + .25; add(l.x + ox, l.y + oy, { k: 'litter', x: l.x + ox, y: l.y + oy }); }
  for (const g of world.guests || []) if (!(g.inside > 0)) add(g.x, g.y, { k: 'guest', x: g.x, y: g.y, g });
  for (const l of m.values()) l.sort((p, q) => (p.x + p.y) - (q.x + q.y));
  return m;
}
function drawEntity(e) {
  const [X, Y] = iso(e.x, e.y, groundZ(e.x, e.y));
  let sp, flip = false, wet = false;
  if (e.k === 'dung') sp = dungSprite();
  else if (e.k === 'food') sp = foodSprite(e.diet);
  else if (e.k === 'animal') { const a = e.a; sp = animalSprite(a.sp, a.path.length ? Math.floor(a.anim * 2) % 8 : 0, a.male, a.age < SIM.ADULT_DAYS); flip = a.face < 0; wet = world.t[Math.floor(a.y) * world.W + Math.floor(a.x)] === WD.WATER; }
  else if (e.k === 'litter') sp = litterSprite();
  else if (e.k === 'guest') { const g = e.g; sp = personSprite('guest' + g.look, g.sit?.ph === 'sit' ? 'sit' : g.path.length || g.sit ? Math.floor(g.anim) % 4 : 0); flip = g.face < 0; }
  else { const s = e.s; sp = personSprite(s.kind, s.path.length ? Math.floor(s.anim) % 4 : 0); flip = s.face < 0; }
  const hop = e.k === 'animal' && e.a.state === 'play' && e.a.path.length ? -Math.abs(Math.sin(e.a.anim * 1.3)) * 5 : e.k === 'guest' && e.g.cute > 0 ? -Math.abs(Math.sin(performance.now() / 110 + e.g.id)) * 5 : 0;
  ctx.save(); ctx.translate(X, Y + (wet ? 5 : 0) + hop);
  if (wet) { ctx.beginPath(); ctx.rect(-80, -120, 160, 118); ctx.clip(); }
  const lying = e.k === 'animal' && e.a.state === 'rest' && !e.a.path.length && !wet;
  if (lying) { const sp0 = SP[e.a.sp], drop = sp0.look.lh ? sp0.look.lh * .75 * (e.a.age < SIM.ADULT_DAYS ? .5 : .9) : 3; ctx.translate(0, drop); ctx.beginPath(); ctx.rect(-80, -140, 160, 140 - drop + 1); ctx.clip(); }
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(sp.c, -sp.ax, -sp.ay, sp.w, sp.h); ctx.restore();
  if (wet) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(X, Y + 3, 12, 4, 0, 0, 7); ctx.stroke(); }
  if (e.k === 'animal') {
    const a = e.a;
    if (S.sel?.animal === a.id) { ctx.strokeStyle = '#ffd75a'; ctx.lineWidth = 2 / cam.z; ctx.beginPath(); ctx.ellipse(X, Y, 16, 7, 0, 0, 7); ctx.stroke(); }
    if (a.bubble) drawBubble(X, Y, a.bubble, performance.now());
    else if (lying) { const t = performance.now() / 1000 + a.id; ctx.font = '800 9px Nunito, sans-serif'; ctx.textAlign = 'center'; for (let i = 0; i < 2; i++) { const ph = (t * .5 + i * .5) % 1; ctx.globalAlpha = 1 - ph; ctx.fillStyle = '#eef4ff'; ctx.fillText('z', X + 8 + ph * 6, Y - 22 - ph * 14); } ctx.globalAlpha = 1; }
    if (a.sick) { ctx.fillStyle = '#7ad34f'; ctx.beginPath(); ctx.arc(X, Y - 40, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(X - 1, Y - 43, 2, 6); ctx.fillRect(X - 3, Y - 41, 6, 2); }
  }
  if (e.k === 'guest' && S.sel?.guest === e.g.id) { ctx.strokeStyle = '#ffd75a'; ctx.lineWidth = 2 / cam.z; ctx.beginPath(); ctx.ellipse(X, Y, 8, 3.5, 0, 0, 7); ctx.stroke(); }
  if (e.k === 'staff' && S.sel?.staff === e.s.id) { ctx.strokeStyle = '#ffd75a'; ctx.lineWidth = 2 / cam.z; ctx.beginPath(); ctx.ellipse(X, Y, 9, 4, 0, 0, 7); ctx.stroke(); }
}

const HAZE = '#b9c5ab'; // the far countryside fades into this
// land you don't own is a shade paler, and the far edge of the world melts into haze (whole rings, so no tile seams)
let blurA = null, blurB = null;
function drawHaze() {
  const w = world, z = WD.BASE, rect = (x0, y0, x1, y1) => { ctx.moveTo(...iso(x0, y0, z)); ctx.lineTo(...iso(x1, y0, z)); ctx.lineTo(...iso(x1, y1, z)); ctx.lineTo(...iso(x0, y1, z)); ctx.closePath(); };
  const big = () => rect(-200, -200, w.W + 200, w.H + 200);
  if (w.own) {
    const o = w.own;
    // the countryside beyond your land is out of focus: shrink the frame twice and stretch it back over everything outside the border,
    // softly at the border and fully a few tiles out
    const mk = (c, cw2, ch2) => { if (!c || c.width !== cw2 || c.height !== ch2) { c = document.createElement('canvas'); c.width = cw2; c.height = ch2; } return c; };
    blurA = mk(blurA, Math.max(1, cv.width >> 2), Math.max(1, cv.height >> 2)); blurB = mk(blurB, Math.max(1, cv.width >> 3), Math.max(1, cv.height >> 3));
    const a = blurA.getContext('2d'), b = blurB.getContext('2d');
    a.imageSmoothingQuality = b.imageSmoothingQuality = 'high'; a.drawImage(cv, 0, 0, blurA.width, blurA.height); b.drawImage(blurA, 0, 0, blurB.width, blurB.height);
    for (const [d, src, al] of [[0, blurB, 1]]) { // one even blur over everything outside the border
      ctx.save(); ctx.beginPath(); big(); rect(o.x0 - d, o.y0 - d, o.x1 + d, o.y1 + d); ctx.clip('evenodd');
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = al; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(src, 0, 0, cv.width, cv.height); ctx.restore();
    }
  }
  ctx.save(); ctx.fillStyle = HAZE;
  // fog over the land you don't own...
  if (w.own) { const o = w.own; ctx.globalAlpha = .38; ctx.beginPath(); big(); rect(o.x0, o.y0, o.x1, o.y1); ctx.fill('evenodd'); } // an even veil of fog
  // ...and the edge of the world melts away completely
  const N = 48; ctx.globalAlpha = .055;
  for (let k = 0; k < N; k++) { const d = k * .3; ctx.beginPath(); big(); rect(d, d, w.W - d, w.H - d); ctx.fill('evenodd'); }
  ctx.restore();
}
// a thin green line round the land you own
function drawOwnBorder() {
  const w = world, o = w.own; if (!o) return; const h = (x, y) => w.v[WD.vi(w, x, y)];
  ctx.beginPath(); let first = true; const pt = (x, y) => { const [X, Y] = iso(x, y, h(x, y)); first ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y); first = false; };
  for (let x = o.x0; x <= o.x1; x++) pt(x, o.y0); for (let y = o.y0 + 1; y <= o.y1; y++) pt(o.x1, y);
  for (let x = o.x1 - 1; x >= o.x0; x--) pt(x, o.y1); for (let y = o.y1 - 1; y > o.y0; y--) pt(o.x0, y); ctx.closePath();
  ctx.strokeStyle = 'rgba(25,90,30,.85)'; ctx.lineWidth = 1.6 / cam.z; ctx.setLineDash([]); ctx.stroke();
  ctx.strokeStyle = 'rgba(200,255,170,.35)'; ctx.lineWidth = .6 / cam.z; ctx.stroke();
}
function draw(now) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const bg = ctx.createRadialGradient(cw / 2, ch / 2, 50, cw / 2, ch / 2, Math.max(cw, ch));
  bg.addColorStop(0, HAZE); bg.addColorStop(1, HAZE);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
  if (!world) return;
  if (!pats) patterns();
  const z = cam.z;
  ctx.setTransform(z * dpr, 0, 0, z * dpr, (cw / 2 - cam.x * z) * dpr, (ch / 2 - cam.y * z) * dpr);
  const L = cam.x - cw / 2 / z - TW, R = cam.x + cw / 2 / z + TW, T = cam.y - ch / 2 / z - TH, B = cam.y + ch / 2 / z + 200 + MAXH * HS;
  const w = world;
  const showGrid = S.grid || ['terrain', 'path', 'place', 'fence', 'animal'].includes(S.tool);
  const ghost = ghostInfo();
  const ents = entityBuckets(), W1 = w.W + 1;
  const DMAX = w.W + w.H - 2, onScreen = (x, y) => { const [X, Y] = iso(x, y, WD.tileMin(w, x, y)); return !(X < L || X > R || Y < T - 40 || Y > B); };
  // ground is laid one diagonal ahead of what stands on it, so the tiles just in front of a building's
  // base never paint over the bottom of its walls
  const tilesOf = d => { for (let x = Math.max(0, d - w.H + 1); x <= Math.min(w.W - 1, d); x++) if (onScreen(x, d - x)) drawTile(x, d - x, now); flushTint(); };
  tilesOf(0);
  for (let d = 0; d <= DMAX; d++) {
    if (d < DMAX) tilesOf(d + 1);
    const x0 = Math.max(0, d - w.H + 1), x1 = Math.min(w.W - 1, d);
    for (let x = x0; x <= x1; x++) {
      const y = d - x;
      if (!onScreen(x, y)) continue;
      let f = w.fx[y * W1 + x]; if (f) drawFence('x', x, y, f);
      f = w.fy[y * w.W + x]; if (f) drawFence('y', x, y, f);
      const id = w.o[y * w.W + x];
      if (id) { const o = w.objs.get(id), it = WD.dims(o.type, o.rot);
        if (it.w * it.d === 1) drawObj(o);
        // flat features sunk into the ground (the koi pond) go down whole once their front tile is reached
        else if (FLAT_OBJ.has(o.type)) { if (x === o.x + it.w - 1 && y === o.y + it.d - 1) drawObj(o); }
        // big buildings are drawn in vertical strips, one per screen column of tiles, each at the front tile of that column,
        // so people walking past in front of any part of the building are drawn on top of it
        else if (x === o.x + it.w - 1 || y === o.y + it.d - 1) {
          const k = x - y, kMin = o.x - (o.y + it.d - 1), kMax = o.x + it.w - 1 - o.y, X0 = k * TW / 2;
          const e = .35 / cam.z, left = k === kMin ? -1e4 : X0 - TW / 4 - e, right = k === kMax ? 1e4 : X0 + TW / 4 + e;
          ctx.save(); ctx.beginPath(); ctx.rect(left, -1e5, right - left, 2e5); ctx.clip(); drawObj(o); ctx.restore();
        } }
      if (ghost && ghost.fx === x && ghost.fy === y) drawObj(ghost.o, .7);
      const el = ents.get(y * w.W + x); if (el) for (const e of el) drawEntity(e);
      if (x === w.W - 1 && (f = w.fx[y * W1 + w.W])) drawFence('x', w.W, y, f);
      if (y === w.H - 1 && (f = w.fy[w.H * w.W + x])) drawFence('y', x, w.H, f);
    }
  }
  if (showGrid) {
    ctx.strokeStyle = 'rgba(255,255,255,.13)'; ctx.lineWidth = 1 / z; ctx.beginPath();
    for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) { const [X, Y] = iso(x, y, WD.tileMin(w, x, y)); if (X < L || X > R || Y < T || Y > B) continue; diamondPath(ctx, x, y); }
    ctx.stroke();
  }
  drawHaze();
  drawOwnBorder();
  drawOverlays(ghost);
  // floating money text
  ctx.textAlign = 'center'; ctx.font = `800 ${14 / Math.max(z, .6)}px Nunito, sans-serif`;
  for (const f of floats) { ctx.globalAlpha = Math.max(0, 1 - f.t / 1.6); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillText(f.text, f.x + 1, f.y - f.t * 30 + 1); ctx.fillStyle = f.col; ctx.fillText(f.text, f.x, f.y - f.t * 30); }
  ctx.globalAlpha = 1;
}

function brushTiles(c) {
  if (!c) return [];
  const b = S.brush, o = Math.floor((b - 1) / 2), out = [];
  for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) { const x = c.x - o + i, y = c.y - o + j; if (WD.inB(world, x, y) && WD.owned(world, x, y)) out.push({ x, y }); }
  return out;
}
function pathLine(a, b) {
  const out = []; const dx = Math.sign(b.x - a.x), dy = Math.sign(b.y - a.y);
  const xFirst = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
  let x = a.x, y = a.y; out.push({ x, y });
  if (xFirst) { while (x !== b.x) { x += dx; out.push({ x, y }); } while (y !== b.y) { y += dy; out.push({ x, y }); } }
  else { while (y !== b.y) { y += dy; out.push({ x, y }); } while (x !== b.x) { x += dx; out.push({ x, y }); } }
  return out;
}
function rectTiles(a, b) {
  const out = []; for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) out.push({ x, y }); return out;
}
function ghostInfo() {
  if (S.tool !== 'place' || !S.hover || S.drag?.pan) return null;
  const it = WD.dims(S.item, S.rot || 0); const x = S.hover.x - Math.floor((it.w - 1) / 2), y = S.hover.y - Math.floor((it.d - 1) / 2);
  const ok = WD.canPlace(world, ITEM[S.item], x, y, S.rot || 0);
  return { o: { type: S.item, x, y, rot: S.rot || 0 }, fx: x + it.w - 1, fy: y + it.d - 1, ok, it };
}
// the area a keeper hut speeds up
function hutArea(x, y) { const t = [], R = SIM.HUT_R; for (let j = -R; j < R + 2; j++) for (let i = -R; i < R + 2; i++) if (WD.inB(world, x + i, y + j)) t.push({ x: x + i, y: y + j }); return t; }
function highlight(tiles, fill, stroke) {
  ctx.beginPath(); for (const t of tiles) diamondPath(ctx, t.x, t.y);
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1.5 / cam.z; ctx.stroke();
}
function drawOverlays(ghost) {
  const hv = S.hover;
  if (S.sel && S.tool === 'inspect' && S.sel.o?.type === 'keeper') highlight(hutArea(S.sel.o.x, S.sel.o.y), 'rgba(90,170,255,.22)', 'rgba(150,210,255,0)');
  if (S.sel && S.tool === 'inspect') highlight(S.sel.tiles, 'rgba(255,220,90,.18)', '#ffd75a');
  if (!hv) return;
  if (S.tool === 'terrain') highlight(S.tmode === 'peak' && !S.drag ? peakTiles(hv) : S.tmode === 'peak' ? [] : brushTiles(hv), 'rgba(255,255,255,.18)', '#fff6c8');
  else if (S.tool === 'path') {
    const tiles = S.drag?.start ? pathLine(S.drag.start, hv) : [hv];
    if (!S.path) highlight(tiles.filter(t => world.p[WD.idx(world, t.x, t.y)]), 'rgba(230,60,40,.35)', '#ff8a70');
    else { highlight(tiles.filter(t => WD.canPath(world, t.x, t.y)), 'rgba(255,240,180,.35)', '#fff0b0');
    highlight(tiles.filter(t => !WD.canPath(world, t.x, t.y)), 'rgba(230,60,40,.35)', '#ff8a70'); }
  } else if (S.tool === 'place' && ghost) {
    if (S.item === 'keeper') highlight(hutArea(ghost.o.x, ghost.o.y), 'rgba(90,170,255,.22)', 'rgba(150,210,255,.0)');
    const t = []; for (let j = 0; j < ghost.it.d; j++) for (let i = 0; i < ghost.it.w; i++) if (WD.inB(world, ghost.o.x + i, ghost.o.y + j)) t.push({ x: ghost.o.x + i, y: ghost.o.y + j });
    highlight(t, ghost.ok.ok ? 'rgba(120,255,140,.25)' : 'rgba(230,60,40,.4)', ghost.ok.ok ? '#b8ffbf' : '#ff8a70');
  } else if (S.tool === 'fence') {
    for (const e of fencePlan()) {
      if (e.f) { drawFence(e.o, e.x, e.y, e.f, .6); continue; }
      const [arr, i] = fIdx(e); if (!world[arr][i]) continue;
      const p1 = e.o === 'x' ? [e.x, e.y + 1] : [e.x + 1, e.y], A = iso(e.x, e.y, vH(e.x, e.y)), B = iso(p1[0], p1[1], vH(...p1));
      ctx.fillStyle = 'rgba(230,60,40,.45)'; ctx.beginPath(); ctx.moveTo(...A); ctx.lineTo(...B); ctx.lineTo(B[0], B[1] - 16); ctx.lineTo(A[0], A[1] - 16); ctx.fill();
    }
    if (S.drag?.box) highlight(rectTiles(S.drag.startT, hv), 'rgba(255,240,180,.12)', 'rgba(255,240,180,.5)');
  } else if (S.tool === 'animal') {
    const chk = animalSpot(hv); highlight([hv], chk.ok ? 'rgba(120,255,140,.25)' : 'rgba(230,60,40,.4)', chk.ok ? '#b8ffbf' : '#ff8a70');
    const sp = animalSprite(S.species, 0, true, false), [X, Y] = iso(hv.x + .5, hv.y + .5, groundZ(hv.x + .5, hv.y + .5));
    ctx.globalAlpha = .75; ctx.drawImage(sp.c, X - sp.ax, Y - sp.ay, sp.w, sp.h); ctx.globalAlpha = 1;
  } else if (S.tool === 'demolish') {
    highlight(S.drag?.start ? rectTiles(S.drag.start, hv) : [hv], 'rgba(230,60,40,.3)', '#ff8a70');
  } else if (S.tool === 'inspect') highlight([hv], 'rgba(255,255,255,.12)', 'rgba(255,255,255,.7)');
}

// ---------- minimap ----------
function drawMini() {
  if (!world) return;
  const mw = mini.width, mh = mini.height, w = world;
  const s = Math.min(2 * mw / (w.W + w.H), 4 * mh / (w.W + w.H)) * .96;
  mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, mw, mh);
  const ox = mw / 2, oy = (mh - (w.W + w.H) * s / 2) / 2;
  for (let y = 0; y < w.H; y++) for (let x = 0; x < w.W; x++) {
    const i = y * w.W + x; let c = TERRAIN[w.t[i]].top[0];
    if (w.p[i]) c = PATHS[w.p[i]].base; else if (w.o[i]) c = ITEM[w.objs.get(w.o[i]).type].cat === 'scenery' ? '#2e5f25' : '#e0a24a';
    mctx.fillStyle = c; mctx.fillRect(ox + (x - y) * s / 2 - s / 2, oy + (x + y) * s / 4, s + .5, s / 2 + .5);
  }
  mini._map = { s, ox, oy };
}
function drawMiniView() {
  if (!mini._map) return; const { s, ox, oy } = mini._map;
  const k = s / TW; // world px -> minimap px
  const x = ox + (cam.x - cw / 2 / cam.z) * k, y = oy + (cam.y - ch / 2 / cam.z) * k;
  mctx.strokeStyle = '#fff'; mctx.lineWidth = 1.5 * dpr; mctx.strokeRect(x, y, cw / cam.z * k, ch / cam.z * k);
}
let miniCache = null;
function renderMini() {
  if (miniDirty) { drawMini(); miniCache = mctx.getImageData(0, 0, mini.width, mini.height); miniDirty = false; }
  else if (miniCache) mctx.putImageData(miniCache, 0, 0);
  drawMiniView();
}

// ---------- actions ----------
function pushUndo() { undoStack.push(WD.snapshot(world)); if (undoStack.length > 40) undoStack.shift(); updateTop(); }
function undo() { const s = undoStack.pop(); if (!s) return toast('Nothing to undo'); WD.restore(world, s); S.sel = null; miniDirty = true; updateTop(); renderInfo(); toast('Undone'); }
function spend(cost, at, key = 'build') {
  if (world.money < cost) { toast(`Not enough money: you need ${money(cost)}`); return false; }
  world.money -= cost; GU.book(world, key, -cost); if (at && cost) floatText(at, '-' + money(cost), '#ffd0c4'); updateTop(); return true;
}
function floatText(t, text, col) { const [X, Y] = iso(t.x + .5, t.y + .5, WD.tileMid(world, t.x, t.y)); floats.push({ x: X, y: Y - 10, text, col, t: 0 }); }

const STEP_COST = 5;
// tools that change the zoo only work on land you own; looking around works everywhere
const FREE_TOOLS = ['inspect', 'staff', 'sell'];
function buildPick(sx, sy, click) {
  const t = pick(sx, sy); if (!t || FREE_TOOLS.includes(S.tool) || WD.owned(world, t.x, t.y)) return t;
  if (click) toast(`That land isn\u2019t yours yet. Expand your zoo from the menu (${money(WD.expandCost(world))}).`);
  return null;
}
function brushVerts(c) {
  const b = S.brush, o = Math.floor((b - 1) / 2), out = [];
  for (let j = 0; j <= b; j++) for (let i = 0; i <= b; i++) { const x = c.x - o + i, y = c.y - o + j; if (x >= 0 && y >= 0 && x <= world.W && y <= world.H && WD.ownedV(world, x, y)) out.push(WD.vi(world, x, y)); }
  return out;
}
function landCost(before) { let n = 0; for (let i = 0; i < before.length; i++) n += Math.abs(world.v[i] - before[i]); return n * STEP_COST; }
function hitsBuilding(before, locked) { for (const i of locked) if (world.v[i] !== before[i]) return true; return false; }
// Mountains: a random craggy shape around the click (lobes and ridges, a sharp summit); dragging up raises it, down digs a gorge.
// Returns [vertex, weight 0..1] pairs.
// Mountains: the player picks the style, roughness and direction; the shape stays the same until they ask for a new one
const MTN = { style: 'peak', rough: 1, turn: 0, seed: 12345 };
function peakShape(c, seed = MTN.seed) {
  let s = seed; const r = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
  const st = MTN.style, rough = [0, .5, 1][MTN.rough];
  const R = 1.5 + S.brush * .9, lobes = Array.from({ length: 3 }, (_, k) => [k + 2, r() * 7, (.05 + r() * .12) * rough]);
  const sharp = st === 'peak' ? 1.7 : st === 'ridge' ? 1.2 : .7, ridgeLen = st === 'ridge' ? 1.2 : 0, ridge = MTN.turn * Math.PI / 4;
  const out = [], ox = c.x + .5, oy = c.y + .5, span = R * (1 + ridgeLen) + 1;
  for (let y = Math.floor(oy - span); y <= Math.ceil(oy + span); y++) for (let x = Math.floor(ox - span); x <= Math.ceil(ox + span); x++) {
    if (x < 0 || y < 0 || x > world.W || y > world.H) continue;
    const dx = x - ox, dy = y - oy, a = Math.atan2(dy, dx);
    let rr = R; for (const [k, ph, amp] of lobes) rr *= 1 + amp * Math.sin(k * a + ph);
    rr *= 1 + ridgeLen * Math.abs(Math.cos(a - ridge));
    const d = Math.hypot(dx, dy) / rr; if (d >= 1) continue;
    const h = Math.abs((Math.sin(x * 12.9898 + y * 78.233 + seed % 1000) * 43758.5453) % 1); // crags
    const f = Math.pow(1 - d, sharp) * (1 + .3 * rough * (h - .5) * (1 - d));
    if (WD.ownedV(world, x, y)) out.push([WD.vi(world, x, y), Math.max(0, Math.min(1.1, f))]);
  }
  return out;
}
// tiles a mountain here would cover, for the preview outline
function peakTiles(c) {
  const set = new Set(), V = world.W + 1;
  for (const [i, f] of peakShape(c)) { if (f < .04) continue; const vx = i % V, vy = (i / V) | 0; for (const [x, y] of [[vx, vy], [vx - 1, vy], [vx, vy - 1], [vx - 1, vy - 1]]) if (WD.inB(world, x, y)) set.add(y * world.W + x); }
  return [...set].map(k => ({ x: k % world.W, y: (k / world.W) | 0 }));
}
// Hills: drag up or down from where you clicked. The land around eases into a slope.
function applyShape(d, delta) {
  world.v.set(d.base); d.delta = delta;
  if (delta && d.peak) {
    for (const [i, f] of d.peak) world.v[i] = Math.max(0, Math.min(MAXH, d.base[i] + Math.round(delta * f)));
    // keep the sides a steady steepness (no terraces or ledges): sharp peaks 4 steps per tile, ridges 3, rounded 2
    const M = MTN.style === 'peak' ? 4 : MTN.style === 'ridge' ? 3 : 2, V = world.W + 1, v = world.v, up = delta > 0;
    for (let pass = 0; pass < 12; pass++) { let moved = false;
      for (const [i] of d.peak) { const x = i % V, y = (i / V) | 0; let lim = up ? 1e9 : -1e9;
        for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) { if (nx < 0 || ny < 0 || nx > world.W || ny > world.H) continue; const n = v[ny * V + nx]; lim = up ? Math.min(lim, n + M) : Math.max(lim, n - M); }
        const nv = up ? Math.max(d.base[i], Math.min(v[i], lim)) : Math.min(d.base[i], Math.max(v[i], lim)); if (nv !== v[i]) { v[i] = nv; moved = true; } }
      if (!moved) break; }
  }
  else if (delta) {
    for (const i of d.verts) world.v[i] = Math.max(0, Math.min(MAXH, d.base[i] + delta));
    WD.settle(world, d.verts, Math.sign(delta));
  }
  d.blocked = hitsBuilding(d.base, d.locked); d.cost = landCost(d.base); miniDirty = true; updateHint();
}
function applyLevel(c) {
  const d = S.drag, before = world.v.slice(), verts = brushVerts(c);
  for (const i of verts) world.v[i] = d.level;
  if (!d.sharp) { WD.settle(world, verts, 1); WD.settle(world, verts, -1); } // cliffs: no easing, the edge stays sheer
  if (hitsBuilding(before, d.locked)) { world.v.set(before); if (!d.warned) toast('A building is in the way. Move it first.'); d.warned = true; return; }
  const cost = landCost(before); if (!cost) return;
  if (world.money < cost) { world.v.set(before); toast(`Not enough money: you need ${money(cost)}`); return; }
  world.money -= cost; d.spent += cost; miniDirty = true; updateTop();
}
function pickEdge(sx, sy, t) {
  if (!t) return null; const [wx, wy] = toWorld(sx, sy), yy = wy + WD.tileMid(world, t.x, t.y) * HS;
  const gx = (yy / (TH / 2) + wx / (TW / 2)) / 2 - t.x, gy = (yy / (TH / 2) - wx / (TW / 2)) / 2 - t.y;
  const d = [gx, 1 - gx, gy, 1 - gy], m = d.indexOf(Math.min(...d));
  return [{ o: 'x', x: t.x, y: t.y }, { o: 'x', x: t.x + 1, y: t.y }, { o: 'y', x: t.x, y: t.y }, { o: 'y', x: t.x, y: t.y + 1 }][m];
}
function fencePlan(d = S.drag) {
  const hv = S.hover, out = [], f = S.fence;
  if (!hv) return out;
  if (S.fmode === 'box') {
    if (!d?.box) { if (S.hoverEdge) out.push({ ...S.hoverEdge, f }); return out; }
    if (d.startT.x === hv.x && d.startT.y === hv.y) return d.edge0 ? [{ ...d.edge0, f }] : []; // a click places one section
    const a = d.startT, x0 = Math.min(a.x, hv.x), x1 = Math.max(a.x, hv.x), y0 = Math.min(a.y, hv.y), y1 = Math.max(a.y, hv.y);
    for (let y = y0; y <= y1; y++) { out.push({ o: 'x', x: x0, y, f }, { o: 'x', x: x1 + 1, y, f }); }
    for (let x = x0; x <= x1; x++) { out.push({ o: 'y', x, y: y0, f }, { o: 'y', x, y: y1 + 1, f }); }
    if (f && f !== 5 && x1 > x0) { const g = out.find(e => e.o === 'y' && e.y === y1 + 1 && e.x === ((x0 + x1) >> 1)); if (g) g.f = 5; }
    return out;
  }
  const e = d?.edge || S.hoverEdge; if (!e) return out;
  if (!d?.edge) return [{ ...e, f }];
  if (e.o === 'x') { for (let y = Math.min(e.y, hv.y); y <= Math.max(e.y, hv.y); y++) out.push({ o: 'x', x: e.x, y, f }); }
  else { for (let x = Math.min(e.x, hv.x); x <= Math.max(e.x, hv.x); x++) out.push({ o: 'y', x, y: e.y, f }); }
  return out;
}
const fIdx = e => e.o === 'x' ? ['fx', WD.fxi(world, e.x, e.y)] : ['fy', WD.fyi(world, e.x, e.y)];
function buildFences(plan) {
  let cost = 0; const todo = [];
  for (const e of plan) { const [arr, i] = fIdx(e); if (world[arr][i] === e.f) continue; todo.push([arr, i, e.f]); cost += e.f ? FENCES[e.f].cost : -FENCES[world[arr][i]].cost / 2; }
  if (!todo.length) return;
  if (S.fence === 0) { for (const [arr, i] of todo) world[arr][i] = 0; world.money -= cost; floatText({ x: Math.min(world.W - 1, plan[0].x), y: Math.min(world.H - 1, plan[0].y) }, '+' + money(-cost), '#c8ffb0'); world.gen++; updateTop(); sfx('demolish'); return; }
  const last = plan[plan.length - 1]; if (!spend(cost, { x: Math.min(world.W - 1, last.x), y: Math.min(world.H - 1, last.y) })) return;
  for (const [arr, i, f] of todo) world[arr][i] = f; world.gen++; sfx('build');
  setTimeout(() => { const r = SIM.regions(world); const enc = r.list.filter(q => q.enclosure).length; if (enc && !S.toldEnc) { S.toldEnc = true; toast('Enclosure finished! Now pick an animal from the Animals tab.'); } }, 50);
}
function animalSpot(t) {
  if (!t) return { ok: false }; const r = SIM.regionAt(world, t.x, t.y);
  if (!r || !r.enclosure) return { ok: false, why: 'Animals go inside a fenced enclosure' };
  if (world.t[WD.idx(world, t.x, t.y)] === WD.WATER && !SP[S.species].swim) return { ok: false, why: `${SP[S.species].name}s can’t swim` };
  return { ok: true, r };
}
function placeAnimal(t) {
  const chk = animalSpot(t); if (!chk.ok) return toast(chk.why || 'Can’t place here');
  const sp = SP[S.species]; if (!spend(sp.cost, t, 'animals')) return;
  const mates = world.animals.filter(a => a.sp === sp.id && SIM.regionAt(world, Math.floor(a.x), Math.floor(a.y)) === chk.r);
  const males = mates.filter(a => a.male).length;
  const a = SIM.addAnimal(world, sp.id, t.x, t.y, S.sex === 'm' ? true : S.sex === 'f' ? false : males <= mates.length - males);
  sfx('build'); SND.call(a.sp); floatText(t, `${a.name} the ${a.male ? 'male' : 'female'} ${sp.name.toLowerCase()}`, '#fff3c4');
  const others = [...new Set(world.animals.filter(b => b !== a && b.sp !== sp.id && SIM.regionAt(world, Math.floor(b.x), Math.floor(b.y)) === chk.r).map(b => b.sp))];
  if (others.length) { const msg = mixText([sp.id, ...others]); if (msg) toast(msg); }
}
// one line describing how the species in an enclosure get along
function mixText(ids) {
  const m = SIM.mixInfo(ids), lc = id => SP[id].name.toLowerCase() + 's';
  if (m.good) return `Great mix! These animals get along, and visitors pay extra to see them together.`;
  if (m.danger.length) { const [p, q] = m.danger[0]; return SIM.canHunt(p, q) ? `Danger: the ${lc(p)} will hunt the ${lc(q)}!` : `The ${lc(q)} are scared of the ${lc(p)}.`; }
  if (m.fight.length) { const [p, q] = m.fight[0]; return `Danger: the ${lc(p)} and ${lc(q)} will fight!`; }
  if (m.clash.length) { const [p, q] = m.clash[0]; return `The ${lc(p)} and ${lc(q)} come from different places and don\u2019t get along.`; }
  return '';
}
function terrainStroke(tiles, first) {
  const w = world; let cost = 0; const done = S.drag.done; const changed = [];
  for (const t of tiles) {
    const k = WD.idx(w, t.x, t.y); if (done.has(k)) continue;
    const ob = w.objs.get(w.o[k]);
    if (w.t[k] === S.terrain) continue;
    if (TERRAIN[S.terrain].water && (w.p[k] || (ob && ob.type !== 'reeds'))) continue;
    cost += TERRAIN[S.terrain].cost; changed.push(() => { w.t[k] = S.terrain; });
    done.add(k);
  }
  if (!changed.length) return;
  if (!spend(cost, first)) { for (const t of tiles) done.delete(WD.idx(w, t.x, t.y)); return; }
  changed.forEach(f => f()); S.drag.spent += cost; miniDirty = true;
}
function buildPaths(tiles) {
  const w = world; let cost = 0; const todo = [];
  if (!S.path) { // remove paths along the line, half back
    let refund = 0;
    for (const t of tiles) { const k = WD.idx(w, t.x, t.y); if (!w.p[k] || w.objs.get(w.o[k])?.type === 'entrance') continue; refund += PATHS[w.p[k]].cost / 2; todo.push(k); }
    if (!todo.length) return toast('No path here to remove');
    for (const k of todo) w.p[k] = 0; w.money += refund; GU.book(w, 'build', refund); w.gen++;
    floatText(tiles[tiles.length - 1], '+' + money(refund), '#c8ffb0'); miniDirty = true; updateTop(); sfx('demolish'); return;
  }
  for (const t of tiles) { if (!WD.canPath(w, t.x, t.y)) continue; const k = WD.idx(w, t.x, t.y); if (w.p[k] === S.path) continue; todo.push(k); cost += PATHS[S.path].cost; }
  if (!todo.length) return toast('Nothing to build here');
  if (!spend(cost, tiles[tiles.length - 1])) return;
  for (const k of todo) w.p[k] = S.path; w.gen++; miniDirty = true; sfx('build');
}
function placeAt(t, quiet) {
  const it = ITEM[S.item], D = WD.dims(S.item, S.rot || 0); const x = t.x - Math.floor((D.w - 1) / 2), y = t.y - Math.floor((D.d - 1) / 2);
  const ok = WD.canPlace(world, it, x, y, S.rot || 0);
  if (!ok.ok) { if (!quiet) toast(ok.why); return false; }
  if (!spend(it.cost, t)) return false;
  WD.addObj(world, S.item, x, y, S.rot || 0); miniDirty = true; sfx('build'); return true;
}
function demolish(tiles) {
  const w = world; let refund = 0; const ids = new Set(); let paths = 0;
  for (const t of tiles) { const k = WD.idx(w, t.x, t.y); if (w.o[k]) ids.add(w.o[k]); }
  for (const id of ids) { const o = w.objs.get(id); if (o.type === 'entrance') continue; refund += ITEM[o.type].cost / 2; WD.removeObj(w, id); }
  let fences = 0; const xs = tiles.map(t => t.x), ys = tiles.map(t => t.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1 + 1; x++) { const i = WD.fxi(w, x, y); if (w.fx[i]) { refund += FENCES[w.fx[i]].cost / 2; w.fx[i] = 0; fences++; } }
  for (let y = y0; y <= y1 + 1; y++) for (let x = x0; x <= x1; x++) { const i = WD.fyi(w, x, y); if (w.fy[i]) { refund += FENCES[w.fy[i]].cost / 2; w.fy[i] = 0; fences++; } }
  for (const t of tiles) { const k = WD.idx(w, t.x, t.y); const o = w.objs.get(w.o[k]); if (w.p[k] && !(o && o.type === 'entrance')) { refund += PATHS[w.p[k]].cost / 2; w.p[k] = 0; paths++; } }
  if (!ids.size && !paths && !fences) return toast('Nothing to remove here');
  w.money += refund; w.gen++; floatText(tiles[tiles.length - 1], '+' + money(refund), '#c8ffb0'); miniDirty = true; updateTop(); sfx('demolish');
}

// ---------- input ----------
const pointers = new Map(); let pinch = null;
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: cam.z }; S.drag = { pan: true, sx: e.offsetX, sy: e.offsetY, cx: cam.x, cy: cam.y }; return; }
  if (!world) return;
  const t = buildPick(e.offsetX, e.offsetY, true); S.hover = t;
  if (e.button === 1 || e.button === 2 || ['inspect', 'staff', 'sell'].includes(S.tool)) { S.drag = { pan: e.button !== 0 || !['inspect', 'staff', 'sell'].includes(S.tool) ? true : 'maybe', sx: e.offsetX, sy: e.offsetY, cx: cam.x, cy: cam.y, t }; return; }
  if (!t) return;
  S.drag = { start: t, done: new Set(), spent: 0 };
  pushUndo();
  if (S.tool === 'terrain') {
    if (S.tmode === 'paint') terrainStroke(brushTiles(t), t);
    else if (S.tmode === 'shape') { Object.assign(S.drag, { shape: true, base: world.v.slice(), sy: e.offsetY, verts: brushVerts(t), delta: 0, cost: 0, locked: WD.lockedCorners(world) }); updateHint(); }
    else if (S.tmode === 'peak') { Object.assign(S.drag, { shape: true, peak: peakShape(t), base: world.v.slice(), sy: e.offsetY, delta: 0, cost: 0, locked: WD.lockedCorners(world) }); updateHint(); }
    else if (S.tmode === 'cliff') { S.drag.level = WD.tileMin(world, t.x, t.y); S.drag.locked = WD.lockedCorners(world); S.drag.sharp = true; applyLevel(t); }
    else { S.drag.level = Math.round(WD.tileMid(world, t.x, t.y)); S.drag.locked = WD.lockedCorners(world); applyLevel(t); }
  }
  else if (S.tool === 'place') { S.drag.placed = placeAt(t) ? 1 : 0; S.drag.last = t; }
  else if (S.tool === 'fence') { if (S.fmode === 'box') { S.drag.box = true; S.drag.startT = t; S.drag.edge0 = pickEdge(e.offsetX, e.offsetY, t); } else S.drag.edge = pickEdge(e.offsetX, e.offsetY, t); }
  else if (S.tool === 'animal') placeAnimal(t);
});
cv.addEventListener('pointermove', e => {
  if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  if (pinch && pointers.size === 2) { const [a, b] = [...pointers.values()]; setZoom(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, cw / 2, ch / 2); return; }
  const d = S.drag;
  if (d && d.pan) {
    if (d.pan === 'maybe' && Math.hypot(e.offsetX - d.sx, e.offsetY - d.sy) > 5) d.pan = true;
    if (d.pan === true) { cam.x = d.cx - (e.offsetX - d.sx) / cam.z; cam.y = d.cy - (e.offsetY - d.sy) / cam.z; clampCam(); }
    return;
  }
  if (d && d.shape) { const delta = Math.round((d.sy - e.offsetY) / Math.max(12, HS * cam.z * 2.2)); if (delta !== d.delta) applyShape(d, delta); return; }
  const t = buildPick(e.offsetX, e.offsetY);
  if (S.tool === 'fence') S.hoverEdge = pickEdge(e.offsetX, e.offsetY, t);
  if (t && S.hover && t.x === S.hover.x && t.y === S.hover.y) return;
  S.hover = t; updateHint();
  if (!d || !t) return;
  if (S.tool === 'terrain') { if (S.tmode === 'paint') terrainStroke(brushTiles(t), t); else if (S.tmode === 'level' || S.tmode === 'cliff') applyLevel(t); }
  else if (S.tool === 'place' && ITEM[S.item].w === 1 && ITEM[S.item].cat === 'scenery') { if (placeAt(t, true)) d.placed++; }
});
function endPointer(e) {
  pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null;
  const d = S.drag; if (!d) return; S.drag = null;
  if (d.pan === 'maybe') { selectAt(d.sx, d.sy, d.t); return; }
  if (d.pan) return;
  const t = S.hover || d.start;
  if (S.tool === 'path') buildPaths(pathLine(d.start, t));
  else if (S.tool === 'demolish') demolish(rectTiles(d.start, t));
  else if (S.tool === 'fence') buildFences(fencePlan(d));
  else if (d.shape) {
    if (d.blocked) { world.v.set(d.base); toast('A building is in the way. Move it first.'); }
    else if (d.cost > world.money) { world.v.set(d.base); toast(`Not enough money: you need ${money(d.cost)}`); }
    else if (d.cost) { world.money -= d.cost; floatText(d.start, '-' + money(d.cost), '#ffd0c4'); sfx('dig'); }
    miniDirty = true;
  }
  else if (S.tool === 'terrain' && d.spent) sfx('dig');
  // drop no-op undo entries
  const top = undoStack[undoStack.length - 1];
  if (top && top.money === world.money && !(S.tool === 'demolish')) {
    const same = top.v.every((v, i) => v === world.v[i]) && top.t.every((v, i) => v === world.t[i]) && top.p.every((v, i) => v === world.p[i]) && top.objs.length === world.objs.size && top.fx.every((v, i) => v === world.fx[i]) && top.fy.every((v, i) => v === world.fy[i]) && top.animals.length === world.animals.length;
    if (same) undoStack.pop();
  }
  world.gen++; updateTop(); updateHint();
}
cv.addEventListener('pointerup', endPointer); cv.addEventListener('pointercancel', endPointer);
cv.addEventListener('pointerleave', () => { if (!S.drag) S.hover = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); setZoom(cam.z * Math.pow(1.0015, -e.deltaY), e.offsetX, e.offsetY); }, { passive: false });

function setZoom(z, sx, sy) {
  const [wx, wy] = toWorld(sx, sy);
  cam.z = Math.max(.3, Math.min(2.6, z));
  cam.x = wx - (sx - cw / 2) / cam.z; cam.y = wy - (sy - ch / 2) / cam.z; clampCam();
}
function clampCam() {
  if (!world) return; const w = world;
  cam.x = Math.max(-w.H * TW / 2, Math.min(w.W * TW / 2, cam.x));
  cam.y = Math.max(-MAXH * HS / 2, Math.min((w.W + w.H) * TH / 2, cam.y));
}
mini.addEventListener('pointerdown', e => {
  const go = ev => { if (!mini._map) return; const r = mini.getBoundingClientRect(); const { s, ox, oy } = mini._map; const k = s / TW;
    cam.x = ((ev.clientX - r.left) * dpr - ox) / k; cam.y = ((ev.clientY - r.top) * dpr - oy) / k; clampCam(); };
  go(e); mini.setPointerCapture(e.pointerId); mini.onpointermove = ev => ev.buttons && go(ev); });

const keys = new Set();
window.addEventListener('keydown', e => {
  if (e.target.closest('input,textarea') || !$('#modal').hidden) { if (e.key === 'Escape') closeModal(); return; }
  const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); return undo(); }
  if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); return saveGame(true); }
  keys.add(k);
  if (k === 'escape') setTool('inspect');
  else if (k === 'g') { S.grid = !S.grid; $('#bGrid').classList.toggle('on', S.grid); }
  else if (k === ' ') { e.preventDefault(); setSpeed(S.speed ? 0 : 1); }
  else if (k === '1' || k === '2' || k === '3') setSpeed(+k);
  else if (k === '0') setSpeed(0);
  else if (k === '[') setBrush(S.brush - 1); else if (k === ']') setBrush(S.brush + 1);
  else if (k === '=' || k === '+') setZoom(cam.z * 1.2, cw / 2, ch / 2); else if (k === '-') setZoom(cam.z / 1.2, cw / 2, ch / 2);
  else if (k === 'b') setTool('demolish');
  else if (k === 'r') rotate();
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

// ---------- loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const sp = 700 * dt / cam.z;
  if (keys.has('arrowleft') || keys.has('a')) cam.x -= sp; if (keys.has('arrowright') || keys.has('d')) cam.x += sp;
  if (keys.has('arrowup') || keys.has('w')) cam.y -= sp; if (keys.has('arrowdown') || keys.has('s')) cam.y += sp;
  clampCam();
  if (world && S.speed && $('#modal').hidden) {
    S.acc += dt * S.speed;
    const ev = [];
    SIM.step(world, dt * S.speed, ev); GU.step(world, dt * S.speed, ev);
    while (S.acc >= DAY_SECONDS) {
      S.acc -= DAY_SECONDS; world.day++; updateDate(); SIM.daily(world, ev); GU.daily(world); updateMood(); updateGuests();
      if (world.day % 30 === 0) { const b = SIM.monthly(world); GU.monthly(world, b); updateTop(); if (b.wages + b.upkeep) toast(`Monthly bills: ${money(b.wages)} wages, ${money(b.upkeep)} animal care`); saveGame(false); }
    }
    for (const e of ev) handleEvent(e);
    if (world.money !== S.lastMoney) { S.lastMoney = world.money; $('#money').textContent = money(world.money); $('#money').classList.toggle('neg', world.money < 0); }
    if (now - (S.guestT || 0) > 1000) { S.guestT = now; updateGuests(); }
    if (S.sel && (S.sel.animal || S.sel.staff || S.sel.guest || S.sel.enc != null || S.sel.o?.type === 'trash') && now - (S.infoT || 0) > 700) { S.infoT = now; renderInfo(); }
  }
  for (let i = floats.length - 1; i >= 0; i--) { floats[i].t += dt; if (floats[i].t > 1.6) floats.splice(i, 1); }
  if (world) moodCheck(now);
  if (world && S.speed && $('#modal').hidden) { if (now - (S.spT || 0) > 2000) { S.spT = now; S.spList = [...new Set(world.animals.map(a => a.sp))]; } SND.ambience(world.guests.length, S.spList || [], now); }
  if (world) tutorial(now);
  draw(now); renderMini();
  requestAnimationFrame(frame);
}

// ---------- mood bubbles ----------
let moodKey = '';
function quickRate(a) {
  const R = SIM.regions(world), rid = R.reg[Math.floor(a.y) * world.W + Math.floor(a.x)], r = R.list[rid];
  if (!r || !r.enclosure) return 0;
  const n = Math.max(1, world.animals.filter(b => b.sp === a.sp && b.age >= SIM.ADULT_DAYS && R.reg[Math.floor(b.y) * world.W + Math.floor(b.x)] === rid).length);
  const q = SIM.rateHabitat(world, SP[a.sp], r, n);
  return q.habitat * .5 + q.space * .2 + q.social * .2 + (q.drink ? .1 : 0);
}
function moodCheck(now) {
  const key = world.gen + '|' + world.animals.length;
  if (key !== moodKey) {
    moodKey = key;
    for (const a of world.animals) {
      const r = quickRate(a);
      if (a._rate != null && Math.abs(r - a._rate) > .015) { a.bubble = { k: r > a._rate ? 'smile' : 'frown', t: now }; if (r > a._rate) S.lastLike = now; }
      a._rate = r;
    }
  }
  // now and then, show how everyone feels
  if (now - (S.moodT || 0) > 5000) {
    S.moodT = now;
    for (const a of world.animals) if (!a.bubble || now - a.bubble.t > 4000) {
      if (a.happy < 40 && Math.random() < .5) a.bubble = { k: 'frown', t: now + Math.random() * 1500 };
      else if (a.happy > 80 && Math.random() < .2) a.bubble = { k: 'smile', t: now + Math.random() * 1500 };
    }
  }
}
function drawBubble(X, Y, b, now) {
  const age = (now - b.t) / 1000; if (age < 0 || age > 2.6) return;
  const al = Math.min(1, age * 4, (2.6 - age) * 2), y = Y - 52 - Math.min(age, .4) * 15, smile = b.k === 'smile';
  ctx.globalAlpha = al;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X, y, 10, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(X - 3, y + 8); ctx.lineTo(X, y + 14); ctx.lineTo(X + 3, y + 8); ctx.fill();
  ctx.fillStyle = smile ? '#4cc764' : '#ee4b4b'; ctx.beginPath(); ctx.arc(X, y, 7.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2a10'; ctx.beginPath(); ctx.arc(X - 2.6, y - 2, 1.1, 0, 7); ctx.arc(X + 2.6, y - 2, 1.1, 0, 7); ctx.fill();
  ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 1.3; ctx.lineCap = 'round'; ctx.beginPath();
  if (smile) ctx.arc(X, y + .5, 3.6, .25 * Math.PI, .75 * Math.PI); else ctx.arc(X, y + 5.2, 3.2, 1.2 * Math.PI, 1.8 * Math.PI);
  ctx.stroke(); ctx.globalAlpha = 1;
}

function handleEvent(e) {
  const nm = a => `${a.name} the ${SP[a.sp].name.toLowerCase()}`;
  if (e.type === 'birth') { toast(`A baby ${SP[e.a.sp].name.toLowerCase()} was born! Say hello to ${e.a.name}.`); sfx('birth'); }
  else if (e.type === 'death') toast(e.old ? `${nm(e.a)} passed away of old age.` : `${nm(e.a)} died. Check food, water and the vet.`);
  else if (e.type === 'thirsty') toast(`${nm(e.a)} is very thirsty! Add a pond or a water trough.`);
  else if (e.type === 'hungry') toast(`${nm(e.a)} is starving! Hire a keeper and add a gate.`);
  else if (e.type === 'sick') toast(`${nm(e.a)} is sick.${world.staff.some(s => s.kind === 'vet') ? '' : ' Hire a vet!'}`);
  else if (e.type === 'escape') { toast(`${nm(e.a)} broke through the fence! Build a stronger one.`); miniDirty = true; }
  else if (e.type === 'hunted') { toast(`Oh no! ${nm(e.by)} caught ${nm(e.a)}. Keep hunters away from other animals.`); sfx('demolish'); }
  else if (e.type === 'fight') toast(`${nm(e.a)} and ${nm(e.b)} got into a fight! Both are hurt.`);
  else if (e.type === 'babycash') floatText({ x: Math.floor(e.x), y: Math.floor(e.y) }, '+' + money(e.amt), '#ffe08a');
  else if (e.type === 'nogate' && world.day !== S.gateWarn) { S.gateWarn = world.day; toast('A keeper can’t get into an enclosure. Add a gate.'); }
}

// ---------- UI ----------
const CATS = {
  terrain: { title: 'Landscaping', hint: 'Paint the ground, pull up hills or level the land. [ and ] change brush size.' },
  path: { title: 'Paths', hint: 'Drag from one tile to another to lay a path.' },
  scenery: { title: 'Plants and rocks', hint: 'Click to place. Drag to plant many at once.' },
  building: { title: 'Buildings', hint: 'Click to place. Buildings need flat ground.' },
  fence: { title: 'Fences', hint: 'Enclosure: drag a rectangle to fence it in, with a gate at the front. Line: drag along tile edges.' },
  animal: { title: 'Animals', hint: 'Pick an animal, then click inside an enclosure.' },
  staff: { title: 'Staff', hint: 'Hire keepers to feed and clean, vets to treat sick animals, and maintenance workers to pick up litter.' },
  demolish: { title: 'Demolish', hint: 'Drag over an area to remove paths and objects. You get half the cost back.' },
};
function setTool(tool) {
  if (!(['inspect', 'staff', 'sell'].includes(tool) && ['inspect', 'staff', 'sell'].includes(S.tool))) S.sel = null;
  S.tool = tool; renderInfo();
  document.querySelectorAll('#dock button').forEach(b => b.classList.toggle('on', b.dataset.cat === catOfTool()));
  renderPalette(); updateHint();
}
function catOfTool() { if (S.tool === 'place') return ITEM[S.item].cat; if (S.tool === 'sell') return 'animal'; return S.tool; }
// turn a placed object; a long building needs room for its new footprint
function turnObj(o) {
  const it = ITEM[o.type], nr = ((o.rot || 0) + 1) & 3;
  pushUndo();
  if (it.w === it.d) { o.rot = nr; sfx('build'); return; }
  const fill = id => { const D = WD.dims(o.type, o.rot); for (let j = 0; j < D.d; j++) for (let i = 0; i < D.w; i++) world.o[WD.idx(world, o.x + i, o.y + j)] = id; };
  const A = WD.dims(o.type, o.rot), B = WD.dims(o.type, nr), x = o.x + Math.floor((A.w - B.w) / 2), y = o.y + Math.floor((A.d - B.d) / 2);
  fill(0); const ok = WD.canPlace(world, it, x, y, nr);
  if (ok.ok) { o.x = x; o.y = y; o.rot = nr; }
  fill(o.id); world.gen++; miniDirty = true;
  if (!ok.ok) return toast('No room to turn it here. ' + ok.why);
  if (S.sel?.o === o) { S.sel.tiles = []; for (let j = 0; j < B.d; j++) for (let i = 0; i < B.w; i++) S.sel.tiles.push({ x: o.x + i, y: o.y + j }); }
  sfx('build'); renderInfo();
}
function canRotate(type) { return type && ITEM[type].cat !== 'special'; }
function rotate() {
  if (S.tool === 'place' && canRotate(S.item)) { S.rot = ((S.rot || 0) + 1) & 3; return; }
  const o = S.sel?.o; if (S.tool === 'inspect' && o && canRotate(o.type)) { turnObj(o); return; }
  toast('Pick something to place, or click a building, then press R');
}
function setBrush(b) { S.brush = Math.max(1, Math.min(7, b)); const el = $('#brushVal'); if (el) el.textContent = S.brush; }
function setSpeed(s) { S.speed = s; document.querySelectorAll('#speed button').forEach(b => b.classList.toggle('on', +b.dataset.s === s)); }

function personThumb(k) { const s = personSprite(k, 0), c = document.createElement('canvas'); c.width = c.height = 112; const g = c.getContext('2d'); g.drawImage(s.c, 0, 0, s.c.width, s.c.height, 16, 0, 80, 100); return c; }
function fenceThumb(f) {
  const c = document.createElement('canvas'); c.width = c.height = 112; const g = c.getContext('2d'); g.scale(2, 2); g.lineCap = 'round';
  const L = (x0, y0, x1, y1, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  const at = (t, z) => [8 + 40 * t, 40 + 0 * t - z * 1.6 + t * -0];
  const ln = (t0, z0, t1, z1, col, w) => L(...at(t0, z0), ...at(t1, z1), col, w);
  if (!f) { L(16, 14, 40, 38, '#ef6a4f', 5); L(40, 14, 16, 38, '#ef6a4f', 5); return c; }
  const H = FENCES[f].h;
  if (f === 1) { for (const t of [0, .5, 1]) ln(t, 0, t, H, '#5c3d22', 3); for (const z of [H * .45, H * .9]) ln(0, z, 1, z, '#a5733f', 2.6); }
  if (f === 2) { g.fillStyle = 'rgba(200,210,215,.5)'; g.fillRect(8, 40 - H * 1.6, 40, H * 1.6); for (const t of [0, .5, 1]) ln(t, 0, t, H, '#6f777d', 2.4); ln(0, H, 1, H, '#8d959b', 2); }
  if (f === 3) { g.fillStyle = '#b8a07b'; g.fillRect(8, 40 - H * 1.6, 40, H * 1.6); ln(0, H / 3, 1, H / 3, 'rgba(70,50,30,.4)', 1); ln(0, H * 2 / 3, 1, H * 2 / 3, 'rgba(70,50,30,.4)', 1); ln(0, H, 1, H, '#d6c39f', 3); }
  if (f === 4) { for (let t = 0; t <= 1.001; t += 1 / 8) ln(t, 0, t, H, '#2d2f33', 1.5); ln(0, H - 1, 1, H - 1, '#3b3e44', 2.4); }
  if (f === 5) { for (const t of [0, 1]) ln(t, 0, t, H + 2, '#4a3020', 3.4); ln(.08, H * .2, .92, H * .2, '#2f6e40', 2.6); ln(.08, H * .85, .92, H * .85, '#2f6e40', 2.6); ln(.08, H * .2, .92, H * .85, '#3f8a52', 2); }
  return c;
}
function itemButton(kind, key, name, cost, on, onclick, unit = '') {
  const b = document.createElement('button'); b.className = 'item' + (on ? ' on' : ''); b.type = 'button';
  const c = kind === 'animal' ? animalThumb(key) : kind === 'person' ? personThumb(key) : kind === 'fence' ? fenceThumb(key) : thumb(kind, key); c.className = 'thumb'; b.append(c);
  const n = document.createElement('span'); n.className = 'nm'; n.textContent = name;
  const p = document.createElement('span'); p.className = 'pr'; p.textContent = money(cost) + unit;
  b.append(n, p); b.onclick = onclick; return b;
}
// zoo-born animals fetch full price; big cats born here go for at least $10,000 (Nicole's rule)
const BIG_CATS = new Set(['lion', 'tiger', 'leopard', 'cheetah', 'jaguar', 'snowleopard', 'cougar']);
const salePrice = a => a.born ? (BIG_CATS.has(a.sp) ? Math.max(10000, SP[a.sp].cost) : SP[a.sp].cost) : SP[a.sp].cost / 2;
function sellAnimal(a) {
  const price = salePrice(a); world.animals = world.animals.filter(q => q !== a); world.money += price; GU.book(world, 'animals', price); world.gen++;
  floatText({ x: Math.floor(a.x), y: Math.floor(a.y) }, '+' + money(price), '#c8ffb0'); sfx('coin');
  // where they go is best left unasked
  const SHADY = ['left in an unmarked van. Cash only, no questions asked.', 'went to a buyer who wouldn\u2019t give a name.', 'was picked up at midnight. The buyer paid in a briefcase.', 'went to a \u201cprivate collector\u201d. Don\u2019t ask.', 'was loaded onto a truck with its plates covered.'];
  toast(`${a.name} the ${SP[a.sp].name.toLowerCase()} ${SHADY[(Math.random() * SHADY.length) | 0]} +${money(price)}`);
  if (S.sel?.animal === a.id) S.sel = null; updateTop(); renderInfo(); if (S.tool === 'sell') renderPalette();
}
function sellPage(items) {
  const born = world.animals.filter(a => a.born).sort((p, q) => p.sp.localeCompare(q.sp) || q.age - p.age);
  if (!born.length) { const p = document.createElement('p'); p.className = 'note'; p.textContent = 'No babies yet. Babies born at your zoo show up here (even after they grow up), and you can quietly sell them, no questions asked, for the full price you\u2019d pay to adopt one.'; items.append(p); return; }
  for (const a of born) {
    const armed = S.sellArm === a.id, sp = SP[a.sp];
    const b = itemButton('animal', a.sp, a.name, salePrice(a), armed, () => {
      if (S.sellArm !== a.id) { S.sellArm = a.id; S.sel = { animal: a.id, tiles: [] }; const [X, Y] = iso(a.x, a.y, groundZ(a.x, a.y)); cam.x = X; cam.y = Y; renderPalette(); renderInfo(); return; }
      S.sellArm = null; sellAnimal(a);
    });
    const c = document.createElement('span'); c.className = 'count'; c.textContent = armed ? 'Click again to sell' : `${a.male ? '\u2642' : '\u2640'} ${sp.name.toLowerCase()} \u00b7 ${a.age < SIM.ADULT_DAYS ? 'baby' : Math.floor(a.age / 30) + ' mo'}`; b.append(c);
    b.title = `Sell ${a.name} for ${money(salePrice(a))}`; items.append(b);
  }
}
function renderPalette() {
  const cat = catOfTool(), pal = $('#palette'), items = $('#palItems'), opts = $('#palOpts');
  if (cat === 'inspect') { pal.hidden = true; return; }
  pal.hidden = false; $('#palTitle').textContent = CATS[cat].title; items.innerHTML = ''; opts.innerHTML = '';
  if (cat === 'terrain') {
    const seg = document.createElement('div'); seg.className = 'seg';
    for (const [m, label] of [['paint', 'Paint'], ['shape', 'Hills'], ['peak', 'Mountains'], ['cliff', 'Cliffs'], ['level', 'Level']]) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = S.tmode === m ? 'on' : ''; b.onclick = () => { S.tmode = m; renderPalette(); updateHint(); }; seg.append(b);
    }
    const br = document.createElement('div'); br.className = 'brush';
    br.innerHTML = '<span>Brush</span><button type="button" aria-label="Smaller brush">−</button><b id="brushVal"></b><button type="button" aria-label="Bigger brush">+</button>';
    br.children[1].onclick = () => setBrush(S.brush - 1); br.children[3].onclick = () => setBrush(S.brush + 1);
    opts.append(seg, br); setBrush(S.brush);
    if (S.tmode === 'peak') {
      const row = (label, list, cur, set) => { const d = document.createElement('div'); d.className = 'seg mtn'; const sp = document.createElement('span'); sp.textContent = label; d.append(sp);
        list.forEach(([v, t]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.className = cur === v ? 'on' : ''; b.onclick = () => { set(v); renderPalette(); }; d.append(b); }); opts.append(d); };
      row('Shape', [['peak', 'Sharp peak'], ['ridge', 'Ridge'], ['round', 'Rounded']], MTN.style, v => MTN.style = v);
      row('Surface', [[0, 'Smooth'], [1, 'Rocky'], [2, 'Craggy']], MTN.rough, v => MTN.rough = v);
      if (MTN.style === 'ridge') row('Direction', [[0, '\u2198'], [1, '\u2193'], [2, '\u2199'], [3, '\u2190']], MTN.turn, v => MTN.turn = v);
      const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'newshape'; nb.textContent = '\u{1F3B2} New random shape'; nb.onclick = () => { MTN.seed = (Math.random() * 1e9) | 0; renderPalette(); }; opts.append(nb);
    }
    if (S.tmode === 'paint') TERRAIN.forEach((t, i) => items.append(itemButton('terrain', i, t.name, t.cost, S.terrain === i, () => { S.terrain = i; renderPalette(); }, '/tile')));
    else { const p = document.createElement('p'); p.className = 'note'; p.textContent = S.tmode === 'peak' ? `The outline shows where the mountain will go. Pick a shape and surface above, then click and drag up to raise it (drag down for a gorge). It keeps the same shape every time until you press New random shape. A bigger brush makes a bigger, taller mountain. ${money(STEP_COST)} per step.` : S.tmode === 'cliff' ? `Click a tile to pick its height, then brush over land: it\u2019s cut (or built up) straight to that height with no slope, leaving a sheer cliff. Click at the foot of a hill and brush across it to slice it in half. ${money(STEP_COST)} per step.` : S.tmode === 'level' ? `Click a tile, then drag: the ground you brush over is flattened to that tile’s height, ready for buildings. ${money(STEP_COST)} per step.` : `Click and hold, then drag up to pull a hill or down to dig a valley. The land around slopes to meet it. A bigger brush makes a wider hilltop. ${money(STEP_COST)} per step.`; items.append(p); }
  } else if (cat === 'path') {
    { const b = itemButton('path', 2, 'Remove path', 0, S.path === 0, () => { S.path = 0; S.tool = 'path'; renderPalette(); updateHint(); }); b.querySelector('.pr').textContent = 'half back'; b.title = 'Drag along a path to take it up'; const x = document.createElement('span'); x.className = 'rmx'; x.textContent = '\u00d7'; b.append(x); items.append(b); }
    PATHS.forEach((p, i) => p && items.append(itemButton('path', i, p.name, p.cost, S.path === i, () => { S.path = i; S.tool = 'path'; renderPalette(); updateHint(); }, '/tile')));
  }
  if (['scenery', 'building', 'animal'].includes(cat) && S.tool !== 'sell') {
    const rb = document.createElement('button'); rb.type = 'button'; rb.className = 'rot'; rb.textContent = 'Rotate (R)'; rb.onclick = rotate; opts.append(rb);
  }
  if (cat === 'terrain' || cat === 'path') { /* handled above */ } else if (cat === 'scenery' || cat === 'building') {
    ITEMS.filter(i => i.cat === cat).forEach(it => items.append(itemButton('obj', it.id, it.name, it.cost, S.tool === 'place' && S.item === it.id, () => { S.item = it.id; setTool('place'); })));
  } else if (cat === 'fence') {
    const seg = document.createElement('div'); seg.className = 'seg';
    for (const [m, label] of [['box', 'Enclosure'], ['line', 'Line']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = S.fmode === m ? 'on' : ''; b.onclick = () => { S.fmode = m; renderPalette(); }; seg.append(b); }
    opts.append(seg);
    { const b = itemButton('fence', 0, 'Remove fence', 0, S.fence === 0, () => { S.fence = 0; renderPalette(); }); b.querySelector('.pr').textContent = 'half back'; b.title = 'Drag along fences (Line) or over an area (Enclosure) to take them down'; items.append(b); }
    FENCES.forEach((f, i) => { if (!f) return; const b = itemButton('fence', i, f.name, f.cost, S.fence === i, () => { S.fence = i; renderPalette(); }, '/edge'); b.title = f.gate ? 'Lets keepers in. Animals stay put.' : `Strength ${f.strength}: holds animals that need up to ${f.strength}`; items.append(b); });
  } else if (cat === 'animal') {
    const seg = document.createElement('div'); seg.className = 'seg';
    for (const [m, label] of [['auto', 'Auto'], ['f', 'Female'], ['m', 'Male']]) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.className = (S.sex || 'auto') === m ? 'on' : ''; b.title = m === 'auto' ? 'Keeps each group balanced' : ''; b.onclick = () => { S.sex = m; renderPalette(); updateHint(); }; seg.append(b); }
    if (S.tool === 'animal') opts.prepend(seg);
    const pageSeg = document.createElement('div'); pageSeg.className = 'seg';
    const page = S.tool === 'place' ? 'hab' : S.tool === 'sell' ? 'sell' : (S.apage || 'adopt');
    for (const [m, label] of [['adopt', 'Adopt'], ['hab', 'Shelters and water'], ['sell', 'Sell the Babies!']]) { const bt = document.createElement('button'); bt.type = 'button'; bt.textContent = label; bt.className = page === m ? 'on' : ''; bt.onclick = () => { S.apage = m; if (m === 'adopt') setTool('animal'); else if (m === 'sell') { S.sellArm = null; setTool('sell'); } else { S.item = ITEMS.find(i => i.cat === 'animal').id; setTool('place'); } }; pageSeg.append(bt); }
    opts.prepend(pageSeg);
    if (page === 'adopt') SPECIES.forEach(sp => { const b = itemButton('animal', sp.id, sp.name, sp.cost, S.tool === 'animal' && S.species === sp.id, () => { S.species = sp.id; S.hideCard = false; setTool('animal'); }); b.title = `Likes ${Object.keys(sp.terrain).map(k => TERRAIN.find(t => t.id === k).name.toLowerCase()).join(', ')} · groups of ${sp.group[0]}–${sp.group[1]}`; items.append(b); });
    if (page === 'sell') sellPage(items);
    if (page === 'hab') ITEMS.filter(i => i.cat === 'animal').forEach(it => items.append(itemButton('obj', it.id, it.name, it.cost, S.tool === 'place' && S.item === it.id, () => { S.item = it.id; setTool('place'); })));
  } else if (cat === 'staff') {
    for (const k of ['keeper', 'vet', 'maint']) {
      const st = STAFF[k], n = world.staff.filter(s => s.kind === k).length;
      const b = itemButton('person', k, `Hire ${st.name.toLowerCase()}`, st.wage, false, () => { const s = SIM.hire(world, k); toast(`${s.name} the ${st.name.toLowerCase()} is on the way`); renderPalette(); }, '/month');
      const c = document.createElement('span'); c.className = 'count'; c.textContent = n ? `${n} hired` : 'none yet'; b.append(c); b.title = st.desc; items.append(b);
    }
    const p = document.createElement('p'); p.className = 'note';
    const wages = world.staff.reduce((t, s) => t + STAFF[s.kind].wage, 0), care = world.animals.reduce((t, a) => t + SP[a.sp].upkeep, 0) + SIM.houseUpkeep(world);
    p.textContent = `About one keeper for every three enclosures, and a maintenance worker for every 30 or so guests. Monthly bills: ${money(wages)} wages and ${money(care)} animal care. Click a staff member on the map to see what they’re doing or let them go.`; items.append(p);
  } else if (cat === 'demolish') { const p = document.createElement('p'); p.className = 'note'; p.textContent = CATS.demolish.hint; items.append(p); }
}
function updateHint() {
  const h = $('#hint'); const cat = catOfTool();
  let s = cat === 'inspect' ? 'Click a tile to inspect it. Drag to move around, scroll to zoom.' : CATS[cat].hint;
  if (S.tool === 'path' && !S.path) s = 'Drag along a path to remove it \u00b7 half the cost back';
  if (S.tool === 'path' && S.drag?.start && S.hover) { const n = pathLine(S.drag.start, S.hover).filter(t => WD.canPath(world, t.x, t.y)).length; s = S.path ? `${n} tiles · ${money(n * PATHS[S.path].cost)}` : 'Drag along a path to remove it \u00b7 half the cost back'; }
  if (S.drag?.shape) s = S.drag.blocked ? 'A building is in the way' : `Height ${S.drag.delta > 0 ? '+' : ''}${S.drag.delta} \u00b7 ${money(S.drag.cost)}`;
  if (S.tool === 'sell') s = 'Our buyers pay cash and don\u2019t ask questions. Babies born here fetch full price, big cats at least $10,000. Click one below, then click again to sell.';
  if (S.tool === 'animal') s = `${S.sex === 'm' ? 'Male ' : S.sex === 'f' ? 'Female ' : ''}${SP[S.species].name.toLowerCase()} \u00b7 ${money(SP[S.species].cost)} \u00b7 click inside an enclosure`;
  if (S.tool === 'fence' && S.hover) { const pl = fencePlan(); const c = pl.reduce((t, e) => { const [arr, i] = fIdx(e); return t + (world[arr][i] === e.f ? 0 : e.f ? FENCES[e.f].cost : -FENCES[world[arr][i]].cost / 2); }, 0); if (S.drag) s = c < 0 ? `Remove \u00b7 get back ${money(-c)}` : `${pl.length} edges \u00b7 ${money(c)}`; }
  if (S.tool === 'place') s = `${ITEM[S.item].name} · ${money(ITEM[S.item].cost)} · Esc to stop placing`;
  h.textContent = s;
}
function updateTop() {
  if (!world) return;
  $('#money').textContent = money(world.money); $('#money').classList.toggle('neg', world.money < 0);
  $('#zooName').textContent = world.name; $('#bUndo').disabled = !undoStack.length; updateDate(); updateMood(); updateGuests();
}
function updateMood() {
  const n = world.animals.length, el = $('#mood');
  if (!n) { el.textContent = 'no animals'; el.className = ''; return; }
  const avg = world.animals.reduce((t, a) => t + a.happy, 0) / n;
  el.textContent = `${Math.round(avg)}% happy`; el.className = avg > 65 ? 'ok' : avg > 40 ? 'mid' : 'bad';
}
function updateGuests() {
  if (!world) return; GU.ensure(world);
  const r = Math.round(world.rating), e = $('#guests');
  e.textContent = `${world.guests.length} · ${stars(r)}`; e.className = r > 65 ? 'ok' : r > 35 ? 'mid' : r > 0 ? 'bad' : '';
}
const stars = r => '\u2605'.repeat(Math.round(r / 20)) + '\u2606'.repeat(5 - Math.round(r / 20));
// what a visitor would say about the zoo overall; the worst problem gets mentioned first
function guestQuote(w) {
  const sc = w.scores; if (!sc) return null;
  const who = w.guests.length ? w.guests[(Math.random() * w.guests.length) | 0].name : 'Sam';
  const sad = (() => { const by = {}; for (const a of w.animals) (by[a.sp] ||= []).push(a.happy); let worst = null; for (const [k, v] of Object.entries(by)) { const m = v.reduce((t, x) => t + x, 0) / v.length; if (!worst || m < worst.m) worst = { k, m }; } return worst; })();
  const sick = w.animals.filter(a => a.sick).length, loose = w.animals.filter(a => { const r = SIM.regionAt(w, Math.floor(a.x), Math.floor(a.y)); return !r || !r.enclosure; }).length;
  const issues = [];
  if (!w.animals.length) issues.push([-1, 'Where are all the animals? I didn\u2019t see a single one!']);
  if (loose) issues.push([0, `A ${SP[w.animals.find(a => { const r = SIM.regionAt(w, Math.floor(a.x), Math.floor(a.y)); return !r || !r.enclosure; }).sp].name.toLowerCase()} got out and chased us! Fix those fences!`]);
  if (sick) issues.push([10, `Some of the animals look sick. Do you have a vet?`]);
  if (sad && sad.m < 55) issues.push([sad.m, `The ${SP[sad.k].name.toLowerCase()}s looked really unhappy. Their enclosure needs work.`]);
  if (sc.clean < 60) issues.push([sc.clean, 'There was litter everywhere. Someone needs to clean up, and more trash cans would help.']);
  if (sc.food < 55) issues.push([sc.food, 'I got so hungry and couldn’t find anywhere to eat.']);
  if (sc.drink < 55) issues.push([sc.drink, 'I was thirsty all day. There was nothing to drink!']);
  if (sc.rest < 50) issues.push([sc.rest, 'I couldn’t find a restroom, and there was nowhere to sit down.']);
  if (sc.value < 55) issues.push([sc.value, `${money(w.admission)} to get in? Way too expensive for what you get.`]);
  if (sc.variety < 40) issues.push([sc.variety + 15, 'I wish there were more kinds of animals to see.']);
  issues.sort((a, b) => a[0] - b[0]);
  const r = w.rating, mood = r >= 80 ? 'What an amazing zoo! I’m coming back next week.' : r >= 60 ? 'Really nice zoo, I had a lovely day.' : r >= 40 ? 'It’s an OK zoo.' : 'Honestly, not a great zoo.';
  if (!issues.length) return { who, text: r >= 60 ? mood + (w.animals.some(a => a.age < SIM.ADULT_DAYS) ? ' And the babies were so cute!' : '') : mood + ' It just needs more to see.' };
  return { who, text: mood + (r >= 60 ? ' One thing though: ' : ' ') + issues[0][1] };
}
function showZoo() {
  GU.ensure(world);
  openModal(c => {
    c.classList.add('wide');
    c.append(el('h2', '', 'Guests and money'));
    const w = world, n = w.guests.length, gh = n ? w.guests.reduce((t, g) => t + g.happy, 0) / n : 0;
    const top = el('div', 'zoostats');
    const stat = (a, b) => { const d = el('div', 'zs'); d.append(el('b', '', b), el('span', '', a)); top.append(d); };
    stat('Zoo rating', `${Math.round(w.rating)} ${stars(w.rating)}`); stat('Guests now', String(n)); stat('Guests happy', n ? Math.round(gh) + '%' : '\u2013'); stat('Visitors so far', String(w.visitors));
    c.append(top);
    { const q = guestQuote(w); if (q) { const b = el('blockquote', 'gquote'); b.append(el('p', '', `\u201c${q.text}\u201d`), el('cite', '', `\u2013 ${q.who}, a visitor`)); c.append(b); } }
    if (w.scores) { const sc = el('div', 'scores'); const names = [['animals', 'Animal happiness'], ['guests', 'Guest happiness'], ['variety', 'Variety of animals'], ['food', 'Food'], ['drink', 'Drinks'], ['rest', 'Restrooms and benches'], ['clean', 'Cleanliness'], ['value', 'Value for money']];
      sc.append(el('p', 'tipt', 'Satisfaction scores (they make up the zoo rating)')); const grid = el('div', 'scgrid'); for (const [k, lab] of names) grid.append(bar(lab, w.scores[k])); sc.append(grid); c.append(sc); }
    const adm = el('div', 'adm'); adm.append(el('span', 'lbl2', 'Admission price'));
    const minus = el('button', 'btn', '\u2212'), plus = el('button', 'btn', '+'), val = el('b', 'admv', money(w.admission));
    minus.type = plus.type = 'button'; minus.setAttribute('aria-label', 'Lower price'); plus.setAttribute('aria-label', 'Raise price');
    const set = v => { w.admission = Math.max(0, Math.min(100, v)); val.textContent = money(w.admission); };
    minus.onclick = () => set(w.admission - 1); plus.onclick = () => set(w.admission + 1);
    adm.append(minus, val, plus, el('small', 'fine', 'Higher prices bring in more per guest, but fewer guests come. A better zoo can charge more.'));
    c.append(adm);
    const tbl = el('table', 'fin'); const head = el('tr'); for (const t of ['', 'This month', 'Last month']) head.append(el('th', '', t)); tbl.append(head);
    const cur = w.fin.cur, last = w.fin.last;
    const rows = [['Admission', 'admission'], ['Extra from baby animals', 'babies'], ['Extra from mixed exhibits', 'mixed'], ['Houses and koi pond', 'houses'], ['Food, drinks and gifts', 'shops'], ['Staff wages', 'wages'], ['Animal care', 'care'], ['Animals bought and sold', 'animals'], ['Building and land', 'build']];
    const cell = v => { const td = el('td', v < 0 ? 'neg' : v > 0 ? 'pos' : '', v == null ? '\u2013' : (v < 0 ? '\u2212' : '') + money(Math.abs(v))); return td; };
    const tot = f => f ? Object.values(f).reduce((t, v) => t + v, 0) : null;
    for (const [lab, k] of rows) { const tr = el('tr'); tr.append(el('td', '', lab), cell(cur[k] || 0), cell(last ? last[k] || 0 : null)); tbl.append(tr); }
    { const tr = el('tr', 'total'); tr.append(el('td', '', 'Total'), cell(tot(cur)), cell(tot(last))); tbl.append(tr); }
    c.append(tbl);
    const tips = [];
    const net = GU.network(w), has = t => net.shops.some(s => s.o.type === t);
    if (!w.animals.length) tips.push('Guests only come once you have animals to see.');
    if (w.animals.length && !net.view.size) tips.push('Guests watch animals from paths. Run a path right next to your enclosures, joined to the entrance.');
    const sv = need => net.shops.some(s => s.shop.serves.includes(need));
    if (!sv('hunger')) tips.push('Build a food stand, vending machine or restaurant next to a path (Build tab).');
    if (!sv('thirst')) tips.push('Build a drinks stand or vending machine next to a path.');
    if (!has('restaurant') && w.guests.length > 25) tips.push('A restaurant keeps guests full for longer, rests their feet and earns more per guest.');
    if (!has('restroom')) tips.push('Build restrooms next to a path.');
    if (!net.benches.size) tips.push('Put benches beside paths so guests can rest.');
    if (w.litter.length > 8 && !w.staff.some(s => s.kind === 'maint')) tips.push('There is litter around. Hire a maintenance worker and add trash cans.');
    if (tips.length) { c.append(el('p', 'tipt', 'To get more guests:')); const ul = el('ul', 'tips'); for (const t of tips) ul.append(el('li', '', t)); c.append(ul); }
    const b = el('button', 'btn primary', 'Done'); b.type = 'button'; b.onclick = () => { closeModal(); updateGuests(); }; c.append(b);
  });
}
function showAnimals() {
  openModal(c => {
    c.classList.add('wide');
    c.append(el('h2', '', 'Your animals'));
    if (!world.animals.length) { c.append(el('p', 'fine', 'No animals yet. Build an enclosure, then adopt from the Animals tab.')); return; }
    const sortSel = el('p', 'fine', 'Least happy first. Click one to go to it.'); c.append(sortSel);
    const list = el('div', 'alist');
    for (const a of [...world.animals].sort((p, q) => p.happy - q.happy)) {
      const sp = SP[a.sp], row = el('button', 'arow'); row.type = 'button';
      const pic = animalThumb(a.sp, 40); pic.className = 'apic';
      const txt = el('span', 'atxt'); txt.append(el('b', '', a.name), el('small', '', `${a.male ? 'Male' : 'Female'} ${sp.name.toLowerCase()}${a.age < SIM.ADULT_DAYS ? ', baby' : ''}${a.sick ? ' \u00b7 sick' : ''}`));
      const bars = el('span', 'abars'); bars.append(bar('Happy', a.happy), bar('Health', a.health));
      const tip = el('span', 'atip', (a.tips && a.tips[0]) || (a.happy > 80 ? 'Very happy' : ''));
      row.append(pic, txt, bars, tip);
      row.onclick = () => { closeModal(); const [X, Y] = iso(a.x, a.y, groundZ(a.x, a.y)); cam.x = X; cam.y = Y; setTool('inspect'); S.sel = { animal: a.id, tiles: [] }; SND.call(a.sp, .8); renderInfo(); };
      list.append(row);
    }
    c.append(list);
  });
}
function updateDate() { const d = world.day; $('#date').textContent = `${MONTHS[(d / 30 | 0) % 12]} ${d % 30 + 1}, Year ${(d / 360 | 0) + 1}`; }

function selectAt(sx, sy, t) {
  const [wx, wy] = toWorld(sx, sy); let best = null, bd = 22;
  for (const a of world.animals) { const [X, Y] = iso(a.x, a.y, groundZ(a.x, a.y)); const d = Math.hypot(wx - X, (wy - (Y - 12)) * 1.2); if (d < bd) { bd = d; best = { animal: a.id }; } }
  for (const s of world.staff) { const [X, Y] = iso(s.x, s.y, groundZ(s.x, s.y)); const d = Math.hypot(wx - X, wy - (Y - 12)); if (d < bd) { bd = d; best = { staff: s.id }; } }
  for (const g of world.guests || []) { const [X, Y] = iso(g.x, g.y, groundZ(g.x, g.y)); const d = Math.hypot(wx - X, wy - (Y - 10)) + 3; if (d < bd) { bd = d; best = { guest: g.id }; } }
  if (best) { S.sel = { ...best, tiles: [] }; if (best.animal) { const an = world.animals.find(q => q.id === best.animal); if (an) SND.call(an.sp, .8); } return renderInfo(); }
  selectTile(t);
}
function selectTile(t) {
  if (!t) { S.sel = null; return renderInfo(); }
  const o = WD.objAt(world, t.x, t.y);
  if (o) { const it = WD.dims(o.type, o.rot); const tiles = []; for (let j = 0; j < it.d; j++) for (let i = 0; i < it.w; i++) tiles.push({ x: o.x + i, y: o.y + j }); S.sel = { t, o, tiles }; }
  else { const r = SIM.regionAt(world, t.x, t.y); if (r?.enclosure) S.sel = { t, enc: r.id, tiles: r.tiles.map(k => ({ x: k % world.W, y: (k / world.W) | 0 })) }; else S.sel = { t, tiles: [t] }; }
  renderInfo();
}
function bar(label, v, good = true) {
  const r = document.createElement('div'); r.className = 'bar';
  const l = document.createElement('span'); l.textContent = label; const tr = document.createElement('i'); const f = document.createElement('b');
  const pct = Math.max(0, Math.min(100, Math.round(v))); f.style.width = pct + '%'; f.className = pct > 65 ? 'ok' : pct > 35 ? 'mid' : 'bad'; tr.append(f);
  const n = document.createElement('em'); n.textContent = pct + '%'; r.append(l, tr, n); return r;
}
function speciesCard(box) {
  const sp = SP[S.species]; box.hidden = false; box.innerHTML = ''; box.classList.add('card2');
  const add = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; box.append(e); return e; };
  const x = add('button', 'close', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = () => { S.hideCard = true; box.hidden = true; };
  const pic = animalThumb(sp.id, 96); pic.className = 'portrait'; box.append(pic);
  add('h3', '', sp.name);
  const diet = { meat: 'meat', hay: 'hay and leaves', fish: 'fish', fruit: 'fruit and greens', bamboo: 'bamboo' }[sp.diet];
  add('p', 'sub', `${money(sp.cost)} \u00b7 eats ${diet}`); add('p', 'sub', `Care costs ${money(sp.upkeep)} a month`);
  add('p', 'tipt', 'Ground');
  for (const [k, v] of Object.entries(sp.terrain).sort((a, b) => b[1] - a[1])) { const t = TERRAIN.find(q => q.id === k); const r = bar(t.name, v * 100); r.querySelector('b').className = 'ok'; box.append(r); }
  const plants = ITEMS.filter(i => i.cat === 'scenery' && i.biome.some(b => sp.plants.includes(b))).map(i => i.name.toLowerCase());
  const shelter = sp.plants.includes('tundra') && !sp.plants.includes('temperate') ? 'Ice cave' : sp.plants.includes('tropical') || sp.plants.includes('wetland') ? 'Wooden shelter' : 'Rock shelter';
  const fence = FENCES.find(f => f && !f.gate && f.strength >= sp.strength);
  const dl = document.createElement('dl'); const row = (a, b) => { const dt = document.createElement('dt'); dt.textContent = a; const dd = document.createElement('dd'); dd.textContent = b; dl.append(dt, dd); };
  row('Plants', `about ${sp.density} per 10 tiles`); row('Space', `${sp.space} tiles each`); row('Group', `${sp.group[0]} to ${sp.group[1]}`);
  row('Fence', `${fence.name} or stronger`); row('Shelter', shelter); row('Water', sp.swim ? 'loves to swim' : 'pond or trough to drink'); row('Lives', `about ${sp.life} years`);
  box.append(dl);
  add('p', 'tipt', 'Plants they like'); add('p', 'plist', plants.join(', '));
  const n = sp.group[0], area = sp.space * n;
  add('p', 'sub', `A starter group of ${n} needs about ${area} tiles, for example ${Math.ceil(Math.sqrt(area))} \u00d7 ${Math.ceil(Math.sqrt(area))}.`);
}
function renderInfo() {
  const box = $('#info');
  box.classList.remove('card2');
  if (S.tool === 'animal' && !S.hideCard) return speciesCard(box);
  if (!S.sel || !['inspect', 'staff', 'sell'].includes(S.tool)) { box.hidden = true; return; }
  box.hidden = false; box.innerHTML = '';
  const x = document.createElement('button'); x.className = 'close'; x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.textContent = '×'; x.onclick = () => { S.sel = null; renderInfo(); };
  const h = document.createElement('h3'); const sub = document.createElement('p'); sub.className = 'sub';
  box.append(x, h);
  const btn = (label, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls; b.textContent = label; b.onclick = fn; box.append(b); };
  const tipList = (tips, title) => { if (!tips?.length) return; const p = document.createElement('p'); p.className = 'tipt'; p.textContent = title; const ul = document.createElement('ul'); ul.className = 'tips'; for (const t of tips.slice(0, 5)) { const li = document.createElement('li'); li.textContent = t; ul.append(li); } box.append(p, ul); };
  if (S.sel.animal) {
    const a = world.animals.find(q => q.id === S.sel.animal); if (!a) { S.sel = null; box.hidden = true; return; }
    const sp = SP[a.sp]; h.textContent = `${a.name} the ${sp.name.toLowerCase()}`;
    const yrs = a.age / 360; sub.textContent = `${a.male ? 'Male' : 'Female'} · ${a.age < SIM.ADULT_DAYS ? 'baby' : 'adult'} · ${yrs < 1 ? Math.floor(a.age / 30) + ' months' : yrs.toFixed(1) + ' years'}${a.sick ? ' · sick' : ''}${a.age >= SIM.ADULT_DAYS && (a.settled ?? SIM.SETTLE_DAYS) < SIM.SETTLE_DAYS ? ` · settling in, can have babies in ${Math.max(1, Math.ceil((SIM.SETTLE_DAYS - a.settled) / 30))} mo` : ''}`;
    box.append(sub, bar('Happiness', a.happy), bar('Food', a.hunger), bar('Water', a.thirst), bar('Health', a.health));
    if (a.habitat != null) box.append(bar('Habitat', a.habitat * 100));
    tipList(a.tips, a.happy >= 80 ? 'Could be even better:' : 'To make them happier:');
    if (a.born) { const p = document.createElement('p'); p.className = 'tipt'; p.textContent = BIG_CATS.has(a.sp) ? 'Born at your zoo: sells for at least $10,000' : 'Born at your zoo: sells for the full price'; box.append(p); }
    btn(`Sell for ${money(salePrice(a))}`, 'danger', () => sellAnimal(a));
    return;
  }
  if (S.sel.staff) {
    const s = world.staff.find(q => q.id === S.sel.staff); if (!s) { S.sel = null; box.hidden = true; return; }
    const st = STAFF[s.kind]; h.textContent = `${s.name} the ${st.name.toLowerCase()}`;
    const doing = !s.task ? 'Taking a stroll' : s.task.kind === 'sweep' ? 'Cleaning up litter' : s.task.kind === 'heal' ? 'On the way to a sick animal' : s.task.kind === 'clean' ? 'Cleaning up' : 'Bringing food';
    sub.textContent = `${doing}${s.boost ? ' fast (near a keeper hut)' : ''} · ${money(st.wage)} a month`; box.append(sub);
    if (s.kind === 'keeper' && !s.boost) { const p = document.createElement('p'); p.className = 'tipt'; p.textContent = 'Tip: keepers work twice as fast near a keeper hut.'; box.append(p); }
    btn('Let go', 'danger', () => { world.staff = world.staff.filter(q => q !== s); S.sel = null; renderInfo(); renderPalette(); });
    return;
  }
  if (S.sel.guest) {
    const g = world.guests.find(q => q.id === S.sel.guest); if (!g) { S.sel = null; box.hidden = true; return; }
    h.textContent = g.name; sub.textContent = `${g.look >= 8 ? 'Child' : 'Guest'} \u00b7 ${money(g.cash)} left \u00b7 saw ${g.seen.length} exhibit${g.seen.length === 1 ? '' : 's'}${g.leaving ? ' \u00b7 heading home' : ''}`;
    if (g.inside > 0) sub.textContent += ' \u00b7 ' + (g.where || 'eating in the restaurant');
    box.append(sub, bar('Happiness', g.happy), bar('Food', g.hunger), bar('Drink', g.thirst), bar('Restroom', g.bladder), bar('Energy', g.energy));
    tipList(g.thoughts.map(t => `\u201c${t}\u201d`), 'Thinking:');
    return;
  }
  if (S.sel.enc != null) {
    const R = SIM.regions(world), r = R.list[S.sel.enc]; if (!r || !r.enclosure) { S.sel = null; box.hidden = true; return; }
    const st = r.stats, here = world.animals.filter(a => R.reg[Math.floor(a.y) * world.W + Math.floor(a.x)] === r.id);
    h.textContent = 'Enclosure';
    const top = Object.entries(st.terr).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([k, n]) => `${TERRAIN.find(t => t.id === k).name} ${Math.round(n / st.area * 100)}%`).join(', ');
    sub.textContent = `${st.area} tiles · ${top}`; box.append(sub);
    const dl = document.createElement('dl'); const row = (p, q) => { const dt = document.createElement('dt'); dt.textContent = p; const dd = document.createElement('dd'); dd.textContent = q; dl.append(dt, dd); };
    row('Weakest fence', r.minStrength ? FENCES.find(f => f && f.strength === r.minStrength && !f.gate)?.name || 'Gate' : 'none'); row('Gate', r.gates.length ? 'yes' : 'missing!');
    row('Water', st.water ? `${st.water} tiles` : st.troughs ? 'trough' : 'none'); row('Plants', String(st.nPlants)); row('Shelter', st.shelters ? 'yes' : 'none');
    box.append(dl);
    const kinds = [...new Set(here.map(a => a.sp))];
    if (!kinds.length) { const p = document.createElement('p'); p.className = 'tipt'; p.textContent = 'Empty. Open Animals and click in here to add one.'; box.append(p); }
    if (kinds.length > 1) { const p = document.createElement('p'); const m = SIM.mixInfo(kinds); p.className = 'tipt ' + (m.good ? 'mixgood' : 'mixbad'); p.textContent = mixText(kinds) + (m.good ? ` Each visitor gives ${money(Math.min(4, kinds.length - 1) * 4)} extra.` : ''); box.append(p); }
    { const nb = here.filter(a => a.age < SIM.ADULT_DAYS).length; if (nb) { const p = document.createElement('p'); p.className = 'tipt'; p.textContent = `${nb} bab${nb > 1 ? 'ies' : 'y'}: every visitor here gives an extra ${money(Math.min(8, nb) * 5)}`; box.append(p); } }
    for (const k of kinds) { const sp = SP[k], n = here.filter(a => a.sp === k).length, rate = SIM.rateHabitat(world, sp, r, Math.max(1, here.filter(a => a.sp === k && a.age >= SIM.ADULT_DAYS).length));
      const nb = here.filter(a => a.sp === k && a.age < SIM.ADULT_DAYS).length; box.append(bar(`${sp.name} ×${n - nb}${nb ? ` (+${nb} bab${nb > 1 ? 'ies' : 'y'})` : ''}`, rate.habitat * 100)); tipList(rate.tips, `For the ${sp.name.toLowerCase()}${n > 1 ? 's' : ''}:`); }
    return;
  }
  const { t, o } = S.sel; const k = WD.idx(world, t.x, t.y);
  h.textContent = o ? ITEM[o.type].name : TERRAIN[world.t[k]].name;
  const dl = document.createElement('dl');
  const row = (a, b) => { const dt = document.createElement('dt'); dt.textContent = a; const dd = document.createElement('dd'); dd.textContent = b; dl.append(dt, dd); };
  row('Ground', TERRAIN[world.t[k]].name); { const c = WD.corners(world, t.x, t.y), lo = Math.min(...c), hi = Math.max(...c); row('Height', lo === hi ? String(lo) : `${lo} to ${hi} (slope)`); } if (world.p[k]) row('Path', PATHS[world.p[k]].name);
  if (o) row('Built for', money(ITEM[o.type].cost));
  if (o?.type === 'trash') row('Full', `${Math.round((o.fill || 0) / 12 * 100)}%`);
  if (o?.type === 'keeper') { row('Keepers nearby', 'work twice as fast'); row('Reach', `${SIM.HUT_R} tiles each way (shown in blue)`); }
  if (o && HOUSES[o.type]) { const H = HOUSES[o.type]; row('Exhibit', 'counts as one more exhibit'); row('Each visitor', `gives ${money(H.gift)}`); row('Care', `${money(H.upkeep)} a month`); if (!GU.network(world).houses.some(h => h.o === o)) row('Warning', 'Not next to a path, so guests can\u2019t get in'); }
  if (o && SHOPS[o.type]) { const sh = SHOPS[o.type]; row('Sells', sh.price ? `${money(sh.price)} each (${money(sh.price - sh.cost)} profit)` : 'free to use'); if (!GU.network(world).shops.some(s => s.o === o)) row('Warning', 'Not next to a path, so guests can\u2019t use it'); }
  box.append(dl);
  if (o && canRotate(o.type)) btn('Rotate (R)', '', () => turnObj(o));
  if (o && o.type !== 'entrance') {
    btn(`Sell for ${money(ITEM[o.type].cost / 2)}`, 'danger', () => { pushUndo(); WD.removeObj(world, o.id); world.gen++; world.money += ITEM[o.type].cost / 2; GU.book(world, 'build', ITEM[o.type].cost / 2); floatText(t, '+' + money(ITEM[o.type].cost / 2), '#c8ffb0'); S.sel = null; miniDirty = true; updateTop(); renderInfo(); sfx('demolish'); });
  }
}
let toastT = 0;
function toast(msg) { const el = $('#toast'); el.textContent = msg; el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 2200); }

// ---------- sound (tiny synth, no files) ----------
function sfx(kind) { SND.ui(kind); }
function setMute(m) { S.muted = m; SND.setMuted(m); try { localStorage.setItem('wildacres.muted', m ? '1' : ''); } catch { /* blocked */ } const b = $('#bSound'); if (b) { b.classList.toggle('off', m); b.title = m ? 'Sound off' : 'Sound on'; } }

// ---------- saving ----------
const LS_KEY = 'wildacres.save.v1';
let db = null, userId = null;
(async () => {
  try {
    if (!window.claude?.use) return;
    const [d, u] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!d || !u) return; userId = await u.id(); db = d;
    $('#cloudNote').textContent = 'Saves are kept with your Claude account.';
    if (!world) showStart();
  } catch { db = null; }
})();
function saveDoc() { return db.collection('data/users/' + userId).doc('zoo1'); }
async function saveGame(manual) {
  if (!world) return;
  const data = WD.serialize(world);
  let ok = false;
  try { localStorage.setItem(LS_KEY, JSON.stringify(data)); ok = true; } catch { /* storage blocked */ }
  if (db && userId) { try { await saveDoc().set({ json: JSON.stringify(data) }); ok = true; } catch (e) { if (manual) toast('Could not save to your account'); } }
  if (manual) toast(ok ? 'Zoo saved' : 'Saving isn’t available here. Use Menu › Copy save code.');
}
async function readSave() {
  let best = null;
  if (db && userId) {
    try {
      const snap = await Promise.race([saveDoc().get(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000))]);
      if (snap.exists) best = JSON.parse(snap.data().json);
    } catch { /* fall back to local */ }
  }
  try { const l = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); if (l && (!best || (l.savedAt || 0) > (best.savedAt || 0))) best = l; } catch { /* none */ }
  return best;
}

function startWorld(w) {
  GU.ensure(w);
  for (const a of w.animals) if (a.born == null && a.age < SIM.ADULT_DAYS + 60) a.born = true; // adopted animals arrive older than this
  world = w; undoStack.length = 0; S.sel = null; miniDirty = true;
  const ent = [...w.objs.values()].find(o => o.type === 'entrance'), o = w.own || { x0: 0, y0: 0, x1: w.W, y1: w.H };
  const [X, Y] = ent ? iso(ent.x + 1, ent.y - 12, WD.BASE) : iso((o.x0 + o.x1) / 2 - 1, o.y1 - 14, WD.BASE); cam.x = X; cam.y = Y; cam.z = .8;
  updateTop(); setTool('inspect'); closeModal(); setSpeed(1);
}

// ---------- first-time tips ----------
const TUT = [
  ['Build an enclosure', 'Open Fences, pick a fence and drag a rectangle on the grass. A gate is added for you.', w => SIM.regions(w).list.some(r => r && r.enclosure)],
  ['Adopt some animals', 'Open Animals, pick a species and click inside your enclosure. Its care card shows what ground and plants it likes.', w => w.animals.length > 0],
  ['Hire a keeper', 'Keepers feed the animals and clean up. Find them under Staff.', w => w.staff.some(s => s.kind === 'keeper')],
  ['Give them water', 'Paint a pond with Land \u203a Paint \u203a Water, or add a water trough from Animals \u203a Shelters and water.', w => w.animals.every(a => a.thirst > 30) && SIM.regions(w).list.some(r => r && r.enclosure && (r.stats.water || r.stats.troughs))],
  ['Let guests see in', 'Run a path from the entrance right alongside the fence. Guests watch animals from paths next to enclosures.', w => GU.network(w).view.size > 0],
  ['Feed your guests', 'Build a food stand and a drinks stand (or a vending machine) next to a path (Build tab).', w => GU.network(w).shops.some(s => s.shop.serves.includes('hunger')) && GU.network(w).shops.some(s => s.shop.serves.includes('thirst'))],
  ['Restrooms and benches', 'Add restrooms and a few benches beside your paths. Then watch the guests roll in!', w => GU.network(w).shops.some(s => s.shop.need === 'bladder') && GU.network(w).benches.size > 0],
];
function tutorial(now) {
  if (now - (S.tutT || 0) < 600) return; S.tutT = now;
  const box = $('#tut'); let step = world.tut ?? 0;
  if (step < 0 || step >= TUT.length) { box.hidden = true; return; }
  while (step < TUT.length && TUT[step][2](world)) step++;
  if (step !== (world.tut ?? 0)) { if (world.tut != null) sfx('coin'); world.tut = step; }
  if (step >= TUT.length) { box.hidden = true; if (S.tutShown) toast('That\u2019s the basics! Keep your animals happy and your zoo will grow.'); return; }
  if (box.dataset.step === String(step) && !box.hidden) return;
  S.tutShown = true; box.dataset.step = step; box.hidden = false; box.innerHTML = '';
  const [title, text] = TUT[step];
  box.append(el('p', 'tutn', `Tip ${step + 1} of ${TUT.length}`), el('h3', '', title), el('p', '', text));
  const x = el('button', 'tutx', 'Hide tips'); x.type = 'button'; x.onclick = () => { world.tut = -1; box.hidden = true; }; box.append(x);
}

// ---------- modals ----------
function openModal(build) { const m = $('#modal'), c = $('#modalCard'); c.innerHTML = ''; c.classList.remove('wide'); build(c); m.hidden = false; c.querySelector('input,button')?.focus(); }
function closeModal() { if (!world) return; $('#modal').hidden = true; }
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

async function showStart() {
  const save = await readSave();
  openModal(c => {
    c.append(el('h1', 'title', 'Zoo Kajillionaire'), el('p', 'lede', 'Build a zoo from an empty field. Shape the land, lay paths, plant habitats and keep everyone happy.'));
    if (save) {
      const b = el('button', 'btn primary big', `Continue “${save.name}”`);
      const d = save.day | 0; b.append(el('small', '', ` ${MONTHS[(d / 30 | 0) % 12]}, Year ${(d / 360 | 0) + 1} · ${money(save.money)}`));
      b.onclick = () => { try { startWorld(WD.deserialize(save)); } catch { toast('That save could not be loaded'); } };
      c.append(b);
    }
    const f = el('form', 'newzoo'); const lab = el('label', '', 'Name your zoo'); const inp = el('input'); inp.id = 'zooInput'; inp.value = save ? 'New Zoo' : 'My Zoo'; inp.maxLength = 40; lab.htmlFor = 'zooInput';
    const go = el('button', 'btn ' + (save ? '' : 'primary'), save ? 'Start a new zoo' : 'Open the gates'); go.type = 'submit';
    f.append(lab, inp, go); f.onsubmit = e => { e.preventDefault(); startWorld(WD.createWorld(inp.value.trim() || 'My Zoo')); toast('Welcome! Start by laying paths and planting.'); };
    c.append(f, el('p', 'fine', 'Guests come once you have animals to see. Run paths past your enclosures and build stands, restrooms and benches beside them.'));
    const cn = el('p', 'fine'); cn.id = 'cloudNote'; cn.textContent = db ? 'Saves are kept with your Claude account.' : 'Saves are kept in this browser.'; c.append(cn);
  });
}
function expandZoo(cost) {
  const W0 = world.W; world.money -= cost; GU.book(world, 'build', -cost);
  WD.expand(world);
  const pad = (world.W - W0) / 2; if (pad) { cam.y += pad * TH; undoStack.length = 0; }
  const o = world.own; miniDirty = true; updateTop(); sfx('build');
  toast(`Your zoo is now ${o.x1 - o.x0} \u00d7 ${o.y1 - o.y0} tiles. Next expansion: ${money(WD.expandCost(world))}`);
}
function showMenu() {
  openModal(c => {
    c.append(el('h2', '', 'Menu'));
    const grid = el('div', 'menu');
    const add = (label, fn, cls = '') => { const b = el('button', 'btn ' + cls, label); b.type = 'button'; b.onclick = fn; grid.append(b); };
    add('Resume', closeModal, 'primary'); add('Save now', () => { saveGame(true); closeModal(); });
    { const cost = WD.expandCost(world), o = world.own, size = o ? o.x1 - o.x0 : world.W, maxed = size + WD.EXPAND_STEP * 2 > WD.OWN_MAX;
      add(maxed ? 'Zoo is as big as it gets' : S.expArm ? `Click again to buy for ${money(cost)}` : `Expand your zoo (${money(cost)})`, () => {
        if (maxed) return; if (!S.expArm) { S.expArm = true; return showMenu(); } S.expArm = false;
        if (world.money < cost) { toast(`You need ${money(cost)} to buy more land`); return showMenu(); }
        expandZoo(cost); closeModal(); }, S.expArm ? 'danger' : ''); }
    add('How to play', showHelp); add(S.muted ? 'Sound: off' : 'Sound: on', () => { setMute(!S.muted); showMenu(); });
    add('Copy save code', async () => { try { await navigator.clipboard.writeText(btoa(unescape(encodeURIComponent(JSON.stringify(WD.serialize(world)))))); toast('Save code copied'); } catch { toast('Copy was blocked by the browser'); } });
    add('Load save code', showImport); add('New zoo…', () => { $('#modal').hidden = true; const keep = world; world = null; showStart().then(() => { if (!world) world = keep; }); });
    c.append(grid);
    c.append(el('p', 'fine', 'Sounds: \u201cCity park\u201d by klankbeeld, \u201ctiger\u201d by bidone and \u201cwolf howl\u201d by bridoom (freesound.org); \u201cbear growl\u201d by Universfield, \u201czebra whinnying\u201d by cartoon_music, \u201celephant trumpets growls\u201d by freesound_community and \u201cpinguin\u201d by sondangsirait419 (Pixabay).'));
  });
}
function showImport() {
  openModal(c => {
    c.append(el('h2', '', 'Load save code'), el('p', 'fine', 'Paste a code from “Copy save code”. It replaces the zoo you have open.'));
    const ta = el('textarea'); ta.rows = 4; ta.setAttribute('aria-label', 'Save code'); const b = el('button', 'btn primary', 'Load'); b.type = 'button';
    b.onclick = () => { try { startWorld(WD.deserialize(JSON.parse(decodeURIComponent(escape(atob(ta.value.trim())))))); toast('Zoo loaded'); } catch { toast('That code didn’t work'); } };
    c.append(ta, b);
  });
}
function showHelp() {
  openModal(c => {
    c.append(el('h2', '', 'How to play'));
    const rows = [['Get started', 'Fences \u203a Enclosure: drag a rectangle to fence it in (a gate is added). Shape and paint the land inside, add plants, water and a shelter, then adopt animals. Hire a keeper.'], ['Guests', 'Guests walk the paths from the entrance and watch animals from path tiles right beside an enclosure. Build food and drinks stands, restrooms, benches and trash cans next to paths, and hire maintenance workers. Click the Guests figure at the top to set the admission price and see your money.'], ['Happy animals', 'Click an animal or an empty enclosure tile to see what it wants. Smiley faces mean they like a change you made; frowns mean they don\u2019t. Click the happiness figure at the top to list every animal.'], ['Move around', 'Drag with the right mouse button, or WASD / arrow keys. In Inspect mode, left-drag works too.'], ['Zoom', 'Mouse wheel, pinch, or + and −'], ['Build', 'Pick a tool on the left, then click or drag on the map'], ['Cancel a tool', 'Esc'], ['Undo', 'Ctrl+Z'], ['Rotate', 'R while placing, or click a building and press R'], ['Brush size', '[ and ]'], ['Pause / speed', 'Space, or 1, 2, 3'], ['Show grid', 'G'], ['Sound', 'The speaker button at the top turns birdsong, crowds and animal calls on or off. Click an animal to hear it.'], ['Save', 'Ctrl+S. The game also saves itself every month.']];
    const dl = el('dl', 'keys'); for (const [a, b] of rows) dl.append(el('dt', '', a), el('dd', '', b)); c.append(dl);
    const b = el('button', 'btn primary', 'Got it'); b.type = 'button'; b.onclick = closeModal; c.append(b);
  });
}

// ---------- wire up ----------
document.querySelectorAll('#dock button').forEach(b => b.onclick = () => {
  const cat = b.dataset.cat;
  if (cat === 'scenery' || cat === 'building') { if (ITEM[S.item].cat !== cat) S.item = ITEMS.find(i => i.cat === cat).id; setTool('place'); }
  else if (cat === 'animal') setTool('animal');
  else setTool(cat === S.tool && cat !== 'inspect' ? 'inspect' : cat);
});
document.querySelectorAll('#speed button').forEach(b => b.onclick = () => setSpeed(+b.dataset.s));
$('#moodStat').onclick = () => world && showAnimals();
$('#guestStat').onclick = () => world && showZoo();
for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => SND.init(), true);
$('#bSound').onclick = () => setMute(!S.muted);
try { if (localStorage.getItem('wildacres.muted')) setMute(true); } catch { /* blocked */ }
$('#bUndo').onclick = undo; $('#bSave').onclick = () => saveGame(true); $('#bMenu').onclick = showMenu;
$('#bGrid').onclick = () => { S.grid = !S.grid; $('#bGrid').classList.toggle('on', S.grid); };
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
window.addEventListener('resize', resize);
window.addEventListener('beforeunload', () => { if (world) try { localStorage.setItem(LS_KEY, JSON.stringify(WD.serialize(world))); } catch { /* blocked */ } });
resize(); requestAnimationFrame(frame);
setTimeout(() => { if (!world && $('#modal').hidden) showStart(); }, 400);
window.__wildAcres = () => ({ world, S, SIM, GU, WD, SND, screenOf: (x, y) => { const [X, Y] = iso(x, y, groundZ(x, y)); return [(X - cam.x) * cam.z + cw / 2, (Y - cam.y) * cam.z + ch / 2]; } }); // handy for debugging in the console
