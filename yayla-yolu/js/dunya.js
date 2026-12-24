// Yol, arazi yüksekliği ve bitki yerleşimi. Hepsi (x,z) fonksiyonu: fizik de görüntü de aynı zemini kullanır.
// ---- Yollar. x: kıvrım dalgaları [genlik, sıklık, faz], y: tırmanış, dere: suyun yolu kestiği yerler
export const YOLLAR = [
  { ad: 'Orman yolu', uz: 1500, x: [[24, .0112, 0], [13, .0265, 1], [4.2, .059, 0]], egim: .062, y: [[4.6, .0135, 0], [1.7, .043, .6]], yamac: [.62, .5], agac: 1, tas: 1, igne: .62, cukur: .62, derin: 1, camur: 0, sis: 1, dere: [],
    ev: [[150, 17, .3], [420, -19, -.2], [780, 20, .5], [1090, -18, .1]], cit: [[2, 44, 4.6], [136, 170, 4.8], [400, 440, -4.8], [762, 800, 4.8], [1072, 1112, -4.8]] },
  { ad: 'Dere yolu', uz: 1600, x: [[30, .0094, 0], [9, .031, 2], [5, .066, .5]], egim: .032, y: [[3, .012, 0], [1.3, .047, 0]], yamac: [.5, .3], agac: 1.05, tas: 1.7, igne: .3, cukur: .86, derin: 1.35, camur: .28, sis: 1.15, dere: [190, 452, 731, 1015, 1330],
    ev: [[118, -18, .3], [560, 19, -.3], [900, -20, .2], [1210, 18, .4]], cit: [[2, 40, -4.6], [545, 580, 4.8], [884, 920, -4.8]] },
  { ad: 'Zirve geçidi', uz: 1800, x: [[40, .0122, 0], [17, .029, .7], [4, .063, 0]], egim: .098, y: [[4.5, .0125, 0], [1.4, .041, .3]], yamac: [1.05, .95], agac: .34, tas: 2.6, igne: .95, cukur: .4, derin: .8, camur: -.1, sis: .62, dere: [640],
    ev: [[96, 18, .2], [980, -17, 0]], cit: [[2, 40, 4.6], [230, 330, 4.3], [470, 560, -4.3], [700, 800, 4.3], [960, 1010, -4.6], [1240, 1360, 4.3], [1500, 1590, -4.3]] },
];
const cukurlar = new Map();
export let Y = YOLLAR[0], YOL = Y.uz, EVLER = [];
export const HAVA = { islak: 0, kar: 0 };           // fizik ve görüntü ortak kullanır
export function yolSec(i) {
  Y = YOLLAR[i]; YOL = Y.uz; cukurlar.clear();
  EVLER = [...Y.ev, [YOL - 22, -15, .15], [YOL - 4, 15, -.35], [YOL + 14, -19, .5], [YOL + 28, 11, .1], [YOL + 44, -8, -.2], [YOL + 52, 26, .4], [YOL + 70, 4, 0]];
}
export const PARCA = 32;            // arazi parçası boyu
const YARIM = 2.7;                  // yolun yarı genişliği

