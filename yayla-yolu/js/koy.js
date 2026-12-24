import * as THREE from 'three';
import { mergeGeometries } from '../lib/utils/BufferGeometryUtils.js';
import { Y, EVLER, yolX, yukseklik, YOL } from './dunya.js';
import { karYama } from './efekt.js';
// Karadeniz yayla evleri, elektrik direkleri, çitler ve varış kapısı
let M0;
export function koyKur(D) {
  const K = new THREE.Group(); K.baca = []; K.lamba = []; const G = { tas: [], tahta: [], cati: [], cam: [], koyu: [] };
  const kutu = (w, h, d, x, y, z, u = 1) => { const g = new THREE.BoxGeometry(w, h, d); const uv = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position; for (let i = 0; i < uv.count; i++) { const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)); uv.setXY(i, (nx > .5 ? p.getZ(i) : p.getX(i)) * u, (ny > .5 ? p.getZ(i) : p.getY(i)) * u); } g.translate(x, y, z); return g; };
  for (const [s, u, don] of EVLER) {
    const x = yolX(s) + u, z = -s; let y = 1e9; for (const a of [-3, 3]) for (const b of [-3, 3]) y = Math.min(y, yukseklik(x + a, z + b));
    const M = new THREE.Matrix4().makeRotationY(don + (u > 0 ? -1.57 : 1.57)).setPosition(x, y, z), E = (t, g) => { g.applyMatrix4(M); G[t].push(g); };
    const ust = Math.max(yukseklik(x, z) - y, 0) + 1.1;
    E('tas', kutu(6.2, ust + .8, 5.2, 0, ust / 2 - .4, 0, .45));
    E('tahta', kutu(6.5, 2.7, 5.5, 0, ust + 1.35, 0, .5)); E('koyu', kutu(6.8, .16, 5.8, 0, ust, 0, .5));
    for (const a of [-3.2, 3.2]) for (const b of [-2.7, 2.7]) E('koyu', kutu(.2, 2.7, .2, a, ust + 1.35, b));
    E('koyu', kutu(6.6, .12, 1.3, 0, ust, 3.3)); for (let i = -3.2; i <= 3.21; i += .4) E('koyu', kutu(.06, .85, .06, i, ust + .45, 3.9)); E('koyu', kutu(6.6, .09, .12, 0, ust + .9, 3.9)); for (const a of [-3.2, 3.2]) E('koyu', kutu(.13, 2.6, .13, a, ust + 1.3, 3.88));
    for (const a of [-2, 2]) { E('koyu', kutu(1.15, 1.35, .1, a, ust + 1.5, 2.77)); E('cam', kutu(.95, 1.15, .1, a, ust + 1.5, 2.8)); E('koyu', kutu(.06, 1.15, .1, a, ust + 1.5, 2.83)); E('koyu', kutu(.95, .06, .1, a, ust + 1.5, 2.83)); }
    E('koyu', kutu(.95, 2, .1, 0, ust + 1.05, 2.79)); for (const a of [-1, 1]) { E('koyu', kutu(.1, 1.2, 1.1, a * 3.27, ust + 1.5, 0)); E('cam', kutu(.1, 1, .9, a * 3.3, ust + 1.5, 0)); }
    const cy = ust + 2.7; { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-3.25, 0, -2.75, -3.25, 0, 2.75, -3.25, 1.75, 0, 3.25, 0, 2.75, 3.25, 0, -2.75, 3.25, 1.75, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2.7, 0, 1.3, .9, 0, 0, 2.7, 0, 1.3, .9], 2)); g.computeVertexNormals(); g.setIndex([0, 1, 2, 3, 4, 5]); g.translate(0, cy, 0); E('tahta', g); }
    for (const a of [-1, 1]) { const g = kutu(8, .12, 4.5, 0, 0, 0, .5); g.rotateX(a * .565); g.translate(0, cy + .72, a * 1.86); E('cati', g); }
    E('tas', kutu(.7, 1.6, .7, 1.7, cy + 1.7, -.9, .45)); K.baca.push(new THREE.Vector3(1.7, cy + 2.6, -.9).applyMatrix4(M));
  }
  // direkler ve teller
  const tel = [], dir = []; let on = null;
  for (let s = 14; s < YOL + 40; s += 38) { const u = Math.sin(s * .0068 + .9) > 0 ? -5.2 : 5.2, x = yolX(s) + u, z = -s, y = yukseklik(x, z), g = new THREE.CylinderGeometry(.09, .13, 7.6, 8); g.translate(x, y + 3.4, z); dir.push(g); if (dir.length % 6 === 0) { const c = Math.sign(-u); dir.push(kutu(1.1, .07, .07, x + c * .55, y + 5.4, z)); K.lamba.push(new THREE.Vector3(x + c * 1.05, y + 5.25, z)); } const h = kutu(1.5, .1, .1, x, y + 6.7, z); dir.push(h); const e = [[x - .65, y + 6.8, z], [x + .65, y + 6.8, z]]; if (on) e.forEach((b, i) => { const a = on[i]; let p = a; for (let k = 1; k <= 8; k++) { const t = k / 8, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.1 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; tel.push(...p, ...q); p = q; } }); on = e; }
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(tel, 3)); K.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x141414 })));
  // ahşap çitler
  const cit = (a, b, y) => { for (let s = a; s < b; s += 2.2) { const x = yolX(s) + y, z = -s, h = yukseklik(x, z), x2 = yolX(s + 2.2) + y, h2 = yukseklik(x2, z - 2.2); const g = kutu(.12, 1.3, .12, x, h + .5, z); dir.push(g); for (const e of [.45, .85]) { const v = new THREE.Vector3(x2 - x, h2 - h, -2.2), l = v.length(), q = kutu(.05, .12, l, 0, 0, 0); q.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), v.normalize())); q.translate((x + x2) / 2, (h + h2) / 2 + e, z - 1.1); dir.push(q); } } };
  for (const c of Y.cit) cit(...c); cit(YOL - 60, YOL - 14, 5); cit(YOL - 60, YOL - 14, -5);
  // varış kapısı
  { const x = yolX(YOL), z = -YOL, y = yukseklik(x, z); for (const a of [-3.7, 3.7]) { const g = kutu(.24, 4.6, .24, x + a, y + 2.1, z); dir.push(g); } dir.push(kutu(8, .2, .26, x, y + 4.3, z)); const c = document.createElement('canvas'); c.width = 1024; c.height = 160; const q = c.getContext('2d'); q.fillStyle = '#5b4028'; q.fillRect(0, 0, 1024, 160); for (let i = 0; i < 400; i++) { q.fillStyle = `rgba(20,10,0,${Math.random() * .15})`; q.fillRect(0, Math.random() * 160, 1024, 2); } q.fillStyle = '#f1e4c3'; q.font = '700 104px "Oleo Script",Georgia,serif'; q.textAlign = 'center'; q.fillText('Yaylaya Hoş Geldiniz', 512, 114); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.BoxGeometry(5.4, .85, .08), new THREE.MeshStandardMaterial({ map: t, roughness: .8 })); o.position.set(x, y + 3.75, z + .1); o.castShadow = true; K.add(o); }
  const M = M0 ??= { tas: new THREE.MeshStandardMaterial({ map: D.kaya, normalMap: D.kayaN, color: 0xa8a69a, roughness: .95 }), tahta: new THREE.MeshStandardMaterial({ map: D.tahta, normalMap: D.tahtaN, color: 0x9b7552, roughness: .85 }), cati: new THREE.MeshStandardMaterial({ map: D.tahta, normalMap: D.tahtaN, color: 0x6d4a3a, roughness: .9 }), koyu: new THREE.MeshStandardMaterial({ color: 0x33231a, roughness: .9 }), cam: new THREE.MeshStandardMaterial({ color: 0x120e08, roughness: .1, emissive: 0xffa040, emissiveIntensity: .55 }) };
  G.direk = dir; M.direk ??= new THREE.MeshStandardMaterial({ map: D.kabuk_oak, color: 0x9a8a76, roughness: .95 });
  if (!M.hazir) { for (const t in M) if (t !== 'cam') karYama(M[t]); Object.defineProperty(M, 'hazir', { value: 1 }); } K.cam = M.cam;
  for (const t in G) { const o = new THREE.Mesh(mergeGeometries(G[t].map(g => { const q = g.index ? g.toNonIndexed() : g; for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); return q; })), M[t]); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; K.add(o); }
  return K;
}
