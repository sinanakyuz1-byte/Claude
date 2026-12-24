import * as THREE from 'three';
import { zaman, GUNES, O } from './efekt.js';
import { yerlestir, PARCA } from './dunya.js';

const G = `vec3(${GUNES.x.toFixed(4)},${GUNES.y.toFixed(4)},${GUNES.z.toFixed(4)})`;
// Yaprak malzemesi: rüzgârda sallanır, arkadan güneş alınca parlar
export function yaprakMat(map, o = {}) {
  const { kar = 'smoothstep(.30,.72,vNy*.42+vTon*.12+diffuseColor.g*1.5)*.92', yakinSil = 0, ruzgar = .05, gecir = .55, renk = 0xffffff, ton = .25, at = .4, dip = 0, normalYukari = 0 } = o;
  const m = new THREE.MeshLambertMaterial({ map, color: renk, alphaTest: at, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uT = zaman; s.uniforms.uKar = O.kar;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;attribute float aTon;varying float vTon;varying float vDip;varying float vNy;')
      .replace('#include <beginnormal_vertex>', normalYukari ? 'vec3 objectNormal=normalize(vec3(normal.x*.3,1.,normal.z*.3));' : '#include <beginnormal_vertex>')
      .replace('#include <begin_vertex>', `vec3 transformed=position;vTon=aTon;vNy=normal.y;vDip=${dip ? `clamp(position.y*${dip.toFixed(3)},0.,1.)` : '1.'};
      {vec3 ip=vec3(instanceMatrix[3]);float f=uT*1.7+ip.x*.35+ip.z*.31;float k=${ruzgar.toFixed(3)}*position.y;transformed.x+=k*(sin(f)+.45*sin(f*2.7+position.z*2.));transformed.z+=k*.7*cos(f*.8+position.x*1.5);}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTon;varying float vDip;varying float vNy;uniform float uKar;float gKb;')
      .replace('#include <alphatest_fragment>', `${yakinSil ? 'float yk=length(vViewPosition);if(yk<6.5&&fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))>smoothstep(2.2,6.5,yk))discard;' : ''}
diffuseColor.a*=1.+.6*max(0.,length(fwidth(vMapUv))*512.*.12);\n#include <alphatest_fragment>\ndiffuseColor.rgb*=mix(vec3(1.-${ton.toFixed(2)},1.-${(ton * .55).toFixed(2)},1.-${(ton * .9).toFixed(2)}),vec3(1.+${(ton * .6).toFixed(2)},1.+${(ton * .25).toFixed(2)},.9),vTon);
gKb=uKar*${kar};diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.92),gKb);`)
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      {vec3 gv=normalize((viewMatrix*vec4(${G},0.)).xyz);float a=pow(max(dot(-normalize(vViewPosition),gv),0.),2.);
       float golge=1.;
       #if defined(USE_SHADOWMAP)&&NUM_DIR_LIGHT_SHADOWS>0
       golge=receiveShadow?getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]):1.;
       #endif
       reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.18,.5)*(1.-gKb*.8)*(${gecir.toFixed(2)}*(.35+a*1.6))*mix(.12,1.,golge)*directionalLights[0].color*.42;
       float ao=mix(.42,1.,vDip);reflectedLight.indirectDiffuse*=ao;reflectedLight.directDiffuse*=mix(.55,1.,vDip);}`);
  };
  return m;
}

