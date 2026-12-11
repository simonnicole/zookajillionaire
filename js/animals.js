// Wild Acres: animal species and their hand-drawn (in code) sprites
// terrain: share of the enclosure each species wants of each ground type (the rest should be none of the others)
// plants: biome tags of the plants it likes; density: liked plants wanted per 10 tiles
// space: tiles wanted per animal; group: happy group size [min, max]; strength: fence strength needed (1-4)
export const SPECIES = [
  { id:'lion', name:'Lion', cost:4000, diet:'meat', terrain:{ savanna:.6, dirt:.2, rock:.1, grass:.1 }, plants:['savanna'], density:1.5, space:25, group:[2,6], strength:3, speed:1.1, upkeep:240, life:20,
    look:{ len:30, bh:13, lh:9, col:'#d9a65a', belly:'#ecd2a0', neck:6, na:-.5, nw:9, hl:10, hh:8, tail:'tuft', ear:'round', mane:'male' } },
  { id:'tiger', name:'Tiger', cost:4500, diet:'meat', terrain:{ forest:.5, grass:.3, water:.12, rock:.08 }, plants:['tropical'], density:2, space:30, group:[1,2], strength:3, speed:1.1, upkeep:260, life:20, swim:true,
    look:{ len:32, bh:13, lh:9, col:'#e2852e', belly:'#f6e7cf', neck:5, na:-.4, nw:9, hl:10, hh:8, tail:'long', ear:'round', pattern:'stripes', pcol:'#2a1a10' } },
  { id:'leopard', name:'Leopard', cost:3800, diet:'meat', terrain:{ savanna:.4, forest:.3, rock:.2, grass:.1 }, plants:['savanna','tropical'], density:1.6, space:20, group:[1,2], strength:3, speed:1.2, upkeep:220, life:17,
    look:{ len:28, bh:11, lh:8, col:'#e0b45e', belly:'#f3e3c0', neck:5, na:-.4, nw:7, hl:8, hh:7, tail:'long', ear:'round', pattern:'rosettes', pcol:'#3a2614' } },
  { id:'cheetah', name:'Cheetah', cost:3500, diet:'meat', terrain:{ savanna:.7, dirt:.2, grass:.1 }, plants:['savanna'], density:.8, space:35, group:[1,3], strength:2, speed:1.6, upkeep:200, life:14,
    look:{ len:30, bh:10, lh:11, col:'#e6c27a', belly:'#f6ead0', neck:6, na:-.45, nw:6, hl:7, hh:6, tail:'long', ear:'round', pattern:'spots', pcol:'#2c1d10', tear:true } },
  { id:'jaguar', name:'Jaguar', cost:4200, diet:'meat', terrain:{ forest:.6, water:.15, grass:.15, dirt:.1 }, plants:['tropical'], density:2.2, space:25, group:[1,2], strength:3, speed:1.1, upkeep:240, life:18, swim:true,
    look:{ len:29, bh:12, lh:8, col:'#d79a3c', belly:'#f1dcb4', neck:4, na:-.3, nw:9, hl:9, hh:8, tail:'long', ear:'round', pattern:'rosettes', pcol:'#2a1a0c' } },
  { id:'snowleopard', name:'Snow leopard', cost:5000, diet:'meat', terrain:{ snow:.5, rock:.4, grass:.1 }, plants:['tundra'], density:1, space:25, group:[1,2], strength:3, speed:1.1, upkeep:260, life:18,
    look:{ len:28, bh:11, lh:8, col:'#d9d6cc', belly:'#f4f2ec', neck:5, na:-.4, nw:7, hl:8, hh:7, tail:'thick', ear:'round', pattern:'rosettes', pcol:'#5d5a55' } },
  { id:'antelope', name:'Antelope', cost:1200, diet:'hay', terrain:{ savanna:.6, grass:.25, dirt:.15 }, plants:['savanna'], density:1.2, space:15, group:[3,10], strength:1, speed:1.4, upkeep:100, life:12,
    look:{ len:24, bh:10, lh:12, col:'#c98b4c', belly:'#f5ecdc', neck:8, na:-1.0, nw:5, hl:8, hh:5, tail:'short', ear:'point', horns:'lyre', side:'#3a2614' } },
  { id:'alligator', name:'Alligator', cost:2500, diet:'meat', terrain:{ water:.4, sand:.2, forest:.25, dirt:.15 }, plants:['wetland','tropical'], density:1.5, space:20, group:[1,4], strength:2, speed:.6, upkeep:160, life:40, swim:true, low:true,
    look:{ len:38, bh:6, lh:3, col:'#5e6b39', belly:'#b9b98a', neck:0, na:0, nw:6, hl:13, hh:4.5, tail:'croc', ear:'none', pattern:'scutes', pcol:'#3f4a24' } },
  { id:'elephant', name:'Elephant', cost:8000, diet:'hay', terrain:{ savanna:.5, dirt:.3, water:.1, grass:.1 }, plants:['savanna'], density:1, space:50, group:[2,6], strength:4, speed:.7, upkeep:500, life:60,
    look:{ len:44, bh:24, lh:15, lw:7, col:'#8f8c88', belly:'#a5a29d', neck:2, na:-.2, nw:16, hl:13, hh:15, tail:'thin', ear:'elephant', trunk:true, tusks:true } },
  { id:'giraffe', name:'Giraffe', cost:6000, diet:'hay', terrain:{ savanna:.7, dirt:.15, grass:.15 }, plants:['savanna'], density:1.3, space:40, group:[2,6], strength:2, speed:.9, upkeep:360, life:25,
    look:{ len:26, bh:13, lh:20, lw:3, col:'#f0d9a8', belly:'#f6e6c2', neck:28, na:-1.25, nw:5, hl:9, hh:5, tail:'tuft', ear:'point', pattern:'patches', pcol:'#b8692c', ossicones:true } },
  { id:'zebra', name:'Zebra', cost:1500, diet:'hay', terrain:{ savanna:.6, grass:.3, dirt:.1 }, plants:['savanna'], density:1, space:20, group:[3,10], strength:1, speed:1.2, upkeep:120, life:25,
    look:{ len:28, bh:12, lh:13, col:'#f4f2ea', belly:'#f8f7f2', neck:9, na:-.9, nw:7, hl:10, hh:6, tail:'tuft', ear:'point', pattern:'stripes', pcol:'#1d1d1d', hmane:true } },
  { id:'hippo', name:'Hippo', cost:5500, diet:'hay', terrain:{ water:.45, grass:.25, dirt:.2, sand:.1 }, plants:['wetland','savanna'], density:.8, space:30, group:[2,5], strength:3, speed:.6, upkeep:400, life:40, swim:true,
    look:{ len:38, bh:18, lh:6, lw:7, col:'#8a7a85', belly:'#c9a7a7', neck:2, na:0, nw:14, hl:14, hh:11, tail:'short', ear:'tiny', snout:true } },
  { id:'rhino', name:'Rhino', cost:7000, diet:'hay', terrain:{ savanna:.5, dirt:.35, water:.05, grass:.1 }, plants:['savanna'], density:.8, space:40, group:[1,3], strength:4, speed:.8, upkeep:400, life:40,
    look:{ len:38, bh:18, lh:9, lw:6, col:'#8d8a84', belly:'#a29f99', neck:2, na:.15, nw:13, hl:13, hh:10, tail:'short', ear:'point', horn:true } },
  { id:'gorilla', name:'Gorilla', cost:6500, diet:'fruit', terrain:{ forest:.7, grass:.2, dirt:.1 }, plants:['tropical'], density:2.5, space:25, group:[2,8], strength:3, speed:.8, upkeep:320, life:40, ape:true,
    look:{ len:20, col:'#2d2b2b', belly:'#4a4646', silver:true, ape:'gorilla' } },
  { id:'grizzly', name:'Grizzly bear', cost:4000, diet:'fish', terrain:{ grass:.4, forest:.25, rock:.2, water:.15 }, plants:['temperate'], density:2, space:30, group:[1,2], strength:3, speed:.9, upkeep:280, life:25, swim:true,
    look:{ len:32, bh:17, lh:9, lw:6, col:'#7a5232', belly:'#8f6440', neck:2, na:-.1, nw:12, hl:11, hh:9, tail:'short', ear:'round', bear:true } },
  { id:'polarbear', name:'Polar bear', cost:6000, diet:'fish', terrain:{ snow:.5, water:.35, rock:.15 }, plants:['tundra'], density:.6, space:30, group:[1,2], strength:3, speed:.9, upkeep:360, life:25, swim:true,
    look:{ len:34, bh:17, lh:9, lw:6, col:'#f3f0e6', belly:'#e5e0d0', neck:4, na:-.1, nw:11, hl:12, hh:8, tail:'short', ear:'round', bear:true } },
  { id:'penguin', name:'Penguin', cost:900, diet:'fish', terrain:{ snow:.45, water:.4, rock:.15 }, plants:['tundra'], density:.6, space:6, group:[5,20], strength:1, speed:.5, upkeep:60, life:20, swim:true, bird:true,
    look:{ len:10 } },
  { id:'wolf', name:'Gray wolf', cost:2800, diet:'meat', terrain:{ grass:.4, forest:.3, rock:.2, snow:.1 }, plants:['temperate'], density:2, space:25, group:[3,8], strength:3, speed:1.3, upkeep:180, life:14,
    look:{ len:27, bh:10, lh:10, col:'#8d8a84', belly:'#e4e0d6', neck:5, na:-.35, nw:7, hl:9, hh:7, tail:'thick', ear:'point', saddle:'#4f4b45' } },
  { id:'panda', name:'Giant panda', cost:9000, diet:'bamboo', terrain:{ forest:.5, grass:.35, rock:.15 }, plants:['temperate','tropical'], density:2.5, space:25, group:[1,2], strength:2, speed:.6, upkeep:440, life:25,
    look:{ len:30, bh:16, lh:8, lw:6, col:'#f4f2ea', belly:'#f4f2ea', neck:3, na:-.1, nw:11, hl:11, hh:9, tail:'short', ear:'round', bear:true, panda:true } },
  { id:'camel', name:'Camel', cost:3000, diet:'hay', terrain:{ sand:.7, dirt:.2, rock:.1 }, plants:['desert'], density:.6, space:35, group:[2,6], strength:2, speed:.8, upkeep:180, life:40,
    look:{ len:32, bh:13, lh:18, lw:3.4, col:'#c9a06a', belly:'#dcbd8e', neck:15, na:-.55, nw:6, hl:11, hh:6, tail:'tuft', ear:'tiny', hump:true } },
  { id:'kangaroo', name:'Kangaroo', cost:1800, diet:'hay', terrain:{ savanna:.4, dirt:.35, grass:.25 }, plants:['savanna','desert'], density:.8, space:20, group:[3,10], strength:2, speed:1.3, upkeep:120, life:20,
    look:{ kind:'kangaroo', col:'#b37a4c', belly:'#e3c7a2' } },
  { id:'flamingo', name:'Flamingo', cost:700, diet:'fish', terrain:{ water:.45, sand:.3, dirt:.25 }, plants:['wetland'], density:1.5, space:5, group:[6,20], strength:1, speed:.5, upkeep:50, life:40, swim:true,
    look:{ kind:'flamingo', col:'#f28aa0' } },
  { id:'ostrich', name:'Ostrich', cost:1600, diet:'hay', terrain:{ savanna:.5, sand:.3, dirt:.2 }, plants:['savanna','desert'], density:.6, space:20, group:[2,6], strength:2, speed:1.5, upkeep:100, life:40,
    look:{ kind:'ostrich', col:'#2b2725' } },
  { id:'komodo', name:'Komodo dragon', cost:5000, diet:'meat', terrain:{ dirt:.35, sand:.25, forest:.25, rock:.15 }, plants:['tropical'], density:1.2, space:20, group:[1,2], strength:2, speed:.7, upkeep:260, life:30, low:true,
    look:{ len:34, bh:6.5, lh:3.4, col:'#6f6a52', belly:'#9a9273', neck:1, na:0, nw:6, hl:11, hh:4.5, tail:'croc', ear:'none', pattern:'scutes', pcol:'#57523e' } },
  { id:'cougar', name:'Mountain lion', cost:3600, diet:'meat', terrain:{ rock:.4, grass:.3, forest:.2, snow:.1 }, plants:['temperate'], density:1.5, space:25, group:[1,2], strength:3, speed:1.2, upkeep:220, life:15,
    look:{ len:29, bh:11, lh:9, col:'#bf9466', belly:'#efe0c8', neck:5, na:-.4, nw:8, hl:9, hh:7, tail:'long', ear:'round' } },
  { id:'reindeer', name:'Reindeer', cost:1600, diet:'hay', terrain:{ snow:.5, grass:.3, rock:.2 }, plants:['tundra'], density:.8, space:18, group:[3,10], strength:1, speed:1.1, upkeep:110, life:15,
    look:{ len:26, bh:12, lh:12, col:'#8a6e55', belly:'#e6dccb', neck:7, na:-.8, nw:6, hl:9, hh:5.5, tail:'short', ear:'point', horns:'antler', side:'#5a4535' } },
  { id:'mtngoat', name:'Mountain goat', cost:1300, diet:'hay', terrain:{ rock:.6, snow:.25, grass:.15 }, plants:['tundra','temperate'], density:.6, space:12, group:[3,8], strength:1, speed:1, upkeep:90, life:14,
    look:{ len:22, bh:11, lh:9, col:'#f1eee4', belly:'#f7f5ee', neck:5, na:-.7, nw:5.5, hl:8, hh:5, tail:'short', ear:'point', horns:'goat' } },
  { id:'bison', name:'Bison', cost:3800, diet:'hay', terrain:{ grass:.6, dirt:.3, snow:.1 }, plants:['temperate'], density:.6, space:35, group:[3,8], strength:3, speed:.9, upkeep:240, life:20,
    look:{ len:35, bh:17, lh:10, lw:4.6, col:'#6a4b31', belly:'#6a4b31', neck:4, na:.85, nw:12, hl:10, hh:9.5, tail:'tuft', ear:'tiny', hump:'shoulder', cape:'#3b281a', horns:'bison' } },
  { id:'moose', name:'Moose', cost:4200, diet:'hay', terrain:{ forest:.4, grass:.3, water:.2, snow:.1 }, plants:['temperate','tundra','wetland'], density:1.5, space:35, group:[1,3], strength:3, speed:.9, upkeep:260, life:20, swim:true,
    look:{ len:32, bh:15, lh:17, lw:4, col:'#4a3526', belly:'#5d4533', neck:5, na:-.3, nw:8, hl:12, hh:7, tail:'short', ear:'point', horns:'palmate' } },
  { id:'warthog', name:'Warthog', cost:1100, diet:'hay', terrain:{ savanna:.5, dirt:.4, grass:.1 }, plants:['savanna'], density:.8, space:12, group:[2,8], strength:2, speed:1.1, upkeep:80, life:15,
    look:{ len:22, bh:10, lh:6, lw:2.6, col:'#7d6a5c', belly:'#8f7c6c', neck:2, na:.2, nw:7, hl:9, hh:6, tail:'thin', ear:'point', hmane:true, tusks:true } },
  { id:'hyena', name:'Spotted hyena', cost:2400, diet:'meat', terrain:{ savanna:.6, dirt:.3, rock:.1 }, plants:['savanna'], density:1, space:20, group:[3,8], strength:2, speed:1.2, upkeep:160, life:20,
    look:{ len:26, bh:11, lh:10, col:'#b59a6c', belly:'#d6c39d', neck:5, na:-.25, nw:8, hl:9, hh:7, tail:'tuft', ear:'round', pattern:'spots', pcol:'#4a3a26' } },
  { id:'redpanda', name:'Red panda', cost:3000, diet:'bamboo', terrain:{ forest:.6, grass:.3, rock:.1 }, plants:['temperate','tropical'], density:2.5, space:10, group:[1,3], strength:1, speed:.8, upkeep:150, life:12,
    look:{ len:16, bh:7, lh:4.5, col:'#c0532a', belly:'#3a2219', neck:2, na:-.2, nw:5, hl:6, hh:5, tail:'thick', ear:'round', saddle:'#a8441f' } },
  { id:'arcticfox', name:'Arctic fox', cost:1200, diet:'meat', terrain:{ snow:.6, rock:.25, grass:.15 }, plants:['tundra'], density:.6, space:10, group:[1,4], strength:1, speed:1.3, upkeep:80, life:12,
    look:{ len:16, bh:7, lh:5.5, col:'#f2f1ec', belly:'#ffffff', neck:3, na:-.3, nw:5, hl:6.5, hh:4.5, tail:'thick', ear:'point' } },
  { id:'blackbear', name:'Black bear', cost:3200, diet:'fish', terrain:{ forest:.5, grass:.3, water:.1, rock:.1 }, plants:['temperate'], density:2, space:25, group:[1,2], strength:3, speed:.9, upkeep:220, life:25, swim:true,
    look:{ len:28, bh:15, lh:8, lw:5.5, col:'#2a2624', belly:'#3a3431', neck:2, na:-.1, nw:10, hl:10, hh:8, tail:'short', ear:'round', bear:true } },
  { id:'orangutan', name:'Orangutan', cost:6000, diet:'fruit', terrain:{ forest:.8, grass:.1, water:.1 }, plants:['tropical'], density:3, space:20, group:[1,4], strength:3, speed:.7, upkeep:300, life:40, ape:true,
    look:{ len:18, col:'#b5541f', belly:'#c86a34', ape:'orangutan' } },
  { id:'chimp', name:'Chimpanzee', cost:5000, diet:'fruit', terrain:{ forest:.6, grass:.3, dirt:.1 }, plants:['tropical'], density:2.5, space:15, group:[3,10], strength:3, speed:1, upkeep:260, life:40, ape:true,
    look:{ len:16, col:'#2e2722', belly:'#4a3e36', ape:'chimp' } },
];
export const SP = Object.fromEntries(SPECIES.map(s => [s.id, s]));
export const NAMES = ['Nala','Kito','Zuri','Juma','Asha','Bo','Moja','Tumi','Pip','Rafi','Luma','Sefu','Kesi','Ozzy','Mara','Tango','Nia','Rocco','Suki','Baba','Ivy','Jabari','Kiki','Leo','Mo','Ndoto','Olu','Pemba','Rue','Sol','Tika','Uzi','Vito','Wren','Yara','Zola','Bindi','Coco','Duma','Ebo'];