export const kis = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const yum = (a, b, v) => { v = kis((v - a) / (b - a)); return v * v * (3 - 2 * v); };
export const kar = (a, b, t) => a + (b - a) * t;
export function hash(x, y) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
export function rng(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function gurultu(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return kar(kar(hash(i, j), hash(i + 1, j), u), kar(hash(i, j + 1), hash(i + 1, j + 1), u), v) * 2 - 1;
}

// s: yol boyunca mesafe (dünya z = -s). Yol ortasının x'i:
const giris = s => yum(-10, 90, s) * (1 - yum(YOL - 70, YOL + 10, s) * .75);
export const yolX = s => { let t = 0; for (const [a, w, f] of Y.x) t += a * Math.sin(s * w + f); return giris(s) * t; };
export const yolEgim = s => (yolX(s + .5) - yolX(s - .5));
export const yolY = s => { const t = kis(s, -40, YOL + 5); let y = t * Y.egim; for (const [a, w, f] of Y.y) y += a * Math.sin(t * w + f); return y; };

// Su dolu çukurlar: yol boyunca 9 metrelik hücrelerde
const HUC = 9;
function cukur(i) {
  if (i < 3 || i * HUC > YOL - 30 || hash(i, 71) > Y.cukur) return null;
  const s = (i + .2 + hash(i, 5) * .6) * HUC, y = hash(i, 9) < .5 ? -1 : 1;
  return { s, u: y * (.55 + hash(i, 12) * .7), r: .75 + hash(i, 15) * 1.05, d: (.1 + hash(i, 18) * .17) * Y.derin };
}
const cukurAl = i => { let c = cukurlar.get(i); if (c === undefined) cukurlar.set(i, c = cukur(i)); return c; };

export const zemin = { y: 0, su: -1, yol: 0, d: 0, iz: 0, dere: 0 };  // son sorgunun ayrıntıları
export function yukseklik(x, z) {
  const s = -z, u = x - yolX(s), eg = yolEgim(s), d = u / Math.sqrt(1 + eg * eg), a = Math.abs(d);
  const ic = 1 - yum(YARIM - .5, YARIM + 1.1, a);          // yol üstü mü
  let y = yolY(s);
  // Yamaç: bir taraf dağa çıkar, öbür taraf vadiye iner
  const yon = Math.sin(s * .0068 + .9), dis = Math.max(0, a - YARIM - .4), koy = yum(YOL - 70, YOL - 5, s);
  const yamac = Y.yamac[d * yon > 0 ? 0 : 1];
  y += Math.sign(d) * yon * yamac * dis * dis / (dis + 7) * (1 - koy * .85);
  y += dis * dis / (dis + 60) * .22;                       // vadi iki yandan kapansın
  const kaba = yum(0, 14, dis);
  y += gurultu(x * .045 + 7, z * .045) * 3.4 * kaba * (1 - koy * .6) + gurultu(x * .17, z * .17 + 3) * .55 * yum(0, 4, dis);
  y += .34 * Math.exp(-((a - 3.5) ** 2) / .5) * (.6 + .4 * gurultu(s * .2, 9));  // yol kenarı setleri
  // Tekerlek izleri, orta kambur, tümsekler
  const iz = ic * Math.exp(-((a - .78) ** 2) / .07); y -= .13 * iz;
  y += ic * .05 * Math.exp(-(d * d) / .09);
  y += ic * (gurultu(x * .42, z * .42) * .15 + gurultu(x * 1.3 + 4, z * 1.3) * .045);
  y += ic * .05 * Math.sin(s * 3.6) * yum(.25, .7, gurultu(s * .025, 31));      // çamaşır tahtası bölümler
  let su = -1, dip = 0, sv = 9, der = 0;
  for (const ds0 of Y.dere) { const ds = s - ds0; if (ds > 17 || ds < -17) continue; const e = (ds - 2.2 * Math.sin(d * .13 + ds0)) / 5.4, k = Math.exp(-e * e); dip += .74 * k; if (k > .12) { sv = Math.min(sv, .33); der = k; } }
  const h = Math.floor(s / HUC);
  for (let i = h - 1; i <= h + 1; i++) {
    const c = cukurAl(i); if (!c) continue;
    const ds = (s - c.s) / 1.35, du = d - c.u, r2 = (ds * ds + du * du) / (c.r * c.r) * (1 + .3 * gurultu(x * 1.7, z * 1.7));
    if (r2 < 2.2) { const k = Math.exp(-r2 * 1.9); dip += c.d * 1.5 * k; sv = Math.min(sv, c.d * (.72 - .16 * HAVA.islak)); }
  }
  y -= dip; if (sv < 9) su = dip - sv;
  zemin.y = y; zemin.su = su; zemin.yol = ic; zemin.d = d; zemin.iz = iz; zemin.dere = der;
  return y;
}
export function normal(x, z, o, e = .22) {
  const nx = yukseklik(x - e, z) - yukseklik(x + e, z), nz = yukseklik(x, z - e) - yukseklik(x, z + e), l = Math.hypot(nx, 2 * e, nz);
  o.x = nx / l; o.y = 2 * e / l; o.z = nz / l; return o;
}

// Enine örnekler: yolda sık, uzakta seyrek
const U = []; for (let u = -4.5; u <= 4.51; u += .3) U.push(+u.toFixed(2));
for (const u of [5.3, 6.3, 7.6, 9.3, 11.5, 14.5, 18, 22.5, 28, 35, 44, 55, 70, 90, 120, 160]) { U.push(u); U.unshift(-u); }
const SATIR = 64, SUT = U.length;

export function araziVeri(k) {
  const n = SATIR + 1, P = new Float32Array(n * SUT * 3), N = new Float32Array(n * SUT * 3), M = new Float32Array(n * SUT * 4);
  const X = new Float32Array((n + 2) * SUT), Y = new Float32Array((n + 2) * SUT), Z = new Float32Array(n + 2);
  const ds = PARCA / SATIR;
  for (let r = 0; r < n + 2; r++) {
    const s = k * PARCA + (r - 1) * ds, cx = yolX(s); Z[r] = -s;
    for (let c = 0; c < SUT; c++) {
      const i = r * SUT + c, x = cx + U[c]; X[i] = x;
      const y = yukseklik(x, -s); Y[i] = zemin.su > 0 ? y + zemin.su : y;
      if (r > 0 && r <= n) { const j = ((r - 1) * SUT + c) * 4; M[j] = zemin.yol; M[j + 1] = zemin.su; M[j + 3] = zemin.iz; }
    }
  }
  for (let r = 1; r <= n; r++) for (let c = 0; c < SUT; c++) {
    const i = r * SUT + c, j = ((r - 1) * SUT + c) * 3, a = c ? i - 1 : i, b = c < SUT - 1 ? i + 1 : i, g = i + SUT, h = i - SUT;
    P[j] = X[i]; P[j + 1] = Y[i]; P[j + 2] = Z[r];
    const ax = X[b] - X[a], ay = Y[b] - Y[a], bx = X[g] - X[h], by = Y[g] - Y[h], bz = Z[r + 1] - Z[r - 1];
    let nx = ay * bz, ny = -(ax * bz), nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1;
    N[j] = nx / l; N[j + 1] = ny / l; N[j + 2] = nz / l; M[j / 3 * 4 + 2] = 1 - ny / l;
  }
  return { P, N, M };
}
export function araziIndeks() {
  const I = new Uint16Array(SATIR * (SUT - 1) * 6); let q = 0;
  for (let r = 0; r < SATIR; r++) for (let c = 0; c < SUT - 1; c++) {
    const a = r * SUT + c, b = a + 1, d = a + SUT, e = d + 1;
    I[q++] = a; I[q++] = b; I[q++] = d; I[q++] = b; I[q++] = e; I[q++] = d;
  }
  return I;
}

// Evler: [yol mesafesi, yoldan uzaklık, dönüş]
const evYakin = (s, u) => (s > -22 && s < 14 && Math.abs(u) < 15) || EVLER.some(e => Math.hypot(s - e[0], u - e[1]) < 9);

// Bitki ve taşlar. Her tür için [x,y,z,dönüş,ölçek,ton] dizisi.
export function yerlestir(k) {
  const R = rng(k * 7919 + 17), L = { cim: [], egrelti: [], cali: [], komar: [], ladin1: [], ladin2: [], kayin: [], kayin2: [], kaya1: [], kaya2: [], kaya3: [] }, engel = [];
  const s0 = k * PARCA, koy = yum(YOL - 80, YOL - 20, s0);
  const koyl = (tur, s, u, ol, gom = 0, egik = 0) => {
    const x = yolX(s) + u, z = -s, y = yukseklik(x, z); if (zemin.su > 0) return null;
    L[tur].push(x, y - gom, z, R() * 6.283, ol, R()); return x;
  };
  for (let i = 0; i < 2300; i++) {
    const s = s0 + R() * PARCA, y = R() < .5 ? -1 : 1, u = y * (2.75 + Math.pow(R(), 1.75) * 24), g = gurultu(s * .16 + 40, u * .16);
    if (Math.abs(u) < 3.6 + g * .8 && R() < .7) continue;
    if (g < -.45 && R() < .75) continue;
    koyl('cim', s, u, (.17 + R() * .17) * (1.1 + g * .5) * (Math.abs(u) < 3.8 ? .6 : 1));
  }
  for (let i = 0; i < 46; i++) koyl('cim', s0 + R() * PARCA, (R() - .5) * .5, .06 + R() * .05);   // yol ortası
  const seyrek = 1 - koy * .8;
  for (let i = 0; i < 74 * seyrek; i++) { const y = R() < .5 ? -1 : 1, s = s0 + R() * PARCA, u = y * (3.9 + Math.pow(R(), 1.5) * 17); if (gurultu(s * .1, u * .1 + 60) > -.25 && !evYakin(s, u)) koyl('egrelti', s, u, .55 + R() * .75, .03); }
  for (let i = 0; i < 12 * seyrek; i++) { const y = R() < .5 ? -1 : 1, s = s0 + R() * PARCA, u = y * (5.2 + R() * 18); if (!evYakin(s, u)) koyl(R() < .42 ? 'komar' : 'cali', s, u, .7 + R() * .7, .1); }
  for (let i = 0; i < 18 * Y.tas; i++) {
    const y = R() < .5 ? -1 : 1, s = s0 + R() * PARCA, u = y * (3.6 + Math.pow(R(), 1.6) * 22), ol = .13 + Math.pow(R(), 3.2) * 1.3; if (evYakin(s, u)) continue;
    const kenar = Math.abs(u) - ol * 1.0 < 3.1, o = kenar ? ol * .4 : ol, x = koyl('kaya' + (1 + (R() * 3 | 0)), s, u, o, o * .25);
    if (x !== null && o > .4) engel.push(x, -s, o * .85);
  }
  for (let i = 0; i < 26 * Y.tas; i++) { const o = .035 + R() * R() * .1; koyl('kaya' + (1 + (R() * 3 | 0)), s0 + R() * PARCA, (R() - .5) * 6.4, o, o * .3); }  // yoldaki taşlar
  const agac = (u, s) => {
    const g = gurultu(s * .02, u * .02 + 90), tur = R() < Y.igne + g * .4 ? (R() < .6 ? 'ladin1' : 'ladin2') : (R() < .5 ? 'kayin' : 'kayin2');
    const x = koyl(tur, s, u, .75 + R() * .55, .25); if (x !== null && Math.abs(u) < 40) engel.push(x, -s, .34);
  };
  for (let i = 0; i < 40 * Y.agac * (1 - koy * .75); i++) { const y = R() < .5 ? -1 : 1, s = s0 + R() * PARCA, u = y * (6.9 + Math.pow(R(), 1.25) * 48); if (!evYakin(s, u) && !(koy > .5 && Math.abs(u) < 30)) agac(u, s); }
  for (let i = 0; i < 46 * Math.max(.5, Y.agac); i++) { const y = R() < .5 ? -1 : 1; agac(y * (55 + R() * 90), s0 + R() * PARCA); }
  for (const e of EVLER) if (e[0] >= s0 && e[0] < s0 + PARCA) engel.push(yolX(e[0]) + e[1], -e[0], 4.4);
  return { L, engel };
}

// Lastiğin altındaki yüzey: tutunma, kayma noktası, yuvarlanma direnci, batma
export const yuzey = { mu: 1, kp: .1, ap: .1, son: .85, rr: .02, bat: 0, camur: 0 };
export function yuzeyAl(x, z, yol, su) {
  const S = yuzey, w = HAVA.islak, k = HAVA.kar;
  const c = kis(.16 + Y.camur + w * .55 - k * .35 + gurultu(x * .13, z * .13 + 50) * .42 + (su > -.07 ? .4 : 0)) * (.35 + .65 * yol);
  S.camur = c;
  S.mu = kar(.80, .98, yol) * (1 - c * .40) * (1 - w * .14); S.kp = .11 + c * .16; S.ap = .13 + c * .13; S.son = .88 - c * .12;
  S.rr = kar(.055, .018, yol) + c * .022; S.bat = c * .055;
  if (k) { S.mu = kar(S.mu, yol > .5 ? .37 : .34, k * .9); S.kp = .2; S.ap = .2; S.son = .82; S.rr += .02 * k; S.bat = Math.max(S.bat, .035 * k); }
  if (su > .02) { S.mu *= .86; S.bat *= .5; }
  return S;
}
yolSec(0);