function egreltiDoku() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = 'rgba(70,105,28,0)'; x.fillRect(0, 0, 256, 512);
  const yap = (bx, by, a, l, w, t) => { x.save(); x.translate(bx, by); x.rotate(a); const g = x.createLinearGradient(0, 0, l, 0); g.addColorStop(0, `rgb(${50 * t | 0},${84 * t | 0},${20 * t | 0})`); g.addColorStop(1, `rgb(${104 * t | 0},${140 * t | 0},${40 * t | 0})`); x.fillStyle = g; const n = Math.max(5, l / 6 | 0); x.beginPath(); x.moveTo(0, 0); for (let i = 1; i <= n; i++) { const k = i / n, h = w * Math.sin(Math.PI * (.2 + k * .8)) ** .7; x.lineTo(l * (k - .5 / n), -h); x.lineTo(l * k, -h * .4); } for (let i = n; i >= 1; i--) { const k = i / n, h = w * Math.sin(Math.PI * (.2 + k * .8)) ** .7; x.lineTo(l * (k - .5 / n), h); x.lineTo(l * (k - 1 / n), h * .4); } x.closePath(); x.fill(); x.restore(); };
  for (let i = 0; i < 34; i++) { const k = i / 34, y = 500 - k * 490, l = 122 * Math.sin(Math.PI * Math.min(1, .16 + k * .84)) ** .75 + 4, t = .8 + Math.random() * .35; yap(128, y, -.38 - k * .4, l, 9 * (1 - k * .55), t); yap(128, y, Math.PI + .38 + k * .4, l, 9 * (1 - k * .55), t); }
  x.strokeStyle = '#6d7a2c'; x.lineWidth = 4; x.beginPath(); x.moveTo(128, 512); x.lineTo(128, 10); x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function egreltiGeo() {
  const P = [], N = [], U = [], I = []; const K = 9, S = 5;
  for (let f = 0; f < K; f++) {
    const a = f / K * 6.283 + Math.sin(f * 7) * .25, l = .85 + .3 * Math.abs(Math.sin(f * 3.1)), yk = .75 + .3 * Math.sin(f * 5), ca = Math.cos(a), sa = Math.sin(a), b = P.length / 3;
    for (let i = 0; i <= S; i++) { const t = i / S, r = l * (t * 1.05), y = yk * (Math.sin(t * 2.25) * .78) , w = .23; for (const e of [-1, 0, 1]) { P.push(ca * r - sa * w * e, y - Math.abs(e) * .05, sa * r + ca * w * e); N.push(ca * .3, .9, sa * .3); U.push(.5 + e * .5, t); } }
    for (let i = 0; i < S; i++) for (const e of [0, 1]) { const q = b + i * 3 + e; I.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function komarDoku(img) {   // mor ormangülü (komar): hazır yaprak dokusunun üstüne çiçek
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 512, 512);
  let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const [cx, cy, r] of [[130, 90, 62], [250, 60, 70], [360, 130, 60], [170, 210, 58], [310, 250, 66], [210, 340, 48]]) for (let i = 0; i < 34; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * r, px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * .8, b = .75 + R() * .5; for (let p = 0; p < 5; p++) { x.fillStyle = `rgb(${150 * b | 0},${70 * b | 0},${168 * b | 0})`; x.beginPath(); x.ellipse(px + Math.cos(p * 1.257) * 6, py + Math.sin(p * 1.257) * 6, 7, 4.5, p * 1.257, 0, 6.3); x.fill(); } x.fillStyle = '#e8c9e8'; x.beginPath(); x.arc(px, py, 2, 0, 6.3); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; return t;
}

const geoHazir = (g, max) => { const q = g.clone(); q.setAttribute('aTon', new THREE.InstancedBufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage)); return q; };

export class Bitkiler {
  constructor(sahne, doga, D, r, LOD = 62) {
    this.sahne = sahne; this.parca = new Map(); this.kume = []; this.oran = 1; const g = {}; doga.traverse(o => { if (o.isMesh) g[o.name] = o.geometry; });
    let cg = g.cimen; const cm = D.cimen;
    const ekle = (tur, geo, mat, max, yakin, uzak, golge, al = true) => { const q = geoHazir(geo, max), m = new THREE.InstancedMesh(q, mat, max); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = golge; m.receiveShadow = al; m.count = 0; sahne.add(m); this.kume.push({ tur, m, yakin, uzak, max, ton: q.attributes.aTon }); };
    cg = cg.clone().scale(1.55, 1, 1.55); ekle('cim', cg, yaprakMat(cm, { kar: '.8*smoothstep(.25,.85,vDip+vTon*.2)', ruzgar: .09, gecir: .4, renk: 0xb4cb86, ton: .24, at: .3, dip: .75, normalYukari: 1 }), 14000, 0, 62, false);
    ekle('egrelti', egreltiGeo(), yaprakMat(egreltiDoku(), { kar: '.75*smoothstep(.2,.9,vDip)', ruzgar: .07, gecir: .8, ton: .3, at: .4, dip: 1.6 }), 700, 0, 85, true);
    const cm1 = yaprakMat(D.ash, { yakinSil: 1, ruzgar: .03, gecir: .6, renk: 0xb9c48a, ton: .3, dip: 1.1 }), km = yaprakMat(komarDoku(D.ash.image), { yakinSil: 1, ruzgar: .03, gecir: .6, ton: .25, dip: 1.1 });
    ekle('cali', g.cali_leaf, cm1, 160, 0, 95, true); ekle('komar', g.cali_leaf, km, 120, 0, 95, true);
    const kaya = new THREE.MeshStandardMaterial({ map: D.kaya, normalMap: D.kayaN, roughness: .92, color: 0xb4b5a4 }); D.kaya.repeat.set(2, 2);
    kaya.onBeforeCompile = s => { s.uniforms.uKar = O.kar; s.uniforms.uIslak = O.islak; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vYk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYk=normalize(mat3(instanceMatrix)*normal).y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vYk;uniform float uKar,uIslak;float gK;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat ys=smoothstep(.35,.85,vYk+(diffuseColor.g-.3)*.9);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.135,.03)*(.6+diffuseColor.g*2.),ys*.85*(1.-uIslak*.0));diffuseColor.rgb*=1.-.45*uIslak;gK=uKar*smoothstep(.30,.62,vYk+(diffuseColor.g-.25)*.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.83,.91),gK);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,uIslak*.75);'); };
    for (const i of [1, 2, 3]) ekle('kaya' + i, g['kaya' + i], kaya, 150, 0, 130, true);
    const agac = { ladin1: ['pine', 'pine', 0x93a677, .75], ladin2: ['pine', 'pine', 0x849a72, .75], kayin: ['ash', 'oak', 0xb4bd74, .6], kayin2: ['oak', 'oak', 0xa3ac6c, .6] };
    for (const t in agac) {
      const [y, k, renk, gz] = agac[t], ym = yaprakMat(D[y], { yakinSil: 1, ruzgar: .006, gecir: .5, renk, ton: .28, dip: .16 }), km = new THREE.MeshLambertMaterial({ map: D['kabuk_' + k], color: 0xa59c88 });
      const n = ekle, imp = this.imposter(r, g[t + '_leaf'], g[t + '_bark'], D[y], D['kabuk_' + k], renk);
      ekle(t, g[t + '_leaf'], ym, 110, 0, LOD, true); ekle(t, g[t + '_bark'], km, 110, 0, LOD, true);
      ekle(t, imp.geo, imp.mat, 900, LOD, 330, false, false);
    }
  }
  // Uzak ağaçlar: modelin fotoğrafı çekilip düz yüzeye basılır
  imposter(r, yg, kg, ym, km, renk) {
    yg.computeBoundingBox(); kg.computeBoundingBox(); const b = yg.boundingBox.clone().union(kg.boundingBox), w = Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), h = b.max.y; const rt = new THREE.WebGLRenderTarget(256, 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }); rt.texture.colorSpace = THREE.NoColorSpace; rt.texture.anisotropy = 4;
    const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-w, w, h, 0, .1, 100); c.position.set(0, 0, 40);
    const m = (t, k, ek) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: t }, k: { value: new THREE.Color(k) }, h: { value: h } }, vertexShader: 'varying vec2 u;varying vec3 n,p;void main(){u=uv;n=normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;varying vec3 n,p;uniform sampler2D t;uniform vec3 k;uniform float h;void main(){vec4 c=texture2D(t,u);${ek}float i=clamp(length(p.xz)/(h*.2),0.,1.);float g=(.35+.65*i)*(.55+.5*clamp(n.y,0.,1.));gl_FragColor=vec4(sqrt(c.rgb*k*g),1.);}` });
    s.add(new THREE.Mesh(yg, m(ym, renk, 'if(c.a<.4)discard;')), new THREE.Mesh(kg, m(km, 0x8f8672, '')));
    const e = r.getRenderTarget(), ek = r.getClearColor(new THREE.Color()), ea = r.getClearAlpha(); r.setClearColor(0x4a5530, 0); r.setRenderTarget(rt); r.clear(); r.render(s, c); r.setRenderTarget(e); r.setClearColor(ek, ea);
    const geo = new THREE.PlaneGeometry(2 * w, h); geo.translate(0, h / 2, 0);
    const mat = new THREE.MeshBasicMaterial({ map: rt.texture, alphaTest: .35 });
    mat.onBeforeCompile = q => {
      q.uniforms.uKar = O.kar; q.uniforms.uUzak = O.uzak;
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTon;varying float vTon;varying float vX;')
        .replace('#include <project_vertex>', `vTon=aTon;vX=uv.x*2.-1.;vec3 ip=vec3(instanceMatrix[3]);float ol=length(vec3(instanceMatrix[1]));vec2 yy=normalize(cameraPosition.xz-ip.xz);vec3 wp=ip+vec3(yy.y,0.,-yy.x)*position.x*ol*(aTon>.5?1.:-1.)+vec3(0.,position.y*ol,0.);vec4 mvPosition=viewMatrix*vec4(wp,1.);gl_Position=projectionMatrix*mvPosition;`);
      q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTon;varying float vX;uniform float uKar,uUzak;').replace('#include <map_fragment>', `vec4 dk=texture2D(map,vMapUv);diffuseColor=vec4(dk.rgb*dk.rgb*mix(vec3(.75,.85,.78),vec3(1.2,1.12,.85),vTon)*1.55,dk.a*1.15);float kb=uKar*smoothstep(.24,.50,dk.g+vTon*.05);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.44,.50)*(.35+dk.g*1.5),kb)*uUzak;`);
    };
    return { geo, mat };
  }
  yukle(k) { if (!this.parca.has(k)) { const v = yerlestir(k); v.k = k; this.parca.set(k, v); } return this.parca.get(k); }
  sil(k) { this.parca.delete(k); }
  // Kameraya göre örnekleri yeniden doldur
  doldur(cx, cz, fx, fz) {
    const m = this.tmp ??= new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    for (const K of this.kume) {
      let n = 0; const kr = O.kar.value, ek = K.tur === 'cim' ? this.oran * (kr ? .42 : 1) : K.tur === 'egrelti' && kr ? .4 : 1, uz = K.uzak * (K.tur === 'cim' ? .55 + .45 * this.oran : 1), u2 = uz * uz, y2 = K.yakin * K.yakin, A = K.m.instanceMatrix.array, T = K.ton.array;
      for (const [k, v] of this.parca) {
        const dz = Math.max(0, Math.abs(-(k + .5) * PARCA - cz) - PARCA / 2); if (dz > uz) continue; const L = v.L[K.tur];
        for (let i = 0; i < L.length && n < K.max; i += 6) {
          const dx = L[i] - cx, dy = L[i + 2] - cz, d2 = dx * dx + dy * dy; if (d2 > u2 || d2 < y2) continue; const on = dx * fx + dy * fz; if (on < (d2 > 256 ? Math.sqrt(d2) * .5 : -14)) continue;
          if (ek < 1 && (i / 6 % 10) / 10 >= ek) continue;
          let o = L[i + 4]; if (K.tur === 'cim') { const f = d2 / u2; if (f > .5) o *= 1 - (f - .5) * 1.7; }
          const a = L[i + 3], ca = Math.cos(a) * o, sa = Math.sin(a) * o, j = n * 16;
          A[j] = ca; A[j + 1] = 0; A[j + 2] = -sa; A[j + 3] = 0; A[j + 4] = 0; A[j + 5] = o; A[j + 6] = 0; A[j + 7] = 0; A[j + 8] = sa; A[j + 9] = 0; A[j + 10] = ca; A[j + 11] = 0; A[j + 12] = L[i]; A[j + 13] = L[i + 1]; A[j + 14] = L[i + 2]; A[j + 15] = 1; T[n++] = L[i + 5];
        }
      }
      K.m.count = n; K.m.visible = n > 0; K.m.instanceMatrix.needsUpdate = true; K.ton.needsUpdate = true;
    }
  }
}
