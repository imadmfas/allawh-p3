/* هيا نلعب ونتعلم — لعبة المحطات في «مكتبتي الملوّنة». البيانات يولّدها engine/tools/build_play.py.
   شخصيات مستديرة أصلية، خمس خرائط مفتوحة، خمس محطات بأبواب لكل كتاب، وأسئلة صوتية من الدرس الأول. */
(() => {
'use strict';
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const AR = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
const TEST = /[?&]test=1/.test(location.search);
const show = (id, on = true) => $(id).classList.toggle('hide', !on);

/* ---------- الحفظ ---------- */
const KEY = 'mk-play-p3';
try { if (!localStorage.getItem(KEY) && localStorage.getItem('mk-play-v1')) { const o = JSON.parse(localStorage.getItem('mk-play-v1')); localStorage.setItem(KEY, JSON.stringify({ av: o.av, coins: o.coins, own: o.own, stars: {}, made: o.made })); } } catch (e) {}
const S = { av: { skin: 1, hair: 'short', hc: 0, face: 0, shirt: 1, pants: 0, hat: 'none', back: 'none', pet: 'none' }, coins: 0, own: ['none', 'cap', 'backpack'], stars: {}, made: false };
try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && o.av) Object.assign(S, o, { av: Object.assign(S.av, o.av) }); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const setCoins = () => document.querySelectorAll('.coins').forEach((e) => { e.textContent = AR(e.closest('#hud') ? G.earned : S.coins); }); // أثناء اللعب يظهر ما جُمع في هذا الدرس، ولا يُسجَّل إلا بإكماله

/* ---------- الصوت ---------- */
const BASE = './';
const srcOf = (f) => f.startsWith('ui:') ? BASE + 'ui-audio/' + f.slice(3) : f.startsWith('bk:') ? BASE + 'audio/' + f.split(':')[2] : BASE + 'audio/' + f;
const Voice = {
  a: new Audio(), tok: 0, res: null,
  async play(list, onEach) {
    const t = ++this.tok; this.stop();
    for (const it of [].concat(list)) { if (!it || typeof it !== 'string') continue; if (t !== this.tok) return false; if (onEach) onEach(it); await this.one(it); }
    return t === this.tok;
  },
  one(it) { if (it.startsWith('tts:')) return this.tts(it.slice(4)); return new Promise((res) => { const a = this.a; this.res = res; a.onended = a.onerror = () => res(); a.src = srcOf(it); const p = a.play(); if (p && p.catch) p.catch(() => res()); }); },
  tts(t) { return new Promise((res) => { try { const u = new SpeechSynthesisUtterance(t.replace(/\.{3,}/g, ' ')); const en = /[A-Za-z]/.test(t) && !/[\u0600-\u06FF]/.test(t); u.lang = en ? 'en-US' : 'ar-SA'; const v = speechSynthesis.getVoices().find((x) => x.lang && x.lang.toLowerCase().startsWith(en ? 'en' : 'ar')); if (v) u.voice = v; u.rate = 0.9; this.res = res; u.onend = u.onerror = () => res(); speechSynthesis.speak(u); setTimeout(res, 12000); } catch (e) { res(); } }); },
  stop() { try { speechSynthesis.cancel(); } catch (e) {} try { this.a.pause(); } catch (e) {} if (this.res) { const r = this.res; this.res = null; r(); } },
};
let AC = null;
const beep = (f, d = 0.12, type = 'sine', vol = 0.15, to = null, delay = 0) => {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + d + 0.02);
  } catch (e) {}
};
const noise = (d = 0.1, vol = 0.1, freq = 800, type = 'lowpass', delay = 0) => {
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const n = Math.floor(AC.sampleRate * d), b = AC.createBuffer(1, n, AC.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); src.buffer = b; f.type = type; f.frequency.value = freq; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(AC.destination); src.start(AC.currentTime + delay);
  } catch (e) {}
};
let stepN = 0;
const SFX = {
  step: () => { stepN++; noise(0.07, 0.16, stepN % 2 ? 520 : 400); beep(stepN % 2 ? 150 : 120, 0.05, 'sine', 0.06); },
  land: () => { noise(0.14, 0.24, 300); beep(110, 0.12, 'sine', 0.14, 60); },
  boing: () => { beep(180, 0.35, 'sine', 0.16, 900); beep(360, 0.3, 'triangle', 0.06, 1400, 0.03); },
  gem: () => [1319, 1568, 2093, 2637].forEach((f, i) => beep(f, 0.18, 'sine', 0.09, null, i * 0.06)),
  hoot: () => { beep(520, 0.14, 'sine', 0.12, 430); beep(520, 0.2, 'sine', 0.12, 400, 0.2); },
  door: () => { beep(1200, 0.04, 'square', 0.08); beep(900, 0.05, 'square', 0.08, null, 0.09); noise(0.12, 0.2, 900, 'bandpass', 0.18);
    for (let i = 0; i < 9; i++) beep(95 + i * 9 + (i % 2) * 14, 0.11, 'sawtooth', 0.045, 110 + i * 10, 0.3 + i * 0.09);
    noise(0.2, 0.26, 240, 'lowpass', 1.15); beep(80, 0.2, 'sine', 0.16, 50, 1.15); [784, 1047, 1319].forEach((f, i) => beep(f, 0.25, 'triangle', 0.1, null, 1.3 + i * 0.1)); },
  chest: () => { noise(0.1, 0.2, 700, 'bandpass'); for (let i = 0; i < 6; i++) beep(70 + i * 12, 0.1, 'sawtooth', 0.04, null, 0.08 + i * 0.07); [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => beep(f, 0.22, 'sine', 0.08, null, 0.6 + i * 0.07)); },
  bump: () => beep(140, 0.06, 'square', 0.04),
  pick: () => beep(880, 0.05, 'triangle', 0.08, 1100),
  coin: () => { beep(988, 0.07, 'square', 0.07); beep(1319, 0.14, 'square', 0.07, null, 0.07); },
  jump: () => { beep(300, 0.18, 'sine', 0.13, 640); noise(0.06, 0.08, 1800, 'highpass'); },
  splash: () => { noise(0.45, 0.3, 1400, 'bandpass'); beep(500, 0.35, 'sine', 0.1, 90); noise(0.3, 0.12, 2600, 'highpass', 0.15); },
  ok: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.16, 'triangle', 0.14, null, i * 0.09)),
  no: () => beep(220, 0.25, 'sine', 0.14, 160),
  tap: () => beep(660, 0.05, 'sine', 0.08),
  win: () => [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => beep(f, 0.2, 'triangle', 0.15, null, i * 0.12)),
};

/* ---------- المشهد ---------- */
const T = window.THREE;
const cv = $('#cv');
const R = new T.WebGLRenderer({ canvas: cv, antialias: true });
R.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(55, 1, 0.1, 260);
scene.add(new T.HemisphereLight(0xffffff, 0x8d99ae, 0.95));
const sun = new T.DirectionalLight(0xffffff, 0.75); sun.position.set(6, 12, 8); scene.add(sun);
let W = 1, H = 1, wide = false, shift = 0; // shift: نسبة اللوح الظاهر (لإزاحة مركز المشهد)
const resize = () => {
  W = window.innerWidth; H = window.innerHeight; wide = W > H * 1.15; document.body.classList.toggle('wide', wide);
  R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 68 : 55;
  if (shift) { if (wide) cam.setViewOffset(W, H, -W * 0.56 / 2, 0, W, H); else cam.setViewOffset(W, H, 0, H * 0.58 / 2, W, H); } else cam.clearViewOffset();
  cam.updateProjectionMatrix();
};
const setShift = (on) => { shift = on ? 1 : 0; resize(); };
window.addEventListener('resize', resize);

