// Wild Acres: all sounds are synthesized here, no audio files.
const CROWD_FILE = 'sounds/crowd.mp3'; // "City park" by klankbeeld (freesound #750828), 45 s seamless loop
// real recordings for some animal calls (others are synthesized); "tiger" by bidone (freesound #67357); "wolf howl" by bridoom (freesound #252678); "bear growl" by Universfield and "zebra whinnying" by cartoon_music (Pixabay)
const CALL_FILES = { tiger: 'sounds/tiger.mp3', wolf: 'sounds/wolf.mp3', grizzly: 'sounds/bear.mp3', polarbear: 'sounds/bear.mp3', zebra: 'sounds/zebra.mp3', elephant: 'sounds/elephant.mp3', penguin: 'sounds/penguin.mp3' }, callBufs = {};
let hasCrowd = false, ac = null, master = null, crowd = null, noiseBuf = null, muted = false, nextBird = 0, nextCall = 0, nextVoice = 0;
const rnd = (a, b) => a + Math.random() * (b - a);
export function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  master = ac.createGain(); master.gain.value = muted ? 0 : .6; master.connect(ac.destination);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // crowd chatter: a loop of many synthetic voices babbling (rendered once, offline), faded in with the crowd size
  crowd = ac.createGain(); crowd.gain.value = 0; crowd.connect(master);
  // crowd sound comes from a real recording if one is added at sounds/crowd.mp3; otherwise it stays silent
  // (the synthesized chatter below didn't sound right, so it's kept only for reference)
  const loads = {}; for (const [sp, f] of Object.entries(CALL_FILES)) (loads[f] ||= fetch(new URL('../' + f, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b))).then(buf => { callBufs[sp] = buf; }).catch(() => {});
  if (CROWD_FILE) fetch(new URL('../' + CROWD_FILE, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b))
    .then(buf => { const src = ac.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(crowd); src.start(); hasCrowd = true; }).catch(() => {});
}
// ---------- voices ----------
// vowel formants (F1, F2, F3) for an adult man; women and children are scaled up
const VOWELS = [[800, 1200, 2500], [400, 2000, 2600], [300, 2300, 3000], [500, 900, 2400], [350, 800, 2300], [520, 1500, 2500], [660, 1700, 2400]];
// one voice saying a "phrase": syllables with a pitch contour, moving between vowels, through three formant filters
function phrase(c, out, t, o) {
  const { f0, fs, syl, pan, vol } = o;
  const src = c.createOscillator(); src.type = o.soft ? 'triangle' : 'sawtooth';
  const pn = c.createStereoPanner ? c.createStereoPanner() : null; const amp = c.createGain(); amp.gain.value = 0;
  const fl = [0, 1, 2].map(i => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = [6, 9, 10][i]; const g = c.createGain(); g.gain.value = [1, .55, .3][i]; src.connect(f).connect(g).connect(amp); return f; });
  // breathy consonants: a little noise into the same envelope
  const nz = c.createBufferSource(); nz.buffer = o.noise; const nf = c.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 2500; const ng = c.createGain(); ng.gain.value = 0;
  nz.connect(nf).connect(ng).connect(amp);
  if (pn) { pn.pan.value = pan; amp.connect(pn).connect(out); } else amp.connect(out);
  let tt = t; const rise = Math.random() < .3; // questions go up at the end
  src.frequency.setValueAtTime(f0, t);
  for (let i = 0; i < syl; i++) {
    const d = rnd(.09, .22), v = VOWELS[(Math.random() * VOWELS.length) | 0], last = i === syl - 1;
    fl.forEach((f, k) => f.frequency.setTargetAtTime(v[k] * fs, tt, .025));
    const p = f0 * (last ? (rise ? 1.25 : .82) : rnd(.9, 1.15)) * (1 - i / syl * .12);
    src.frequency.setTargetAtTime(p, tt, .04);
    const pk = vol * rnd(.6, 1) * (i === 0 ? 1.15 : 1);
    amp.gain.setTargetAtTime(pk, tt + .01, .018); amp.gain.setTargetAtTime(pk * .15, tt + d * .75, .02);
    if (!o.soft && Math.random() < .5) { ng.gain.setTargetAtTime(vol * .35, tt, .01); ng.gain.setTargetAtTime(0, tt + .035, .01); }
    tt += d + (Math.random() < .15 ? rnd(.06, .18) : 0);
  }
  amp.gain.setTargetAtTime(0, tt, .03);
  src.start(t); src.stop(tt + .3); nz.start(t, Math.random()); nz.stop(tt + .3);
  return tt;
}
function laugh(c, out, t, o) { // "ha ha ha"
  const n = 3 + ((Math.random() * 4) | 0); let tt = t;
  for (let i = 0; i < n; i++) { phrase(c, out, tt, { ...o, syl: 1, f0: o.f0 * (1.25 - i * .05) }); tt += rnd(.16, .22); }
  return tt;
}
const VOICE = () => { const r = Math.random(); return r < .4 ? { f0: rnd(95, 140), fs: 1 } : r < .8 ? { f0: rnd(170, 240), fs: 1.17 } : { f0: rnd(240, 320), fs: 1.3 }; };
export async function renderChatter(rate) {
  const LEN = 14, FADE = 1.5, c = new OfflineAudioContext(2, Math.ceil(rate * (LEN + FADE)), rate);
  const nb = c.createBuffer(1, rate, rate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  // a distant murmur: lots of quiet, muffled voices blended into a soft noise bed, so no single voice stands out
  const bus = c.createGain(); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = .5;
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140;
  bus.connect(lp).connect(hp).connect(c.destination);
  { const bb = c.createBuffer(2, Math.ceil(rate * (LEN + FADE)), rate); for (let ch = 0; ch < 2; ch++) { const d = bb.getChannelData(ch); let last = 0; for (let i = 0; i < d.length; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 1.2; } }
    const bs = c.createBufferSource(); bs.buffer = bb; const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 450; bf.Q.value = .7; bs.connect(bf).connect(c.destination); bs.start(); }
  for (let p = 0; p < 80; p++) {
    const v = VOICE(), pan = rnd(-.9, .9), vol = rnd(.008, .014); let t = rnd(0, 3);
    while (t < LEN + FADE - .5) { t = phrase(c, bus, t, { ...v, syl: 2 + ((Math.random() * 7) | 0), pan, vol, noise: nb, soft: true }); t += rnd(.5, 3); }
  }
  const buf = await c.startRendering();
  // make it loop seamlessly: cross-fade the tail into the start
  const n = Math.ceil(rate * LEN), f = Math.ceil(rate * FADE), out = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: rate });
  for (let ch = 0; ch < 2; ch++) { const a = buf.getChannelData(ch), o = out.getChannelData(ch); o.set(a.subarray(0, n)); for (let i = 0; i < f; i++) { const k = i / f; o[i] = a[i] * k + a[n + i] * (1 - k); } }
  // even out the level: peak at .3
  let pk = 1e-6; for (let ch = 0; ch < 2; ch++) for (const x of out.getChannelData(ch)) pk = Math.max(pk, Math.abs(x));
  for (let ch = 0; ch < 2; ch++) { const o = out.getChannelData(ch); for (let i = 0; i < o.length; i++) o[i] *= .3 / pk; }
  return out;
}
// a nearby guest laughing or going "ooh"
function nearVoice() {
  const v = VOICE(), o = { ...v, pan: rnd(-.6, .6), vol: rnd(.025, .045), noise: noiseBuf }, t = ac.currentTime + .02;
  if (Math.random() < .5) laugh(ac, master, t, o); else phrase(ac, master, t, { ...o, syl: 1 + ((Math.random() * 3) | 0) });
}
export function setMuted(m) { muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : .6, ac.currentTime, .05); }
export const ready = () => !!ac && !muted;
function env(g, t, a, peak, dur) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); }
function osc(type, t, dur, freqs, peak, dest, filt) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(freqs[0], t); freqs.slice(1).forEach((f, i) => o.frequency.linearRampToValueAtTime(f, t + dur * (i + 1) / (freqs.length - 1)));
  env(g, t, Math.min(.08, dur / 4), peak, dur);
  let n = o; if (filt) { const f = ac.createBiquadFilter(); f.type = filt[0]; f.frequency.value = filt[1]; f.Q.value = filt[2] || 1; o.connect(f); n = f; }
  n.connect(g).connect(dest || master); o.start(t); o.stop(t + dur + .05); return o;
}
function noise(t, dur, type, freq, peak, q = 1, dest) {
  const s = ac.createBufferSource(); s.buffer = noiseBuf; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain();
  env(g, t, Math.min(.1, dur / 3), peak, dur); s.connect(f).connect(g).connect(dest || master); s.start(t, Math.random()); s.stop(t + dur + .05);
}
function vib(o, t, rate, depth, dur) { const l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = rate; g.gain.value = depth; l.connect(g).connect(o.frequency); l.start(t); l.stop(t + dur); }
function birds() {
  const t = ac.currentTime, n = 2 + (Math.random() * 4 | 0), base = rnd(2600, 4200);
  for (let i = 0; i < n; i++) { const s = t + i * rnd(.09, .16); osc('sine', s, .07, [base, base * rnd(1.1, 1.35), base * .9], .025); }
}
const KIND = { lion: 'roar', tiger: 'roar', leopard: 'roar', jaguar: 'roar', snowleopard: 'roar', cheetah: 'chirp', grizzly: 'growl', polarbear: 'growl', panda: 'bleat',
  elephant: 'trumpet', wolf: 'howl', hippo: 'grunt', rhino: 'grunt', gorilla: 'hoot', camel: 'grunt', zebra: 'bray', penguin: 'squawk', flamingo: 'squawk', ostrich: 'boom',
  alligator: 'hiss', antelope: 'snort', giraffe: 'snort', kangaroo: 'snort',
  komodo: 'hiss', cougar: 'growl', reindeer: 'grunt', mtngoat: 'bleat', bison: 'grunt', moose: 'grunt', warthog: 'grunt', hyena: 'hoot', redpanda: 'chirp', arcticfox: 'chirp', blackbear: 'growl', orangutan: 'hoot', chimp: 'hoot' };
