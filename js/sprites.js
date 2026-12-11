// Wild Acres: all art is drawn in code here and cached into canvases.
import { TW, TH, TERRAIN, PATHS, ITEM } from './defs.js';

const SC = 2; // supersample factor for crisp zoom

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const m = f < 0 ? 0 : 255, a = Math.abs(f);
  r = Math.round(r + (m - r) * a); g = Math.round(g + (m - g) * a); b = Math.round(b + (m - b) * a);
  return `rgb(${r},${g},${b})`;
}
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function diamond(g, w = TW, h = TH) { g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.lineTo(0, h / 2); g.closePath(); }

// ---------- terrain tiles ----------
function makeTile(t, seed, frame) {
  const c = canvas(TW * SC, TH * SC), g = c.getContext('2d');
  g.scale(SC, SC); diamond(g); g.clip();
  const [base, dk, lt] = t.top; const r = rng(seed);
  g.fillStyle = base; g.fillRect(0, 0, TW, TH);
  if (t.id === 'water') {
    const gr = g.createLinearGradient(0, 0, 0, TH); gr.addColorStop(0, lt); gr.addColorStop(1, dk);
    g.fillStyle = gr; g.fillRect(0, 0, TW, TH);
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
      const x = (r() * TW + frame * 4) % TW, y = r() * TH;
      g.beginPath(); g.moveTo(x - 5, y); g.quadraticCurveTo(x, y - 2, x + 5, y); g.stroke();
    }
    return c;
  }
  for (let i = 0; i < 70; i++) { g.fillStyle = r() < .5 ? dk : lt; g.fillRect(r() * TW, r() * TH, 1.5, 1.2); }
  if (t.id === 'grass' || t.id === 'forest' || t.id === 'savanna') {
    g.lineWidth = 1;
    const n = t.id === 'savanna' ? 26 : 18, len = t.id === 'savanna' ? 4 : 2.5;
    for (let i = 0; i < n; i++) {
      const x = r() * TW, y = r() * TH; g.strokeStyle = r() < .5 ? dk : lt;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 2, y - len); g.stroke();
    }
    if (t.id === 'forest') for (let i = 0; i < 10; i++) { g.fillStyle = r() < .5 ? '#6e5530' : '#8a6a3a'; g.beginPath(); g.ellipse(r() * TW, r() * TH, 1.6, 1, r() * 3, 0, 7); g.fill(); }
  }
  if (t.id === 'rock') { g.strokeStyle = 'rgba(60,58,52,.35)'; for (let i = 0; i < 3; i++) { const x = r() * TW, y = r() * TH; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 5, y + 2); g.lineTo(x + 8, y + 1); g.stroke(); } }
  if (t.id === 'snow') { g.fillStyle = 'rgba(140,170,200,.25)'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(r() * TW, r() * TH, 6, 2, 0, 0, 7); g.fill(); } }
  const gr = g.createLinearGradient(0, 0, 0, TH); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(1, 'rgba(0,0,0,.07)');
  g.fillStyle = gr; g.fillRect(0, 0, TW, TH);
  return c;
}
export const tileSprites = TERRAIN.map((t, ti) => {
  if (t.water) return [0, 1, 2, 3].map(f => makeTile(t, 99, f));
  return [0, 1, 2, 3].map(v => makeTile(t, ti * 31 + v * 7 + 1, 0));
});

function makePathTile(p) {
  const c = canvas(TW * SC, TH * SC), g = c.getContext('2d');
  g.scale(SC, SC); diamond(g); g.clip();
  g.fillStyle = p.base; g.fillRect(0, 0, TW, TH);
  const r = rng(p.id * 17);
  if (p.id === 3 || p.id === 2) {
    // brick / slab pattern along iso axes
    g.strokeStyle = p.id === 3 ? 'rgba(90,40,25,.45)' : 'rgba(90,85,75,.35)'; g.lineWidth = .8;
    const n = p.id === 3 ? 6 : 3;
    for (let i = 1; i < n; i++) {
      const f = i / n;
      g.beginPath(); g.moveTo(TW / 2 - f * TW / 2, f * TH / 2); g.lineTo(TW - f * TW / 2, TH / 2 + f * TH / 2); g.stroke();
      g.beginPath(); g.moveTo(TW / 2 + f * TW / 2, f * TH / 2); g.lineTo(f * TW / 2, TH / 2 + f * TH / 2); g.stroke();
    }
  }
  for (let i = 0; i < 60; i++) { g.fillStyle = p.dots[i % 2]; g.fillRect(r() * TW, r() * TH, 1.2, 1); }
  return c;
}
export const pathSprites = PATHS.map(p => p ? makePathTile(p) : null);