const geoC = {}, matC = {};
const mat = (c) => matC[c] || (matC[c] = new T.MeshLambertMaterial({ color: c }));
const boxG = (w, h, d) => { const k = w + '|' + h + '|' + d; return geoC[k] || (geoC[k] = new T.BoxGeometry(w, h, d)); };
const box = (p, w, h, d, c, x = 0, y = 0, z = 0) => { const m = new T.Mesh(boxG(w, h, d), typeof c === 'number' || typeof c === 'string' ? mat(c) : c); m.position.set(x, y, z); p.add(m); return m; };
const shape = (p, g, c, x = 0, y = 0, z = 0) => { const m = new T.Mesh(g, typeof c === 'object' && c.isMaterial ? c : mat(c)); m.position.set(x, y, z); p.add(m); return m; };
const shade = (c, f) => { const k = new T.Color(c); k.r = Math.min(1, k.r * f); k.g = Math.min(1, k.g * f); k.b = Math.min(1, k.b * f); return k.getHex(); };
const rngOf = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---------- الشخصية المستديرة ---------- */
const SKIN = ['#ffe0c2', '#f6c9a6', '#e0ac7e', '#c68a5c', '#8d5a3b'];
const HAIRC = ['#2b2118', '#5c3a21', '#a0522d', '#e8c15a', '#d9480f', '#f783ac', '#4dabf7', '#f8f9fa'];
const SHIRT = ['#ff6b6b', '#339af0', '#51cf66', '#fcc419', '#b197fc', '#ff922b', '#f783ac', '#22b8cf'];
const PANTS = ['#364fc7', '#495057', '#2b8a3e', '#862e9c', '#e8590c', '#5c940d'];
const sphG = {}, sph = (p, r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const k = Math.round(r * 1000); const m = shape(p, sphG[k] || (sphG[k] = new T.SphereGeometry(r, 20, 14)), c, x, y, z); m.scale.set(sx, sy, sz); return m; };
const cyl = (p, rt, rb, h, c, x = 0, y = 0, z = 0, seg = 14) => shape(p, new T.CylinderGeometry(rt, rb, h, seg), c, x, y, z);
const cone = (p, r, h, c, x = 0, y = 0, z = 0, seg = 12) => shape(p, new T.ConeGeometry(r, h, seg), c, x, y, z);
const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
const dbl = (c) => new T.MeshLambertMaterial({ color: c, side: T.DoubleSide });
/* رعاية درهم: صور ثابتة هادئة على بعض المتاجر ولوحات قليلة في المدينة */
const DHX = {}, DHP = ['biscuit', 'juice', 'chips', 'cake'], DHS = { biscuit: [2.3, 0.9], juice: [0.8, 1.46], chips: [1.14, 1.46], cake: [2.3, 1.28], logo: [0.66, 0.56] };
let dhN = 0, dhB = 0, dhOn = true; // لا لوحات في عوالم التربية الإسلامية
const dhMat = (id) => { const D = window.DIRHAM; if (!D || !dhOn) return null; if (!DHX[id]) { const t = new T.TextureLoader().load(D.url(id)); DHX[id] = new T.MeshBasicMaterial({ map: t, side: T.DoubleSide }); } return DHX[id]; };
const dhPic = (g, id, x, y, z, k = 1) => { const m = dhMat(id); if (!m) return null; const [w, h] = DHS[id]; return shape(g, new T.PlaneGeometry(w * k, h * k), m, x, y, z); };
const buildAvatar = (a) => {
  const g = new T.Group(), skin = SKIN[a.skin], hc = HAIRC[a.hc], sh = SHIRT[a.shirt], pa = PANTS[a.pants], P = {}, ink = '#3b2a1e';
  const limb = (x, y, r, len, c) => { const piv = new T.Group(); piv.position.set(x, y, 0); cyl(piv, r, r * 0.92, len, c, 0, -len / 2, 0); sph(piv, r, c); g.add(piv); return piv; };
  P.legL = limb(-0.12, 0.44, 0.105, 0.3, pa); P.legR = limb(0.12, 0.44, 0.105, 0.3, pa);
  [P.legL, P.legR].forEach((l) => sph(l, 0.12, ink, 0, -0.34, 0.05, 1, 0.62, 1.5));
  P.body = sph(g, 0.27, sh, 0, 0.7, 0, 1, 1.12, 0.86);
  sph(g, 0.275, pa, 0, 0.56, 0, 0.98, 0.5, 0.85);
  sph(g, 0.07, shade(sh, 1.3), 0, 0.76, 0.215, 1, 1, 0.4);
  P.armL = limb(-0.3, 0.9, 0.085, 0.28, sh); P.armR = limb(0.3, 0.9, 0.085, 0.28, sh);
  [P.armL, P.armR].forEach((l) => sph(l, 0.095, skin, 0, -0.32, 0));
  P.armL.rotation.z = -0.25; P.armR.rotation.z = 0.25;
  const head = new T.Group(); head.position.set(0, 1.26, 0); g.add(head); P.head = head; const R0 = 0.37;
  sph(head, R0, skin); sph(head, 0.07, skin, -0.37, -0.02, 0, 0.5, 1, 1); sph(head, 0.07, skin, 0.37, -0.02, 0, 0.5, 1, 1);
  // الوجه
  const eye = (x) => { sph(head, 0.055, ink, x, 0.02, 0.335, 1, 1.15, 0.5); sph(head, 0.018, '#ffffff', x + 0.018, 0.045, 0.362, 1, 1, 0.5); };
  const arc = (x, y, r, flip) => { const m = shape(head, new T.TorusGeometry(r, 0.017, 6, 14, Math.PI), basic(ink), x, y, 0.352); if (flip) m.rotation.z = Math.PI; return m; };
  eye(-0.13); if (a.face === 2) arc(0.13, 0.0, 0.05); else eye(0.13);
  if (a.face === 1) { const m = shape(head, new T.CircleGeometry(0.1, 16, Math.PI, Math.PI), basic('#7a1f1f'), 0, -0.07, 0.354); m.scale.y = 1.1; shape(head, new T.CircleGeometry(0.05, 12), basic('#ff8787'), 0, -0.145, 0.356).scale.y = 0.6; }
  else if (a.face === 3) sph(head, 0.045, '#7a1f1f', 0, -0.12, 0.34, 1, 1.2, 0.5);
  else arc(0, -0.08, 0.085, true);
  [-1, 1].forEach((s) => { const c = shape(head, new T.CircleGeometry(0.055, 12), basic('#ff8787', { transparent: true, opacity: 0.55 }), s * 0.225, -0.08, 0.296); c.rotation.y = s * 0.62; });
  // الشعر
  const hair = a.hair, capG = new T.SphereGeometry(R0 * 1.06, 22, 12, 0, 6.3, 0, 1.75);
  if (hair === 'hijab') { sph(head, 0.41, hc, 0, 0.02, -0.085); cyl(head, 0.2, 0.37, 0.3, hc, 0, -0.42, -0.02); sph(head, 0.2, hc, 0, -0.3, 0.06, 1.25, 0.5, 1.2); }
  else {
    const cap = shape(head, capG, hc); cap.rotation.x = -0.5;
    if (hair === 'short') { sph(head, 0.13, hc, 0.1, 0.3, 0.2, 1.5, 0.6, 1); sph(head, 0.1, hc, -0.14, 0.31, 0.17, 1.3, 0.6, 1); }
    if (hair === 'spiky') [[-0.2, 0.28, 0.05, 0.5], [0, 0.36, 0.08, 0], [0.2, 0.28, 0.05, -0.5], [-0.12, 0.33, -0.14, 0.3], [0.13, 0.33, -0.14, -0.3], [0, 0.3, 0.24, 0]].forEach(([x, y, z, rz]) => { const c = cone(head, 0.09, 0.26, hc, x, y + 0.06, z, 8); c.rotation.set(z * 2.4, 0, rz); });
    if (hair === 'long') { sph(head, 0.36, hc, 0, -0.2, -0.16, 1.08, 1.5, 0.62); sph(head, 0.12, hc, 0, 0.3, 0.2, 2, 0.6, 1); }
    if (hair === 'pigtails') { [-1, 1].forEach((s) => { sph(head, 0.15, hc, s * 0.44, -0.02, -0.04, 1, 1.25, 1); sph(head, 0.06, '#ff6b6b', s * 0.37, 0.14, -0.02); }); sph(head, 0.12, hc, 0, 0.3, 0.2, 2, 0.6, 1); }
    if (hair === 'bun') { sph(head, 0.17, hc, 0, 0.4, -0.12); sph(head, 0.12, hc, 0, 0.3, 0.2, 2, 0.6, 1); sph(head, 0.05, '#ffd43b', 0.16, 0.34, 0.12); }
  }
  if (a.hat === 'cap') { const m = shape(head, new T.SphereGeometry(0.4, 20, 10, 0, 6.3, 0, 1.45), '#e03131', 0, 0.03, 0); m.rotation.x = -0.12; cyl(head, 0.2, 0.2, 0.03, '#c92a2a', 0, 0.16, 0.42).scale.z = 1.2; sph(head, 0.04, '#ffffff', 0, 0.44, 0); }
  if (a.hat === 'explorer') { cyl(head, 0.56, 0.56, 0.035, '#c9a66b', 0, 0.24, 0, 20); shape(head, new T.SphereGeometry(0.32, 18, 10, 0, 6.3, 0, 1.57), '#b08d57', 0, 0.24, 0); cyl(head, 0.325, 0.325, 0.06, '#7a4a2a', 0, 0.28, 0, 20); }
  if (a.hat === 'crown') { shape(head, new T.CylinderGeometry(0.24, 0.2, 0.14, 14, 1, true), dbl('#ffd43b'), 0, 0.4, 0); for (let i = 0; i < 7; i++) { const t = i * 0.9; cone(head, 0.05, 0.14, '#ffd43b', Math.cos(t) * 0.23, 0.53, Math.sin(t) * 0.23, 6); } sph(head, 0.04, '#e03131', 0, 0.41, 0.23); }
  if (a.back === 'backpack') { sph(g, 0.2, '#ff922b', 0, 0.74, -0.25, 1.05, 1.15, 0.62); sph(g, 0.1, '#ffd43b', 0, 0.68, -0.36, 1.2, 0.8, 0.5); }
  if (a.back === 'cape') { const piv = new T.Group(); piv.position.set(0, 0.95, -0.12); const m = shape(piv, new T.CylinderGeometry(0.26, 0.42, 0.66, 12, 1, true, 1.9, 2.5), dbl('#e03131'), 0, -0.33, 0.1); m.rotation.y = 0; g.add(piv); P.cape = piv; sph(g, 0.06, '#ffd43b', 0, 0.93, 0.2); }
  if (a.back === 'wings') [-1, 1].forEach((s) => { const w = new T.Group(); w.position.set(s * 0.08, 0.82, -0.22); const m1 = shape(w, new T.CircleGeometry(0.3, 16), dbl('#fff3bf'), s * 0.3, 0.12, 0); m1.scale.y = 1.2; shape(w, new T.CircleGeometry(0.2, 14), dbl('#ffd43b'), s * 0.24, -0.2, 0); g.add(w); (P.wings = P.wings || []).push([w, s]); });
  const sh0 = shape(g, new T.CircleGeometry(0.34, 18), basic('#000000', { transparent: true, opacity: 0.22 }), 0, 0.02, 0); sh0.rotation.x = -1.5708; P.shadow = sh0;
  g.userData.P = P; return g;
};
const buildPet = (kind) => {
  if (!kind || kind === 'none') return null; const g = new T.Group(), ink = '#3b2a1e';
  if (kind === 'cat') { sph(g, 0.2, '#ff922b', 0, 0.2, 0, 1, 0.9, 1.3); sph(g, 0.18, '#ff922b', 0, 0.42, 0.2); cone(g, 0.06, 0.12, '#e8590c', -0.1, 0.6, 0.2, 6); cone(g, 0.06, 0.12, '#e8590c', 0.1, 0.6, 0.2, 6); const t = cyl(g, 0.035, 0.035, 0.3, '#e8590c', 0, 0.34, -0.28); t.rotation.x = -0.6; sph(g, 0.03, ink, -0.07, 0.45, 0.36); sph(g, 0.03, ink, 0.07, 0.45, 0.36); sph(g, 0.03, '#ff8787', 0, 0.4, 0.38); sph(g, 0.1, '#fff', 0, 0.17, 0.12, 1, 0.8, 1); }
  if (kind === 'bird') { g.userData.fly = 1.5; sph(g, 0.17, '#51cf66', 0, 0, 0, 1, 1, 1.2); sph(g, 0.13, '#ffd43b', 0, 0.16, 0.12); const b = cone(g, 0.05, 0.12, '#ff6b6b', 0, 0.14, 0.27, 6); b.rotation.x = 1.57; [-1, 1].forEach((s) => { const w = sph(g, 0.14, '#339af0', s * 0.2, 0.02, -0.02, 1, 0.2, 0.8); (g.userData.flap = g.userData.flap || []).push([w, s]); }); sph(g, 0.025, ink, -0.06, 0.2, 0.22); sph(g, 0.025, ink, 0.06, 0.2, 0.22); }
  if (kind === 'lantern') { g.userData.fly = 1.2; cone(g, 0.16, 0.14, '#f59f00', 0, 0.24, 0, 8); cyl(g, 0.13, 0.1, 0.3, basic('#ffe066'), 0, 0, 0, 8); cyl(g, 0.14, 0.14, 0.05, '#f59f00', 0, -0.17, 0, 8); shape(g, new T.TorusGeometry(0.06, 0.015, 6, 12), '#f59f00', 0, 0.36, 0); }
  if (kind === 'robot') { sph(g, 0.2, '#adb5bd', 0, 0.26, 0, 1, 1.1, 0.9); sph(g, 0.17, '#dee2e6', 0, 0.58, 0); sph(g, 0.045, basic('#22b8cf'), -0.07, 0.6, 0.15); sph(g, 0.045, basic('#22b8cf'), 0.07, 0.6, 0.15); cyl(g, 0.012, 0.012, 0.14, '#495057', 0, 0.8, 0); sph(g, 0.04, basic('#ff6b6b'), 0, 0.88, 0); sph(g, 0.08, '#495057', -0.11, 0.06, 0, 1, 0.7, 1.3); sph(g, 0.08, '#495057', 0.11, 0.06, 0, 1, 0.7, 1.3); }
  return g;
};
let avatar = null, pet = null;
const holder = new T.Group(); scene.add(holder);
const refreshAvatar = () => {
  if (avatar) holder.remove(avatar); if (pet) scene.remove(pet);
  avatar = buildAvatar(S.av); holder.add(avatar);
  pet = buildPet(S.av.pet); if (pet) scene.add(pet);
};

