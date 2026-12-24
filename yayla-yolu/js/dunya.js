// Yol, arazi yüksekliği ve bitki yerleşimi. Hepsi (x,z) fonksiyonu: fizik de görüntü de aynı zemini kullanır.
export const YOL = 1500;            // metre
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
export const yolX = s => giris(s) * (24 * Math.sin(s * .0112) + 13 * Math.sin(s * .0265 + 1) + 4.2 * Math.sin(s * .059));
export const yolEgim = s => (yolX(s + .5) - yolX(s - .5));
export const yolY = s => { const t = kis(s, -40, YOL + 5); return t * .062 + 4.6 * Math.sin(t * .0135) + 1.7 * Math.sin(t * .043 + .6); };

// Su dolu çukurlar: yol boyunca 9 metrelik hücrelerde
const HUC = 9;
function cukur(i) {
  if (i < 3 || i * HUC > YOL - 30 || hash(i, 71) > .62) return null;
  const s = (i + .2 + hash(i, 5) * .6) * HUC, y = hash(i, 9) < .5 ? -1 : 1;
  return { s, u: y * (.55 + hash(i, 12) * .7), r: .75 + hash(i, 15) * 1.05, d: .1 + hash(i, 18) * .17 };
}
const cukurlar = new Map();
const cukurAl = i => { let c = cukurlar.get(i); if (c === undefined) cukurlar.set(i, c = cukur(i)); return c; };