// ---------- drawing helpers for objects (origin = footprint centre on ground) ----------
const P = (gx, gy, z) => [(gx - gy) * TW / 2, (gx + gy) * TH / 2 - z];
function poly(g, pts, fill, stroke) {
  g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = .8; g.stroke(); }
}
// box centred at (cx,cy) in tiles, size sx*sy tiles, from z0 up h px
function box(g, cx, cy, sx, sy, z0, h, col, opt = {}) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z1 = z0 + h;
  const line = opt.line ?? 'rgba(0,0,0,.25)';
  let lc = opt.left || shade(col, .08), rc = opt.right || shade(col, -.18); if (MIRROR) [lc, rc] = [rc, lc];
  poly(g, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], lc, line);
  poly(g, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], rc, line);
  // wall finish: faint courses (boards or blocks) and darker grime near the ground
  if (h >= 8 && !opt.plain) {
    g.lineWidth = .5; g.strokeStyle = 'rgba(40,25,10,.14)'; g.beginPath();
    for (let z = z0 + 3; z < z1 - 1; z += 3.2) { g.moveTo(...P(x0, y1, z)); g.lineTo(...P(x1, y1, z)); g.lineTo(...P(x1, y0, z)); }
    g.stroke();
    for (const [a, b, c2] of [[P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z0 + 5)], [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z0 + 5)]]) {
      const gr = g.createLinearGradient(0, a[1], 0, a[1] - 5); gr.addColorStop(0, 'rgba(30,20,5,.22)'); gr.addColorStop(1, 'rgba(30,20,5,0)'); g.fillStyle = gr;
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c2); g.lineTo(c2[0] - (b[0] - a[0]), c2[1] - (b[1] - a[1])); g.closePath(); g.fill(); }
  }
  return { x0, x1, y0, y1, z0, z1 };
}
// quad on left face (y = y1) u along x, v along z
let BACK = false, MIRROR = false; // drawing the back side of a rotated building: no doors, windows or signs
function onLeft(g, b, u0, u1, v0, v1, fill) {
  if (BACK) return;
  const X = u => b.x0 + (b.x1 - b.x0) * u, Z = v => b.z0 + (b.z1 - b.z0) * v;
  poly(g, [P(X(u0), b.y1, Z(v0)), P(X(u1), b.y1, Z(v0)), P(X(u1), b.y1, Z(v1)), P(X(u0), b.y1, Z(v1))], fill);
}
function onRight(g, b, u0, u1, v0, v1, fill) {
  if (BACK) return;
  const Y = u => b.y1 - (b.y1 - b.y0) * u, Z = v => b.z0 + (b.z1 - b.z0) * v;
  poly(g, [P(b.x1, Y(u0), Z(v0)), P(b.x1, Y(u1), Z(v0)), P(b.x1, Y(u1), Z(v1)), P(b.x1, Y(u0), Z(v1))], fill);
}
function pyramid(g, b, rh, col, over = .08) {
  const x0 = b.x0 - over, x1 = b.x1 + over, y0 = b.y0 - over, y1 = b.y1 + over, z = b.z1, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const A = P(cx, cy, z + rh), L = 'rgba(0,0,0,.25)';
  poly(g, [P(x0, y0, z), P(x0, y1, z), A], shade(col, .1), L);
  poly(g, [P(x0, y0, z), P(x1, y0, z), A], shade(col, -.05), L);
  poly(g, [P(x0, y1, z), P(x1, y1, z), A], shade(col, MIRROR ? -.2 : .15), L);
  poly(g, [P(x1, y1, z), P(x1, y0, z), A], shade(col, MIRROR ? .15 : -.2), L);
}
function gable(g, b, rh, col, over = .1) {
  const x0 = b.x0 - over, x1 = b.x1 + over, y0 = b.y0 - over, y1 = b.y1 + over, z = b.z1, cy = (b.y0 + b.y1) / 2, L = 'rgba(0,0,0,.3)';
  poly(g, [P(x0, y0, z), P(x1, y0, z), P(x1, cy, z + rh), P(x0, cy, z + rh)], shade(col, -.1), L);
  poly(g, [P(b.x1, b.y1, z), P(b.x1, b.y0, z), P(b.x1, cy, z + rh)], shade(col === '#b8473a' ? '#e8dcc0' : '#e8dcc0', -.15), L);
  poly(g, [P(x0, y1, z), P(x1, y1, z), P(x1, cy, z + rh), P(x0, cy, z + rh)], shade(col, .12), L);
  // rows of shingles, with the odd lighter or darker tile, and a ridge cap
  const rows = Math.max(3, Math.round(rh / 3.2)), r = rng(Math.round(rh * 7 + (x1 - x0) * 13));
  g.lineWidth = .6;
  for (let i = 1; i < rows; i++) { const t = i / rows, yy = y1 + (cy - y1) * t, zz = z + rh * t; g.strokeStyle = 'rgba(40,15,5,.35)'; g.beginPath(); g.moveTo(...P(x0, yy, zz)); g.lineTo(...P(x1, yy, zz)); g.stroke();
    const n = Math.round((x1 - x0) * 5); for (let k = 0; k < n; k++) { const xx = x0 + (x1 - x0) * (k + (i % 2) * .5) / n; if (xx > x1) continue; g.beginPath(); g.moveTo(...P(xx, yy, zz)); g.lineTo(...P(xx, yy + (cy - y1) / rows, zz + rh / rows)); g.stroke();
      if (r() < .18) poly(g, [P(xx, yy, zz), P(Math.min(x1, xx + (x1 - x0) / n), yy, zz), P(Math.min(x1, xx + (x1 - x0) / n), yy + (cy - y1) / rows, zz + rh / rows), P(xx, yy + (cy - y1) / rows, zz + rh / rows)], r() < .5 ? 'rgba(255,240,220,.12)' : 'rgba(30,10,0,.14)'); } }
  g.strokeStyle = shade(col, -.35); g.lineWidth = 1.6; g.beginPath(); g.moveTo(...P(x0, cy, z + rh)); g.lineTo(...P(x1, cy, z + rh)); g.stroke();
}
// a long glass roof with metal ribs
function glassRoof(g, b, rh, glass, frame) {
  const o = .08, x0 = b.x0 - o, x1 = b.x1 + o, y0 = b.y0 - o, y1 = b.y1 + o, z = b.z1, cy = (b.y0 + b.y1) / 2, L = frame;
  poly(g, [P(x0, y0, z), P(x1, y0, z), P(x1, cy, z + rh), P(x0, cy, z + rh)], glass, L);
  poly(g, [P(b.x1, b.y1, z), P(b.x1, b.y0, z), P(b.x1, cy, z + rh)], glass, L);
  poly(g, [P(x0, y1, z), P(x1, y1, z), P(x1, cy, z + rh), P(x0, cy, z + rh)], glass, L);
  g.strokeStyle = frame; g.lineWidth = 1;
  for (let i = 1; i < 12; i++) { const x = x0 + (x1 - x0) * i / 12; g.beginPath(); g.moveTo(...P(x, y1, z)); g.lineTo(...P(x, cy, z + rh)); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.35)'; poly(g, [P(x0 + .3, y1 - .05, z + 2), P(x0 + 1.6, y1 - .05, z + 2), P(x0 + 1.6, cy + .2, z + rh - 2), P(x0 + .3, cy + .2, z + rh - 2)], 'rgba(255,255,255,.28)');
  g.lineWidth = 1.6; g.beginPath(); g.moveTo(...P(x0, cy, z + rh)); g.lineTo(...P(x1, cy, z + rh)); g.stroke();
}
function shadow(g, rx, ry = rx / 2, y = 0) { g.fillStyle = 'rgba(20,30,10,.22)'; g.beginPath(); g.ellipse(2, y, rx, ry, 0, 0, 7); g.fill(); }
function blob(g, x, y, r, light, dark) {
  const gr = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.15);
  gr.addColorStop(0, light); gr.addColorStop(1, dark);
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
// a leafy clump: bumpy outline, light from the upper left, little leaves scattered over it
function leafy(list) { const out = []; for (const [x, y, r] of list) { out.push([x, y, r]); const n = Math.max(6, Math.round(r * .9)); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + x * .3; out.push([x + Math.cos(a) * r * .82, y + Math.sin(a) * r * .82, r * .32]); } } return out; }
// A canopy built from hundreds of small leaf clusters, each lit by where it sits on its sphere of foliage:
// sunlit tops and left sides, deep shade underneath and inside, ragged edges where the clusters stick out.
const hex2rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
function blobs(g, list, light, dark, outline) {
  const L = hex2rgb(light), D = hex2rgb(dark), O = hex2rgb(outline), Lv = [-.45, -.7, .55], lm = Math.hypot(...Lv);
  const r = rng(Math.round(list[0][0] * 7 + list[0][1] * 13 + 99));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  // dark mass first so gaps between clusters read as depth, not holes
  for (const [x, y, rad] of list) { g.fillStyle = `rgba(${O[0]},${O[1]},${O[2]},.95)`; g.beginPath(); g.arc(x, y + rad * .08, rad * .92, 0, 7); g.fill(); }
  const leaves = [];
  for (const [x, y, rad] of list) {
    const n = Math.round(rad * rad * 1.15);
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.pow(r(), .65), nx = Math.cos(a) * d, ny = Math.sin(a) * d, nz = Math.sqrt(Math.max(0, 1 - d * d));
      const lit = Math.max(0, (nx * Lv[0] + ny * Lv[1] + nz * Lv[2]) / lm), ao = .55 + .45 * nz;
      const t = Math.min(1, Math.max(0, lit * ao * 1.15 + (r() - .5) * .22));
      leaves.push([x + nx * rad * 1.02, y + ny * rad * .98, nz + (r() - .5) * .3, t, .9 + r() * 1.3 + rad * .03]);
    }
  }
  leaves.sort((a, b) => a[2] - b[2]); // inner clusters first, outer (nearer the viewer) on top
  for (const [lx, ly, , t, sz] of leaves) {
    const c = t < .5 ? mix(O, D, t * 2) : mix(D, L, (t - .5) * 2), k = 2 + ((lx * 13 + ly * 7) | 0) % 3;
    g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
    for (let j = 0; j < k; j++) { const a = r() * Math.PI * 2; g.beginPath(); g.ellipse(lx + Math.cos(a) * sz * .7, ly + Math.sin(a) * sz * .5, sz * .75, sz * .42, a, 0, 7); g.fill(); }
    if (t > .78) { g.fillStyle = `rgba(255,255,220,${(t - .78) * .9})`; g.beginPath(); g.ellipse(lx - sz * .2, ly - sz * .2, sz * .4, sz * .22, -.6, 0, 7); g.fill(); }
  }
}
function trunk(g, x0, y0, x1, y1, w, col = '#6b4a2b') {
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, w1 = w * .62;
  const gr = g.createLinearGradient(x0 - w / 2, 0, x0 + w / 2, 0); gr.addColorStop(0, shade(col, .18)); gr.addColorStop(.4, col); gr.addColorStop(1, shade(col, -.45));
  g.fillStyle = gr; g.strokeStyle = shade(col, -.6); g.lineWidth = .7;
  g.beginPath(); g.moveTo(x0 + nx * w * .6, y0 + ny * w * .6); g.lineTo(x0 + nx * w / 2, y0 + ny * w / 2 - 1.5); g.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); g.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); g.lineTo(x0 - nx * w / 2, y0 - ny * w / 2 - 1.5); g.lineTo(x0 - nx * w * .6, y0 - ny * w * .6); g.closePath(); g.fill(); g.stroke();
  // bark: long wavy furrows running up the trunk, with lighter ridges between
  if (w > 2) { g.save(); g.clip(); const r = rng(Math.round(x0 * 31 + y1 * 17 + w * 5)), n = Math.max(2, Math.round(w * .9));
    for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5 + (r() - .5) * .1; g.strokeStyle = `rgba(25,12,4,${.28 + r() * .2})`; g.lineWidth = .45 + r() * .35; g.beginPath();
      for (let t = 0; t <= 1.001; t += .1) { const ww = w + (w1 - w) * t, px = x0 + dx * t + nx * ww * u + Math.sin(t * 9 + i) * .35, py = y0 + dy * t + ny * ww * u; t ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
    for (let i = 0; i < w * d * .12; i++) { const t = r(), u = r() - .5, ww = w + (w1 - w) * t; g.fillStyle = r() < .5 ? 'rgba(255,240,210,.12)' : 'rgba(20,10,0,.22)'; g.fillRect(x0 + dx * t + nx * ww * u, y0 + dy * t + ny * ww * u, .7, 1.4); }
    g.restore(); }
}
function sign(g, x, y, w, h, bg, fg, text, size = 7) {
  if (BACK) return;
  if (MIRROR) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.translate(-x, 0); MIRROR = false; sign(g, x, y, w, h, bg, fg, text, size); MIRROR = true; g.restore(); return; }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - w / 2 + 1, y + 1, w, h);
  g.fillStyle = bg; g.fillRect(x - w / 2, y, w, h);
  g.fillStyle = fg; g.font = `800 ${size}px Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + h / 2 + .5);
}

const DRAW = {
  oak(g) { shadow(g, 15, 7); trunk(g, 0, 0, 0, -22, 6); trunk(g, 0, -16, -6, -26, 3); blobs(g, [[0, -38, 15], [-12, -30, 11], [12, -30, 11], [-7, -46, 11], [8, -45, 10]], '#8fcb5a', '#3d7a29', '#2c5a1f'); },
  pine(g) {
    shadow(g, 11, 5); trunk(g, 0, 0, 0, -14, 4.5, '#5c3d22');
    const r = rng(77), tiers = [[-6, 15, 17], [-16, 12.5, 16], [-26, 9.5, 14], [-35, 6.5, 12], [-42, 3.5, 9]];
    for (const [y, w, h] of tiers) {
      // drooping skirt of branches: dark mass, then needle sprays lit from the upper left
      g.fillStyle = '#16351d'; g.beginPath(); g.moveTo(0, y - h); g.quadraticCurveTo(-w * .55, y - h * .35, -w, y + 2); g.quadraticCurveTo(0, y + 5.5, w, y + 2); g.quadraticCurveTo(w * .55, y - h * .35, 0, y - h); g.fill();
      for (let i = 0; i < w * h * .55; i++) {
        const t = Math.sqrt(r()), side = r() * 2 - 1, px = side * w * t * .95, py = y - h + h * t + Math.abs(side) * 2 * t + (r() - .5) * 2;
        const lit = Math.max(0, Math.min(1, .55 - side * .45 - (1 - t) * .1 + (r() - .5) * .35));
        const c = [Math.round(28 + lit * 70), Math.round(70 + lit * 95), Math.round(40 + lit * 50)];
        g.strokeStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.lineWidth = .7; g.lineCap = 'round';
        const a = Math.PI / 2 + side * .9 + (r() - .5) * .5, l = 1.6 + r() * 1.8; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * l * Math.sign(side || 1), py + Math.sin(a) * l); g.stroke();
      }
    }
  },
  palm(g) {
    shadow(g, 12, 5);
    { const at = t => [Math.sin(t * 1.4) * 8, -t * 52], wd = t => 3.6 - t * 1.3; g.beginPath();
      for (let i = 0; i <= 20; i++) { const t = i / 20, [x, y] = at(t); i ? g.lineTo(x - wd(t), y) : g.moveTo(x - wd(t), y); }
      for (let i = 20; i >= 0; i--) { const t = i / 20, [x, y] = at(t); g.lineTo(x + wd(t), y); } g.closePath();
      const gr = g.createLinearGradient(-4, 0, 12, 0); gr.addColorStop(0, '#b0905e'); gr.addColorStop(.5, '#8a6a3f'); gr.addColorStop(1, '#5a4226'); g.fillStyle = gr; g.fill(); g.strokeStyle = '#4a361f'; g.lineWidth = .6; g.stroke();
      // the rough rings left by old fronds
      g.lineWidth = .7; for (let i = 1; i < 26; i++) { const t = i / 26, [x, y] = at(t), w = wd(t); g.strokeStyle = i % 2 ? 'rgba(50,30,10,.45)' : 'rgba(230,200,150,.25)'; g.beginPath(); g.moveTo(x - w, y + .4); g.quadraticCurveTo(x, y + 1.6, x + w, y + .2); g.stroke(); } }
    const tx = Math.sin(1.4) * 8, ty = -52;
    g.lineCap = 'round';
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * Math.PI * 2 + .2, dx = Math.cos(a) * 23, dy = Math.sin(a) * 9, cx = tx + dx * .6, cy = ty + dy * .6 - 10, ex = tx + dx, ey = ty + dy + 8;
      const col = Math.sin(a) > 0 ? '#5fb04c' : '#3c8a37';
      for (let i = 1; i <= 12; i++) { const t = i / 13, px = (1 - t) ** 2 * tx + 2 * (1 - t) * t * cx + t * t * ex, py = (1 - t) ** 2 * ty + 2 * (1 - t) * t * cy + t * t * ey, l = 6 * (1 - t * .6);
        g.strokeStyle = col; g.lineWidth = 1.3; g.beginPath(); g.moveTo(px, py); g.lineTo(px - dy * .12 + 1, py + l); g.moveTo(px, py); g.lineTo(px + dy * .12 - 1, py + l * .8); g.stroke(); }
      g.strokeStyle = '#2f6b2a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
    }
    g.fillStyle = '#6b4b25'; g.beginPath(); g.arc(tx - 2, ty + 3, 2.4, 0, 7); g.arc(tx + 2, ty + 4, 2.4, 0, 7); g.fill();
  },
  acacia(g) {
    shadow(g, 20, 7); trunk(g, 0, 0, 0, -24, 4); trunk(g, 0, -22, -12, -38, 2.5); trunk(g, 0, -22, 11, -39, 2.5); trunk(g, 0, -26, 2, -40, 2);
    g.save(); g.translate(0, -42); g.scale(1, .42);
    blobs(g, [[-14, 0, 13], [0, -4, 15], [14, 0, 13], [-4, 8, 12], [8, 8, 11]], '#9cc457', '#4a7a2a', '#2f5a1c'); g.restore();
  },
  baobab(g) {
    shadow(g, 16, 7);
    const gr = g.createLinearGradient(-9, 0, 9, 0); gr.addColorStop(0, '#b39a7c'); gr.addColorStop(1, '#7d6650');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-10, 0); g.quadraticCurveTo(-13, -20, -6, -38); g.lineTo(6, -38); g.quadraticCurveTo(13, -20, 10, 0); g.closePath(); g.fill();
    for (const [x, y] of [[-12, -50], [-4, -54], [6, -52], [13, -47]]) trunk(g, 0, -36, x, y, 3, '#8f7860');
    blobs(g, [[-13, -52, 6], [-3, -56, 7], [7, -54, 6], [14, -49, 5]], '#8bb256', '#4c7a2d', '#3a5f22');
  },
  jungle(g) {
    shadow(g, 16, 7); trunk(g, 0, 0, 0, -44, 5, '#5a4632');
    g.strokeStyle = '#4d8a3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2, -10); g.quadraticCurveTo(4, -22, -2, -34); g.stroke();
    blobs(g, [[0, -52, 13], [-14, -46, 10], [14, -46, 10], [0, -62, 9]], '#5fae4a', '#1f5e2a', '#164a20');
  },
  bamboo(g) {
    shadow(g, 10, 5);
    for (const [x, h, c] of [[-6, 46, '#7fb04a'], [-1, 54, '#93c25a'], [5, 44, '#6f9e3f'], [2, 36, '#86b850'], [-9, 32, '#6f9e3f']]) {
      g.strokeStyle = c; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 1, -h); g.stroke();
      g.strokeStyle = 'rgba(40,70,20,.6)'; g.lineWidth = 1; for (let y = -8; y > -h; y -= 9) { g.beginPath(); g.moveTo(x - 1.5, y); g.lineTo(x + 1.5, y); g.stroke(); }
      g.fillStyle = '#5c9a3a'; g.beginPath(); g.ellipse(x + 4, -h + 4, 5, 1.6, -.5, 0, 7); g.fill(); g.beginPath(); g.ellipse(x - 3, -h + 9, 5, 1.6, .5, 0, 7); g.fill();
    }
  },
  bush(g) { shadow(g, 13, 6); blobs(g, [[-7, -6, 7], [7, -6, 7], [0, -10, 9]], '#86c256', '#3f7a2c', '#2d5d1f'); },
  fern(g) {
    shadow(g, 10, 4); g.lineCap = 'round';
    for (let k = 0; k < 9; k++) { const a = Math.PI + k / 8 * Math.PI, cx = Math.cos(a) * 8, cy = -14, ex = Math.cos(a) * 15, ey = Math.sin(a) * -4 - 5, col = k % 2 ? '#3d8b3a' : '#5bab4c';
      for (let i = 1; i <= 9; i++) { const t = i / 10, px = 2 * (1 - t) * t * cx + t * t * ex, py = (1 - t) ** 2 * -2 + 2 * (1 - t) * t * cy + t * t * ey, l = 3.2 * (1 - t * .7); g.fillStyle = col; g.beginPath(); g.ellipse(px, py - l * .3, l, l * .45, a + 1.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(px, py + l * .3, l, l * .45, a - 1.2, 0, 7); g.fill(); }
      g.strokeStyle = '#285f26'; g.lineWidth = .8; g.beginPath(); g.moveTo(0, -2); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke(); }
  },
  flowers(g) {
    shadow(g, 12, 5); blobs(g, [[-6, -6, 7], [6, -6, 7], [0, -11, 8]], '#7cbc52', '#3c752a', '#2d5d1f');
    const r = rng(5); for (let i = 0; i < 13; i++) { const x = (r() - .5) * 20, y = -4 - r() * 13, col = ['#f48fb1', '#fff2a8', '#ffffff', '#f06292', '#c99cf0'][i % 5];
      g.fillStyle = col; for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.1, 1.2, .9, a, 0, 7); g.fill(); } g.fillStyle = '#f7b733'; g.beginPath(); g.arc(x, y, .8, 0, 7); g.fill(); }
  },
  tallgrass(g) {
    shadow(g, 12, 5); const r = rng(9); g.lineCap = 'round';
    for (let i = 0; i < 30; i++) { const x = (r() - .5) * 22, y = (r() - .5) * 8; g.strokeStyle = ['#c8b25a', '#a8943f', '#dccb7a', '#8ea24a'][i % 4]; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 1, y - 8, x + (r() - .5) * 8, y - 14 - r() * 6); g.stroke(); }
  },
  reeds(g) {
    shadow(g, 10, 4); const r = rng(3); g.lineCap = 'round';
    for (let i = 0; i < 14; i++) { const x = (r() - .5) * 18, h = 16 + r() * 14; g.strokeStyle = '#6f8f3a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 2, -h); g.stroke(); if (i % 3 === 0) { g.fillStyle = '#6b4a2b'; g.beginPath(); g.ellipse(x + 2, -h + 2, 1.8, 4, 0, 0, 7); g.fill(); } }
  },
  cactus(g) {
    shadow(g, 9, 4);
    const col = (x, y, w, h) => { const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0); gr.addColorStop(0, '#79b155'); gr.addColorStop(1, '#3e7432'); g.fillStyle = gr; g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, w / 2); g.fill(); };
    g.strokeStyle = '#24501f'; g.lineWidth = 2.2; for (const [x, y, w, h] of [[0, 0, 9, 38], [-9, -14, 6, 16], [9, -20, 6, 14]]) { g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, w / 2); g.stroke(); }
    col(0, 0, 9, 38); col(-9, -14, 6, 16); col(9, -20, 6, 14);
    g.strokeStyle = 'rgba(30,70,25,.5)'; g.lineWidth = .6; for (const x of [-2, 2]) { g.beginPath(); g.moveTo(x, -2); g.lineTo(x, -35); g.stroke(); }
    g.fillStyle = '#f4f0d8'; const sr = rng(4); for (let i = 0; i < 24; i++) g.fillRect((sr() - .5) * 8, -sr() * 36, .7, .7);
    g.fillStyle = '#579a44'; g.fillRect(-9, -17, 6, 4); g.fillRect(3, -23, 6, 4);
    g.fillStyle = '#f58bb3'; g.beginPath(); g.arc(0, -38, 2.5, 0, 7); g.fill();
  },
  rock(g) {
    shadow(g, 12, 5);
    poly(g, [[-12, -2], [-9, -10], [-2, -14], [8, -12], [12, -4], [6, 2], [-6, 2]], '#8d8a80', '#4a4842');
    poly(g, [[-9, -10], [-2, -14], [8, -12], [3, -7], [-5, -6]], '#b3b0a5');
    poly(g, [[8, -12], [12, -4], [6, 2], [3, -7]], '#6f6c63');
  },
  boulder(g) {
    shadow(g, 18, 8);
    poly(g, [[-18, -2], [-15, -16], [-6, -26], [8, -25], [17, -14], [18, -2], [8, 5], [-10, 5]], '#8a867b', '#48463f');
    poly(g, [[-15, -16], [-6, -26], [8, -25], [4, -14], [-8, -12]], '#b0ac9f');
    poly(g, [[8, -25], [17, -14], [18, -2], [8, 5], [4, -14]], '#6b675d');
    poly(g, [[6, 4], [14, -2], [20, 2], [14, 7]], '#7d796e', '#48463f');
    { const r = rng(8); for (let i = 0; i < 30; i++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.3)' : 'rgba(40,38,30,.3)'; g.fillRect((r() - .5) * 30, -r() * 24, .9, .8); } g.fillStyle = 'rgba(110,140,60,.55)'; g.beginPath(); g.ellipse(-8, -20, 5, 2, -.4, 0, 7); g.fill(); }
  },
  icerock(g) {
    shadow(g, 14, 6);
    poly(g, [[-14, 0], [-11, -14], [-2, -22], [10, -18], [14, -4], [6, 4], [-8, 4]], '#a9c6d8', '#5f7f94');
    poly(g, [[-11, -14], [-2, -22], [10, -18], [3, -10], [-6, -9]], '#f4f9fc');
    poly(g, [[10, -18], [14, -4], [6, 4], [3, -10]], '#7fa2b8');
  },
  log(g) {
    shadow(g, 16, 5);
    g.save(); g.transform(1, .5, 0, 1, 0, 0);
    const gr = g.createLinearGradient(0, -12, 0, 0); gr.addColorStop(0, '#9c7246'); gr.addColorStop(1, '#5e4024');
    g.fillStyle = gr; g.fillRect(-14, -9, 26, 9);
    g.fillStyle = '#c9a26c'; g.beginPath(); g.ellipse(12, -4.5, 3, 4.5, 0, 0, 7); g.fill();
    g.strokeStyle = '#8a6a40'; g.beginPath(); g.ellipse(12, -4.5, 1.6, 2.6, 0, 0, 7); g.stroke();
    g.restore();
  },

  bench(g) {
    shadow(g, 12, 5);
    const f = BACK ? -1 : 1; // turned around: the backrest is on the near side
    for (const x of [-.25, .25]) box(g, x, .08 * f, .05, .2, 0, 6, '#3d3d3d');
    if (BACK) { box(g, 0, -.05, .7, .25, 6, 2, '#a5733f'); box(g, 0, .1, .7, .06, 6, 9, '#8f6233'); }
    else { box(g, 0, .05, .7, .25, 6, 2, '#a5733f'); box(g, 0, -.1, .7, .06, 6, 9, '#8f6233'); }
  },
  trash(g) {
    shadow(g, 7, 3);
    const gr = g.createLinearGradient(-6, 0, 6, 0); gr.addColorStop(0, '#3f8a52'); gr.addColorStop(1, '#245a33');
    g.fillStyle = gr; g.fillRect(-6, -16, 12, 16); g.beginPath(); g.ellipse(0, 0, 6, 3, 0, 0, Math.PI); g.fill();
    g.fillStyle = '#1d4a29'; g.beginPath(); g.ellipse(0, -16, 6.5, 3.2, 0, 0, 7); g.fill();
    g.fillStyle = '#2f6e40'; g.beginPath(); g.ellipse(0, -18, 5, 2.4, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(-1, -11, 2, 4);
  },
  lamp(g) {
    shadow(g, 6, 3); g.fillStyle = '#2d2f33'; g.fillRect(-1.2, -44, 2.4, 44); g.fillRect(-3, -3, 6, 3);
    g.fillStyle = 'rgba(255,230,150,.3)'; g.beginPath(); g.arc(0, -46, 8, 0, 7); g.fill();
    g.fillStyle = '#fff4c4'; g.beginPath(); g.arc(0, -46, 3.6, 0, 7); g.fill();
    g.fillStyle = '#2d2f33'; poly(g, [[-5, -49], [5, -49], [2, -53], [-2, -53]], '#2d2f33');
  },
  flowerbed(g) {
    const b = box(g, 0, 0, .8, .8, 0, 5, '#8c6a49'); poly(g, [P(b.x0 + .05, b.y0 + .05, 5), P(b.x1 - .05, b.y0 + .05, 5), P(b.x1 - .05, b.y1 - .05, 5), P(b.x0 + .05, b.y1 - .05, 5)], '#4a3424');
    const r = rng(11); for (let i = 0; i < 26; i++) { const [x, y] = P((r() - .5) * .7, (r() - .5) * .7, 6); g.fillStyle = '#3f7a2c'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); g.fillStyle = ['#ff6f91', '#ffd24c', '#ffffff', '#b57cff', '#ff9a3c'][i % 5]; g.beginPath(); g.arc(x, y - 2, 1.7, 0, 7); g.fill(); }
  },
  burger(g) {
    shadow(g, 20, 9);
    const b = box(g, 0, 0, .78, .78, 0, 24, '#f1e6cf');
    onLeft(g, b, .12, .88, .35, .8, '#3a2a20'); onLeft(g, b, .1, .9, .3, .37, '#b9472f');
    onRight(g, b, 0, 1, 0, .25, '#c9503a');
    for (let i = 0; i < 6; i++) { const u0 = i / 6, u1 = (i + 1) / 6; const x0 = b.x0 + (b.x1 - b.x0) * u0, x1 = b.x0 + (b.x1 - b.x0) * u1; poly(g, [P(x0, b.y1, 20), P(x1, b.y1, 20), P(x1, b.y1 + .2, 14), P(x0, b.y1 + .2, 14)], i % 2 ? '#fff' : '#d9412f', 'rgba(0,0,0,.2)'); }
    const [sx, sy] = P(0, 0, 24); g.fillStyle = '#555'; g.fillRect(sx - 1, sy - 14, 2, 14);
    g.fillStyle = '#e4a24a'; g.beginPath(); g.ellipse(sx, sy - 22, 10, 6, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#5a2e1a'; g.fillRect(sx - 10, sy - 22, 20, 3); g.fillStyle = '#6cbf45'; g.fillRect(sx - 11, sy - 19.5, 22, 1.5);
    g.fillStyle = '#e4a24a'; g.beginPath(); g.roundRect(sx - 10, sy - 18, 20, 4, 2); g.fill();
  },
  drinks(g) {
    shadow(g, 20, 9);
    const b = box(g, 0, 0, .78, .78, 0, 24, '#e9f2f6');
    onLeft(g, b, .12, .88, .35, .8, '#1f2d3a'); onLeft(g, b, .1, .9, .3, .37, '#2b79b8');
    onRight(g, b, 0, 1, 0, .25, '#2b79b8');
    for (let i = 0; i < 6; i++) { const x0 = b.x0 + (b.x1 - b.x0) * i / 6, x1 = b.x0 + (b.x1 - b.x0) * (i + 1) / 6; poly(g, [P(x0, b.y1, 20), P(x1, b.y1, 20), P(x1, b.y1 + .2, 14), P(x0, b.y1 + .2, 14)], i % 2 ? '#fff' : '#2f86c9', 'rgba(0,0,0,.2)'); }
    const [sx, sy] = P(0, 0, 24); g.fillStyle = '#555'; g.fillRect(sx - 1, sy - 12, 2, 12);
    poly(g, [[sx - 7, sy - 30], [sx + 7, sy - 30], [sx + 5, sy - 12], [sx - 5, sy - 12]], '#e84d3d', 'rgba(0,0,0,.3)');
    g.fillStyle = '#fff'; g.fillRect(sx - 6, sy - 24, 12, 3); g.strokeStyle = '#333'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx + 2, sy - 30); g.lineTo(sx + 5, sy - 36); g.stroke();
  },
  icecream(g) {
    shadow(g, 16, 7);
    const b = box(g, 0, 0, .7, .45, 4, 14, '#fbe7ef');
    onLeft(g, b, 0, 1, .55, .75, '#f08cb2');
    for (const [x, y] of [[-.25, .2], [.25, .2], [.25, -.2]]) { const [px, py] = P(x, y, 0); g.fillStyle = '#333'; g.beginPath(); g.arc(px, py - 3, 3.2, 0, 7); g.fill(); }
    const [px, py] = P(0, 0, 18); g.fillStyle = '#666'; g.fillRect(px - .8, py - 16, 1.6, 16);
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#fff' : '#f07aa8'; g.beginPath(); g.moveTo(px, py - 24); g.arc(px, py - 16, 12, Math.PI + i * Math.PI / 6, Math.PI + (i + 1) * Math.PI / 6); g.closePath(); g.fill(); }
  },
  vending(g) {
    shadow(g, 12, 6);
    const b = box(g, 0, -.05, .42, .32, 0, 30, '#d8343a', { top: '#b82a30' });
    onLeft(g, b, .1, .62, .3, .9, '#1d2733');
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const cols = ['#f6c453', '#7cc4ef', '#8fd16a', '#f08cb2']; onLeft(g, b, .14 + c * .16, .14 + c * .16 + .12, .78 - r * .13, .78 - r * .13 + .07, cols[(r + c) % 4]); }
    onLeft(g, b, .7, .9, .5, .72, '#e9edf0'); onLeft(g, b, .72, .88, .2, .28, '#1d2733');
    onLeft(g, b, .1, .62, .9, .96, '#ffffff');
    if (!BACK) { const [x0, y0] = P(b.x0 + .02, b.y1, 27); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + 4, y0 + 2); g.lineTo(x0 + 4, y0 + 20); g.lineTo(x0, y0 + 18); g.fill(); }
  },
  restaurant(g) {
    shadow(g, 58, 26);
    // patio in front: paving, tables with umbrellas
    poly(g, [P(-1.5, .25, 0), P(1.5, .25, 0), P(1.5, 1, 0), P(-1.5, 1, 0)], '#d9c9a6', 'rgba(0,0,0,.15)');
    const b = box(g, 0, -.35, 2.9, 1.25, 0, 32, '#f3e3c4');
    onLeft(g, b, .44, .56, 0, .7, '#6b3d22');
    for (const u of [.08, .22, .7, .84]) onLeft(g, b, u, u + .1, .3, .72, '#f6e7a8');
    onRight(g, b, .2, .45, .3, .72, '#f6e7a8'); onRight(g, b, .55, .8, .3, .72, '#f6e7a8');
    for (let i = 0; i < 10; i++) { const x0 = b.x0 + (b.x1 - b.x0) * i / 10, x1 = b.x0 + (b.x1 - b.x0) * (i + 1) / 10; if (!BACK) poly(g, [P(x0, b.y1, 26), P(x1, b.y1, 26), P(x1, b.y1 + .22, 19), P(x0, b.y1 + .22, 19)], i % 2 ? '#fff' : '#2f7a4a', 'rgba(0,0,0,.2)'); }
    gable(g, b, 20, '#7a3a2a');
    g.save(); const [tx, ty] = P(0, b.y1 + .02, 30); g.translate(tx, ty); g.transform(1, .5, 0, 1, 0, 0); sign(g, 0, -7, 52, 11, '#2d5a35', '#fff3c4', 'RESTAURANT', 7); g.restore();
    for (const [x, y, c] of [[-.95, .65, '#e84d3d'], [0, .7, '#f6c453'], [.95, .65, '#2f86c9']]) {
      const [px, py] = P(x, y, 0);
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(px + 2, py, 9, 4, 0, 0, 7); g.fill();
      for (const [cx, cy] of [[-6, 1], [6, 1]]) { g.fillStyle = '#7a5530'; g.fillRect(px + cx - 1.5, py + cy - 5, 3, 5); }
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(px, py - 7, 5.5, 2.6, 0, 0, 7); g.fill(); g.fillStyle = '#8a8a8a'; g.fillRect(px - .6, py - 7, 1.2, 7);
      g.fillStyle = '#666'; g.fillRect(px - .5, py - 22, 1, 15);
      for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#fff' : c; g.beginPath(); g.moveTo(px, py - 26); g.arc(px, py - 19, 11, Math.PI + k * Math.PI / 6, Math.PI + (k + 1) * Math.PI / 6); g.closePath(); g.fill(); }
    }
  },
  // indoor exhibits, 6x2: a long hall with a glass roof
  reptiles(g) {
    shadow(g, 104, 40);
    const b = box(g, 0, 0, 5.8, 1.7, 0, 26, '#d8b98a', { top: '#c9a877' });
    // stone base and big viewing windows full of jungle
    onLeft(g, b, 0, 1, 0, .16, '#9c8463');
    for (const u of [.05, .23, .6, .78]) { onLeft(g, b, u, u + .15, .28, .82, '#2f5a3a'); onLeft(g, b, u + .01, u + .14, .3, .55, '#4f8a4c'); onLeft(g, b, u + .02, u + .06, .3, .7, '#6fae5a'); }
    onLeft(g, b, .43, .57, 0, .72, '#4a2f1c'); onLeft(g, b, .44, .56, .02, .66, '#2a1c12');
    onRight(g, b, .2, .8, .3, .8, '#2f5a3a');
    // a painted snake winding along the wall
    if (!BACK) { g.strokeStyle = '#3f8f3a'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i <= 30; i++) { const u = .02 + i / 30 * .96, [px, py] = P(b.x0 + (b.x1 - b.x0) * u, b.y1, 4.5 + Math.sin(i * .9) * 1.6); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
      g.strokeStyle = '#e9d65a'; g.lineWidth = 1; g.setLineDash([2, 3]); g.stroke(); g.setLineDash([]); const [hx, hy] = P(b.x1 - .05, b.y1, 5); g.fillStyle = '#3f8f3a'; g.beginPath(); g.ellipse(hx, hy, 3.2, 2.2, 0, 0, 7); g.fill(); }
    glassRoof(g, b, 16, 'rgba(170,215,205,.75)', '#5f7d78');
    g.save(); const [tx, ty] = P(0, b.y1 + .02, 30); g.translate(tx, ty); g.transform(1, .5, 0, 1, 0, 0); sign(g, 0, -8, 62, 12, '#3f6b2f', '#f3e7a8', 'REPTILE HOUSE', 7); g.restore();
    // a rock and a small palm by the door
    const [rx, ry] = P(-.6, 1.05, 0); g.fillStyle = '#8d8676'; g.beginPath(); g.ellipse(rx, ry - 2, 7, 4, 0, 0, 7); g.fill(); g.fillStyle = '#a8a190'; g.beginPath(); g.ellipse(rx - 1.5, ry - 3.5, 4, 2, 0, 0, 7); g.fill();
    const [lx, ly] = P(.7, 1.05, 0); g.fillStyle = '#2f8a3c'; g.beginPath(); g.ellipse(lx, ly - 2, 6, 2.4, -.2, 0, 7); g.fill(); g.fillStyle = '#6a8a3c'; g.beginPath(); g.ellipse(lx + 3, ly - 3, 2.6, 1.4, 0, 0, 7); g.fill();
  },
  // a bird house: open inside under a glass roof, so you see the trees and birds over the front walls
  aviary(g) {
    shadow(g, 56, 26);
    const sx = 2.8, sy = 2.8, x0 = -sx / 2, x1 = sx / 2, y0 = -sy / 2, y1 = sy / 2, H = 20, L = 'rgba(0,0,0,.25)', wall = '#e9e2cf';
    // floor: grass and a little pond
    poly(g, [P(x0, y0, 0), P(x1, y0, 0), P(x1, y1, 0), P(x0, y1, 0)], '#7fb04f', L);
    { const [px, py] = P(.45, -.35, 0); g.fillStyle = '#5aa7c9'; g.beginPath(); g.ellipse(px, py, 13, 5.5, 0, 0, 7); g.fill(); }
    // back walls, seen from inside
    poly(g, [P(x0, y0, 0), P(x1, y0, 0), P(x1, y0, H), P(x0, y0, H)], shade(wall, -.12), L);
    poly(g, [P(x0, y0, 0), P(x0, y1, 0), P(x0, y1, H), P(x0, y0, H)], shade(wall, -.05), L);
    // trees and birds inside
    for (const [x, y, k] of [[-.8, -.7, .75], [.7, -.85, .65], [-.85, .35, .6], [.1, -.1, .78], [.75, .5, .55]]) { const [tx, ty] = P(x, y, 0); trunk(g, tx, ty, tx, ty - 24 * k, 4 * k); blobs(g, [[tx, ty - 32 * k, 11 * k], [tx - 8 * k, ty - 26 * k, 8 * k], [tx + 8 * k, ty - 26 * k, 8 * k]], '#9fd46a', '#3f7d2e', '#2c5a1f'); }
    const bird = (gx, gy, z, c, w, fly) => { const [x, y] = P(gx, gy, z); g.fillStyle = c; g.beginPath(); g.ellipse(x, y, 3.4, 2.1, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 2.8, y - 1.4, 1.6, 0, 7); g.fill(); g.fillStyle = '#f2c94c'; g.beginPath(); g.moveTo(x + 4.2, y - 1.6); g.lineTo(x + 6.2, y - 1); g.lineTo(x + 4.2, y - .5); g.fill();
      g.fillStyle = w; g.beginPath(); if (fly) { g.moveTo(x - 1, y - 1); g.lineTo(x - 4.5, y - 6.5); g.lineTo(x + 1.5, y - 1.5); } else g.ellipse(x - 1, y, 2, 1.2, .3, 0, 7); g.fill(); };
    bird(-.8, -.7, 34, '#e8433a', '#2f6fd0', false); bird(.7, -.85, 30, '#2fa84f', '#f2c94c', false); bird(-.3, .2, 44, '#2f86e0', '#f2c94c', true);
    bird(.4, .1, 38, '#f28c28', '#e8433a', true); bird(.1, -.1, 31, '#1d1d1d', '#f6f0e0', false); bird(.6, .55, 46, '#e85a9a', '#ffffff', true);
    // front walls with windows and a door
    const b = { x0, x1, y0, y1, z0: 0, z1: H };
    let lc = shade(wall, .08), rc = shade(wall, -.18); if (MIRROR) [lc, rc] = [rc, lc];
    poly(g, [P(x0, y1, 0), P(x1, y1, 0), P(x1, y1, H), P(x0, y1, H)], lc, L);
    poly(g, [P(x1, y1, 0), P(x1, y0, 0), P(x1, y0, H), P(x1, y1, H)], rc, L);
    onLeft(g, b, 0, 1, 0, .16, '#7a8a6a'); onRight(g, b, 0, 1, 0, .16, '#7a8a6a');
    for (const u of [.06, .66]) onLeft(g, b, u, u + .28, .3, .85, '#bfe0e6');
    for (const u of [.08, .4, .72]) onRight(g, b, u, u + .2, .3, .85, '#bfe0e6');
    onLeft(g, b, .4, .6, 0, .78, '#4a2f1c'); onLeft(g, b, .41, .59, .02, .72, '#2a1c12');
    // glass roof: clear panes on a frame
    glassRoof(g, b, 34, 'rgba(200,235,240,.18)', '#55706e');
    g.save(); const [sx2, sy2] = P(0, y1 + .02, H + 4); g.translate(sx2, sy2); g.transform(1, .5, 0, 1, 0, 0); sign(g, 0, -8, 40, 12, '#2f6fd0', '#fff3c4', 'AVIARY', 7); g.restore();
  },
  // a long pool sunk into the ground: stone edging, inner walls going down, dark water, lilies. The koi swim in game.js
  koi(g) {
    const hw = ITEM.koi.w / 2 - .08, K = hw / 4.92, x0 = -hw, x1 = hw, y0 = -.92, y1 = .92, i = .3, a0 = x0 + i, a1 = x1 - i, b0 = y0 + i, b1 = y1 - i, D = 9, Wz = -4;
    // stone edging (a ring around the opening)
    g.fillStyle = '#c9c2b2'; g.beginPath();
    for (const [u, v] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) g.lineTo(...P(u, v, 0));
    g.closePath(); g.moveTo(...P(a0, b0, 0)); g.lineTo(...P(a0, b1, 0)); g.lineTo(...P(a1, b1, 0)); g.lineTo(...P(a1, b0, 0)); g.closePath(); g.fill('evenodd');
    // coping stones
    g.strokeStyle = 'rgba(90,80,65,.35)'; g.lineWidth = .7; g.beginPath();
    for (let k = 0, NK = Math.round(ITEM.koi.w * 2); k <= NK; k++) { const u = x0 + (x1 - x0) * k / NK; g.moveTo(...P(u, y0, 0)); g.lineTo(...P(Math.min(a1, Math.max(a0, u)), b0, 0)); g.moveTo(...P(u, y1, 0)); g.lineTo(...P(Math.min(a1, Math.max(a0, u)), b1, 0)); }
    for (const v of [y0, 0, y1]) { g.moveTo(...P(x0, v, 0)); g.lineTo(...P(a0, Math.min(b1, Math.max(b0, v)), 0)); g.moveTo(...P(x1, v, 0)); g.lineTo(...P(a1, Math.min(b1, Math.max(b0, v)), 0)); }
    g.stroke();
    // the opening: water reaches under the near lip
    poly(g, [P(a0, b0, 0), P(a1, b0, 0), P(a1, b1, 0), P(a0, b1, 0)], '#2d6f7e');
    // the far inner walls, going down into the ground
    poly(g, [P(a0, b0, 0), P(a1, b0, 0), P(a1, b0, -D), P(a0, b0, -D)], '#7d7566');
    poly(g, [P(a0, b0, 0), P(a0, b1, 0), P(a0, b1, -D), P(a0, b0, -D)], '#6b6456');
    g.strokeStyle = 'rgba(40,35,25,.35)'; g.beginPath(); for (let k = 1, NK = Math.round(ITEM.koi.w * 1.6); k < NK; k++) { const u = a0 + (a1 - a0) * k / NK; g.moveTo(...P(u, b0, 0)); g.lineTo(...P(u, b0, -D)); } g.stroke();
    // water
    const [wx0, wy0] = P(a0, b0, Wz), [wx1, wy1] = P(a1, b1, Wz), gr = g.createLinearGradient(wx0, wy0, wx1, wy1); gr.addColorStop(0, '#2d6f7e'); gr.addColorStop(1, '#3f8f8a');
    poly(g, [P(a0, b0, Wz), P(a1, b0, Wz), P(a1, b1, Wz), P(a0, b1, Wz)], gr);
    // a dark band where the water meets the far walls, and pale reflections
    g.fillStyle = 'rgba(10,30,35,.35)'; g.beginPath(); g.moveTo(...P(a0, b1, Wz)); g.lineTo(...P(a0, b0, Wz)); g.lineTo(...P(a1, b0, Wz)); g.lineTo(...P(a1, b0 + .12, Wz)); g.lineTo(...P(a0 + .12, b0 + .12, Wz)); g.lineTo(...P(a0 + .12, b1, Wz)); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); for (const [u, v] of [[-3.2, .1], [-.6, -.2], [2.4, .15]]) { g.moveTo(...P(u * K, v, Wz)); g.lineTo(...P(u * K + .9, v, Wz)); } g.stroke();
    // lily pads and a flower or two
    for (const [u, v, r, fl] of [[-3.9, .25, 4.5, 1], [-3.5, -.2, 3.5, 0], [1.2, .3, 4, 0], [3.8, -.15, 5, 1], [3.3, .3, 3.2, 0]]) {
      const [x, y] = P(u * K, v, Wz + .5); g.fillStyle = '#4f8f3a'; g.beginPath(); g.ellipse(x, y, r, r * .5, 0, .35, Math.PI * 2 - .1); g.lineTo(x, y); g.fill(); g.strokeStyle = 'rgba(30,60,20,.5)'; g.lineWidth = .5; g.stroke();
      if (fl) { g.fillStyle = '#f6c6d8'; for (let k = 0; k < 5; k++) { const a = k / 5 * 7; g.beginPath(); g.ellipse(x + Math.cos(a) * 1.4, y - 1.2 + Math.sin(a) * .7, 1.3, .8, a, 0, 7); g.fill(); } g.fillStyle = '#f2c94c'; g.beginPath(); g.arc(x, y - 1.2, .8, 0, 7); g.fill(); }
    }
    // rocks and reeds at the ends
    for (const [u, v, s] of [[x0 + .12, y0 + .2, 5], [x0 + .15, y1 - .1, 4], [x1 - .12, y1 - .15, 5.5], [x1 - .1, y0 + .15, 3.8]]) { const [x, y] = P(u, v, 0); g.fillStyle = '#9a9384'; g.beginPath(); g.ellipse(x, y - s * .4, s, s * .65, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(x - s * .3, y - s * .7, s * .5, s * .25, 0, 0, 7); g.fill(); }
    g.strokeStyle = '#5d8a3a'; g.lineWidth = 1; g.beginPath(); for (const [u, v] of [[x0 + .2, -.2], [x1 - .2, .25]]) { const [x, y] = P(u, v, 0); for (let k = 0; k < 6; k++) { g.moveTo(x + k - 3, y); g.lineTo(x + (k - 3) * 1.6, y - 10 - (k % 3) * 3); } } g.stroke();
  },
  insects(g) {
    shadow(g, 104, 40);
    const b = box(g, 0, 0, 5.8, 1.7, 0, 24, '#8a5a36', { top: '#7a4e2e' });
    onLeft(g, b, 0, 1, 0, .14, '#5e3d24');
    for (let i = 0; i < 14; i++) onLeft(g, b, i / 14, i / 14 + .006, .14, 1, 'rgba(40,20,8,.35)');
    for (const u of [.06, .22, .62, .78]) { onLeft(g, b, u, u + .13, .3, .8, '#cfe8d8'); onLeft(g, b, u + .01, u + .12, .32, .5, '#9fd49a'); }
    onLeft(g, b, .43, .57, 0, .72, '#3a2414'); onLeft(g, b, .44, .56, .02, .66, '#21150b');
    onRight(g, b, .25, .75, .3, .8, '#cfe8d8');
    // painted ladybug and butterfly on the front
    if (!BACK) {
      const [bx, by] = P(b.x0 + (b.x1 - b.x0) * .38, b.y1, 12); g.fillStyle = '#d63a2f'; g.beginPath(); g.arc(bx, by, 4, 0, 7); g.fill(); g.fillStyle = '#1d1d1d'; g.beginPath(); g.arc(bx - 3.5, by - 1.5, 2, 0, 7); g.fill(); for (const [dx, dy] of [[-1, -2], [1.5, 1], [-.5, 2]]) { g.beginPath(); g.arc(bx + dx, by + dy, .9, 0, 7); g.fill(); }
      const [fx, fy] = P(b.x0 + (b.x1 - b.x0) * .66, b.y1, 13); for (const sx of [-1, 1]) { g.fillStyle = '#f29a2e'; g.beginPath(); g.ellipse(fx + sx * 3.5, fy - 2, 3.6, 2.8, sx * .5, 0, 7); g.fill(); g.fillStyle = '#e8c33a'; g.beginPath(); g.ellipse(fx + sx * 2.6, fy + 2, 2.2, 1.8, -sx * .4, 0, 7); g.fill(); } g.fillStyle = '#2a1c12'; g.fillRect(fx - .6, fy - 4, 1.2, 8);
    }
    glassRoof(g, b, 15, 'rgba(190,230,170,.72)', '#4f6b3a');
    g.save(); const [tx, ty] = P(0, b.y1 + .02, 28); g.translate(tx, ty); g.transform(1, .5, 0, 1, 0, 0); sign(g, 0, -8, 60, 12, '#f2c94c', '#3a2a10', 'INSECT HOUSE', 7); g.restore();
    // flowers out front for the butterflies
    for (const [x, c] of [[-.8, '#e86aa0'], [-.6, '#f6d04d'], [.65, '#b07ae0'], [.85, '#e86aa0']]) { const [px, py] = P(x, 1.0, 0); g.fillStyle = '#3f7d2e'; g.beginPath(); g.ellipse(px, py - 1.5, 4, 2, 0, 0, 7); g.fill(); g.fillStyle = c; for (const d of [-2, 0, 2]) { g.beginPath(); g.arc(px + d, py - 3 - Math.abs(d) * .3, 1.3, 0, 7); g.fill(); } }
  },
  restroom(g) {
    shadow(g, 36, 17);
    const b = box(g, 0, 0, 1.6, 1.6, 0, 28, '#d9cdb4');
    onLeft(g, b, .18, .36, 0, .7, '#5b4a3a'); onLeft(g, b, .62, .8, 0, .7, '#5b4a3a');
    onLeft(g, b, .4, .58, .45, .8, '#f3efe6');
    onRight(g, b, .3, .7, .5, .75, '#8fb9c9');
    pyramid(g, b, 18, '#2f8a83');
    const [mx, my] = P(-.04, .8, 18); g.fillStyle = '#2a6fb0'; g.beginPath(); g.arc(mx - 3, my - 3, 1.6, 0, 7); g.fill(); g.fillRect(mx - 4.2, my - 1, 2.4, 5);
    g.fillStyle = '#c2386b'; g.beginPath(); g.arc(mx + 3, my - 3, 1.6, 0, 7); g.fill(); poly(g, [[mx + 3, my - 1], [mx + 5, my + 4], [mx + 1, my + 4]], '#c2386b');
  },
  gifts(g) {
    shadow(g, 38, 18);
    const b = box(g, 0, 0, 1.7, 1.7, 0, 30, '#f6d887');
    onLeft(g, b, .4, .6, 0, .72, '#7a4d2a'); onLeft(g, b, .08, .32, .35, .75, '#cfe8f2'); onLeft(g, b, .68, .92, .35, .75, '#cfe8f2');
    onRight(g, b, .15, .45, .35, .75, '#cfe8f2'); onRight(g, b, .55, .85, .35, .75, '#cfe8f2');
    gable(g, b, 22, '#b8473a');
    g.save(); const [tx, ty] = P(0, b.y1 + .02, 26); g.translate(tx, ty); g.transform(1, .5, 0, 1, 0, 0); sign(g, 0, -6, 34, 10, '#2d5a35', '#fff3c4', 'GIFTS'); g.restore();
  },
  keeper(g) {
    shadow(g, 34, 16);
    const b = box(g, 0, 0, 1.5, 1.4, 0, 26, '#9a7a52', { left: '#a98758', right: '#7d6140' });
    for (let i = 1; i < 6; i++) onLeft(g, b, 0, 1, i / 6, i / 6 + .02, 'rgba(60,40,20,.35)');
    onLeft(g, b, .4, .62, 0, .75, '#4b3520'); onRight(g, b, .3, .7, .45, .75, '#d7e7c9');
    gable(g, b, 20, '#4f6b3a');
    const [cx, cy] = P(.5, -.2, 46); g.fillStyle = '#6d6d6d'; g.fillRect(cx - 3, cy - 8, 6, 12);
  },
  fountain(g) {
    shadow(g, 36, 17);
    const ring = (rx, z, h, col) => { const [x, y] = P(0, 0, z); g.fillStyle = shade(col, -.2); g.beginPath(); g.ellipse(x, y, rx, rx / 2, 0, 0, Math.PI); g.lineTo(x - rx, y - h); g.ellipse(x, y - h, rx, rx / 2, 0, Math.PI, 0, true); g.closePath(); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(x, y - h, rx, rx / 2, 0, 0, 7); g.fill(); };
    ring(40, 0, 7, '#c9c3b5'); const [x, y] = P(0, 0, 7);
    g.fillStyle = '#4aa3d8'; g.beginPath(); g.ellipse(x, y, 35, 17, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x, y, 22, 10, 0, 0, 7); g.stroke();
    ring(8, 7, 20, '#bdb6a6'); ring(16, 27, 4, '#c9c3b5');
    { const [bx, by] = P(0, 0, 31); g.fillStyle = '#4aa3d8'; g.beginPath(); g.ellipse(bx, by, 13, 6, 0, 0, 7); g.fill(); } // water in the top bowl; the jets are animated in game.js
  },
  trough(g) {
    shadow(g, 14, 6);
    const b = box(g, 0, 0, .7, .35, 0, 7, '#8a6a45', { line: 'rgba(0,0,0,.35)' });
    poly(g, [P(b.x0 + .05, b.y0 + .05, 7), P(b.x1 - .05, b.y0 + .05, 7), P(b.x1 - .05, b.y1 - .05, 7), P(b.x0 + .05, b.y1 - .05, 7)], '#4a9ad0');
    const [x, y] = P(0, 0, 7); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x - 6, y - .5, 5, 1);
  },
  shelter(g) {
    shadow(g, 22, 9);
    poly(g, [[-22, 0], [-20, -16], [-8, -27], [10, -26], [21, -14], [22, 0]], '#8f8a7d');
    poly(g, [[-20, -16], [-8, -27], [10, -26], [4, -16], [-10, -14]], '#b2ad9f');
    poly(g, [[10, -26], [21, -14], [22, 0], [6, 0], [4, -16]], '#716c61');
    g.fillStyle = '#2a2622'; g.beginPath(); g.ellipse(-4, -1, 8, 9, 0, Math.PI, 0); g.fill();
  },
  hut(g) {
    shadow(g, 18, 8);
    const b = box(g, 0, 0, .7, .7, 0, 14, '#9a7a52', { left: '#a98758', right: '#7d6140' });
    onLeft(g, b, .3, .7, 0, .8, '#3b2a1a');
    gable(g, b, 12, '#6b8f3a');
  },
  icecave(g) {
    shadow(g, 22, 9);
    poly(g, [[-22, 0], [-18, -18], [-4, -30], [12, -24], [22, -10], [22, 0]], '#bcd6e6');
    poly(g, [[-18, -18], [-4, -30], [12, -24], [2, -16], [-12, -14]], '#f2f8fc');
    poly(g, [[12, -24], [22, -10], [22, 0], [4, 0], [2, -16]], '#8db2c8');
    g.fillStyle = '#28465a'; g.beginPath(); g.ellipse(-5, -1, 8, 10, 0, Math.PI, 0); g.fill();
  },
  climber(g) {
    shadow(g, 18, 7);
    for (const [x, y] of [[-.3, -.3], [.3, -.3], [.3, .3], [-.3, .3]]) { const [a, b] = P(x, y, 0); g.strokeStyle = '#7a5530'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(a, b); g.lineTo(a, b - 30); g.stroke(); }
    g.strokeStyle = '#8f6639'; g.lineWidth = 2; for (const z of [12, 22, 30]) { g.beginPath(); g.moveTo(...P(-.3, .3, z)); g.lineTo(...P(.3, .3, z)); g.lineTo(...P(.3, -.3, z)); g.stroke(); }
    g.strokeStyle = '#c9a96a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(...P(0, .3, 30)); g.quadraticCurveTo(...P(0, .3, 14), ...P(.05, .3, 8)); g.stroke();
  },
  entrance(g) {
    shadow(g, 56, 14);
    for (const cx of [-1.1, 1.1]) {
      const b = box(g, cx, 0, .55, .55, 0, 54, '#b49b78', { left: '#c3aa86', right: '#957d5c' });
      for (let i = 1; i < 6; i++) { onLeft(g, b, 0, 1, i / 6, i / 6 + .015, 'rgba(70,50,30,.4)'); onRight(g, b, 0, 1, i / 6, i / 6 + .015, 'rgba(70,50,30,.4)'); }
      pyramid(g, { x0: b.x0 - .05, x1: b.x1 + .05, y0: b.y0 - .05, y1: b.y1 + .05, z1: 54 }, 12, '#3f6b3a', 0);
    }
    const beam = box(g, 0, 0, 1.7, .3, 44, 12, '#6e4b2b', { left: '#7d5733', right: '#5c3f24' });
    g.save(); const [tx, ty] = P(0, beam.y1 + .01, 50); g.translate(tx, ty); g.transform(1, .5, 0, 1, 0, 0);
    sign(g, 0, -7, 62, 13, '#f3e3b3', '#2a4a2c', 'ZOO', 10); g.restore();
    for (const cx of [-.55, .55]) { const [x, y] = P(cx, 0, 0); g.strokeStyle = '#2e2e2e'; g.lineWidth = 1; for (let i = -10; i <= 10; i += 4) { g.beginPath(); g.moveTo(x + i, y + i / 2); g.lineTo(x + i, y + i / 2 - 26); g.stroke(); } }
  },
};

// Sprite cache: canvas drawn at SC scale, anchor in unscaled px
const cache = {};
const FLATS = new Set(['koi']);
// a finishing pass over every object: fine surface grain (weathered paint, bark, stone), a touch of light from above
// and darker ground contact, so flat colour fills read more like real materials
function materialize(g, c, ax, ay, it) {
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
  const W = c.width, H = c.height, r = rng(W * 31 + H), n = W * H / 30;
  for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H; g.fillStyle = r() < .5 ? `rgba(255,248,230,${.04 + r() * .06})` : `rgba(25,15,5,${.05 + r() * .08})`; g.fillRect(x, y, 1 + r() * 1.5, 1 + r() * 2); }
  const gy = ay * SC, top = gy - (90 + (it.w + it.d) * 6) * SC;
  const lg = g.createLinearGradient(0, top, 0, gy); lg.addColorStop(0, 'rgba(255,250,230,.10)'); lg.addColorStop(.55, 'rgba(255,255,255,0)'); lg.addColorStop(.86, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(20,15,5,.22)');
  g.fillStyle = lg; g.fillRect(0, 0, W, H);
  g.restore();
}
// rot 0..3: 0 front, 1 mirrored, 2 back, 3 back mirrored
export function objectSprite(id, rot = 0) {
  const key = id + '|' + rot;
  if (cache[key]) return cache[key];
  const it = ITEM[id]; const fw = (it.w + it.d) * TW / 2;
  const W = Math.ceil(fw + 50), H = 150 + (it.w + it.d) * 8;
  const ax = W / 2, ay = H - (it.w + it.d) * TH / 4 - 8;
  const c = canvas(W * SC, H * SC), g = c.getContext('2d');
  g.scale(SC, SC); g.translate(ax, ay); if (rot & 1) g.scale(-1, 1);
  BACK = rot >= 2 && it.cat !== 'scenery'; MIRROR = !!(rot & 1); (DRAW[id] || DRAW.rock)(g); BACK = MIRROR = false;
  if (!FLATS.has(id)) materialize(g, c, ax, ay, it);
  return (cache[key] = { c, ax, ay, w: W, h: H });
}

function bbox(c) {
  if (c._bb) return c._bb;
  const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return (c._bb = { x: 0, y: 0, w: c.width, h: c.height });
  return (c._bb = { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
}
// Thumbnail canvas for palette buttons
export function thumb(kind, key, size = 56) {
  const c = canvas(size * 2, size * 2), g = c.getContext('2d'); g.scale(2, 2);
  if (kind === 'terrain') { g.drawImage(tileSprites[key][0], 4, size / 2 - 12, size - 8, (size - 8) / 2); }
  else if (kind === 'path') { g.drawImage(pathSprites[key], 4, size / 2 - 12, size - 8, (size - 8) / 2); }
  else {
    const s = objectSprite(key), b = bbox(s.c);
    const bw = b.w / SC, bh = b.h / SC, scale = Math.min((size - 6) / bw, (size - 6) / bh, 1.6);
    g.drawImage(s.c, b.x, b.y, b.w, b.h, (size - bw * scale) / 2, (size - bh * scale) / 2 + 2, bw * scale, bh * scale);
  }
  return c;
}

// ---------- seamless rectangular textures for the ground (used as canvas patterns) ----------
// Each texture covers 4x4 tiles so the repeat is hard to spot. Shapes are squashed 2:1 to lie flat in the iso view.
const TXN = 4;
function makeTex(t, seed, frame) {
  const TWW = TW * TXN, THH = TH * TXN;
  const c = canvas(TWW * SC, THH * SC), g = c.getContext('2d'); g.scale(SC, SC);
  const [base, dk, lt] = t.top; const r = rng(seed);
  const wrap = (f) => { for (const ox of [-TWW, 0, TWW]) for (const oy of [-THH, 0, THH]) { g.save(); g.translate(ox, oy); f(); g.restore(); } };
  const many = (n, mk) => Array.from({ length: n }, mk);
  const soft = (x, y, rad, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, col); gr.addColorStop(1, col + '00'); g.globalAlpha = a; g.fillStyle = gr; g.save(); g.translate(x, y); g.scale(1, .5); g.translate(-x, -y); g.fillRect(x - rad, y - rad, rad * 2, rad * 2); g.restore(); g.globalAlpha = 1; };
  const blotches = (n, cols, r0, r1, a) => { const b = many(n, () => [r() * TWW, r() * THH, r0 + r() * (r1 - r0), cols[(r() * cols.length) | 0]]); wrap(() => { for (const [x, y, rad, col] of b) soft(x, y, rad, col, a); }); };
  g.fillStyle = base; g.fillRect(0, 0, TWW, THH);
  if (t.water) {
    blotches(26, [dk, '#2a6f9f', lt], 18, 46, .4);
    const rip = many(40, () => [r() * TWW, r() * THH, 3 + r() * 6]);
    g.lineCap = 'round';
    wrap(() => { for (const [px, py, len] of rip) { const x = (px + frame * 3) % TWW, y = py + Math.sin(frame * 1.6 + px) * .6;
      g.strokeStyle = 'rgba(255,255,255,.32)'; g.lineWidth = .9; g.beginPath(); g.moveTo(x - len, y); g.quadraticCurveTo(x, y - 1.6, x + len, y); g.stroke();
      g.strokeStyle = 'rgba(20,60,100,.25)'; g.beginPath(); g.moveTo(x - len * .8, y + 1.2); g.quadraticCurveTo(x, y + 2.4, x + len * .8, y + 1.2); g.stroke(); } });
    const gl = many(18, () => [r() * TWW, r() * THH]);
    wrap(() => { for (const [px, py] of gl) { const x = (px + frame * 5) % TWW; g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(x, py, 1.4, .5, 0, 0, 7); g.fill(); } });
    return c;
  }
  // big soft colour variation, then fine detail
  blotches(34, [dk, lt], 22, 56, .35);
  const id = t.id;
  if (id === 'grass' || id === 'savanna' || id === 'forest') {
    if (id === 'forest') {
      blotches(20, ['#2b5527', '#5a4a2c'], 10, 24, .4);
      const lv = many(240, () => [r() * TWW, r() * THH, r() * 3, ['#6e5530', '#8a6a3a', '#a3762f', '#5b6b2a', '#7d4a22'][(r() * 5) | 0], 1 + r() * 1.2]);
      wrap(() => { for (const [x, y, a, col, s] of lv) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, 1.7 * s, .8 * s, a, 0, 7); g.fill(); } });
      const tw = many(14, () => [r() * TWW, r() * THH, r() * 6 - 3]);
      g.strokeStyle = '#4a3520'; g.lineWidth = .7; wrap(() => { for (const [x, y, d] of tw) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6, y + d * .5); g.stroke(); } });
    }
    const n = id === 'savanna' ? 900 : id === 'forest' ? 380 : 1100, len = id === 'savanna' ? 3.8 : 2.3;
    const cols = id === 'savanna' ? [dk, lt, '#b19a43', '#e6d58a', '#9fa64e'] : id === 'forest' ? [dk, lt, '#2c5f2a', '#5e9c48'] : [dk, lt, '#4c742c', '#86a057', '#5f8538', '#97955a', '#6e8a3f'];
    // blades in clumps
    const cl = many(n / 6, () => [r() * TWW, r() * THH]);
    const bl = []; for (const [cx, cy] of cl) for (let i = 0; i < 6; i++) bl.push([cx + (r() - .5) * 6, cy + (r() - .5) * 3, cols[(r() * cols.length) | 0], (r() - .5) * 2.4, len * (.6 + r() * .7)]);
    g.lineWidth = .8; g.lineCap = 'round';
    wrap(() => { for (const [x, y, col, dx, l] of bl) { g.strokeStyle = col; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y - l); g.stroke(); } });
    if (id === 'grass') { const fl = many(10, () => [r() * TWW, r() * THH, ['#fffdf0', '#ffe27a', '#f6b6d0'][(r() * 3) | 0]]); wrap(() => { for (const [x, y, col] of fl) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, .9, .55, 0, 0, 7); g.fill(); } }); }
  } else if (id === 'dirt') {
    blotches(20, ['#7a5632', '#b38d5f'], 10, 22, .35);
    const pb = many(160, () => [r() * TWW, r() * THH, .6 + r() * 1.4, r() < .5 ? '#7d6448' : '#c2a27a']);
    wrap(() => { for (const [x, y, s, col] of pb) { g.fillStyle = 'rgba(40,25,10,.35)'; g.beginPath(); g.ellipse(x + .4, y + .4, s, s * .55, 0, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.ellipse(x, y, s, s * .55, 0, 0, 7); g.fill(); } });
    const cr = many(10, () => [r() * TWW, r() * THH]); g.strokeStyle = 'rgba(70,45,20,.35)'; g.lineWidth = .6;
    wrap(() => { for (const [x, y] of cr) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 1.5); g.lineTo(x + 7, y + .5); g.lineTo(x + 10, y + 2); g.stroke(); } });
  } else if (id === 'sand') {
    const rp = many(70, () => [r() * TWW, r() * THH, 8 + r() * 14]);
    g.lineCap = 'round';
    wrap(() => { for (const [x, y, l] of rp) { g.strokeStyle = 'rgba(255,250,225,.32)'; g.lineWidth = .7; g.beginPath(); g.moveTo(x - l, y); g.bezierCurveTo(x - l / 3, y - 1.6, x + l / 3, y + 1.6, x + l, y); g.stroke();
      g.strokeStyle = 'rgba(170,140,80,.2)'; g.beginPath(); g.moveTo(x - l, y + 1.2); g.bezierCurveTo(x - l / 3, y - .4, x + l / 3, y + 2.8, x + l, y + 1.2); g.stroke(); } });
    const gr = many(500, () => [r() * TWW, r() * THH, r() < .5 ? dk : lt]); wrap(() => { for (const [x, y, col] of gr) { g.fillStyle = col; g.fillRect(x, y, .8, .6); } });
  } else if (id === 'rock') {
    // flat stones with cracks between them
    g.fillStyle = '#6f6d66'; g.fillRect(0, 0, TWW, THH);
    const st = many(90, () => [r() * TWW, r() * THH, 4 + r() * 6, ['#a3a197', '#959389', '#b2b0a6', '#8c8a80'][(r() * 4) | 0], r() * 6]);
    wrap(() => { for (const [x, y, s, col, a] of st) {
      g.beginPath(); for (let k = 0; k < 7; k++) { const an = k / 7 * Math.PI * 2 + a, rr = s * (.75 + ((k * 7 + a * 10) % 5) / 10); g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr * .5); } g.closePath();
      const gg = g.createLinearGradient(x, y - s * .5, x, y + s * .5); gg.addColorStop(0, shade(col.startsWith('#') ? col : '#999999', .18)); gg.addColorStop(1, shade(col.startsWith('#') ? col : '#999999', -.12));
      g.fillStyle = gg; g.fill(); g.strokeStyle = 'rgba(50,48,44,.45)'; g.lineWidth = .6; g.stroke(); } });
    const ms = many(30, () => [r() * TWW, r() * THH]); wrap(() => { for (const [x, y] of ms) soft(x, y, 3, '#7c8f4a', .45); });
    const sp = many(260, () => [r() * TWW, r() * THH, r() < .5 ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.18)']); wrap(() => { for (const [x, y, col] of sp) { g.fillStyle = col; g.fillRect(x, y, .7, .5); } });
  } else if (id === 'snow') {
    blotches(24, ['#cfdceb', '#ffffff'], 16, 40, .5);
    const dr = many(40, () => [r() * TWW, r() * THH, 6 + r() * 10]);
    wrap(() => { for (const [x, y, l] of dr) { g.strokeStyle = 'rgba(130,160,195,.3)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x, y + 2.4, x + l, y); g.stroke(); } });
    const sk = many(120, () => [r() * TWW, r() * THH]); wrap(() => { for (const [x, y] of sk) { g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(x, y, .7, .7); g.fillStyle = 'rgba(160,190,220,.5)'; g.fillRect(x + .8, y + .5, .5, .5); } });
  }
  return c;
}
function makePathTex(p) {
  const c = canvas(TW * SC, TH * SC), g = c.getContext('2d'); g.scale(SC, SC);
  g.fillStyle = p.base; g.fillRect(0, 0, TW, TH);
  if (p.id >= 2) {
    g.strokeStyle = p.id === 3 ? 'rgba(90,40,25,.45)' : 'rgba(90,85,75,.35)'; g.lineWidth = .8;
    const n = p.id === 3 ? 6 : 3, step = TH / n;
    for (let k = -2 * n; k <= 2 * n; k++) {
      g.beginPath(); g.moveTo(0, k * step); g.lineTo(TW, k * step + TH); g.stroke();
      g.beginPath(); g.moveTo(0, k * step); g.lineTo(TW, k * step - TH); g.stroke();
    }
  }
  const r = rng(p.id * 17); for (let i = 0; i < 60; i++) { g.fillStyle = p.dots[i % 2]; g.fillRect(r() * TW, r() * TH, 1.2, 1); }
  return c;
}
export const terrainTex = TERRAIN.map((t, ti) => t.water ? [0, 1, 2, 3].map(f => makeTex(t, 99, f)) : [makeTex(t, ti * 31 + 1, 0)]);
export const pathTex = PATHS.map(p => p ? makePathTex(p) : null);