/* ---------- الخرائط ---------- */
const THEMES = {
  desert: { say: 'bk:science:l9-w01.mp3', floor: 0xf4d58d, path: 0xe9b872, wall: 0xcf9a5b, inner: ['cactus','rock','cactus','palm'], name: 'الصَّحْرَاءُ', icon: '🏜️', sky: 0xffd9a0, ground: 0xe9c46a, liquid: 0xb08968, plat: [0xd4a373, 0xe9b872, 0xc98b4f], gate: 0xbc6c25, props: ['cactus', 'palm', 'rock', 'dune', 'tent', 'cactus'] },
  forest: { say: 'bk:science:l9-w02.mp3', floor: 0x74c365, path: 0xc9a66b, wall: 0x8a5a3b, inner: ['bush','mushroom','tree','pine','bush'], name: 'الْغَابَةُ', icon: '🌳', sky: 0xa5d8ff, ground: 0x51a84b, liquid: 0x4dabf7, plat: [0x9c6b3f, 0x7fb069, 0xb08968], gate: 0x5c3a21, props: ['tree', 'pine', 'mushroom', 'bush', 'tree', 'pine'] },
  city: { say: 'ui:ui-a7a9338196.mp3', floor: 0xced4da, path: 0xffe066, wall: 0xc0563f, inner: ['lamp','treeC','bench','plant'], name: 'مَدِينَةُ الْعُلُومِ', icon: '🏙️', sky: 0x8ecdf7, ground: 0x868e96, liquid: 0x3b5bdb, plat: [0xdee2e6, 0xffd43b, 0x74c0fc], gate: 0xe03131, props: ['building', 'building', 'lamp', 'carprop', 'building', 'treeC', 'dhboard'] },
  mall: { say: 'bk:reading:u3-qaf-w15.mp3', floor: 0xfff5f7, path: 0xc5f6fa, wall: 0xd0bfff, inner: ['plant','bench','pillar','plant'], name: 'سُوْقٌ', icon: '🛍️', sky: 0xffe3ec, ground: 0xf1f3f5, liquid: 0x99e9f2, plat: [0xffa8a8, 0x91a7ff, 0x96f2d7, 0xffd8a8], gate: 0x7048e8, props: ['shop', 'shop', 'pillar', 'plant', 'shop', 'bench'] },
  park: { say: 'bk:reading:u3-lam-w12.mp3', floor: 0xb2f2bb, path: 0xffc9de, wall: 0xff8787, inner: ['balloon','candy','bush','balloon'], name: 'مَلْعَبٌ', icon: '🎡', sky: 0x99d9ff, ground: 0x8ce99a, liquid: 0x66d9e8, plat: [0xff8787, 0xffd43b, 0x66d9e8, 0xb197fc], gate: 0xf06595, props: ['balloon', 'tentp', 'carousel', 'balloon', 'candy', 'tentp'] },
};
const PASTEL = [0xffa8a8, 0x91a7ff, 0x96f2d7, 0xffd8a8, 0xeebefa, 0xa5d8ff, 0xffe066, 0xb2f2bb];
const winTex = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 128); for (let r = 0; r < 6; r++) for (let q = 0; q < 3; q++) { x.fillStyle = (r * 3 + q) % 4 ? '#74c0fc' : '#ffe066'; x.fillRect(6 + q * 20, 6 + r * 20, 13, 14); } t = new T.CanvasTexture(c); return t; }; })();
const PROPS = {
  cactus: (g, r) => { const h = 1.6 + r() * 1.4; box(g, 0.5, h, 0.5, 0x40a35a, 0, h / 2, 0); box(g, 0.9, 0.3, 0.3, 0x40a35a, 0.3, h * 0.55, 0); box(g, 0.3, 0.7, 0.3, 0x40a35a, 0.6, h * 0.55 + 0.35, 0); box(g, 0.3, 0.5, 0.3, 0x37904f, -0.45, h * 0.4 + 0.2, 0); box(g, 0.2, 0.2, 0.2, 0xff8787, 0, h + 0.1, 0); },
  palm: (g, r) => { const h = 4 + r() * 1.5; for (let i = 0; i < 5; i++) box(g, 0.4, h / 5 + 0.02, 0.4, i % 2 ? 0xa47148 : 0x8a5a3b, i * 0.08, h / 10 + i * h / 5, 0); for (let i = 0; i < 6; i++) { const l = box(g, 2.2, 0.12, 0.6, 0x2f9e44, 0, 0, 0); const p = new T.Group(); p.position.set(0.4, h, 0); p.rotation.y = i * 1.047; l.position.set(1, -0.15, 0); l.rotation.z = -0.35; p.add(l); g.add(p); } },
  rock: (g, r) => { const s = 0.6 + r() * 0.9; box(g, s * 1.4, s, s * 1.2, 0xb08968, 0, s / 2, 0).rotation.y = r() * 3; box(g, s * 0.7, s * 0.6, s * 0.7, 0x9c7a5b, s * 0.8, s * 0.3, 0.3); },
  dune: (g, r) => { const s = 3 + r() * 3; shape(g, new T.ConeGeometry(s, s * 0.8, 4), 0xdda15e, 0, s * 0.4, 0).rotation.y = 0.78; },
  tent: (g, r) => { shape(g, new T.ConeGeometry(1.8, 2.2, 4), [0xe76f51, 0x2a9d8f, 0xf4a261][Math.floor(r() * 3)], 0, 1.1, 0).rotation.y = 0.78; box(g, 0.6, 1, 0.1, 0x3b2a1e, 0, 0.5, 1.3); },
  tree: (g, r) => { const h = 1.6 + r(); cyl(g, 0.25, 0.35, h, 0x8a5a3b, 0, h / 2, 0, 8); sph(g, 1.3, 0x2f9e44, 0, h + 0.8, 0, 1, 0.9, 1); sph(g, 0.9, 0x40c057, 0.7, h + 1.5, 0.2); sph(g, 0.85, 0x37b24d, -0.7, h + 1.3, -0.2); },
  pine: (g, r) => { box(g, 0.5, 1.2, 0.5, 0x7a4a2a, 0, 0.6, 0); for (let i = 0; i < 3; i++) shape(g, new T.ConeGeometry(1.6 - i * 0.4, 1.6, 6), i % 2 ? 0x2b8a3e : 0x237032, 0, 1.8 + i * 1.1, 0); },
  mushroom: (g) => { shape(g, new T.CylinderGeometry(0.25, 0.3, 0.7, 8), 0xfff3bf, 0, 0.35, 0); shape(g, new T.SphereGeometry(0.7, 10, 6, 0, 6.3, 0, 1.57), 0xe03131, 0, 0.7, 0); box(g, 0.2, 0.06, 0.2, 0xffffff, 0.2, 1.3, 0.2); box(g, 0.2, 0.06, 0.2, 0xffffff, -0.3, 1.2, -0.1); },
  bush: (g, r) => { sph(g, 0.7, 0x37b24d, 0, 0.5, 0, 1.2, 0.8, 1); sph(g, 0.5, 0x51cf66, 0.55, 0.75, 0.1); sph(g, 0.45, 0x40c057, -0.5, 0.6, 0.2); if (r() > 0.4) { sph(g, 0.1, 0xff6b6b, -0.2, 1.05, 0.4); sph(g, 0.1, 0xffd43b, 0.4, 1.1, 0.4); } },
  treeC: (g) => { box(g, 0.4, 1.4, 0.4, 0x8a5a3b, 0, 0.7, 0); shape(g, new T.SphereGeometry(1, 8, 6), 0x40c057, 0, 2.1, 0); },
  building: (g, r) => { const h = 6 + r() * 10, w = 3 + r() * 2; const m = new T.MeshLambertMaterial({ color: PASTEL[Math.floor(r() * 8)], map: winTex() }); m.map = winTex(); box(g, w, h, w, m, 0, h / 2, 0); box(g, w + 0.3, 0.3, w + 0.3, 0x495057, 0, h + 0.15, 0); g.userData.far = 6; },
  lamp: (g) => { box(g, 0.14, 3.2, 0.14, 0x495057, 0, 1.6, 0); shape(g, new T.SphereGeometry(0.3, 8, 6), new T.MeshBasicMaterial({ color: 0xffe066 }), 0, 3.3, 0); },
  carprop: (g, r) => { const c = PASTEL[Math.floor(r() * 8)]; box(g, 1.2, 0.5, 2.4, c, 0, 0.55, 0); box(g, 1.05, 0.45, 1.2, 0xe7f5ff, 0, 1.0, -0.1); [[-0.6, 0.8], [0.6, 0.8], [-0.6, -0.8], [0.6, -0.8]].forEach(([x, z]) => box(g, 0.2, 0.5, 0.5, 0x212529, x, 0.25, z)); },
  shop: (g, r) => { const c = PASTEL[Math.floor(r() * 8)]; box(g, 4, 3.4, 3, c, 0, 1.7, 0); box(g, 3, 1.8, 0.1, 0xe7f5ff, 0, 1.3, 1.52); for (let i = 0; i < 5; i++) box(g, 0.8, 0.2, 1, i % 2 ? 0xffffff : 0xff6b6b, -1.6 + i * 0.8, 2.6, 1.9); box(g, 2.4, 0.6, 0.12, 0x4a3426, 0, 3.1, 1.56); box(g, 0.5, 0.36, 0.14, [0xffd43b, 0x51cf66, 0xff6b6b][Math.floor(r() * 3)], -0.6, 3.1, 1.58); box(g, 0.9, 0.2, 0.14, 0xffffff, 0.4, 3.1, 1.58); g.userData.face = 1; g.userData.far = 3;  if (window.DIRHAM && dhOn && dhN++ % 2 === 0) { const p = DHP[(dhN >> 1) % 4]; dhPic(g, p, 0, 1.3, 1.62, p === 'juice' || p === 'chips' ? 1.2 : 1.3); dhPic(g, 'logo', -0.62, 3.1, 1.64); } },
  dhboard: (g, r) => { if (!window.DIRHAM || !dhOn || dhB++ >= 3) return PROPS.building(g, r); [-1.7, 1.7].forEach((x) => box(g, 0.16, 3.2, 0.16, 0x495057, x, 1.6, 0)); box(g, 4.4, 2.3, 0.14, 0xffffff, 0, 4.1, 0); box(g, 4.6, 0.16, 0.2, 0xf2c94c, 0, 5.3, 0); const p = DHP[dhB % 4]; [1, -1].forEach((s) => { dhPic(g, 'logo', 1.35 * s, 4.15, 0.09 * s, 1.9).rotation.y = s < 0 ? 3.1416 : 0; dhPic(g, p, -0.55 * s, 4.1, 0.09 * s, p === 'juice' || p === 'chips' ? 1.3 : 1.15).rotation.y = s < 0 ? 3.1416 : 0; }); g.userData.face = 1; g.userData.far = 2; },
  pillar: (g) => { shape(g, new T.CylinderGeometry(0.4, 0.4, 6, 10), 0xffffff, 0, 3, 0); box(g, 1.1, 0.3, 1.1, 0xffd43b, 0, 0.15, 0); box(g, 1.1, 0.3, 1.1, 0xffd43b, 0, 5.9, 0); },
  plant: (g) => { shape(g, new T.CylinderGeometry(0.4, 0.3, 0.6, 8), 0xe8590c, 0, 0.3, 0); shape(g, new T.SphereGeometry(0.6, 8, 6), 0x37b24d, 0, 1.1, 0); },
  bench: (g) => { box(g, 1.8, 0.14, 0.6, 0xa47148, 0, 0.5, 0); box(g, 1.8, 0.6, 0.12, 0xa47148, 0, 0.9, -0.26); box(g, 0.14, 0.5, 0.5, 0x495057, -0.7, 0.25, 0); box(g, 0.14, 0.5, 0.5, 0x495057, 0.7, 0.25, 0); g.userData.face = 1; },
  balloon: (g, r) => { const c = [0xff6b6b, 0xffd43b, 0x51cf66, 0x339af0, 0xf783ac][Math.floor(r() * 5)], h = 2.5 + r() * 3; box(g, 0.03, h, 0.03, 0x495057, 0, h / 2, 0); const b = shape(g, new T.SphereGeometry(0.55, 10, 8), c, 0, h + 0.5, 0); b.scale.y = 1.2; g.userData.bob = r() * 6; },
  tentp: (g, r) => { const c = [0xff6b6b, 0x339af0, 0xf783ac][Math.floor(r() * 3)]; shape(g, new T.CylinderGeometry(2, 2, 1.8, 10), 0xffffff, 0, 0.9, 0); shape(g, new T.ConeGeometry(2.4, 1.8, 10), c, 0, 2.7, 0); box(g, 0.1, 0.8, 0.1, 0x495057, 0, 3.9, 0); box(g, 0.5, 0.3, 0.04, 0xffd43b, 0.25, 4.1, 0); g.userData.far = 3; },
  carousel: (g) => { const s = new T.Group(); shape(s, new T.CylinderGeometry(2, 2, 0.3, 12), 0xf783ac, 0, 0.15, 0); shape(s, new T.ConeGeometry(2.3, 1.2, 12), 0xffd43b, 0, 3.4, 0); for (let i = 0; i < 6; i++) { const a = i * 1.047; box(s, 0.08, 2.6, 0.08, 0xffffff, Math.cos(a) * 1.5, 1.5, Math.sin(a) * 1.5); box(s, 0.3, 0.4, 0.6, PASTEL[i], Math.cos(a) * 1.5, 1.1, Math.sin(a) * 1.5); } g.add(s); g.userData.spinY = s; g.userData.far = 4; },
  candy: (g, r) => { box(g, 0.12, 2, 0.12, 0xffffff, 0, 1, 0); shape(g, new T.CylinderGeometry(0.7, 0.7, 0.16, 14), [0xff6b6b, 0x51cf66, 0xb197fc][Math.floor(r() * 3)], 0, 2.5, 0).rotation.x = 1.57; },
  ferris: (g) => { const s = new T.Group(); s.position.y = 6; shape(s, new T.TorusGeometry(5, 0.14, 6, 24), 0xff6b6b, 0, 0, 0); for (let i = 0; i < 8; i++) { const a = i * 0.785; const sp = box(s, 0.08, 5, 0.08, 0xffffff, Math.cos(a) * 2.5, Math.sin(a) * 2.5, 0); sp.rotation.z = a - 1.57; const cab = box(s, 0.9, 0.8, 0.8, PASTEL[i], Math.cos(a) * 5, Math.sin(a) * 5 - 0.5, 0); (g.userData.cabs = g.userData.cabs || []).push(cab); } g.add(s); box(g, 0.3, 6.4, 0.3, 0x495057, -1.6, 3, 0).rotation.z = -0.26; box(g, 0.3, 6.4, 0.3, 0x495057, 1.6, 3, 0).rotation.z = 0.26; g.userData.spinZ = s; },
};
const signMat = (n) => { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff3bf'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#4a3426'; x.lineWidth = 12; x.strokeRect(6, 6, 244, 116); x.fillStyle = '#4a3426'; x.font = 'bold 84px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('؟ ' + AR(n), 128, 70); return basic(0xffffff, { map: new T.CanvasTexture(c) }); };
const leafMat = (c) => { const k = document.createElement('canvas'); k.width = 96; k.height = 192; const x = k.getContext('2d'); x.fillStyle = '#' + new T.Color(c).getHexString(); x.fillRect(0, 0, 96, 192); x.strokeStyle = '#0003'; x.lineWidth = 6; x.strokeRect(10, 10, 76, 80); x.strokeRect(10, 102, 76, 80); x.fillStyle = '#ffd43b'; x.beginPath(); x.arc(78, 100, 7, 0, 7); x.fill(); return new T.MeshLambertMaterial({ map: new T.CanvasTexture(k) }); };
const HALF = 13, ZD = 24, WALLH = 2.8;
let world = null;
const buildWorld = (themeId, seed) => {
  const th = THEMES[themeId], r = rngOf(seed), g = new T.Group(), boxes = [], cols = [], coins = [], gates = [], anim = [], pads = [], way = [];
  const flip = r() < 0.5 ? 1 : -1, doorX = [5, -6, 7, -5, 0].map((v) => v * flip), wz = [0, 1, 2, 3, 4].map((k) => -(18 + ZD * k)), zN = wz[4] - 22;
  dhN = 0; dhB = 0;
  const chest = { x: 0, z: wz[4] - 13 }, river = { z0: 0, z1: 0, bx: 0 };
  const coin = (x, y, z, gem) => coins.push({ x, y, z, gem: !!gem, got: false });
  const solid = (x0, x1, z0, z1, top, c, base = 0) => { boxes.push({ x0, x1, z0, z1, top }); const m = box(g, x1 - x0, top - base, z1 - z0, c, (x0 + x1) / 2, (top + base) / 2, (z0 + z1) / 2); box(g, x1 - x0 + 0.06, 0.08, z1 - z0 + 0.06, shade(c, 1.25), (x0 + x1) / 2, top - 0.03, (z0 + z1) / 2); return m; };
  // الأرض
  const pl = (w, d, c, x, y, z) => { const m = shape(g, new T.PlaneGeometry(w, d), c, x, y, z); m.rotation.x = -1.5708; return m; };
  const L = 6 - zN; pl(300, L + 160, th.ground, 0, -0.02, (6 + zN) / 2); pl(HALF * 2 + 1, L, th.floor, 0, 0, (6 + zN) / 2);
  // المسارات ونقاط الطريق
  let prev = { x: 0, z: 2 };
  for (let k = 0; k < 5; k++) {
    const S0 = { x: prev.x, z: prev.z }, E = { x: doorX[k], z: wz[k] + 1.3 }, pts = [S0];
    if (k === 3) { river.z0 = wz[2] - 13.5; river.z1 = wz[2] - 9.5; river.bx = (S0.x + E.x) / 2; pts.push({ x: river.bx, z: river.z1 + 2.2 }, { x: river.bx, z: river.z0 - 2.2 }); }
    pts.push(E); gates.push({ idx: k, x: doorX[k], z: wz[k], open: false, asked: false, pts });
    pts.slice(1).forEach((p) => way.push(p)); way.push({ x: doorX[k], z: wz[k] - 1.6, gate: k }); prev = { x: doorX[k], z: wz[k] - 1.6 };
  }
  way.push({ x: chest.x, z: chest.z + 1.9 });
  const allSeg = []; gates.forEach((gt) => { for (let i = 0; i < gt.pts.length - 1; i++) allSeg.push([gt.pts[i], gt.pts[i + 1]]); }); allSeg.push([prev, { x: chest.x, z: chest.z + 1.5 }]);
  const dSeg = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); };
  const nearPath = (x, z, d) => allSeg.some(([a, b]) => dSeg(x, z, a, b) < d);
  const inRiver = (z, m = 0) => z > river.z0 - m && z < river.z1 + m;
  const pg = new T.CylinderGeometry(0.55, 0.55, 0.03, 10), pm = mat(th.path);
  allSeg.forEach(([a, b]) => { const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.9); for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (!inRiver(z, 0.2)) shape(g, pg, pm, x + (r() - 0.5) * 0.3, 0.02, z); if (i % 6 === 2 && i < n - 1 && !inRiver(z, 0.6)) coin(x, 0.9, z); } });
  // النهر والجسر وأحجار العبور
  pl(HALF * 2 + 1, river.z1 - river.z0, th.liquid, 0, -0.45, (river.z0 + river.z1) / 2); box(g, HALF * 2 + 1, 0.5, 0.2, shade(th.floor, 0.8), 0, -0.25, river.z0); box(g, HALF * 2 + 1, 0.5, 0.2, shade(th.floor, 0.8), 0, -0.25, river.z1);
  solid(river.bx - 1.3, river.bx + 1.3, river.z0 - 0.4, river.z1 + 0.4, 0.14, 0xa47148, -0.5);
  [-1, 1].forEach((s) => { box(g, 0.12, 0.12, river.z1 - river.z0 + 0.8, 0x7a4a2a, river.bx + s * 1.3, 0.85, (river.z0 + river.z1) / 2); for (let z = river.z0 - 0.3; z <= river.z1 + 0.31; z += (river.z1 - river.z0 + 0.6) / 4) cyl(g, 0.07, 0.07, 0.8, 0x7a4a2a, river.bx + s * 1.3, 0.5, z, 8); });
  const sx = river.bx > 0 ? river.bx - 7 : river.bx + 7;
  [0.75, 2, 3.25].forEach((d, i) => { const x = sx + (i - 1) * 0.5, z = river.z1 - d; boxes.push({ x0: x - 0.65, x1: x + 0.65, z0: z - 0.65, z1: z + 0.65, top: 0.06 }); cyl(g, 0.7, 0.6, 0.5, 0xadb5bd, x, -0.19, z, 9); coin(x, 1.2, z); });
  coin(sx, 1, river.z0 - 1.5, true);
  // الجدران والمحطات
  const guardOf = (x, z, c) => { const n = new T.Group(); n.position.set(x, 0, z); sph(n, 0.42, c, 0, 0.5, 0, 1, 1.15, 0.95); sph(n, 0.3, '#fff3bf', 0, 0.42, 0.2, 1, 1, 0.6); sph(n, 0.36, c, 0, 1.2, 0); [-1, 1].forEach((s) => { sph(n, 0.13, '#ffffff', s * 0.14, 1.26, 0.3, 1, 1, 0.5); sph(n, 0.06, '#3b2a1e', s * 0.14, 1.26, 0.36, 1, 1, 0.5); cone(n, 0.09, 0.2, c, s * 0.24, 1.56, 0, 6); const w = sph(n, 0.22, shade(c, 0.8), s * 0.44, 0.6, 0, 0.4, 1, 0.8); if (s > 0) n.userData.wing = w; }); const b = cone(n, 0.07, 0.16, '#ff922b', 0, 1.14, 0.36, 6); b.rotation.x = 1.57; cyl(n, 0.3, 0.34, 0.1, '#339af0', 0, 1.56, 0); cyl(n, 0.2, 0.2, 0.16, '#339af0', 0, 1.66, 0); g.add(n); cols.push({ x, z, r: 0.55 }); return n; };
  gates.forEach((gt) => {
    const { x, z, idx } = gt, wc = th.wall;
    [[-HALF - 0.5, x - 1.75], [x + 1.75, HALF + 0.5]].forEach(([a, b]) => { box(g, b - a, WALLH, 0.7, wc, (a + b) / 2, WALLH / 2, z); for (let q = a + 0.5; q < b - 0.3; q += 1.6) box(g, 0.8, 0.4, 0.8, shade(wc, 1.15), q, WALLH + 0.2, z); box(g, b - a, 0.25, 0.8, shade(wc, 0.8), (a + b) / 2, 0.125, z); });
    // برج المحطة
    [-1, 1].forEach((s) => { cyl(g, 0.55, 0.62, 4.2, th.gate, x + s * 1.75, 2.1, z, 12); cone(g, 0.8, 1.1, shade(th.gate, 0.7), x + s * 1.75, 4.75, z, 12); sph(g, 0.1, '#ffd43b', x + s * 1.75, 5.35, z); const f = box(g, 0.5, 0.3, 0.03, s < 0 ? 0xff6b6b : 0x51cf66, x + s * 1.75 + 0.27, 5.6, z); anim.push({ flag: f }); cyl(g, 0.02, 0.02, 0.5, 0x495057, x + s * 1.75, 5.55, z, 6); sph(g, 0.16, basic('#ffe066'), x + s * 1.75, 2.3, z + 0.62); cyl(g, 0.05, 0.05, 0.3, 0x495057, x + s * 1.75, 2.55, z + 0.62, 6); });
    box(g, 3.2, 0.9, 0.9, shade(th.gate, 0.85), x, 3.55, z); const ar = shape(g, new T.TorusGeometry(1.25, 0.16, 8, 16, Math.PI), shade(th.gate, 1.25), x, 3.0, z + 0.36); ar.scale.y = 0.5;
    box(g, 1.7, 0.85, 0.08, signMat(idx + 1), x, 3.6, z + 0.5);
    for (let i = 0; i < 7; i++) { const t = (i + 0.5) / 7, c = cone(g, 0.14, 0.3, PASTEL[i], x - 1.4 + t * 2.8, 2.95 - Math.sin(t * 3.14) * 0.25, z + 0.55, 3); c.rotation.x = 3.14; }
    gt.leaves = [-1, 1].map((s) => { const piv = new T.Group(); piv.position.set(x + s * 1.2, 0, z); box(piv, 1.2, 2.9, 0.16, leafMat(shade(th.gate, 1.3)), -s * 0.6, 1.45, 0); g.add(piv); return [piv, s]; });
    const carpet = pl(2.2, 4.4, 0xe03131, x, 0.035, z + 2.4); pl(1.8, 4.4, 0xff8787, x, 0.04, z + 2.4); void carpet;
    gt.guard = guardOf(x + (x > 6 ? -2.9 : 2.9), z + 1.4, PASTEL[(idx * 3 + 1) % 8]);
    const bm = basic('#ffe066', { transparent: true, opacity: 0.28, depthWrite: false }); gt.beam = cyl(g, 0.9, 0.9, 14, bm, x, 7, z + 1.6, 16);
    gt.arrow = cone(g, 0.35, 0.7, basic('#ffd43b'), x, 6.6, z + 0.5, 4); gt.arrow.rotation.x = 3.14;
  });
  // لوحات درهم: على جدران البوابات الأولى والثالثة والخامسة، في الجهة الأوسع من الجدار، مواجهةً للاعب
  if (window.DIRHAM && dhOn) gates.forEach((gt) => {
    if (gt.idx % 2) return; const s = gt.x > 0 ? -1 : 1, bx = gt.x + s * 5.2, q = new T.Group(), id = DHP[((gt.idx >> 1) + seed) % 4], tall = id === 'juice' || id === 'chips';
    q.position.set(bx, 0, gt.z + 0.55); [-2.2, 2.2].forEach((x) => box(q, 0.18, 5.3, 0.18, 0x495057, x, 2.65, -0.1));
    box(q, 5.6, 3.5, 0.12, 0xf2c94c, 0, 3.7, 0); box(q, 5.3, 3.2, 0.14, 0xffffff, 0, 3.7, 0.02);
    dhPic(q, id, -0.95, 3.7, 0.12, tall ? 2 : 1.4); dhPic(q, 'logo', 1.6, 3.7, 0.12, 2.5); g.add(q);
  });
  // أسوار جانبية
  for (let z = 6; z > zN - 1; z -= 2) [-1, 1].forEach((s) => { cyl(g, 0.12, 0.14, 1.1, th.wall, s * (HALF + 0.5), 0.55, z, 6); sph(g, 0.16, shade(th.wall, 1.2), s * (HALF + 0.5), 1.15, z); });
  [-1, 1].forEach((s) => { box(g, 0.1, 0.12, L, shade(th.wall, 0.85), s * (HALF + 0.5), 0.8, (6 + zN) / 2); box(g, 0.1, 0.12, L, shade(th.wall, 0.85), s * (HALF + 0.5), 0.4, (6 + zN) / 2); });
  box(g, HALF * 2 + 1, 1, 0.3, th.wall, 0, 0.5, 6.2); box(g, HALF * 2 + 1, 1, 0.3, th.wall, 0, 0.5, zN - 0.2);
  // منصّة البداية
  cyl(g, 1.6, 1.6, 0.06, th.gate, 0, 0.03, 2, 20); cyl(g, 1.2, 1.2, 0.07, 0xffffff, 0, 0.035, 2, 20);
  // ألعاب المناطق: صناديق، درج، منصّة قفز، نافورة
  const free = (x, z, d = 2.3) => !nearPath(x, z, d) && !inRiver(z, 1.5) && Math.abs(x) < HALF - 1.2 && !wz.some((w) => Math.abs(z - w) < 3);
  const spot = (k, tries = 40) => { for (let i = 0; i < tries; i++) { const x = (r() * 2 - 1) * (HALF - 2), z = wz[k] + 3 + r() * (ZD - 7); if (free(x, z, 3) && !cols.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 2.6) && !boxes.some((b) => x > b.x0 - 2 && x < b.x1 + 2 && z > b.z0 - 2 && z < b.z1 + 2)) return { x, z }; } return null; };
  const crate = (x, z, h) => { solid(x - 0.6, x + 0.6, z - 0.6, z + 0.6, h, [0xffa94d, 0x74c0fc, 0xb197fc, 0x8ce99a][Math.floor(r() * 4)]); coin(x, h + 0.9, z); };
  let p0 = spot(0) || { x: -8 * flip, z: -6 }; crate(p0.x, p0.z, 0.5); crate(p0.x + 1.3, p0.z - 0.4, 1.0);
  const st = { x: doorX[1] > 0 ? -8 : 8, z: wz[0] - 9 }; // درج في المنطقة الثانية
  [0.5, 1.0, 1.5].forEach((h, i) => solid(st.x - 0.8, st.x + 0.8, st.z + 3.6 - i * 1.5, st.z + 5.1 - i * 1.5, h, PASTEL[i + 2])); solid(st.x - 1.8, st.x + 1.8, st.z - 3, st.z + 0.6, 2.0, PASTEL[6]); coin(st.x, 3, st.z - 1.2, true); coin(st.x - 1, 2.9, st.z - 1.2); coin(st.x + 1, 2.9, st.z - 1.2);
  const tp = { x: doorX[2] > 0 ? -7 : 7, z: wz[1] - 10 }; pads.push({ x: tp.x, z: tp.z, r: 1.15 }); cyl(g, 1.3, 1.3, 0.3, 0x495057, tp.x, 0.15, tp.z, 18); pads[0].m = cyl(g, 1.1, 1.1, 0.1, 0xff6b6b, tp.x, 0.33, tp.z, 18); boxes.push({ x0: tp.x - 0.95, x1: tp.x + 0.95, z0: tp.z - 0.95, z1: tp.z + 0.95, top: 0.34 });
  for (let i = 0; i < 5; i++) coin(tp.x, 2 + i * 0.8, tp.z, i === 4);
  const fo = { x: doorX[4] === 0 ? 7 * flip : 0, z: wz[3] - 11 }; cyl(g, 1.9, 2.1, 0.5, 0xdee2e6, fo.x, 0.25, fo.z, 18); cyl(g, 1.6, 1.6, 0.1, th.liquid, fo.x, 0.5, fo.z, 18); cyl(g, 0.3, 0.4, 1.5, 0xdee2e6, fo.x, 1.0, fo.z, 10); sph(g, 0.5, basic('#99e9f2', { transparent: true, opacity: 0.7 }), fo.x, 1.9, fo.z); cols.push({ x: fo.x, z: fo.z, r: 2.2 });
  for (let i = 0; i < 4; i++) coin(fo.x + Math.cos(i * 1.5708) * 3.2, 0.9, fo.z + Math.sin(i * 1.5708) * 3.2);
  for (let k = 0; k < 5; k++) for (let i = 0; i < 2; i++) { const s = spot(k); if (s) crate(s.x, s.z, 0.5); }
  // ديكور داخلي وخارجي
  for (let k = 0; k < 5; k++) for (let i = 0; i < 9; i++) { const s = spot(k); if (!s) continue; const kind = th.inner[Math.floor(r() * th.inner.length)], q = new T.Group(); PROPS[kind](q, r); q.position.set(s.x, 0, s.z); q.rotation.y = r() * 6; g.add(q); cols.push({ x: s.x, z: s.z, r: kind === 'bench' ? 1 : 0.7 }); if (q.userData.bob != null) anim.push({ bob: q, t: q.userData.bob }); }
  for (let z = 14; z > zN - 14; z -= 4.2) [-1, 1].forEach((s) => { if (r() < 0.15) return; const kind = th.props[Math.floor(r() * th.props.length)], q = new T.Group(); PROPS[kind](q, r); const far = q.userData.far || 0; q.position.set(s * (HALF + 3.5 + far + r() * 9), 0, z + r() * 2); if (q.userData.face) q.rotation.y = s < 0 ? 1.57 : -1.57; else if (!far) q.rotation.y = r() * 6; const sc = 1 + r() * 0.5; q.scale.set(sc, sc, sc); g.add(q); if (q.userData.bob != null) anim.push({ bob: q, t: q.userData.bob }); if (q.userData.spinY) anim.push({ spinY: q.userData.spinY }); });
  if (themeId === 'park') [0.3, 0.75].forEach((t, i) => { const q = new T.Group(); PROPS.ferris(q, r); q.position.set(i ? 24 : -24, 0, zN * t); q.rotation.y = i ? -0.5 : 0.5; g.add(q); anim.push({ spinZ: q.userData.spinZ, cabs: q.userData.cabs }); });
  if (themeId === 'mall') for (let z = 0; z > zN; z -= 9) { box(g, 60, 0.3, 1.2, 0xffffff, 0, 11, z); sph(g, 0.5, basic('#fff3bf'), -6, 10.4, z); sph(g, 0.5, basic('#fff3bf'), 6, 10.4, z); }
  for (let i = 0; i < 10 && themeId !== 'mall'; i++) { const c = new T.Group(); sph(c, 1.6, '#ffffff', 0, 0, 0, 1.4, 0.7, 1); sph(c, 1.2, '#ffffff', 1.8, 0.2, 0.2, 1.2, 0.7, 1); sph(c, 1.1, '#ffffff', -1.8, -0.1, 0, 1.2, 0.7, 1); c.position.set((r() - 0.5) * 90, 15 + r() * 6, 10 + r() * (zN - 30)); g.add(c); anim.push({ cloud: c, v: 0.3 + r() * 0.5 }); }
  for (let i = 0; i < 8; i++) { const b = new T.Group(); [-1, 1].forEach((s) => { const w = shape(b, new T.CircleGeometry(0.16, 8), dbl(PASTEL[i]), s * 0.14, 0, 0); (b.userData.w = b.userData.w || []).push([w, s]); }); b.position.set((r() * 2 - 1) * HALF, 1.5 + r(), r() * zN); g.add(b); anim.push({ fly: b, ox: b.position.x, oz: b.position.z, t: r() * 6 }); }
  // صندوق الكنز
  [0.16, 0.32].forEach((h, i) => { const s = 3.4 - i * 0.9; boxes.push({ x0: chest.x - s, x1: chest.x + s, z0: chest.z - s, z1: chest.z + s, top: h }); cyl(g, s * 1.3, s * 1.3, 0.16, i ? 0xffd43b : 0xffffff, chest.x, h - 0.08, chest.z, 8).rotation.y = 0.39; });
  const cg = new T.Group(); cg.position.set(chest.x, 0.32, chest.z); box(cg, 1.5, 0.8, 1, 0x8a5a3b, 0, 0.4, 0); box(cg, 1.54, 0.14, 1.04, 0xffd43b, 0, 0.45, 0); const lid = new T.Group(); lid.position.set(0, 0.8, -0.5); const lm = cyl(lid, 0.5, 0.5, 1.5, 0xa47148, 0, 0, 0.5, 12); lm.rotation.z = 1.5708; box(lid, 0.3, 0.3, 0.1, 0xffd43b, 0, 0, 1.02); cg.add(lid); g.add(cg); cols.push({ x: chest.x, z: chest.z, r: 1.1 });
  [-1, 1].forEach((s) => { cyl(g, 0.1, 0.1, 4.5, 0xffffff, s * 4, 2.25, chest.z - 3, 8); for (let i = 0; i < 4; i++) sph(g, 0.35, PASTEL[i + (s > 0 ? 4 : 0)], s * 4 + (i % 2 ? 0.3 : -0.3), 4.6 + i * 0.4, chest.z - 3); });
  const beam = cyl(g, 1.2, 1.2, 14, basic('#ffe066', { transparent: true, opacity: 0.28, depthWrite: false }), chest.x, 7, chest.z, 16);
  // العملات
  const cgeo = new T.CylinderGeometry(0.3, 0.3, 0.08, 14), cmat = new T.MeshLambertMaterial({ color: 0xffd43b, emissive: 0x4a3600 }), ggeo = new T.OctahedronGeometry(0.34), gmat = new T.MeshLambertMaterial({ color: 0x4dabf7, emissive: 0x103a5e });
  coins.forEach((c) => { c.m = shape(g, c.gem ? ggeo : cgeo, c.gem ? gmat : cmat, c.x, c.y, c.z); if (!c.gem) { c.m.rotation.order = 'YXZ'; c.m.rotation.x = 1.57; } });
  scene.background = new T.Color(th.sky); scene.fog = new T.Fog(th.sky, 34, 110);
  return { g, boxes, cols, coins, gates, anim, pads, way, lid, chest, river, wz, zN, th, beam };
};
const hAt = (x, z) => {
  const w = world; let m = (z > w.river.z0 && z < w.river.z1) ? -1.2 : 0;
  for (const b of w.boxes) if (x >= b.x0 - 0.14 && x <= b.x1 + 0.14 && z >= b.z0 - 0.14 && z <= b.z1 + 0.14 && b.top > m) m = b.top;
  return m;
};