export const zemin = { y: 0, su: -1, yol: 0, d: 0 };  // son sorgunun ayrıntıları
export function yukseklik(x, z) {
  const s = -z, u = x - yolX(s), eg = yolEgim(s), d = u / Math.sqrt(1 + eg * eg), a = Math.abs(d);
  const ic = 1 - yum(YARIM - .5, YARIM + 1.1, a);          // yol üstü mü
  let y = yolY(s);
  // Yamaç: bir taraf dağa çıkar, öbür taraf vadiye iner
  const yon = Math.sin(s * .0068 + .9), dis = Math.max(0, a - YARIM - .4), koy = yum(YOL - 70, YOL - 5, s);
  const yamac = d * yon > 0 ? .62 : .5;
  y += Math.sign(d) * yon * yamac * dis * dis / (dis + 7) * (1 - koy * .85);
  y += dis * dis / (dis + 60) * .22;                       // vadi iki yandan kapansın
  const kaba = yum(0, 14, dis);
  y += gurultu(x * .045 + 7, z * .045) * 3.4 * kaba * (1 - koy * .6) + gurultu(x * .17, z * .17 + 3) * .55 * yum(0, 4, dis);
  y += .34 * Math.exp(-((a - 3.5) ** 2) / .5) * (.6 + .4 * gurultu(s * .2, 9));  // yol kenarı setleri
  // Tekerlek izleri, orta kambur, tümsekler
  y -= ic * .13 * Math.exp(-((a - .78) ** 2) / .07);
  y += ic * .05 * Math.exp(-(d * d) / .09);
  y += ic * (gurultu(x * .42, z * .42) * .15 + gurultu(x * 1.3 + 4, z * 1.3) * .045);
  y += ic * .05 * Math.sin(s * 3.6) * yum(.25, .7, gurultu(s * .025, 31));      // çamaşır tahtası bölümler
  let su = -1;
  const h = Math.floor(s / HUC);
  for (let i = h - 1; i <= h + 1; i++) {
    const c = cukurAl(i); if (!c) continue;
    const ds = (s - c.s) / 1.35, du = d - c.u, r2 = (ds * ds + du * du) / (c.r * c.r) * (1 + .3 * gurultu(x * 1.7, z * 1.7));
    if (r2 < 2.2) { const k = Math.exp(-r2 * 1.9), dip = c.d * 1.5 * k; y -= dip; su = Math.max(su, dip - c.d * .72); }
  }
  zemin.y = y; zemin.su = su; zemin.yol = ic; zemin.d = d;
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
  const n = SATIR + 1, P = new Float32Array(n * SUT * 3), N = new Float32Array(n * SUT * 3), M = new Float32Array(n * SUT * 3);
  const X = new Float32Array((n + 2) * SUT), Y = new Float32Array((n + 2) * SUT), Z = new Float32Array(n + 2);
  const ds = PARCA / SATIR;
  for (let r = 0; r < n + 2; r++) {
    const s = k * PARCA + (r - 1) * ds, cx = yolX(s); Z[r] = -s;
    for (let c = 0; c < SUT; c++) {
      const i = r * SUT + c, x = cx + U[c]; X[i] = x;
      const y = yukseklik(x, -s); Y[i] = zemin.su > 0 ? y + zemin.su : y;
      if (r > 0 && r <= n) { const j = ((r - 1) * SUT + c) * 3; M[j] = zemin.yol; M[j + 1] = zemin.su; }
    }
  }
  for (let r = 1; r <= n; r++) for (let c = 0; c < SUT; c++) {
    const i = r * SUT + c, j = ((r - 1) * SUT + c) * 3, a = c ? i - 1 : i, b = c < SUT - 1 ? i + 1 : i, g = i + SUT, h = i - SUT;
    P[j] = X[i]; P[j + 1] = Y[i]; P[j + 2] = Z[r];
    const ax = X[b] - X[a], ay = Y[b] - Y[a], bx = X[g] - X[h], by = Y[g] - Y[h], bz = Z[r + 1] - Z[r - 1];
    let nx = ay * bz, ny = -(ax * bz), nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1;
    N[j] = nx / l; N[j + 1] = ny / l; N[j + 2] = nz / l; M[j + 2] = 1 - ny / l;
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
export const EVLER = [[150, 17, .3], [420, -19, -.2], [780, 20, .5], [1090, -18, .1],
  [YOL - 22, -15, .15], [YOL - 4, 15, -.35], [YOL + 14, -19, .5], [YOL + 28, 11, .1], [YOL + 44, -8, -.2], [YOL + 52, 26, .4], [YOL + 70, 4, 0]];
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
  for (let i = 0; i < 18; i++) {
    const y = R() < .5 ? -1 : 1, s = s0 + R() * PARCA, u = y * (3.6 + Math.pow(R(), 1.6) * 22), ol = .13 + Math.pow(R(), 3.2) * 1.3; if (evYakin(s, u)) continue;
    const kenar = Math.abs(u) - ol * 1.0 < 3.1, o = kenar ? ol * .4 : ol, x = koyl('kaya' + (1 + (R() * 3 | 0)), s, u, o, o * .25);
    if (x !== null && o > .4) engel.push(x, -s, o * .85);
  }
  for (let i = 0; i < 26; i++) { const o = .035 + R() * R() * .1; koyl('kaya' + (1 + (R() * 3 | 0)), s0 + R() * PARCA, (R() - .5) * 6.4, o, o * .3); }  // yoldaki taşlar
  const agac = (u, s) => {
    const g = gurultu(s * .02, u * .02 + 90), tur = R() < .62 + g * .4 ? (R() < .6 ? 'ladin1' : 'ladin2') : (R() < .5 ? 'kayin' : 'kayin2');
    const x = koyl(tur, s, u, .75 + R() * .55, .25); if (x !== null && Math.abs(u) < 40) engel.push(x, -s, .34);
  };
  for (let i = 0; i < 40 * (1 - koy * .75); i++) { const y = R() < .5 ? -1 : 1, s = s0 + R() * PARCA, u = y * (6.9 + Math.pow(R(), 1.25) * 48); if (!evYakin(s, u) && !(koy > .5 && Math.abs(u) < 30)) agac(u, s); }
  for (let i = 0; i < 46; i++) { const y = R() < .5 ? -1 : 1; agac(y * (55 + R() * 90), s0 + R() * PARCA); }
  for (const e of EVLER) if (e[0] >= s0 && e[0] < s0 + PARCA) engel.push(yolX(e[0]) + e[1], -e[0], 4.4);
  return { L, engel };
}