export function call(sp, vol = 1) {
  if (!ac || muted) return;
  const t = ac.currentTime + .02, k = KIND[sp] || 'snort', v = vol * 1.8; // synth stand-ins are boosted so they're heard over the park
  if (callBufs[sp]) { const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = callBufs[sp]; s.playbackRate.value = rnd(.93, 1.05); g.gain.value = .9 * vol; s.connect(g).connect(master); s.start(t); return; }
  if (k === 'roar') { noise(t, 1.3, 'lowpass', 380, .5 * v, 2); osc('sawtooth', t, 1.3, [110, 140, 70], .18 * v, null, ['lowpass', 500]); }
  else if (k === 'growl') { noise(t, .9, 'lowpass', 300, .45 * v, 3); osc('sawtooth', t, .9, [80, 95, 70], .15 * v, null, ['lowpass', 350]); }
  else if (k === 'trumpet') { const o = osc('sawtooth', t, 1.1, [380, 720, 640, 480], .12 * v, null, ['bandpass', 900, 1.5]); vib(o, t, 9, 25, 1.1); }
  else if (k === 'howl') { const o = osc('sine', t, 2.2, [380, 620, 640, 500], .12 * v); vib(o, t, 5, 8, 2.2); }
  else if (k === 'grunt') { osc('sawtooth', t, .45, [85, 70], .2 * v, null, ['lowpass', 300]); noise(t, .4, 'lowpass', 250, .25 * v); }
  else if (k === 'hoot') { for (let i = 0; i < 4; i++) osc('sine', t + i * .18, .14, [300 + i * 40, 360 + i * 50], .12 * v); }
  else if (k === 'bray') { for (let i = 0; i < 3; i++) { osc('square', t + i * .36, .18, [620, 560], .05 * v, null, ['bandpass', 900]); osc('square', t + i * .36 + .18, .18, [320, 280], .05 * v, null, ['bandpass', 600]); } }
  else if (k === 'squawk') { for (let i = 0; i < 2; i++) osc('square', t + i * .2, .14, [880, 700], .05 * v, null, ['bandpass', 1200, 2]); }
  else if (k === 'boom') { osc('sine', t, .7, [70, 60], .3 * v); }
  else if (k === 'hiss') noise(t, .8, 'highpass', 3000, .12 * v);
  else if (k === 'chirp') { for (let i = 0; i < 2; i++) osc('sine', t + i * .15, .1, [1400, 1800], .06 * v); }
  else if (k === 'bleat') osc('triangle', t, .5, [500, 650, 420], .08 * v);
  else noise(t, .25, 'bandpass', 1100, .2 * v, 2);
}
// once per frame: crowd level, birdsong and now and then a far-off animal call
export function ambience(guests, species, now) {
  if (!ac || muted) return;
  if (hasCrowd) crowd.gain.setTargetAtTime(guests ? Math.min(.5, .1 + guests / 150) : 0, ac.currentTime, .8);
  // birdsong now comes from the park recording, so the synthesized birds are off (Nicole)
  if (species.length && now > nextCall) { nextCall = now + rnd(9000, 22000); if (nextCall - now < 30000) call(species[(Math.random() * species.length) | 0], .35); }
}
export function ui(kind) {
  if (!ac || muted) return;
  const t = ac.currentTime;
  if (kind === 'build') osc('triangle', t, .14, [520, 780], .08);
  else if (kind === 'demolish') { osc('square', t, .14, [300, 120], .05); noise(t, .15, 'lowpass', 900, .1); }
  else if (kind === 'dig') noise(t, .15, 'lowpass', 500, .2);
  else if (kind === 'coin') { osc('square', t, .06, [990, 990], .04); osc('square', t + .07, .12, [1320, 1320], .04); }
  else if (kind === 'birth') [660, 830, 990].forEach((f, i) => osc('sine', t + i * .1, .18, [f, f], .07));
}