/* ---------- الحالة العامة ---------- */
const G = { mode: 'start', book: null, theme: 'desert', p: { x: 0, z: 2, y: 0, vy: 0, ground: true, coy: 0, sx: 0, sz: 2, dir: 0, wi: 0, stuck: 0 }, in: { x: 0, z: 0, jump: false }, wrong: 0, t: 0, cheer: 0, faceCam: 0, lidOpen: 0, earned: 0 };
const studio = new T.Group(); scene.add(studio);
shape(studio, new T.CylinderGeometry(1.3, 1.5, 0.3, 28), 0xffd43b, 0, -0.15, 0); shape(studio, new T.CylinderGeometry(1.7, 1.9, 0.25, 28), 0xff922b, 0, -0.42, 0);
for (let i = 0; i < 26; i++) { const c = i % 2 ? sph(studio, 0.3, PASTEL[i % 8]) : shape(studio, new T.OctahedronGeometry(0.34), PASTEL[i % 8]), a = i * 0.9; c.position.set(Math.cos(a) * (4 + (i % 5)), -0.2 + (i % 4) * 1.3, -3 - (i % 6) * 1.2); c.rotation.set(i, i * 2, 0); }
const toStudio = (sheet = true) => {
  if (world) { scene.remove(world.g); world = null; }
  studio.visible = true; scene.background = new T.Color(0x8ecdf7); scene.fog = null;
  holder.position.set(0, 0, 0); holder.rotation.y = 0; G.mode = 'studio'; setShift(sheet);
  ['#hud', '#joy', '#bJump', '#tip', '#quiz'].forEach((i) => show(i, false));
};