// ---------- drawing ----------
const SC = 2;
function E(g, x, y, rx, ry, col, rot = 0) { g.fillStyle = col; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, 7); g.fill(); }
function dk(hex, f) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
  const m = f < 0 ? 0 : 255, a = Math.abs(f); r = Math.round(r + (m - r) * a); gg = Math.round(gg + (m - gg) * a); b = Math.round(b + (m - b) * a);
  return `rgb(${r},${gg},${b})`;
}
function leg(g, x, top, len, w, col, sw) {
  g.strokeStyle = col; g.lineCap = 'round'; g.lineWidth = w;
  g.beginPath(); g.moveTo(x, top); g.lineTo(x + sw, top + len * .55); g.lineTo(x + sw * .6, 0); g.stroke();
}
// ---- shape helpers: each body part is a Path2D; a group of parts is filled on its own layer,
// then patterns and shading are painted only where the parts are, and a dark outline goes behind
const TAU = Math.PI * 2;
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
function oval(x, y, rx, ry, r = 0) { const p = new Path2D(); p.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), r, 0, TAU); return p; }
function seg(x1, y1, x2, y2, w1, w2) { // tapered capsule
  const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, a = Math.atan2(ny, nx), p = new Path2D();
  p.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); p.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
  p.arc(x2, y2, w2 / 2, a, a - Math.PI, true); p.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2);
  p.arc(x1, y1, w1 / 2, a + Math.PI, a, true); p.closePath(); return p;
}
function chain(pts, w0, w1) { // a bendy tapered limb through several points
  const out = [], n = pts.length - 1;
  for (let i = 0; i < n; i++) out.push(seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w0 + (w1 - w0) * i / n, w0 + (w1 - w0) * (i + 1) / n));
  return out;
}
function blob(pts) { // smooth closed outline using the points as controls
  const p = new Path2D(), n = pts.length, mid = i => { const a = pts[i % n], b = pts[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const m0 = mid(n - 1); p.moveTo(m0[0], m0[1]);
  for (let i = 0; i < n; i++) { const m = mid(i); p.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); }
  p.closePath(); return p;
}
function group(g, parts, col, deco, ol, olw = 1.35) {
  const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = g.canvas.height;
  const l = c.getContext('2d'); l.setTransform(g.getTransform()); l.lineJoin = 'round'; l.lineCap = 'round';
  for (const p of parts) { l.fillStyle = p.c || col; l.fill(p.p || p); }
  if (deco) { l.save(); l.globalCompositeOperation = 'source-atop'; deco(l); l.restore(); }
  finish(l, parts);
  l.save(); l.globalCompositeOperation = 'destination-over'; l.globalAlpha = .6; l.strokeStyle = ol || dk(col, -.55); l.lineWidth = olw * .62; for (const p of parts) l.stroke(p.p || p); l.restore();
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0); g.restore();
}
// extra depth on every body part: soft shading round the edges, a rim of light along the top, and a fine fur grain
let grainSeed = 1;
function finish(l, parts) {
  // the shape's outside, so its shadow can fall inward onto the edges (only the silhouette, not the seams between parts)
  const W = l.canvas.width, H = l.canvas.height, m = document.createElement('canvas'); m.width = W; m.height = H;
  const mc = m.getContext('2d'); mc.fillRect(0, 0, W, H); mc.globalCompositeOperation = 'destination-out'; mc.drawImage(l.canvas, 0, 0);
  l.save(); l.setTransform(1, 0, 0, 1, 0, 0); l.globalCompositeOperation = 'source-atop';
  l.shadowColor = 'rgba(25,12,0,.55)'; l.shadowBlur = 5; l.drawImage(m, 0, 0);                              // soft shade all round the edge
  l.shadowColor = 'rgba(255,248,228,.6)'; l.shadowBlur = 2; l.shadowOffsetY = 2.6; l.shadowOffsetX = -.6; l.drawImage(m, 0, 0); // light along the top
  l.shadowColor = 'transparent';
  let s = grainSeed++ * 9301 % 233280; const r = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  l.lineWidth = 1; l.lineCap = 'round';
  // fur: short strands lying mostly back along the body and drooping down the flanks, darker in the hollows
  for (let i = 0; i < W * H / 22; i++) {
    const x = r() * W, y = r() * H, a = Math.PI * (.85 + r() * .3) + (y / H - .5) * .9, len = 1.6 + r() * 2.6;
    l.lineWidth = .6 + r() * .6;
    l.strokeStyle = r() < .55 ? `rgba(20,10,0,${.07 + r() * .1})` : `rgba(255,250,235,${.05 + r() * .09})`;
    l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .5 + .4, x + Math.cos(a) * len, y + Math.sin(a) * len + .9); l.stroke();
  }
  // soft mottling so the coat isn't one flat colour
  for (let i = 0; i < W * H / 900; i++) { const x = r() * W, y = r() * H, rr = 3 + r() * 7; l.fillStyle = r() < .5 ? 'rgba(255,245,225,.05)' : 'rgba(30,15,0,.06)'; l.beginPath(); l.ellipse(x, y, rr, rr * .6, 0, 0, TAU); l.fill(); }
  l.restore();
}
function shadeV(l, y0, y1, hi = .24, lo = .3) { // light from above
  const gr = l.createLinearGradient(0, y0, 0, y1);
  gr.addColorStop(0, `rgba(255,250,235,${hi})`); gr.addColorStop(.35, 'rgba(255,255,255,0)'); gr.addColorStop(.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(20,10,0,${lo})`);
  l.fillStyle = gr; l.fillRect(-90, y0, 180, y1 - y0);
}
function stroke(l, col, w, pts) { l.strokeStyle = col; l.lineWidth = w; l.beginPath(); l.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i += 2) l.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]); l.stroke(); }
function eye(g, x, y, r = 1.1) { r *= .85; E(g, x, y, r * 1.2, r, '#1a120c'); E(g, x + r * .3, y - r * .3, r * .22, r * .22, 'rgba(255,255,255,.45)'); }

const FORM = { lion: 'cat', tiger: 'cat', leopard: 'cat', cheetah: 'cat', jaguar: 'cat', snowleopard: 'cat', antelope: 'hoof', zebra: 'hoof', giraffe: 'hoof',
  elephant: 'ele', hippo: 'hippo', rhino: 'rhino', grizzly: 'bear', polarbear: 'bear', alligator: 'croc', wolf: 'dog', panda: 'bear', camel: 'hoof',
  komodo: 'croc', cougar: 'cat', reindeer: 'hoof', mtngoat: 'hoof', bison: 'hoof', moose: 'hoof', warthog: 'hoof', hyena: 'dog', redpanda: 'dog', arcticfox: 'dog', blackbear: 'bear' };

function quad(g, p, f, male, baby) {
  const form = FORM[p.id] || 'cat', L = p.len, BH = p.bh, LH = p.lh, LW = p.lw || Math.max(2.4, BH * .22);
  const by = -LH - BH * .45, ph = f / 8 * TAU, sw = Math.sin(ph) * Math.max(1.6, LH * .28), lift = k => Math.max(0, Math.cos(ph + k)) * Math.min(2.4, LH * .18);
  const col = p.col, far = dk(col, -.28), ol = dk(col, -.6);
  const hs = baby ? 1.3 : 1, hl = p.hl * hs, hh = p.hh * hs;
  E(g, 0, 0, L * .52, L * .13, 'rgba(20,30,10,.28)');
  // the body rises a little as each leg passes under it (twice per stride) and rocks gently fore and aft
  g.save(); g.translate(0, f ? -(1 - Math.cos(ph * 2)) * Math.min(.9, LH * .07) : 0); if (f) g.rotate(Math.sin(ph) * .012);

  // ---- body outline points per form
  const wth = form === 'bear' ? BH * .14 : form === 'ele' ? BH * .1 : form === 'hoof' ? BH * .08 : 0;
  const tuck = p.id === 'cheetah' ? .22 : form === 'cat' ? .1 : form === 'hoof' ? .06 : 0;
  let torso = [[L * .48, by - BH * .08], [L * .4, by + BH * .48], [L * .05, by + BH * (.52 - tuck)], [-L * .32, by + BH * .45], [-L * .52, by + BH * .05],
    [-L * .44, by - BH * .5], [-L * .05, by - BH * .46], [L * .3, by - BH * .52 - wth]];
  if (p.hump === 'shoulder') // bison: rump low, back rising to a tall hump right over the front legs, then a steep drop to the low-slung head
    torso = [[L * .5, by + BH * .05], [L * .42, by + BH * .6], [L * .05, by + BH * .52], [-L * .3, by + BH * .38], [-L * .5, by + BH * .02], [-L * .44, by - BH * .38], [-L * .05, by - BH * .55], [L * .2, by - BH * 1.2], [L * .44, by - BH * .9]];
  else if (p.hump) torso[6] = [-L * .04, by - BH * 1.45];
  if (form === 'croc') torso = [[L * .32, by - BH * .2], [L * .25, by + BH * .55], [-L * .2, by + BH * .6], [-L * .38, by + BH * .3], [-L * .4, by - BH * .45], [0, by - BH * .6], [L * .25, by - BH * .55]];
  if (form === 'hippo') torso = [[L * .5, by - BH * .1], [L * .42, by + BH * .5], [0, by + BH * .62], [-L * .4, by + BH * .48], [-L * .54, by], [-L * .42, by - BH * .5], [0, by - BH * .56], [L * .36, by - BH * .5]];
  if (form === 'ele') torso = [[L * .48, by - BH * .05], [L * .38, by + BH * .5], [0, by + BH * .48], [-L * .36, by + BH * .48], [-L * .5, by + BH * .05], [-L * .4, by - BH * .45], [0, by - BH * .55], [L * .3, by - BH * .6]];

  const nx = form === 'croc' ? L * .3 : p.hump === 'shoulder' ? L * .44 : L * .34, ny = p.hump === 'shoulder' ? by + BH * .05 : by - BH * .18, hx = nx + Math.cos(p.na) * p.neck, hy = ny + Math.sin(p.na) * p.neck;
  // ---- legs
  const hoof = form === 'hoof' || form === 'rhino', pillar = form === 'ele' || form === 'hippo';
  const legParts = (x, hind, s, up) => {
    const hip = by + BH * (form === 'croc' ? .1 : .15), out = [];
    if (form === 'croc') { const kx = x + s * .3, fx = x + s * .6 + (hind ? -2 : 2); out.push(seg(x, hip, kx + (hind ? -2 : 2), -LH * .6, LW * 1.4, LW), seg(kx + (hind ? -2 : 2), -LH * .6, fx, -.6, LW, LW * .8), { p: oval(fx + 1, -.6, LW * .9, LW * .35), c: dk(col, -.15) }); return out; }
    if (pillar) { out.push(seg(x, hip, x + s * .4, -LW * .5 - up, LW * 1.25, LW * 1.05), { p: oval(x + s * .4, -LW * .35 - up, LW * .62, LW * .38), c: dk(col, .12) }); return out; }
    if (hind) {
      const kx = x + LW * .8 + s * .3, ky = hip + (LH + BH * .3) * .42, hx = x - LW * .5 + s * .6, hy = -LH * .38 - up, fx = x + s, fy = -up;
      const th = hoof ? .78 : 1; out.push(seg(x, hip - BH * .1, kx, ky, LW * (hoof ? 2.3 : 2.6), LW * 1.05 * th), seg(kx, ky, hx, hy, LW * 1.0 * th, LW * .6 * th), seg(hx, hy, fx, fy - LW * .3, LW * .6 * th, LW * .55 * th));
    } else {
      const kx = x + s * .45, ky = -LH * .45 - up * .5, fx = x + s, fy = -up;
      const th = hoof ? .78 : 1; out.push(seg(x, hip - BH * .05, kx, ky, LW * (hoof ? 1.8 : 2), LW * .8 * th), seg(kx, ky, fx, fy - LW * .3, LW * .75 * th, LW * .58 * th));
    }
    const fx = x + s;
    if (form === 'rhino') out.push({ p: oval(fx + LW * .1, -up - LW * .3, LW * .62, LW * .36), c: dk(col, -.12) });
    else if (hoof) out.push({ p: seg(fx, -up - LW * .5, fx + .4, -up - .2, LW * .55, LW * .7), c: '#2e2620' });
    else out.push({ p: oval(fx + LW * .35, -up - LW * .3, LW * .62, LW * .36), c: form === 'bear' ? dk(col, -.2) : col });
    return out;
  };
  const fxp = form === 'croc' ? L * .2 : L * .3, hxp = form === 'croc' ? -L * .28 : -L * .3;
  // far side legs, darker and slightly offset
  group(g, [...legParts(hxp + 2, true, -sw, lift(Math.PI)), ...legParts(fxp + 2, false, sw, lift(0))], far, l => pattern(l, true), ol);

  // ---- tail (behind body)
  const tx = form === 'croc' ? -L * .36 : -L * .48, ty = by - BH * .2, tw = Math.sin(ph + 1) * 1.5;
  let tail = [];
  if (form === 'croc') tail = chain([[tx + 3, by], [tx - L * .18, by + BH * .25], [tx - L * .36, by + BH * .55], [tx - L * .52 + tw, -1]], BH * .9, 1.2);
  else if (p.tail === 'long' || p.tail === 'thick') { const w = p.tail === 'thick' ? 3.8 : 2; tail = chain([[tx + 1, ty], [tx - L * .09, by + BH * .15], [tx - L * .15, by + BH * .55], [tx - L * .2, by + BH * .85], [tx - L * .28, by + BH * .9], [tx - L * .34 + tw, by + BH * .65]], w, w * .8); }
  else if (p.tail === 'tuft' || p.tail === 'thin') { tail = chain([[tx + 1, ty], [tx - L * .08, by + BH * .1], [tx - L * .1 + tw * .5, by + BH * .7]], 1.6, 1.1); tail.push({ p: oval(tx - L * .1 + tw * .5, by + BH * .78, 1.6, 2.8), c: p.id === 'lion' ? '#5a3a1c' : '#2b211a' }); }
  else tail = [seg(tx + 1, ty, tx - 3, ty + 4, 2.6, 1.6)];
  if (p.id === 'snowleopard') tail.push({ p: oval(tx - L * .34 + tw, by + BH * .62, 2.2, 2.2), c: '#4f4c47' });
  group(g, tail, dk(col, -.06), form === 'croc' ? l => scutes(l, true) : p.pattern === 'stripes' ? l => { for (let i = 0; i < 5; i++) stroke(l, p.pcol, 1.3, [[tx - L * (.06 + i * .07), by - BH], [tx - L * (.07 + i * .07), by], [tx - L * (.06 + i * .07), by + BH]]); } : null, ol);

  // ---- neck and head position
  // ---- body, neck and near legs as one shape
  const parts = [blob(torso), ...legParts(hxp, true, sw, lift(0)), ...legParts(fxp, false, -sw, lift(Math.PI))];
  if (p.neck > 0) parts.push(seg(nx - p.nw * .25, ny + p.nw * .12, hx, hy, p.nw * (form === 'hoof' ? 1.3 : 1.5), p.nw * .8));
  function scutes(l, tl) { l.fillStyle = p.pcol; for (let x = -L * .9; x < L * .35; x += 3.2) for (const r of [0, 1]) { const y = (tl && x < -L * .36 ? by + (-L * .36 - x) / (L * .5) * (BH * .5 - by) : by - BH * .45) + r * 2.6; l.beginPath(); l.roundRect(x, y, 2.4, 1.8, .7); l.fill(); } }
  function pattern(l, isFar) {
    if (p.belly && form !== 'croc') { l.fillStyle = p.belly; l.beginPath(); l.ellipse(L * .02, by + BH * .55, L * .42, BH * .32, 0, 0, TAU); l.fill(); }
    const pc = p.pcol;
    if (p.pattern === 'stripes' && p.id === 'zebra') {
      for (let i = 0; i < 13; i++) { const x = -L * .55 + i * L / 12; stroke(l, pc, 1.25, [[x, by - BH * .7], [x + 2.5 + hash(i, 1) * 2, by], [x, by + BH * .6]]); }
      for (let y = -3; y > by + BH * .45; y -= 3) stroke(l, pc, .9, [[-L * .6, y], [0, y + .4], [L * .6, y]]);
      for (let t = 0; t < 1; t += .16) { const x = nx + (hx - nx) * t, y = ny + (hy - ny) * t; stroke(l, pc, 1.6, [[x - 6, y - 3], [x, y + .5], [x + 6, y + 3]]); }
    } else if (p.pattern === 'stripes') {
      for (let i = 0; i < 11; i++) { const x = -L * .5 + i * L / 10 + hash(i, 2) * 2; stroke(l, pc, 1.3 + hash(i, 3) * .6, [[x, by - BH * .62], [x + 2, by - BH * .1], [x - 1, by + BH * (.05 + hash(i, 4) * .3)]]); }
      for (let y = by + BH * .7; y < -2; y += 3.4) stroke(l, pc, .9, [[-L * .45, y], [-L * .4, y + 1], [-L * .35, y]]);
      for (let t = .15; t < .9; t += .3) { const x = nx + (hx - nx) * t, y = ny + (hy - ny) * t; stroke(l, pc, 1.2, [[x - 1, y - 4], [x + 1, y], [x - 1, y + 3]]); }
    } else if (p.pattern === 'rosettes' || p.pattern === 'spots') {
      for (let i = 0; i < 70; i++) {
        const x = (hash(i, 5) - .5) * L * 1.15, y = by - BH * .6 + hash(i, 6) * (BH * 1.1 + LH * .6);
        if (p.pattern === 'spots') { E(l, x, y, .85, .8, pc); continue; }
        E(l, x, y, 1.5, 1.3, dk(p.col, -.12)); l.fillStyle = pc;
        for (let k = 0; k < 4; k++) { const a = k * 1.6 + hash(i, 7) * 3; E(l, x + Math.cos(a) * 1.7, y + Math.sin(a) * 1.4, .65, .55, pc); }
      }
    } else if (p.pattern === 'patches') {
      for (let j = 0; j < 14; j++) for (let i = 0; i < 12; i++) {
        const x = -L * .6 + i * 5.2 + (j % 2) * 2.6 + (hash(i * 14 + j, 8) - .5) * 1.4, y = -LH - BH - p.neck + j * 4.6 + (hash(i * 14 + j, 9) - .5) * 1.2;
        if (y > by + BH * .6) continue; l.fillStyle = pc; l.beginPath(); const k0 = i * 14 + j, n = 6 + ((hash(k0, 30) * 3) | 0), cx = x + 2.2, cy = y + 1.9;
        for (let q = 0; q < n; q++) { const a = q / n * TAU + hash(k0, 31) * .6, rr = 1.6 + hash(k0 * 7 + q, 32) * 1.1; const px = cx + Math.cos(a) * rr * 1.15, py = cy + Math.sin(a) * rr; q ? l.lineTo(px, py) : l.moveTo(px, py); }
        l.closePath(); l.fill(); E(l, cx + (hash(k0, 33) - .5), cy + (hash(k0, 34) - .5), .9, .7, dk(pc, -.18));
      }
    } else if (p.pattern === 'scutes') scutes(l, false);
    if (p.cape) {
      const cp = new Path2D(); cp.moveTo(-L * .02, by - BH * 1.4); for (let i = 0; i <= 10; i++) { const t = i / 10; cp.lineTo(-L * .04 + Math.sin(i * 2.1) * 1.6 + (hash(i, 40) - .5) * 2.4, by - BH * .9 + t * (BH * 1.5 + LH * .55)); }
      cp.lineTo(L * .9, -LH * .2); cp.lineTo(L * .9, by - BH * 1.6); cp.closePath(); l.fillStyle = p.cape; l.fill(cp);
      l.strokeStyle = 'rgba(25,15,8,.55)'; l.lineWidth = 1.1; for (let i = 0; i < 46; i++) { const x = -L * .05 + hash(i, 41) * L * .6, y = by - BH * 1.1 + hash(i, 42) * (BH * 1.4 + LH * .4); l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(x - 1, y + 2, x - .5, y + 3.6); l.stroke(); }
      l.strokeStyle = 'rgba(150,110,70,.3)'; l.lineWidth = .7; for (let i = 0; i < 30; i++) { const x = -L * .05 + hash(i, 43) * L * .6, y = by - BH * 1.1 + hash(i, 44) * BH * 1.3; l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(x - 1, y + 1.5, x - .3, y + 3); l.stroke(); }
    }
    if (p.side) { l.fillStyle = p.side; l.beginPath(); l.ellipse(0, by + BH * .2, L * .4, 1.1, 0, 0, TAU); l.fill(); }
    if (p.id === 'zebra' || p.id === 'antelope') { E(l, -L * .46, by - BH * .1, L * .07, BH * .3, p.id === 'zebra' ? '#f4f2ea' : '#f6eee0'); }
    if (p.panda && isFar) { l.fillStyle = '#1d1b1b'; l.fillRect(-90, -120, 180, 130); }
    else if (p.panda) { l.fillStyle = '#1d1b1b'; l.beginPath(); l.moveTo(L * .05, by - BH * .8); l.lineTo(L * .3, by - BH * .8); l.lineTo(L * .5, 2); l.lineTo(L * .02, 2); l.closePath(); l.fill(); l.fillRect(-L * .6, by + BH * .25, L * .45, 40); l.beginPath(); l.ellipse(-L * .3, by + BH * .3, L * .16, BH * .3, 0, 0, TAU); l.fill(); }
    if (p.saddle) { l.fillStyle = p.saddle; l.globalAlpha = .55; l.beginPath(); l.ellipse(-L * .05, by - BH * .45, L * .38, BH * .3, 0, 0, TAU); l.fill(); l.globalAlpha = 1; }
    if (form === 'ele' || form === 'rhino' || form === 'hippo') { l.strokeStyle = 'rgba(40,30,30,.22)'; l.lineWidth = .6; for (let i = 0; i < 10; i++) { const x = (hash(i, 10) - .5) * L * .9, y = by + (hash(i, 11) - .3) * BH * .7; l.beginPath(); l.arc(x, y, 3 + hash(i, 12) * 3, .3, 1.6); l.stroke(); } }
    if (form === 'bear' || p.id === 'lion') { l.strokeStyle = 'rgba(60,30,10,.18)'; l.lineWidth = .7; for (let i = 0; i < 26; i++) { const x = (hash(i, 13) - .5) * L, y = by + (hash(i, 14) - .5) * BH; l.beginPath(); l.moveTo(x, y); l.lineTo(x - 1.5, y + 2); l.stroke(); } }
    shadeV(l, by - BH * .7 - (p.neck > 8 ? p.neck : 0), 0, .26, isFar ? .38 : .3);
    if (isFar) { l.fillStyle = 'rgba(20,15,5,.12)'; l.fillRect(-90, -120, 180, 130); }
  }
  group(g, parts, col, l => pattern(l, false), ol);

  // ---- mane (male lions)
  if (p.mane === 'male' && male && !baby) {
    const mp = []; for (let i = 0; i < 11; i++) { const a = -2.3 + i * .38; mp.push(oval(hx - hl * .02 + Math.cos(a) * hh * .62, hy + hh * .1 + Math.sin(a) * hh * .78, hh * .42, hh * .38, a)); }
    mp.push(oval(hx - hl * .2, hy + hh * .5, hh * .75, hh * 1.0, .3));
    group(g, mp, '#a7652c', l => { shadeV(l, hy - hh * 1.2, hy + hh * 1.6, .2, .35); l.strokeStyle = 'rgba(70,35,10,.45)'; l.lineWidth = .7; for (let i = 0; i < 30; i++) { const a = hash(i, 15) * TAU, r = hh * (.5 + hash(i, 16) * .6); l.beginPath(); l.moveTo(hx + Math.cos(a) * r * .6, hy + Math.sin(a) * r * .7); l.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r * 1.1); l.stroke(); } }, '#4e2c10');
  }
  if (p.hmane) group(g, [seg(nx - 1, ny - p.nw * .55, hx - hl * .2, hy - hh * .45, 2, 1.5)], '#1d1d1d', null, '#000', .8);

  // ---- head
  const hp = [], light = p.belly || dk(col, .3);
  let ears = [], after = null;
  if (form === 'cat') {
    ears = [{ p: oval(hx - hl * .18, hy - hh * .44, hh * .2, hh * .22), c: dk(col, -.12) }, { p: oval(hx + hl * .05, hy - hh * .5, hh * .19, hh * .21), c: col }];
    hp.push(oval(hx, hy, hl * .44, hh * .5), { p: oval(hx + hl * .34, hy + hh * .16, hl * .27, hh * .3), c: light });
    after = () => { eye(g, hx + hl * .18, hy - hh * .1, hh * .11); E(g, hx + hl * .58, hy + hh * .02, hh * .1, hh * .08, '#3b2420'); g.strokeStyle = '#3b2420'; g.lineWidth = .6; g.beginPath(); g.moveTo(hx + hl * .58, hy + hh * .1); g.lineTo(hx + hl * .5, hy + hh * .3); g.stroke();
      if (p.tear) { g.strokeStyle = '#1b130b'; g.lineWidth = .9; g.beginPath(); g.moveTo(hx + hl * .2, hy - hh * .02); g.quadraticCurveTo(hx + hl * .3, hy + hh * .2, hx + hl * .4, hy + hh * .35); g.stroke(); }
      if (p.pattern === 'stripes') { g.strokeStyle = p.pcol; g.lineWidth = .9; for (const d of [-.3, -.15]) { g.beginPath(); g.moveTo(hx + hl * d, hy - hh * .4); g.lineTo(hx + hl * (d + .05), hy); g.stroke(); } }
      if (p.pattern === 'rosettes' || p.pattern === 'spots') for (let i = 0; i < 6; i++) E(g, hx - hl * .2 + hash(i, 17) * hl * .4, hy - hh * .35 + hash(i, 18) * hh * .4, .5, .5, p.pcol); };
  } else if (form === 'hoof') {
    ears = [{ p: seg(hx - hl * .12, hy - hh * .35, hx - hl * .38, hy - hh * 1.05, hh * .38, hh * .14), c: dk(col, -.1) }];
    hp.push(seg(hx - hl * .12, hy - hh * .05, hx + hl * .6, hy + hh * .42, hh * 1.0, hh * .58));
    if (p.id === 'zebra') hp.push({ p: oval(hx + hl * .55, hy + hh * .4, hh * .36, hh * .32), c: '#2a2a2a' });
    if (p.cape) { hp.length = 0; hp.push({ p: oval(hx - hl * .05, hy - hh * .12, hl * .5, hh * .62), c: p.cape }, { p: seg(hx, hy, hx + hl * .5, hy + hh * .45, hh * .9, hh * .6), c: dk(p.cape, -.1) }, { p: blob([[hx - hl * .1, hy + hh * .3], [hx + hl * .35, hy + hh * .55], [hx + hl * .2, hy + hh * 1.3], [hx - hl * .05, hy + hh * 1.05]]), c: '#2e1f14' }); }
    if (p.id === 'antelope') hp.push({ p: seg(hx + hl * .1, hy + hh * .1, hx + hl * .58, hy + hh * .42, hh * .32, hh * .3), c: '#f6eee0' });
    after = () => {
      eye(g, hx + hl * .1, hy - hh * .08, hh * .16); E(g, hx + hl * .66, hy + hh * .34, hh * .09, hh * .07, '#111');
      if (p.horns === 'lyre') for (const d of [0, 1.4]) { g.strokeStyle = '#2e2116'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(hx - hl * .05 + d, hy - hh * .45); g.bezierCurveTo(hx - hl * .5 + d, hy - hh * 1.6, hx + hl * .1 + d, hy - hh * 2.2, hx - hl * .2 + d, hy - hh * 3.1); g.stroke(); }
      if (p.horns === 'antler' && (male || p.id === 'reindeer')) for (const [d, k] of [[0, 1], [2.2, .85]]) { g.strokeStyle = d ? '#5a4430' : '#7a5f40'; g.lineWidth = 1.2; g.lineCap = 'round'; const bx = hx - hl * .1 + d, by2 = hy - hh * .45; g.beginPath(); g.moveTo(bx, by2);
        // main beam sweeps back, then up and forward; tines point forward
        const P0 = [bx, by2], P1 = [bx - hl * 1.0 * k, by2 - hh * 1.0], P2 = [bx - hl * .9 * k, by2 - hh * 2.6 * k], P3 = [bx - hl * .1 * k, by2 - hh * 3.0 * k];
        g.bezierCurveTo(...P1, ...P2, ...P3);
        const at = t => { const u = 1 - t; return [u * u * u * P0[0] + 3 * u * u * t * P1[0] + 3 * u * t * t * P2[0] + t * t * t * P3[0], u * u * u * P0[1] + 3 * u * u * t * P1[1] + 3 * u * t * t * P2[1] + t * t * t * P3[1]]; };
        for (const [t, l2] of [[.3, .8], [.55, .7], [.78, .55]]) { const [px, py] = at(t); g.moveTo(px, py); g.lineTo(px + hl * .35 * l2 * k, py - hh * .5 * l2); }
        g.moveTo(bx - hl * .08, by2 - hh * .25); g.lineTo(bx + hl * .35 * k, by2 - hh * .55); g.stroke(); }
      if (p.horns === 'palmate' && male) for (const d of [0, 1.8]) { const bx = hx - hl * .1 + d, by2 = hy - hh * .5; g.fillStyle = '#c9b48f'; g.strokeStyle = '#6b5a3e'; g.lineWidth = .7; g.beginPath(); g.moveTo(bx, by2); g.lineTo(bx - hl * .5, by2 - hh * .7); g.lineTo(bx - hl * .75, by2 - hh * 1.4); g.lineTo(bx - hl * .45, by2 - hh * 1.2); g.lineTo(bx - hl * .35, by2 - hh * 1.6); g.lineTo(bx - hl * .15, by2 - hh * 1.15); g.lineTo(bx + hl * .05, by2 - hh * 1.4); g.lineTo(bx + hl * .05, by2 - hh * .8); g.closePath(); g.fill(); g.stroke(); }
      if (p.horns === 'goat') for (const d of [0, 1.2]) { g.strokeStyle = '#1d1a17'; g.lineWidth = 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx - hl * .02 + d, hy - hh * .5); g.quadraticCurveTo(hx - hl * .1 + d, hy - hh * 1.4, hx - hl * .4 + d, hy - hh * 1.55); g.stroke(); }
      if (p.horns === 'bison') for (const d of [0, 2.4]) { g.strokeStyle = '#1d1a17'; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(hx - hl * .08 + d, hy - hh * .35); g.quadraticCurveTo(hx - hl * .3 + d, hy - hh * .75, hx - hl * .15 + d, hy - hh * 1.1); g.stroke(); }
      if (p.tusks && p.id === 'warthog') { g.strokeStyle = '#f1ead8'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(hx + hl * .45, hy + hh * .3); g.quadraticCurveTo(hx + hl * .55, hy - hh * .2, hx + hl * .38, hy - hh * .35); g.stroke(); }
      if (p.ossicones) for (const d of [0, 1.5]) { g.strokeStyle = '#8a5a2a'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx - hl * .1 + d, hy - hh * .4); g.lineTo(hx - hl * .18 + d, hy - hh * 1.25); g.stroke(); E(g, hx - hl * .18 + d, hy - hh * 1.3, 1.1, 1.1, '#3d2410'); }
      if (p.pattern === 'stripes') { g.strokeStyle = p.pcol; g.lineWidth = .9; for (let t = .1; t < .5; t += .15) { g.beginPath(); g.moveTo(hx + hl * t, hy - hh * .4 + t * 4); g.lineTo(hx + hl * (t + .08), hy + hh * .3 + t * 3); g.stroke(); } }
      if (p.pattern === 'patches') for (let i = 0; i < 3; i++) E(g, hx - hl * .05 + i * hl * .14, hy - hh * .1 + i * .8, 1.1, .9, p.pcol);
    };
  } else if (form === 'dog') {
    ears = [{ p: seg(hx - hl * .2, hy - hh * .3, hx - hl * .22, hy - hh * 1.05, hh * .42, hh * .08), c: dk(col, -.2) }, { p: seg(hx - hl * .02, hy - hh * .32, hx + hl * .0, hy - hh * 1.05, hh * .4, hh * .08) }];
    hp.push(oval(hx, hy, hl * .38, hh * .48), { p: seg(hx + hl * .12, hy + hh * .08, hx + hl * .72, hy + hh * .26, hh * .62, hh * .34), c: dk(col, .25) });
    after = () => { eye(g, hx + hl * .14, hy - hh * .12, hh * .1); E(g, hx + hl * .76, hy + hh * .2, hh * .13, hh * .1, '#141010'); g.strokeStyle = '#2a2420'; g.lineWidth = .6; g.beginPath(); g.moveTo(hx + hl * .72, hy + hh * .36); g.lineTo(hx + hl * .4, hy + hh * .4); g.stroke(); };
  } else if (form === 'bear') {
    ears = [{ p: oval(hx - hl * .2, hy - hh * .45, hh * .2, hh * .2), c: dk(col, -.15) }, { p: oval(hx + hl * .05, hy - hh * .5, hh * .19, hh * .19) }];
    hp.push(oval(hx, hy, hl * .42, hh * .5), { p: seg(hx + hl * .15, hy + hh * .02, hx + hl * .62, hy + hh * .2, hh * .62, hh * .46), c: dk(col, p.id === 'grizzly' ? .18 : -.04) });
    if (p.panda) { ears[0].c = '#1d1b1b'; ears[1].c = '#1d1b1b'; hp[1].c = '#f8f6f0'; }
    after = () => { if (p.panda) E(g, hx + hl * .12, hy - hh * .1, hh * .2, hh * .15, '#1d1b1b', -.5); eye(g, hx + hl * .12, hy - hh * .15, hh * .1); E(g, hx + hl * .72, hy + hh * .12, hh * .16, hh * .13, '#1a1412'); };
  } else if (form === 'ele') {
    hp.push(oval(hx, hy - hh * .1, hl * .46, hh * .58), ...chain([[hx + hl * .32, hy + hh * .05], [hx + hl * .58, hy + hh * .55], [hx + hl * .56 + sw * .3, hy + hh * 1.1], [hx + hl * .62 + sw * .5, -LH * .3]], 5.6, 2.6));
    after = () => {
      group(g, [oval(hx - hl * .18, hy + hh * .05, hl * .34, hh * .62, -.15)], dk(col, -.08), l => { E(l, hx - hl * .14, hy + hh * .05, hl * .24, hh * .48, dk(col, -.2), -.15); shadeV(l, hy - hh * .6, hy + hh * .7, .2, .3); }, ol);
      eye(g, hx + hl * .22, hy - hh * .05, hh * .07);
      if (p.tusks && male !== false) { g.strokeStyle = '#6f6a5f'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(hx + hl * .38, hy + hh * .35); g.quadraticCurveTo(hx + hl * .75, hy + hh * .85, hx + hl * .95, hy + hh * .5); g.stroke(); g.strokeStyle = '#fbf6e6'; g.lineWidth = 1.8; g.stroke(); }
      g.strokeStyle = 'rgba(40,35,35,.35)'; g.lineWidth = .6; for (let t = .2; t < .9; t += .15) { g.beginPath(); g.arc(hx + hl * .58, hy + hh * (.1 + t), 2, 0, Math.PI); g.stroke(); }
    };
  } else if (form === 'hippo') {
    ears = [{ p: oval(hx - hl * .2, hy - hh * .5, hh * .12, hh * .16) }];
    hp.push(oval(hx, hy - hh * .05, hl * .4, hh * .48), { p: blob([[hx + hl * .2, hy - hh * .45], [hx + hl * .85, hy - hh * .35], [hx + hl * .9, hy + hh * .55], [hx + hl * .15, hy + hh * .6]]), c: dk(col, .06) });
    after = () => { eye(g, hx + hl * .05, hy - hh * .42, hh * .09); E(g, hx + hl * .72, hy - hh * .3, hh * .08, hh * .06, '#2a1e22'); g.fillStyle = 'rgba(220,150,150,.5)'; g.beginPath(); g.ellipse(hx + hl * .55, hy + hh * .3, hl * .3, hh * .18, 0, 0, TAU); g.fill(); };
  } else if (form === 'rhino') {
    ears = [{ p: seg(hx - hl * .15, hy - hh * .4, hx - hl * .28, hy - hh * .95, hh * .3, hh * .16) }];
    hp.push(seg(hx - hl * .1, hy - hh * .1, hx + hl * .62, hy + hh * .28, hh * 1.0, hh * .6));
    after = () => {
      g.fillStyle = '#cfc6b0'; g.strokeStyle = '#6d665a'; g.lineWidth = .8;
      g.beginPath(); g.moveTo(hx + hl * .46, hy - hh * .05); g.quadraticCurveTo(hx + hl * .72, hy - hh * .5, hx + hl * .78, hy - hh * 1.05); g.lineTo(hx + hl * .7, hy + hh * .05); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(hx + hl * .25, hy - hh * .25); g.lineTo(hx + hl * .38, hy - hh * .65); g.lineTo(hx + hl * .43, hy - hh * .15); g.closePath(); g.fill(); g.stroke();
      eye(g, hx + hl * .08, hy - hh * .02, hh * .08);
    };
  } else if (form === 'croc') {
    hp.push(seg(hx - hl * .15, hy - hh * .05, hx + hl * .85, hy + hh * .25, hh * 1.1, hh * .5), { p: oval(hx + hl * .05, hy - hh * .45, hh * .25, hh * .2), c: col });
    after = () => {
      eye(g, hx + hl * .05, hy - hh * .5, hh * .12); g.strokeStyle = '#2b3015'; g.lineWidth = .7; g.beginPath(); g.moveTo(hx, hy + hh * .25); g.lineTo(hx + hl * .82, hy + hh * .3); g.stroke();
      g.fillStyle = '#f2eed8'; for (let x = hx + hl * .1; x < hx + hl * .8; x += 2.2) { g.beginPath(); g.moveTo(x, hy + hh * .27); g.lineTo(x + .7, hy + hh * .5); g.lineTo(x + 1.4, hy + hh * .28); g.fill(); }
    };
  }
  if (ears.length) group(g, ears.slice(0, 1), dk(col, -.1), null, ol);
  group(g, [...hp, ...ears.slice(1)], col, l => {
    if (p.pattern === 'scutes') { l.fillStyle = p.pcol; for (let x = hx - hl * .1; x < hx + hl * .7; x += 2.5) { l.beginPath(); l.roundRect(x, hy - hh * .4, 1.6, 1.2, .5); l.fill(); } }
    shadeV(l, hy - hh * .8, hy + hh * (form === 'ele' ? 2.5 : .8), .28, .3);
  }, ol);
  after && after();
  g.restore();
}
function penguin(g, f, baby) {
  const b = Math.sin(f / 4 * TAU), sway = b * .08;
  E(g, 0, 0, 6.5, 2.5, 'rgba(20,30,10,.28)');
  group(g, [{ p: oval(-1.8, -.8 - Math.max(0, b) * .8, 2.4, 1.1), c: '#f08c22' }, { p: oval(2.2, -.8 - Math.max(0, -b) * .8, 2.4, 1.1), c: '#f08c22' }], '#f08c22', null, '#7a3e08', 1.2);
  g.save(); g.rotate(sway);
  group(g, [blob([[0, -19], [5.5, -14], [6, -4], [3, -1], [-3, -1], [-6, -5], [-5.5, -14]]), { p: oval(.6, -18, 4, 3.8), c: '#1f2328' }, { p: oval(-4.8, -9, 1.6, 5.2, .35 + b * .15), c: '#15181c' }], '#1f2328',
    l => { if (!baby) { l.fillStyle = '#fbfbf6'; l.beginPath(); l.ellipse(2.2, -8, 3.4, 6.5, 0, 0, TAU); l.fill(); l.fillStyle = 'rgba(246,196,83,.85)'; l.beginPath(); l.ellipse(2.4, -14.5, 2.4, 1.2, -.3, 0, TAU); l.fill(); } else { l.fillStyle = '#9ea4aa'; l.fillRect(-8, -22, 16, 22); l.fillStyle = '#e9ecef'; l.beginPath(); l.ellipse(2, -17.5, 2.6, 2, 0, 0, TAU); l.fill(); }
      shadeV(l, -22, 0, .25, .25); }, '#0b0c0e', 1.4);
  eye(g, 2.5, -18.3, .8);
  g.fillStyle = '#2a2a2a'; g.beginPath(); g.moveTo(4, -18); g.lineTo(7.2, -17); g.lineTo(4, -16.2); g.fill();
  g.restore();
}
// great apes, knuckle-walking: long strong arms in front, shorter legs behind, a proper face.
// p.ape: 'gorilla' (bulky, black, silver back on males, crest), 'chimp' (lean, pale face, big ears), 'orangutan' (shaggy orange hair, cheek pads on males)
function gorilla(g, f, p, male, baby) {
  const kind = p.ape || 'gorilla', ph = f / 8 * TAU, sw = Math.sin(ph) * 2.6, up = k => Math.max(0, Math.cos(ph + k)) * 1.4;
  const c = p.col, far = dk(c, -.3), ol = dk(c, -.65), adult = !baby;
  const S = kind === 'chimp' ? .82 : kind === 'orangutan' ? .92 : 1;
  E(g, 0, 0, 15 * S, 4 * S, 'rgba(20,30,10,.28)');
  g.save(); g.scale(S, S); g.translate(0, f ? -(1 - Math.cos(ph * 2)) * .5 : 0);
  // proportions per ape: shoulder and hip joints, limb thickness, how long the arms are
  const A = kind === 'chimp' ? { sh: [7, -25], hip: [-8, -17], arm: 1, aw: 6.5, lw: 7.5, legUp: 1.05 }
    : kind === 'orangutan' ? { sh: [7, -26], hip: [-8, -15], arm: 1.12, aw: 7, lw: 7, legUp: .9 }
    : { sh: [8, -27], hip: [-8, -16], arm: 1, aw: 8.5, lw: 9, legUp: 1 };
  const sh = A.sh, hip = A.hip;
  const hair = l => { // long coat: strands hanging down, shaggier on orangutans
    const n = kind === 'orangutan' ? 90 : 50, len = kind === 'orangutan' ? 4.5 : 2.2;
    for (let i = 0; i < n; i++) { const x = (hash(i, 31) - .5) * 30, y = -3 - hash(i, 32) * 32; l.strokeStyle = hash(i, 33) < .5 ? 'rgba(0,0,0,.28)' : `rgba(255,240,220,${kind === 'orangutan' ? .18 : .1})`; l.lineWidth = .7;
      l.beginPath(); l.moveTo(x, y); l.quadraticCurveTo(x - .6, y + len * .6, x - 1.2 + hash(i, 34), y + len); l.stroke(); }
  };
  // an arm: thick deltoid where it leaves the body, elbow, forearm, curled knuckles on the ground
  const arm = (dx, s2, lift) => { const ex = sh[0] + 3 + dx + s2 * .5, ey = -12.5 * A.arm - lift * .5, wx = sh[0] + 4.5 + dx + s2, wy = -2.4 - lift;
    return [seg(sh[0] - 1 + dx, sh[1] + 1, ex, ey, A.aw * 1.25, A.aw * .7), seg(ex, ey, wx, wy, A.aw * .7, A.aw * .55), oval(wx + 1, wy + .9, A.aw * .42, A.aw * .25, .1)]; };
  // a leg: big thigh into the hip, bent knee, flat foot
  const leg = (dx, s2, lift) => { const kx = hip[0] + 4 + dx + s2 * .4, ky = -8 * A.legUp - lift * .5, ax = hip[0] + 2 + dx + s2, ay = -2 - lift;
    return [seg(hip[0] + dx, hip[1], kx, ky, A.lw * 1.2, A.lw * .62), seg(kx, ky, ax, ay, A.lw * .62, A.lw * .45), oval(ax + 1.8, ay + 1, A.lw * .45, A.lw * .2)]; };
  group(g, [...arm(1.5, sw, up(0)), ...leg(1.5, -sw, up(Math.PI))], far, l => { hair(l); shadeV(l, -30, 0, .05, .35); }, ol);
  // body: rump, dipping lower back, big hump of shoulder muscle, deep chest; it flows into the near limbs
  const torso = kind === 'chimp'
    ? [[-13, -15], [-12, -22], [-7, -25], [-1, -27], [5, -31], [10, -31], [13, -26], [12, -19], [7, -15], [0, -14], [-5, -13], [-10, -11]]
    : kind === 'orangutan'
    ? [[-12, -13], [-13, -20], [-8, -25], [-1, -28], [5, -31], [10, -30], [13, -25], [12, -17], [6, -11], [-1, -9], [-6, -10], [-10, -10]]
    : [[-14, -15], [-13, -22], [-8, -26], [-1, -29], [5, -34], [11, -34], [15, -28], [14, -19], [8, -15], [0, -13], [-5, -12], [-11, -11]];
  group(g, [blob(torso), ...leg(0, sw, up(0)), ...arm(0, -sw, up(Math.PI))], c,
    l => { if (kind === 'gorilla' && male && adult && p.silver) { const gr = l.createLinearGradient(-14, 0, 6, 0); gr.addColorStop(0, 'rgba(170,168,165,.0)'); gr.addColorStop(.25, 'rgba(170,168,165,.85)'); gr.addColorStop(.8, 'rgba(150,148,145,.7)'); gr.addColorStop(1, 'rgba(150,148,145,0)'); l.fillStyle = gr; l.beginPath(); l.ellipse(-4, -23, 10, 5, -.2, 0, TAU); l.fill(); }
      // muscle shading: shoulder mass and thigh catch the light, the waist and armpit fall into shade
      l.fillStyle = 'rgba(255,245,230,.10)'; l.beginPath(); l.ellipse(8, -28, 5, 4, -.4, 0, TAU); l.fill(); l.beginPath(); l.ellipse(-9, -18, 4.5, 3.5, .3, 0, TAU); l.fill();
      l.fillStyle = 'rgba(0,0,0,.22)'; l.beginPath(); l.ellipse(2, -15, 6, 2.5, 0, 0, TAU); l.fill(); l.beginPath(); l.ellipse(11, -17, 2.5, 3, 0, 0, TAU); l.fill();
      hair(l); shadeV(l, -35, 0, .22, .32); }, ol);
  // head
  const hx = kind === 'chimp' ? 16 : 17, hy = kind === 'chimp' ? -28 : kind === 'orangutan' ? -28 : -30, k = baby ? 1.3 : 1;
  const skin = kind === 'chimp' ? '#cfa98a' : kind === 'orangutan' ? '#6b4532' : '#2b2727', head = [seg(hx - 6, hy + 2, hx - 1, hy + 1, 6, 5), oval(hx, hy, 5 * k, 4.8 * k), oval(hx + 2.5 * k, hy + 2.6 * k, 3.4 * k, 2.4 * k)];
  if (kind === 'gorilla' && male && adult) head.push(oval(hx - 1.2, hy - 4, 3.6, 3.2)); // crest
  if (kind === 'chimp') head.push({ p: oval(hx - 3.5 * k, hy - .5 * k, 2 * k, 2.4 * k), c: skin }); // big ear
  if (kind === 'orangutan' && male && adult) head.push({ p: oval(hx - .5, hy + .5, 2.2, 7), c: skin }); // cheek pads
  group(g, head, c, l => { shadeV(l, hy - 8, hy + 6, .18, .25); }, ol);
  // face: brow ridge, bare skin round eyes and muzzle, nostrils
  E(g, hx + 2.2 * k, hy + .6 * k, 3.2 * k, 3.4 * k, skin); E(g, hx + 1.6 * k, hy - 1.8 * k, 3 * k, 1 * k, dk(skin, -.35));
  if (kind !== 'gorilla') E(g, hx + 3.4 * k, hy + 2 * k, 2.2 * k, 1.6 * k, dk(skin, kind === 'chimp' ? .15 : .1)); // muzzle
  eye(g, hx + 2.3 * k, hy - .8 * k, .7); E(g, hx + 4.3 * k, hy + 1.1 * k, .9, .5, '#141212');
  g.restore();
}

function kangaroo(g, f, p, baby) {
  const hop = [0, -3, -5, -3][f], c = p.col, ol = dk(c, -.6), far = dk(c, -.25);
  E(g, 0, 0, 11, 3.2, 'rgba(20,30,10,.28)');
  group(g, [...chain([[-4, -8 + hop], [-12, -4 + hop * .4], [-19, -1]], 5, 1.8)], dk(c, -.05), l => shadeV(l, -14, 0, .2, .25), ol);
  group(g, [oval(-1, -9 + hop, 5, 4.5), seg(1, -6 + hop, 4, -1.5 + hop * .3, 3, 2), seg(1, -1.2 + hop * .3, 9, -1 + hop * .3, 2.4, 1.8)], far, null, ol);
  group(g, [blob([[-6, -5 + hop], [-9, -14 + hop], [-4, -25 + hop], [3, -28 + hop], [6, -21 + hop], [4, -10 + hop], [0, -4 + hop]]), oval(-3, -9 + hop, 6, 5.2), seg(-1, -6 + hop, 3, -1.5 + hop * .3, 3.4, 2.2), seg(-2, -1.2 + hop * .3, 8, -1 + hop * .3, 2.6, 2), seg(3, -20 + hop, 7, -15 + hop, 1.8, 1.4)], c,
    l => { l.fillStyle = p.belly; l.beginPath(); l.ellipse(2, -16 + hop, 3.2, 7, -.2, 0, TAU); l.fill(); shadeV(l, -29 + hop, 0, .25, .28); }, ol);
  const hx = 5, hy = -30 + hop, k = baby ? 1.25 : 1;
  group(g, [seg(hx - 1.5 * k, hy - 1.5 * k, hx - 2.8 * k, hy - 8 * k, 2.4 * k, .9 * k), oval(hx, hy, 3.8 * k, 3 * k), seg(hx + 1, hy + .3, hx + 5.5 * k, hy + 1.6 * k, 3.6 * k, 2 * k), seg(hx - .2 * k, hy - 1.8 * k, hx - .5 * k, hy - 8.5 * k, 2.4 * k, .9 * k)], c, l => shadeV(l, hy - 9, hy + 4, .25, .25), ol);
  eye(g, hx + 1.4 * k, hy - .6 * k, .75); E(g, hx + 5.6 * k, hy + 1.3 * k, .8, .6, '#1a1210');
}
function flamingo(g, f, p, baby) {
  const c = baby ? '#c9c4bd' : p.col, ol = dk(c, -.55), stand = f === 0, sw = Math.sin(f / 4 * TAU) * 2.5;
  E(g, 0, 0, 6, 2, 'rgba(20,30,10,.25)');
  g.strokeStyle = '#d9707f'; g.lineCap = 'round'; g.lineWidth = 1.1;
  g.beginPath(); g.moveTo(0, -20); g.lineTo(-sw * .5, -10); g.lineTo(-sw, 0); g.stroke();
  g.beginPath(); if (stand) { g.moveTo(0, -20); g.lineTo(2.5, -14); g.lineTo(0, -16); } else { g.moveTo(0, -20); g.lineTo(sw * .5, -10); g.lineTo(sw, 0); } g.stroke();
  group(g, [oval(0, -22, 6.5, 4, -.15), seg(-5, -22, -8, -21, 3, 1.2), ...chain([[4.5, -24], [6.5, -29], [3.5, -33], [4.5, -38]], 2.2, 1.8), oval(5.5, -38.5, 2.2, 1.8)], c,
    l => { l.fillStyle = dk(c, -.15); l.beginPath(); l.ellipse(-1.5, -22.5, 4.5, 2.4, -.15, 0, TAU); l.fill(); if (!baby) { l.fillStyle = '#2a2224'; l.beginPath(); l.ellipse(-5.5, -21.5, 1.8, 1, 0, 0, TAU); l.fill(); } shadeV(l, -40, -18, .25, .2); }, ol, 1.4);
  g.fillStyle = '#f4ece6'; g.beginPath(); g.moveTo(6.5, -39); g.quadraticCurveTo(9.5, -38.5, 9, -35.5); g.lineTo(7.5, -37.5); g.closePath(); g.fill();
  g.fillStyle = '#1e1a1a'; g.beginPath(); g.moveTo(8.6, -37); g.quadraticCurveTo(9.4, -36, 9, -35.3); g.lineTo(8.2, -36.6); g.closePath(); g.fill();
  eye(g, 5.6, -39, .55);
}
function ostrich(g, f, p, baby) {
  const c = baby ? '#8e7f6b' : p.col, ol = '#100e0d', sw = Math.sin(f / 4 * TAU) * 4, leg = '#d7a597';
  E(g, 0, 0, 10, 3, 'rgba(20,30,10,.28)');
  group(g, [seg(-1, -22, -2 - sw * .4, -11, 3.6, 2.4), seg(-2 - sw * .4, -11, -sw, -1, 2.2, 1.8), oval(-sw + 1.5, -.8, 2.6, 1.1)], dk(leg, -.2), null, '#5a3c34', 1.2);
  group(g, [oval(0, -25, 10, 7.5, -.1), ...chain([[6, -28], [8.5, -38], [9, -46]], 3.4, 2.4), oval(9.8, -47, 3, 2.4)], c,
    l => { l.fillStyle = leg; l.fillRect(4, -50, 10, 21); l.fillStyle = c; l.beginPath(); l.ellipse(5.5, -27.5, 3, 3, 0, 0, TAU); l.fill(); if (!baby) { l.fillStyle = '#f4f1ea'; for (const [x, y] of [[-9, -27], [-10, -24], [-8, -21.5]]) { l.beginPath(); l.ellipse(x, y, 3, 2, -.4, 0, TAU); l.fill(); } l.fillStyle = 'rgba(255,255,255,.75)'; l.beginPath(); l.ellipse(2, -21, 4.5, 1.6, -.1, 0, TAU); l.fill(); } shadeV(l, -50, -17, .22, .3); }, ol, 1.5);
  group(g, [seg(1.5, -19.5, 2 + sw * .4, -11, 3.2, 2.4), seg(2 + sw * .4, -11, sw, -1, 2.2, 1.8), oval(sw + 1.5, -.8, 2.6, 1.1)], leg, null, '#5a3c34', 1.2);
  eye(g, 10.4, -47.6, .7); g.fillStyle = '#e8c9a8'; g.beginPath(); g.moveTo(12.4, -47.5); g.lineTo(15, -46.6); g.lineTo(12.4, -45.8); g.closePath(); g.fill();
}

const cache = {};
// one cached frame: kind = species id, f = 0..3, male, baby
// tone colours down a little towards real-life coats (bright, saturated colours read as cartoonish)
function mute(c) {
  const t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const tg = t.getContext('2d');
  if (!('filter' in tg)) return; tg.filter = 'saturate(.8) contrast(1.05) brightness(.97)'; tg.drawImage(c, 0, 0);
  const g = c.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.drawImage(t, 0, 0); g.restore();
}
export function animalSprite(id, f, male, baby) {
  const key = `${id}|${f}|${male ? 1 : 0}|${baby ? 1 : 0}`;
  if (cache[key]) return cache[key];
  const sp = SP[id], W = 120, H = 100, ax = 60, ay = 86;
  const c = document.createElement('canvas'); c.width = W * SC; c.height = H * SC;
  const g = c.getContext('2d'); g.scale(SC, SC); g.translate(ax, ay);
  const s = (baby ? .55 : 1) * (male && !baby ? 1.02 : .9); g.scale(s, s); // males a touch bigger
  const kind = sp.look.kind, f4 = f >> 1;
  if (kind === 'kangaroo') kangaroo(g, f4, sp.look, baby); else if (kind === 'flamingo') flamingo(g, f4, sp.look, baby); else if (kind === 'ostrich') ostrich(g, f4, sp.look, baby);
  else if (sp.bird) penguin(g, f4, baby); else if (sp.ape) gorilla(g, f, sp.look, male, baby); else quad(g, { ...sp.look, id }, f, male, baby);
  mute(c);
  return (cache[key] = { c, ax, ay, w: W, h: H });
}
export function animalThumb(id, size = 56) {
  const s = animalSprite(id, 0, true, false);
  const c = document.createElement('canvas'); c.width = size * 2; c.height = size * 2; const g = c.getContext('2d');
  const d = s.c.getContext('2d').getImageData(0, 0, s.c.width, s.c.height).data; let x0 = s.c.width, y0 = s.c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < s.c.height; y++) for (let x = 0; x < s.c.width; x++) if (d[(y * s.c.width + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, k = Math.min((size * 2 - 8) / bw, (size * 2 - 8) / bh);
  g.drawImage(s.c, x0, y0, bw, bh, (size * 2 - bw * k) / 2, (size * 2 - bh * k) / 2, bw * k, bh * k);
  return c;
}

// ---------- staff sprites ----------
export function personSprite(kind, f) {
  const key = 'p|' + kind + '|' + f; if (cache[key]) return cache[key];
  const W = 40, H = 50, ax = 20, ay = 44;
  const c = document.createElement('canvas'); c.width = W * SC; c.height = H * SC; const g = c.getContext('2d'); g.scale(SC, SC); g.translate(ax, ay);
  const sit = f === 'sit', sw = sit ? 0 : Math.sin(f / 4 * Math.PI * 2) * 2; // sitting: hips on a bench seat about 6px up
  const GS = ['#e84d3d', '#2f86c9', '#f6c453', '#8e5bd1', '#f08cb2', '#3fae6a', '#ff9a3c', '#e9ecef'], GP = ['#34495e', '#6b5b4b', '#2c3e50', '#7f8c8d'];
  const gi = kind.startsWith('guest') ? +kind.slice(5) : -1, child = gi >= 8;
  let shirt = kind === 'vet' ? '#f4f6f8' : kind === 'maint' ? '#e8862e' : '#4f7d3a', pants = kind === 'vet' ? '#3d6c9e' : kind === 'maint' ? '#3a4f6b' : '#7a6440', hat = kind === 'vet' || gi >= 0 ? null : kind === 'maint' ? '#3a4f6b' : '#c9a96a';
  if (gi >= 0) { shirt = GS[gi % 8]; pants = GP[gi % 4]; if (child) g.scale(.72, .72); }
  E(g, 0, 0, 5, 2, 'rgba(20,30,10,.25)');
  if (sit) { // thighs forward along the seat, shins hanging down
    g.fillStyle = dk(pants, -.2); g.beginPath(); g.roundRect(-2.5, -8.5, 7.5, 3, 1.3); g.fill(); leg(g, 4, -6.5, 6.5, 2.6, dk(pants, -.2), 0);
    g.fillStyle = pants; g.beginPath(); g.roundRect(-1.5, -7.5, 7.5, 3, 1.3); g.fill(); leg(g, 5, -5.5, 5.5, 2.6, pants, 0);
  } else { leg(g, -1.5, -9, 9, 2.6, dk(pants, -.2), -sw); leg(g, 1.5, -9, 9, 2.6, pants, sw); }
  if (sit) g.translate(0, 3); // seated: hips drop to the seat
  g.fillStyle = shirt; g.beginPath(); g.roundRect(-4, -19, 8, 11, 2.5); g.fill();
  if (kind === 'vet') { g.fillStyle = '#d83a3a'; g.fillRect(-1, -16, 2, 5); g.fillRect(-2.5, -14.5, 5, 2); }
  E(g, 0, -22.5, 3.2, 3.2, '#e8b98f');
  const hair = ['#5a3b22', '#2b1d12', '#c9a96a', '#8a3b1d'][Math.max(0, gi) % 4];
  if (hat) { E(g, 0, -24.5, 5.2, 1.4, hat); E(g, 0, -25.5, 3.2, 2.2, hat); } else E(g, 0, -24.5, 3.2, 1.8, hair);
  return (cache[key] = { c, ax, ay, w: W, h: H });
}
export function foodSprite(diet) {
  const key = 'food|' + diet; if (cache[key]) return cache[key];
  const W = 30, H = 24, ax = 15, ay = 16;
  const c = document.createElement('canvas'); c.width = W * SC; c.height = H * SC; const g = c.getContext('2d'); g.scale(SC, SC); g.translate(ax, ay);
  E(g, 0, 1, 9, 3.5, 'rgba(20,30,10,.25)');
  if (diet === 'hay') { E(g, 0, -2, 8, 4, '#d9b54a'); g.strokeStyle = '#b8932e'; g.lineWidth = .8; for (let i = -6; i < 7; i += 2) { g.beginPath(); g.moveTo(i, -4); g.lineTo(i + 2, 0); g.stroke(); } }
  else if (diet === 'meat') { E(g, -2, -2, 5, 3, '#b8443a'); E(g, 3, -2.5, 4, 2.6, '#c9564a'); E(g, -2, -2.5, 2, 1.2, '#f2d0c4'); }
  else if (diet === 'bamboo') { g.lineCap = 'round'; for (const [x, a] of [[-4, -.3], [0, .1], [4, -.1], [2, .4]]) { g.strokeStyle = '#7fae45'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x - 6 * Math.cos(a), -1 - 6 * Math.sin(a)); g.lineTo(x + 6 * Math.cos(a), -1 + 6 * Math.sin(a) - 2); g.stroke(); } E(g, 3, -4, 3, 1.2, '#5c9a3a', .4); }
  else if (diet === 'fish') { for (const [x, y] of [[-3, -1], [3, -2], [0, -4]]) { E(g, x, y, 4, 1.6, '#8fb3c9'); g.fillStyle = '#6f93a9'; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x - 6, y - 1.5); g.lineTo(x - 6, y + 1.5); g.fill(); } }
  else { E(g, -3, -2, 2.6, 2.6, '#e84d3d'); E(g, 2, -2, 3, 2.2, '#f6c453'); E(g, 0, -4.5, 2.4, 2.4, '#7cbc52'); }
  return (cache[key] = { c, ax, ay, w: W, h: H });
}
export function dungSprite() {
  if (cache.dung) return cache.dung;
  const W = 16, H = 12, ax = 8, ay = 8; const c = document.createElement('canvas'); c.width = W * SC; c.height = H * SC; const g = c.getContext('2d'); g.scale(SC, SC); g.translate(ax, ay);
  E(g, 0, 0, 4, 2, '#5b4126'); E(g, .5, -1.5, 3, 1.6, '#6b4c2c'); E(g, 0, -2.8, 1.8, 1.2, '#7a5833');
  return (cache.dung = { c, ax, ay, w: W, h: H });
}

export function litterSprite() {
  if (cache.litter) return cache.litter;
  const W = 16, H = 10, ax = 8, ay = 6; const c = document.createElement('canvas'); c.width = W * SC; c.height = H * SC; const g = c.getContext('2d'); g.scale(SC, SC); g.translate(ax, ay);
  g.fillStyle = '#f4f1e8'; g.fillRect(-5, -2, 4, 3); g.fillStyle = '#e84d3d'; g.fillRect(1, -1, 3, 2.4); g.fillStyle = '#c9c2ad'; g.beginPath(); g.arc(-1, 1.5, 1.5, 0, 7); g.fill();
  return (cache.litter = { c, ax, ay, w: W, h: H });
}