/* ---------- صانع الشخصية والمتجر ---------- */
const ITEM = {
  crown: { icon: '👑', name: 'التَّاجُ', audio: 'ui:ui-70008e6982.mp3', slot: 'hat', book: 'reading' }, explorer: { icon: '🤠', name: 'قُبَّعَةُ الْمُسْتَكْشِفِ', audio: 'ui:ui-b02e42b658.mp3', slot: 'hat', book: 'science' },
  cat: { icon: '🐱', name: 'الْقِطَّةُ الصَّغِيرَةُ', audio: 'ui:ui-2d2be7fe6b.mp3', slot: 'pet', book: 'math' }, bird: { icon: '🦜', name: 'الْبَبَّغَاءُ الْمُتَكَلِّمُ', audio: 'ui:ui-d292e814f7.mp3', slot: 'pet', book: 'english' },
  lantern: { icon: '🏮', name: 'فَانُوسُ الْمُغَامَرَةِ', audio: 'ui:ui-7612f2c70d.mp3', slot: 'pet', book: 'islamic' }, cape: { icon: '🧣', name: 'رِدَاءُ الْبَطَلِ', slot: 'back', book: 'ethics' },
  wings: { icon: '🦋', slot: 'back', price: 150 }, robot: { icon: '🤖', slot: 'pet', price: 250 },
  none: { icon: '🚫' }, cap: { icon: '🧢' }, backpack: { icon: '🎒' },
};
const TABS = [
  { ic: '🎨', audio: 'ui:ui-ee3d976b5a.mp3', rows: [{ key: 'skin', sw: SKIN }] },
  { ic: '💇', audio: 'ui:ui-13c95552bc.mp3', rows: [{ key: 'hair', list: [['short', '👦'], ['spiky', '⚡'], ['long', '👧'], ['pigtails', '🎀'], ['bun', '🍡'], ['hijab', '🧕']] }, { key: 'hc', sw: HAIRC }] },
  { ic: '😀', audio: 'ui:ui-18c03ee293.mp3', rows: [{ key: 'face', list: [[0, '🙂'], [1, '😄'], [2, '😉'], [3, '😮']] }] },
  { ic: '👕', audio: 'ui:ui-849bba0a23.mp3', rows: [{ key: 'shirt', sw: SHIRT }, { key: 'pants', sw: PANTS }] },
  { ic: '🎩', audio: 'ui:ui-08a82283a4.mp3', rows: [{ key: 'hat', shop: ['none', 'cap', 'explorer', 'crown'] }] },
  { ic: '🎒', rows: [{ key: 'back', shop: ['none', 'backpack', 'cape', 'wings'] }] },
  { ic: '🐾', audio: 'ui:ui-5d5ba3604a.mp3', rows: [{ key: 'pet', shop: ['none', 'cat', 'bird', 'lantern', 'robot'] }] },
];
let tabI = 0;
const drawTabs = () => {
  const tb = $('#tabs'); tb.innerHTML = '';
  TABS.forEach((t, i) => { const b = el('button', 'tab' + (i === tabI ? ' on' : ''), t.ic); b.onclick = () => { tabI = i; SFX.tap(); if (t.audio) Voice.play(t.audio); drawTabs(); }; tb.appendChild(b); });
  const box_ = $('#items'); box_.innerHTML = '';
  TABS[tabI].rows.forEach((row, ri) => {
    if (ri) box_.appendChild(el('div', 'sub', '• • •'));
    const pick = (v) => { S.av[row.key] = v; if (v === 'hijab' && S.av.hc < 5) S.av.hc = 7; save(); refreshAvatar(); drawTabs(); SFX.tap(); };
    if (row.sw) row.sw.forEach((c, i) => { const b = el('button', 'it sw' + (S.av[row.key] === i ? ' on' : '')); b.style.background = c; b.onclick = () => pick(i); box_.appendChild(b); });
    if (row.list) row.list.forEach(([v, ic]) => { const b = el('button', 'it' + (S.av[row.key] === v ? ' on' : ''), ic); b.onclick = () => pick(v); box_.appendChild(b); });
    if (row.shop) row.shop.forEach((id) => {
      const it = ITEM[id], own = S.own.includes(id), b = el('button', 'it' + (S.av[row.key] === id ? ' on' : ''), it.icon);
      if (!own) b.appendChild(el('span', 'lk', it.price ? '🔒<span>🪙' + AR(it.price) + '</span>' : '🔒<span>🎁 ' + (BOOKS.find((k) => k.id === it.book) || { icon: '⭐' }).icon + '</span>'));
      b.onclick = () => {
        if (own) return pick(id);
        if (it.price && S.coins >= it.price) { S.coins -= it.price; S.own.push(id); setCoins(); SFX.ok(); confetti(); return pick(id); }
        SFX.no(); b.classList.add('bad'); setTimeout(() => b.classList.remove('bad'), 400);
      };
      box_.appendChild(b);
    });
  });
};
const showCreator = () => { toStudio(); ['#hub', '#maps', '#win', '#lessons'].forEach((i) => show(i, false)); show('#creator'); setCoins(); drawTabs(); Voice.play(S.made ? 'ui:ui-ddbed9a3c3.mp3' : ['ui:ui-63425e1b8e.mp3', 'ui:ui-ddbed9a3c3.mp3']); };

/* ---------- الكتب والخرائط ---------- */
const stars = (n) => (n ? '★' : '☆'); // نجمة واحدة لكل درس مكتمل
const skey = (b, l) => b.id + ':' + l.id;
const showHub = (first) => {
  toStudio(); ['#creator', '#maps', '#win', '#lessons'].forEach((i) => show(i, false)); show('#hub'); setCoins(); G.book = null;
  const bx = $('#books'); bx.innerHTML = '';
  BOOKS.forEach((b) => {
    const done = b.lessons.filter((l) => S.stars[skey(b, l)]).length;
    const c = el('button', 'card', `<span class="ic">${b.icon}</span><b>${b.name}</b><span class="st">✓ ${AR(done)} / ${AR(b.lessons.length)}</span>`); c.style.setProperty('--c', b.color);
    c.onclick = () => { SFX.tap(); showLessons(b); }; bx.appendChild(c);
  });
  Voice.play([first, 'ui:ui-1366f59ab9.mp3']);
};
$('#bRoom').onclick = showCreator;
const showLessons = (b, quiet) => {
  toStudio(); G.book = b; ['#hub', '#maps', '#win', '#creator'].forEach((i) => show(i, false)); show('#lessons'); $('#lesTitle').textContent = b.icon + ' ' + b.name;
  const bx = $('#lesCards'); bx.innerHTML = ''; let unit = null, grid = null, n = 0, firstOpen = null;
  b.lessons.forEach((l) => {
    if (l.unit !== unit) { unit = l.unit; if (l.unitTitle) bx.appendChild(el('h3', 'unit', l.unitTitle)); grid = el('div', 'cards les'); bx.appendChild(grid); }
    n++; const st = S.stars[skey(b, l)] || 0, c = el('button', 'card' + (st ? ' done' : ''), `<span class="num">${AR(n)}</span><b${/[A-Za-z]/.test(l.title) ? ' class="en"' : ''}>${l.title}</b><span class="st">${stars(st)}</span>`); c.style.setProperty('--c', b.color);
    c.onclick = () => { SFX.tap(); G.lesson = l; showMaps(b, l); }; grid.appendChild(c); if (!st && !firstOpen) firstOpen = c;
  });
  if (firstOpen) { firstOpen.classList.add('next'); setTimeout(() => firstOpen.scrollIntoView({ block: 'center' }), 60); }
  if (!quiet) Voice.play(b.title);
};
$('#bLesBack').onclick = () => showHub();
const showMaps = (b, l) => {
  ['#hub', '#lessons'].forEach((i) => show(i, false)); show('#maps'); $('#mapTitle').textContent = l.title; $('#mapTitle').className = /[A-Za-z]/.test(l.title) ? 'en' : ''; $('#bGo').disabled = true;
  const bx = $('#mapCards'); bx.innerHTML = '';
  Object.entries(THEMES).forEach(([id, t]) => {
    const c = el('button', 'card', `<span class="ic">${t.icon}</span><b>${t.name}</b>`); c.style.setProperty('--c', '#' + new T.Color(t.gate).getHexString());
    c.onclick = () => { SFX.tap(); G.theme = id; bx.querySelectorAll('.card').forEach((k) => k.classList.remove('on')); c.classList.add('on'); $('#bGo').disabled = false; Voice.play(t.say); };
    bx.appendChild(c);
  });
  Voice.play([l.ta, 'ui:ui-00a471e38e.mp3']);
};
$('#bBack').onclick = () => showLessons(G.book, true);
$('#bGo').onclick = () => startLevel(G.book, G.lesson, G.theme);

/* ---------- اللعب ---------- */
const drawDots = () => { const d = $('#dots'); d.innerHTML = ''; world.gates.forEach((g) => d.appendChild(el('i', g.open ? 'ok' : (!world.gates.some((k) => !k.open && k.idx < g.idx) ? 'now' : '')))); };
const startLevel = (b, les, themeId) => {
  Voice.stop(); ['#maps', '#hub', '#creator', '#win', '#lessons'].forEach((i) => show(i, false));
  studio.visible = false; if (world) scene.remove(world.g);
  dhOn = b.id !== 'islamic';
  world = buildWorld(themeId, BOOKS.indexOf(b) * 977 + b.lessons.indexOf(les) * 31 + Object.keys(THEMES).indexOf(themeId) * 13 + 5); scene.add(world.g);
  const off = TEST ? 0 : Math.floor(Math.random() * les.q.length); G.qs = [0, 1, 2, 3, 4].map((k) => les.q[(off + k) % les.q.length]); G.lesson = les;
  Object.assign(G.p, { x: 0, z: 2, y: 0, vy: 0, ground: true, sx: 0, sz: 2, dir: Math.PI, wi: 0, stuck: 0 }); G.book = b; G.theme = themeId; G.wrong = 0; G.earned = 0; G.lidOpen = 0; G.mode = 'run'; G.in.x = G.in.z = 0; G.in.jump = false;
  camPos.set(0, 9, 14); camAt.set(0, 1, 0);
  setShift(false); show('#hud'); show('#bJump'); show('#joy'); show('#tip'); setCoins(); drawDots();
  Voice.play('ui:ui-0ebdead4f0.mp3'); setTimeout(() => show('#tip', false), 7000);
};
// عصا التحكم: دائرة كبيرة ثابتة أسفل اليسار، ودائرة صغيرة تحرّك البطل في كل الاتجاهات
const joy = $('#joy'), knob = $('#knob'); let jid = null;
const jmove = (e) => { const r = joy.getBoundingClientRect(), R0 = r.width / 2; let dx = (e.clientX - r.left - R0) / (R0 * 0.62), dy = (e.clientY - r.top - R0) / (R0 * 0.62); const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } G.in.x = dx; G.in.z = dy; knob.style.transform = `translate(calc(-50% + ${dx * R0 * 0.58}px),calc(-50% + ${dy * R0 * 0.58}px))`; };
joy.addEventListener('pointerdown', (e) => { e.preventDefault(); if (G.mode !== 'run') return; jid = e.pointerId; try { joy.setPointerCapture(jid); } catch (er) {} joy.classList.add('on'); show('#tip', false); jmove(e); });
joy.addEventListener('pointermove', (e) => { if (e.pointerId === jid) jmove(e); });
const jend = (e) => { if (e.pointerId !== jid) return; jid = null; G.in.x = G.in.z = 0; joy.classList.remove('on'); knob.style.transform = 'translate(-50%,-50%)'; };
['pointerup', 'pointercancel'].forEach((n) => joy.addEventListener(n, jend)); joy.addEventListener('contextmenu', (e) => e.preventDefault());
const bj = $('#bJump'); bj.addEventListener('pointerdown', (e) => { e.preventDefault(); G.in.jump = true; bj.classList.add('dn'); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => bj.addEventListener(n, () => { G.in.jump = false; bj.classList.remove('dn'); })); bj.addEventListener('contextmenu', (e) => e.preventDefault());
const keys = {};
const kset = () => { G.in.x = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0); G.in.z = (keys.ArrowDown || keys.KeyS ? 1 : 0) - (keys.ArrowUp || keys.KeyW ? 1 : 0); };
window.addEventListener('keydown', (e) => { if (e.code === 'Space') { G.in.jump = true; e.preventDefault(); return; } if (/^(Arrow|Key[WASD])/.test(e.code)) { keys[e.code] = 1; kset(); show('#tip', false); e.preventDefault(); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') { G.in.jump = false; return; } if (keys[e.code]) { keys[e.code] = 0; kset(); } });
$('#bHome').onclick = () => { Voice.stop(); showLessons(G.book, true); };

const SPEED = 5.2, JUMP = 8.2, GRAV = 21, PR = 0.36;
const target = () => { const w = world, gt = w.gates.find((k) => !k.open); return gt ? { x: gt.x, z: gt.z + 1.4 } : { x: w.chest.x, z: w.chest.z + 1.6 }; };
const wallOk = (x, z) => { // هل الموضع مسموح بالنسبة إلى الجدران والأبواب؟
  for (const gt of world.gates) if (Math.abs(z - gt.z) < 0.6) { if (!(gt.open && Math.abs(x - gt.x) < 1.0)) return false; }
  return true;
};
const step = (dt) => {
  const p = G.p, w = world; let ix = G.in.x, iz = G.in.z;
  if (TEST && G.mode === 'run') { // طيّار آلي للاختبار
    const wp = w.way[p.wi]; if (wp) { const dx = wp.x - p.x, dz = wp.z - p.z, d = Math.hypot(dx, dz); if (d < 0.5) p.wi++; else { ix = dx / d; iz = dz / d; } }
    p.stuck = (Math.hypot(p.x - (p.lx || 0), p.z - (p.lz || 0)) < 0.01) ? p.stuck + dt : 0; p.lx = p.x; p.lz = p.z; if (p.stuck > 0.6) { ix += Math.sin(G.t * 3); G.in.jump = true; } else G.in.jump = false;
  }
  if (G.mode === 'run') {
    const m = Math.hypot(ix, iz);
    if (m > 0.12) {
      if (p.ground) { p.st = (p.st || 0) - dt; if (p.st <= 0) { SFX.step(); p.st = 0.27; } }
      p.dir = Math.atan2(ix, iz); const sp = SPEED * Math.min(1, m) * dt, tryMove = (nx, nz) => {
        if (Math.abs(nx) > HALF - PR || nz > 5.5 || nz < w.zN + 0.6) return false;
        if (!wallOk(nx, nz)) return false;
        if (hAt(nx, nz) > p.y + 0.36) return false;
        p.x = nx; p.z = nz; return true;
      };
      tryMove(p.x + ix / m * sp, p.z); tryMove(p.x, p.z + iz / m * sp);
      for (const c of w.cols) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), rr = c.r + PR; if (d < rr && d > 0.001 && p.y < 2.2) { const nx = c.x + dx / d * rr, nz = c.z + dz / d * rr; if (wallOk(nx, nz) && Math.abs(nx) < HALF - PR) { p.x = nx; p.z = nz; } } }
    }
    p.coy = p.ground ? 0.12 : p.coy - dt;
    if (G.in.jump && p.coy > 0 && p.vy <= 0.01) { p.vy = JUMP; p.ground = false; p.coy = 0; SFX.jump(); }
  }
  p.vy -= GRAV * dt; p.y += p.vy * dt;
  const h = hAt(p.x, p.z);
  if (p.y <= h && p.vy <= 0) {
    if (!p.ground && p.vy < -4.5) SFX.land();
    p.y = h; p.vy = 0; p.ground = true;
    if (h >= 0 && !(p.z > w.river.z0 - 0.8 && p.z < w.river.z1 + 0.8)) { p.sx = p.x; p.sz = p.z; }
    for (const pad of w.pads) if (Math.hypot(p.x - pad.x, p.z - pad.z) < pad.r && G.mode === 'run') { p.vy = 14.5; p.ground = false; pad.t = 0.3; SFX.boing(); }
  } else p.ground = false;
  if (p.y < -0.7) { SFX.splash(); p.x = p.sx; p.z = p.sz; p.y = 2.2; p.vy = 0; }
  if (G.mode !== 'run') return;
  for (const c of w.coins) if (!c.got && Math.abs(c.x - p.x) < 0.75 && Math.abs(c.z - p.z) < 0.75 && Math.abs(c.y - (p.y + 0.8)) < 1.1) { c.got = true; c.m.visible = false; const v = c.gem ? 3 : 1; G.earned += v; setCoins(); if (c.gem) SFX.gem(); else SFX.coin(); }
  const gt = w.gates.find((k) => !k.open);
  if (gt && !gt.asked && p.ground && Math.abs(p.x - gt.x) < 1.7 && p.z < gt.z + 2.6 && p.z > gt.z) { gt.asked = true; p.dir = Math.PI; SFX.hoot(); ask(gt); return; }
  if (!gt && p.ground && Math.hypot(p.x - w.chest.x, p.z - w.chest.z) < 2.3) win();
};

/* ---------- السؤال ---------- */
let Q = null;
const cellEl = (c) => { if (!c) return el('div', 'cube q', '؟'); if (c.n != null) return el('div', 'cube nn', c.n); if (c.art) return el('div', 'cube ca', artSvg(c.art)); const d = el('div', 'cube sh-' + (c.shape || 'cube')); d.style.background = c.color; return d; };
const artSvg = (k, scale) => `<svg viewBox="0 0 100 100" style="${scale ? `transform:scale(${scale});transform-origin:50% 100%` : ''}">${ART[k] || ''}</svg>`;
const ask = (gate) => {
  const q = G.qs[gate.idx]; G.mode = 'ask'; G.in.x = G.in.z = 0; G.in.jump = false; G.faceCam = 1;
  ['#joy', '#bJump', '#tip'].forEach((i) => show(i, false)); setShift(true); show('#quiz');
  Q = { q, gate, sel: -1, tries: 0, done: false };
  const qt = $('#qText'); qt.textContent = q.text || ''; qt.className = 'q-text' + (q.en ? ' en' : '') + (q.eq ? ' eq' : '') + (q.vis && q.vis.ayah ? ' small' : '');
  const vis = $('#qVis'); vis.innerHTML = ''; const v = q.vis || {};
  if (v.seq) v.seq.forEach((c) => vis.appendChild(cellEl(c)));
  if (v.objs) { const w = el('div', 'objs n' + (v.objs.length > 10 ? 'L' : v.objs.length > 5 ? 'M' : 'S'), v.objs.map((a) => artSvg(a)).join('')); vis.appendChild(w); }
  if (v.art) vis.appendChild(el('div', 'vart', artSvg(v.art)));
  if (v.ayah) vis.appendChild(el('div', 'ayah', v.ayah));
  if (v.tens != null) { const w = el('div', 'place'); for (let i = 0; i < v.tens; i++) w.appendChild(el('i', 'ten')); for (let i = 0; i < v.ones; i++) w.appendChild(el('i', 'one')); vis.appendChild(w); }
  const order = q.opts.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const ob = $('#opts'); ob.innerHTML = ''; $('#bOk').disabled = true;
  order.forEach((oi) => {
    const o = q.opts[oi]; let b;
    if (o.art) b = el('button', 'op pic', artSvg(o.art, o.scale));
    else if (o.cell) { b = el('button', 'op col'); b.appendChild(cellEl(o.cell)); }
    else if (o.group) b = el('button', 'op grp', '<div class="objs n' + (o.group.n > 6 ? 'M' : 'S') + '">' + artSvg(o.group.art).repeat(o.group.n) + '</div>');
    else if (o.quran) b = el('button', 'op q ayah', '🔊 ' + o.quran);
    else if (o.en) b = el('button', 'op en' + (o.big ? ' bigl' : ''), o.en);
    else b = el('button', 'op txt' + (o.num || o.big ? ' num' : ''), o.text);
    b.dataset.i = oi;
    b.onclick = () => { if (Q.done) return; Q.sel = oi; ob.querySelectorAll('.op').forEach((k) => k.classList.remove('sel', 'bad')); b.classList.add('sel'); SFX.pick(); $('#bOk').disabled = false; if (o.audio) Voice.play(o.audio); else Voice.stop(); };
    ob.appendChild(b);
  });
  sayQ();
  if (TEST) setTimeout(() => { Q.sel = q.ans; answer(); }, 1600);
};
const sayQ = () => { if (!Q) return; const b = $('#bSay'); b.classList.add('playing'); Voice.play(Q.q.say).then(() => b.classList.remove('playing')); };
$('#bSay').onclick = sayQ;
const answer = () => {
  if (!Q || Q.done || Q.sel < 0) return; const { q, gate } = Q, ob = $('#opts'), b = ob.querySelector(`.op[data-i="${Q.sel}"]`);
  if (Q.sel === q.ans) {
    Q.done = true; b.classList.remove('sel'); b.classList.add('good'); SFX.ok(); G.cheer = 1.4;
    Voice.play('c-praise' + (1 + gate.idx % 3) + '.mp3').then(() => setTimeout(() => {
      show('#quiz', false); setShift(false); gate.open = true; SFX.door(); drawDots(); G.faceCam = 0; G.mode = 'run'; show('#bJump'); show('#joy'); Q = null;
    }, 350));
  } else {
    Q.tries++; G.wrong++; SFX.no(); b.classList.remove('sel'); b.classList.add('bad'); Q.sel = -1; $('#bOk').disabled = true;
    if (Q.tries >= 2) ob.querySelector(`.op[data-i="${q.ans}"]`).classList.add('hint');
    Voice.play('c-encourage' + (1 + Q.tries % 2) + '.mp3');
  }
};
$('#bOk').onclick = answer;

/* ---------- الفوز والهدية ---------- */
const confetti = () => { const c = $('#confetti'); for (let i = 0; i < 26; i++) { const p = el('i'); p.style.left = Math.random() * 100 + '%'; p.style.background = ['#ff6b6b', '#ffd43b', '#51cf66', '#339af0', '#f783ac'][i % 5]; p.style.animationDuration = 1.2 + Math.random() * 1.4 + 's'; c.appendChild(p); setTimeout(() => p.remove(), 2800); } };
const win = () => {
  G.mode = 'win'; G.faceCam = 1; G.cheer = 6; G.lidOpen = 1; SFX.chest(); ['#joy', '#bJump', '#tip'].forEach((i) => show(i, false)); SFX.win(); confetti();
  const b = G.book, it = ITEM[b.gift], fresh = !S.own.includes(b.gift);
  const sk = skey(b, G.lesson); if (!S.stars[sk]) { S.stars[sk] = 1; G.earned += 5; } S.coins += G.earned; // النقاط تُسجَّل هنا فقط: عند إكمال الدرس
  if (fresh) { S.own.push(b.gift); S.av[it.slot] = b.gift; }
  save(); setCoins();
  const DH = window.DIRHAM, dhIt = DH && b.id !== 'islamic' && DH.earn('p3', 'play:' + sk) ? DH.take('p3') : null;
  setTimeout(() => {
    const wd = $('#wDh'); if (wd) { wd.hidden = !dhIt; if (dhIt) wd.innerHTML = '<img src="' + DH.url(dhIt.id) + '" alt=""><span>وَمُلْصَقٌ فِي صُنْدُوقِكَ: ' + dhIt.n + '</span>'; }
    confetti(); $('#wGift').textContent = fresh ? it.icon : '🏆'; $('#wTitle').textContent = fresh ? it.name : 'أَحْسَنْتَ يَا بَطَلُ!';
    $('#wStars').textContent = stars(1); $('#wCoins').textContent = '+' + AR(G.earned); show('#win');
    Voice.play(fresh ? ['ui:ui-d0faea4f06.mp3', it.audio] : ['c-praise3.mp3', 'c-star1.mp3', 'ui:ui-0ebdead4f0.mp3']);
    if (fresh) refreshAvatar();
  }, 1500);
};
$('#bNext').onclick = () => { show('#win', false); showLessons(G.book, true); };
$('#bWear').onclick = () => { show('#win', false); showCreator(); };

/* ---------- حلقة الرسم ---------- */
const camPos = new T.Vector3(0, 3, 8), camAt = new T.Vector3(0, 1, 0), v3 = new T.Vector3();
const guide = new T.Group(); { const c = cone(guide, 0.22, 0.5, basic('#ffd43b'), 0, 0.12, 1.0, 4); c.rotation.x = 1.5708; c.scale.z = 0.3; } scene.add(guide);
let last = performance.now();
const lerpA = (a, b, t) => { let d = b - a; while (d > Math.PI) d -= 6.2832; while (d < -Math.PI) d += 6.2832; return a + d * t; };
const frame = (now) => {
  requestAnimationFrame(frame);
  const dt = Math.min(0.033, (now - last) / 1000); last = now; G.t += dt; const t = G.t, P = avatar.userData.P;
  let run = false, air = false; guide.visible = false;
  if (world) {
    step(dt); const p = G.p, w = world; holder.position.set(p.x, p.y, p.z);
    run = G.mode === 'run' && Math.hypot(G.in.x, G.in.z) > 0.12 && p.ground; if (TEST && G.mode === 'run') run = p.ground; air = !p.ground;
    holder.rotation.y = lerpA(holder.rotation.y, G.faceCam ? 0.3 : p.dir, Math.min(1, dt * 10));
    const port = W < H, q = G.mode === 'run';
    v3.set(p.x * 0.82, p.y + (q ? (port ? 7.6 : 7.2) : 3.6), p.z + (q ? (port ? 10 : 9.5) : 6.5)); camPos.lerp(v3, Math.min(1, dt * 4));
    v3.set(p.x * 0.9, p.y + 1.1, p.z - (q ? 2.5 : 0.5)); camAt.lerp(v3, Math.min(1, dt * 5));
    w.coins.forEach((c) => { if (!c.got) { c.m.rotation.y = t * 3; if (c.gem) c.m.position.y = c.y + Math.sin(t * 3 + c.x) * 0.12; } });
    const next = w.gates.find((k) => !k.open);
    w.gates.forEach((g) => {
      const a = g.open ? 1.9 : 0; g.leaves.forEach(([l, s]) => { l.rotation.y += (-s * a - l.rotation.y) * Math.min(1, dt * 3); });
      g.beam.visible = g.arrow.visible = g === next; g.arrow.position.y = 6.4 + Math.sin(t * 4) * 0.3; g.arrow.rotation.y = t * 2;
      g.guard.position.y = Math.abs(Math.sin(t * 3 + g.idx)) * 0.08; g.guard.rotation.y = Math.atan2(p.x - g.guard.position.x, p.z - g.guard.position.z); if (g.guard.userData.wing) g.guard.userData.wing.rotation.z = g === next ? 0.9 + Math.sin(t * 9) * 0.5 : 0;
    });
    w.beam.visible = !next;
    w.anim.forEach((a) => {
      if (a.flag) a.flag.rotation.y = Math.sin(t * 5 + a.flag.position.x) * 0.4;
      if (a.bob) a.bob.position.y = Math.sin(t * 1.5 + a.t) * 0.25;
      if (a.spinY) a.spinY.rotation.y = t * 0.6;
      if (a.spinZ) { a.spinZ.rotation.z = t * 0.25; a.cabs.forEach((c) => { c.rotation.z = -t * 0.25; }); }
      if (a.cloud) { a.cloud.position.x += a.v * dt; if (a.cloud.position.x > 60) a.cloud.position.x = -60; }
      if (a.fly) { a.fly.position.x = a.ox + Math.sin(t * 0.7 + a.t) * 2.5; a.fly.position.z = a.oz + Math.cos(t * 0.5 + a.t) * 2.5; a.fly.position.y = 1.6 + Math.sin(t * 2 + a.t) * 0.5; a.fly.userData.w.forEach(([m, s]) => { m.rotation.y = s * Math.sin(t * 16) * 1.1; }); }
    });
    w.pads.forEach((pd) => { pd.t = Math.max(0, (pd.t || 0) - dt); pd.m.position.y = 0.33 - pd.t * 0.5; });
    if (G.lidOpen) w.lid.rotation.x += (-1.9 - w.lid.rotation.x) * Math.min(1, dt * 3);
    if (G.mode === 'run') { const tg = target(); guide.visible = true; guide.position.set(p.x, p.y + 0.03, p.z); guide.rotation.y = Math.atan2(tg.x - p.x, tg.z - p.z); }
  } else {
    holder.rotation.y = Math.sin(t * 0.7) * 0.7 + 0.2;
    const port = W < H; camPos.set(0, 1.45, port ? 5.6 : 4.6); camAt.set(0, 0.85, 0);
    studio.children.forEach((c, i) => { if (i > 1) { c.rotation.x += dt * 0.4; c.rotation.y += dt * 0.3; } });
  }
  cam.position.copy(camPos); cam.lookAt(camAt);
  // حركة الأطراف
  const sw = run ? Math.sin(t * 12) * 0.95 : 0, idle = Math.sin(t * 2) * 0.04;
  if (G.cheer > 0) { G.cheer -= dt; P.armL.rotation.set(0, 0, -2.5 + Math.sin(t * 14) * 0.3); P.armR.rotation.set(0, 0, 2.5 - Math.sin(t * 14) * 0.3); avatar.position.y = Math.abs(Math.sin(t * 9)) * 0.3; P.legL.rotation.x = P.legR.rotation.x = 0; }
  else { avatar.position.y = run ? Math.abs(Math.sin(t * 12)) * 0.07 : 0; P.armL.rotation.set(air ? -2.7 : sw, 0, air ? -0.4 : -0.25 - idle); P.armR.rotation.set(air ? -2.7 : -sw, 0, air ? 0.4 : 0.25 + idle); P.legL.rotation.x = air ? 0.6 : -sw; P.legR.rotation.x = air ? -0.5 : sw; }
  avatar.rotation.x = run ? 0.12 : 0; P.body.scale.y = 1.12 + idle * 0.5;
  if (!world && G.cheer <= 0) { P.armR.rotation.set(0, 0, 2.3 + Math.sin(t * 5) * 0.4); P.head.rotation.z = Math.sin(t * 2) * 0.07; } else P.head.rotation.z = 0;
  P.shadow.position.y = 0.02 + (world ? hAt(G.p.x, G.p.z) - G.p.y : 0) - avatar.position.y; P.shadow.visible = !world || hAt(G.p.x, G.p.z) > -1;
  if (P.cape) P.cape.rotation.x = run ? -0.7 + Math.sin(t * 10) * 0.12 : -0.08 + idle;
  if (P.wings) P.wings.forEach(([w, s]) => { w.rotation.y = s * (-0.4 + Math.sin(t * 9) * 0.4); });
  if (pet) {
    const f = pet.userData.fly || 0, d = holder.rotation.y; v3.set(holder.position.x - Math.cos(d) * 0.9 - Math.sin(d) * 0.5, holder.position.y + f + (f ? Math.sin(t * 3) * 0.15 : Math.abs(Math.sin(t * 8)) * (run ? 0.15 : 0.03)), holder.position.z + Math.sin(d) * 0.9 - Math.cos(d) * 0.5);
    if (!world) v3.set(-1.0, f, 0.3);
    pet.position.lerp(v3, Math.min(1, dt * 5)); pet.rotation.y = lerpA(pet.rotation.y, d, Math.min(1, dt * 6)); if (pet.userData.flap) pet.userData.flap.forEach(([w, s]) => { w.rotation.z = s * Math.sin(t * 14) * 0.7; });
  }
  R.render(scene, cam);
};

/* ---------- البداية ---------- */
const WANT = BOOKS.find((b) => b.id === (new URLSearchParams(location.search).get('book') || ''));
const enter = (first) => (WANT ? (Voice.play(first), showLessons(WANT, true)) : showHub(first));
$('#bReady').onclick = () => { S.made = true; save(); SFX.ok(); G.cheer = 1.2; if (WANT && !G.book) { Voice.play('ui:ui-c399bb0ea8.mp3'); showLessons(WANT, true); } else showHub('ui:ui-c399bb0ea8.mp3'); };
refreshAvatar(); resize(); toStudio(false); G.mode = 'start'; setCoins();
$('#bStart').onclick = () => { show('#start', false); SFX.ok(); if (S.made) enter(['bk:reading:c-welcome1.mp3', 'ui:ui-9dfd9d8256.mp3']); else { Voice.play('bk:reading:c-welcome1.mp3').then((ok) => { if (ok) Voice.play(['ui:ui-63425e1b8e.mp3', 'ui:ui-ddbed9a3c3.mp3']); }); toStudio(); show('#creator'); drawTabs(); } };
requestAnimationFrame(frame);
window.__g = { G, S, BOOKS, tryQ: (b, l, q) => { G.book = b; G.qs = [q]; ask({ idx: 0 }); return $('#opts').children.length; }, startLevel: (id, li, th) => { const b = BOOKS.find((k) => k.id === id); return startLevel(b, b.lessons[li], th); }, showHub, showLessons, showCreator, refreshAvatar, save };
})();
