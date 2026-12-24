import * as THREE from 'three';
import { mergeVertices, mergeGeometries } from '../lib/utils/BufferGeometryUtils.js';
import { yukseklik, normal, zemin, kis } from './dunya.js';

// Yerel eksenler: -z ön, +x sağ, y=0 yer seviyesi. Teker merkezleri:
const TX = .74, TZ = 1.28, TR = .35;
const maske = m => { const o = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { o?.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a=0.;'); }; return m; };
const std = (color, roughness = .5, metalness = 0, ek = {}) => maske(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...ek }));

function govdeGeo() {
  let g = new THREE.BoxGeometry(1, 1, 1, 26, 22, 48); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5);
  const p = g.attributes.position, H = [.86, .81, 2.12], r = .27, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i) * 2 * H[0], p.getY(i) * 2 * H[1], p.getZ(i) * 2 * H[2]);
    q.set(kis(v.x, -H[0] + r, H[0] - r), kis(v.y, -H[1] + r, H[1] - r), kis(v.z, -H[2] + r, H[2] - r));
    v.sub(q); if (v.lengthSq() > 1e-9) v.normalize().multiplyScalar(r); v.add(q);
    let y = v.y + 1.15;                                   // .34 – 1.96
    const ust = kis((y - 1.12) / .84);                    // bel çizgisinin üstü
    v.x *= 1 - ust * ust * .1 - kis((.62 - y) / .3) * .05;
    if (v.z < 0) v.z += ust * .34 * kis(-v.z / 1.4) * kis(-v.z / 1.4);  // yatık ön cam
    else v.z -= ust * .1 * kis(v.z / 1.6);
    v.z *= 1 + .02 * Math.sin(kis((y - .34) / 1.2) * 3.14);
    if (y > 1.6) y += .05 * (1 - (v.x / .8) ** 2);
    p.setXYZ(i, v.x, y, v.z);
  }
  g.computeVertexNormals(); return g;
}

// Boya, camlar, kapı çizgileri ve çamur tek bir gölgelendiricide çizilir
function govdeMat(u) {
  const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .34, metalness: 0, clearcoat: .7, clearcoatRoughness: .16 });
  m.onBeforeCompile = s => {
    s.uniforms.uCamur = u.camur;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;varying vec3 vLn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;vLn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vL;varying vec3 vLn;uniform float uCamur;float gCam,gKrom,gCmr;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
      float fb(vec2 p){return n2(p)*.5+n2(p*2.1)*.27+n2(p*4.3)*.15+n2(p*9.)*.08;}
      float kt(vec2 p,vec2 a,vec2 b,float r){vec2 c=(a+b)*.5,h=(b-a)*.5-r,q=abs(p-c)-h;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}`)
      .replace('#include <color_fragment>', `
      vec3 L=vL;float ax=abs(L.x);
      // teker boşlukları
      vec2 t1=vec2(L.z+${TZ.toFixed(2)},L.y-.4),t2=vec2(L.z-${TZ.toFixed(2)},L.y-.4);float tk=min(length(t1),length(t2));
      if(ax>.5&&tk<.45)discard;
      vec3 kirmizi=vec3(.40,.022,.016),krem=vec3(.80,.74,.60);
      float yan=step(.55,abs(vLn.x)),on=step(vLn.z,-.5)*(1.-yan),ark=step(.5,vLn.z)*(1.-yan);
      float bel=1.12-on*.13*smoothstep(.75,.0,ax)*0.;
      float fw=fwidth(L.y)+.002;
      vec3 c=mix(kirmizi,krem,smoothstep(bel-fw,bel+fw,L.y));
      float solma=fb(L.zy*3.+L.x);c*=.86+.26*solma;
      gKrom=1.-smoothstep(.013,.013+fw,abs(L.y-bel));
      // camlar
      float w=9.;
      if(yan>.5){w=min(kt(L.zy,vec2(-1.52,1.23),vec2(-.86,1.72),.09),min(kt(L.zy,vec2(-.76,1.23),vec2(.02,1.72),.09),min(kt(L.zy,vec2(.12,1.23),vec2(.90,1.72),.09),kt(L.zy,vec2(1.0,1.23),vec2(1.72,1.72),.09))));}
      if(on>.5)w=kt(vec2(ax,L.y),vec2(.025,1.2),vec2(.70,1.76),.08);
      if(ark>.5)w=kt(vec2(ax,L.y),vec2(.05,1.24),vec2(.56,1.68),.07);
      float e=fwidth(w)+.0015;gCam=1.-smoothstep(-e,e,w);
      float lastik=(1.-smoothstep(.022-e,.022+e,w))*(1.-gCam);
      float krmC=(1.-smoothstep(.034-e,.034+e,w))*(1.-smoothstep(.022+e,.022-e,w));
      gKrom=max(gKrom,krmC*.9);
      // kapı derzleri
      float dz=9.;
      if(yan>.5){dz=min(abs(kt(L.zy,vec2(-1.60,.48),vec2(-.80,1.80),.1)),abs(kt(L.zy,vec2(-.70,.46),vec2(.96,1.80),.06)));dz=min(dz,abs(L.y-.62)+step(tk,.47)*9.);}
      if(ark>.5)dz=min(abs(L.x),abs(kt(L.xy,vec2(-.68,.56),vec2(.68,1.78),.08)));
      float derz=1.-smoothstep(.004,.004+fwidth(dz)+.004,dz);
      c*=1.-.75*derz*(1.-gCam);
      // ön panjur
      if(on>.5){float pj=kt(L.xy,vec2(-.40,.68),vec2(.40,.98),.05);float ic=1.-smoothstep(0.,.01,pj);float cz=smoothstep(.35,.65,abs(fract(L.y*22.)-.5)*2.);c=mix(c,vec3(.015),ic*(1.-cz));gKrom=max(gKrom,ic*cz*.8);gKrom=max(gKrom,1.-smoothstep(.008,.014,abs(pj)));}
      // teker ağzı dudağı
      gKrom=max(gKrom,step(.5,ax)*(1.-smoothstep(.012,.02,abs(tk-.465)))*.35);
      c=mix(c,vec3(.012),lastik);
      vec3 ic=vec3(.012,.016,.016)+vec3(.05,.045,.035)*smoothstep(1.7,1.2,L.y)*fb(L.zy*4.+L.x*3.);
      c=mix(c,ic,gCam);
      c=mix(c,vec3(.62,.61,.58),gKrom);
      // çamur ve toz
      float cz=fb(L.zy*vec2(5.,7.)+L.x*4.),cd=n2(L.zy*vec2(26.,30.)+L.x*20.);
      float sc=smoothstep(.62,.3,tk)*.55*step(.4,ax);
      gCmr=smoothstep(.60,.73,(cz*.75+cd*.25)+uCamur*(.50*smoothstep(1.0,.35,L.y)+sc+ark*.20*smoothstep(1.3,.5,L.y)));
      float toz=uCamur*.34*smoothstep(1.9,.4,L.y)*(.5+cz)*(1.-gCam*.55);
      c=mix(c,vec3(.24,.16,.095),toz);c=mix(c,vec3(.105,.062,.036)*(.7+cd*.7),gCmr*.93);
      diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.36,.06,gCam);roughnessFactor=mix(roughnessFactor,.22,gKrom);roughnessFactor=mix(roughnessFactor+toz*.5,.85,gCmr);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=gKrom*(1.-gCmr);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat*=(1.-gCmr)*(1.-toz);');
  };
  return maske(m);
}

function tekerlek() {
  const g = new THREE.Group(), lastik = std(0x17120e, .92);
  lastik.onBeforeCompile = (f => (s, r) => {
    f(s, r);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;').replace('#include <color_fragment>', `
      float an=atan(vL.y,vL.z)*9.55,rr=length(vL.yz);float dis=smoothstep(.31,.335,rr);
      float dilim=smoothstep(.3,.5,abs(fract(an+sign(vL.x)*vL.x*7.)-.5)*2.)*dis;
      vec3 cm=vec3(.10,.06,.035);diffuseColor.rgb=mix(diffuseColor.rgb,cm,.55+.35*sin(vL.y*31.)*sin(vL.z*27.)*.5);diffuseColor.rgb*=.45+.55*dilim+.35*(1.-dis);`);
  })(lastik.onBeforeCompile);
  const pr = [[.19, -.09], [.27, -.105], [.32, -.1], [TR - .008, -.075], [TR, -.03], [TR, .03], [TR - .008, .075], [.32, .1], [.27, .105], [.19, .09]].map(p => new THREE.Vector2(p[0], p[1]));
  const l = new THREE.Mesh(new THREE.LatheGeometry(pr, 40), lastik); l.geometry.rotateZ(Math.PI / 2); g.add(l);
  const jant = new THREE.Mesh(new THREE.LatheGeometry([[0, .03], [.09, .035], [.12, .02], [.17, .03], [.2, .08]].map(p => new THREE.Vector2(...p)), 32), std(0xb9ab8c, .55, .1, { side: THREE.DoubleSide })); jant.geometry.rotateZ(-Math.PI / 2); g.add(jant);
  const gobek = new THREE.Mesh(new THREE.SphereGeometry(.085, 20, 10, 0, 6.3, 0, 1.4), std(0xcfccc4, .25, 1)); gobek.geometry.scale(1, .6, 1).rotateZ(-Math.PI / 2).translate(.03, 0, 0); g.add(gobek);
  g.traverse(o => o.castShadow = o.isMesh); return g;
}

function yazi(w, h, ciz) { const c = document.createElement('canvas'); c.width = w; c.height = h; ciz(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// ---- Tavandaki yükler
function yukler(tahta) {
  const cuval = std(0x9c8258, .95), kapak = std(0x6d5536, .95);
  cuval.map = yazi(128, 128, (c, w, h) => { c.fillStyle = '#d8c49c'; c.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 3) for (let j = 0; j < h; j += 3) { c.fillStyle = `rgba(60,40,15,${Math.random() * .4})`; c.fillRect(i, j, (i + j) % 2 ? 2 : 1, 2); } }); cuval.map.wrapS = cuval.map.wrapT = 1000; cuval.map.repeat.set(3, 2);
  const kilim = std(0xffffff, .95); kilim.map = yazi(128, 128, (c, w, h) => { const r = ['#7d1712', '#d9c79a', '#16302f', '#b5651d', '#7d1712', '#2b1a12']; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (Math.abs((x % 32) - 16) + Math.abs((y % 42) - 21)) >> 2; c.fillStyle = r[v % 6]; c.fillRect(x, y, 1, 1); } });
  const sepet = std(0xffffff, .9, 0, { side: 2 }); sepet.map = yazi(128, 64, (c, w, h) => { for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 8) { const a = ((x / 8 + y / 4) % 2); c.fillStyle = a ? '#a87c43' : '#6a4720'; c.fillRect(x, y, 8, 4); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(x, y + 3, 8, 1); } }); sepet.map.wrapS = 1000; sepet.map.repeat.set(3, 1);
  const cay = std(0x2f5a1c, .8), teneke = std(0xb7bcbd, .35, .9), ahsap = std(0xc9a981, .8); ahsap.map = tahta;
  const M = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const sis = (rx, ry, rz) => { const g = new THREE.SphereGeometry(1, 22, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const f = v => Math.sign(v) * Math.pow(Math.abs(v), .62), b = 1 + .05 * Math.sin(x * 9 + z * 7) * Math.cos(y * 6); p.setXYZ(i, f(x) * rx * b, f(y) * ry * b, f(z) * rz * b); } g.computeVertexNormals(); return g; };
  const L = [];
  const ekle = (ad, o, x, z, h, r, surt) => L.push({ ad, o, ev: [x, z], h, r, surt });
  ekle('Un çuvalı', M(sis(.27, .15, .4), cuval), -.33, -.72, .15, .3, .62);
  ekle('Fındık çuvalı', M(sis(.26, .16, .38), cuval), .32, -.68, .16, .3, .62);
  { const k = new THREE.Group(); k.add(M(new THREE.BoxGeometry(.56, .34, .5), ahsap)); for (const x of [-.27, .27]) for (const z of [-.24, .24]) { const d = M(new THREE.BoxGeometry(.05, .37, .05), kapak); d.position.set(x, 0, z); k.add(d); } ekle('Sandık', k, -.32, .08, .18, .32, .5); }
  { const k = new THREE.Group(); k.add(M(new THREE.CylinderGeometry(.28, .19, .36, 24, 1, true), sepet)); const y = M(sis(.25, .12, .25), cay); y.position.y = .16; k.add(y); ekle('Çay sepeti', k, .34, .1, .18, .28, .5); }
  { const k = M(new THREE.CylinderGeometry(.13, .13, 1.15, 20), kilim); k.geometry.rotateZ(Math.PI / 2); ekle('Kilim', k, 0, .56, .13, .5, .58); }
  { const k = new THREE.Group(); k.add(M(new THREE.LatheGeometry([[0, -.24], [.16, -.24], [.17, .06], [.1, .15], [.1, .21], [.13, .23], [.12, .26], [0, .27]].map(p => new THREE.Vector2(...p)), 24), teneke)); ekle('Süt güğümü', k, .3, .96, .24, .2, .45); }
  return L;
}

export function minibusYap(tahta) {
  const kok = new THREE.Group(), ic = new THREE.Group(), u = { camur: { value: .55 } };
  kok.add(ic); ic.position.y = -.8;                       // ağırlık merkezi yerden .8 m
  const E = (g, m, x = 0, y = 0, z = 0, r) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (r) o.rotation.set(...r); o.castShadow = true; ic.add(o); return o; };
  const krom = std(0xd6d2c8, .22, 1), kara = std(0x0b0a09, .85), gri = std(0x4a4742, .5, .7);
  const govde = E(govdeGeo(), govdeMat(u)); govde.receiveShadow = true;
  E(new THREE.BoxGeometry(1.3, .4, 3.9), kara, 0, .62, 0);
  for (const z of [-TZ, TZ]) E(new THREE.BoxGeometry(1.62, .5, .96), kara, 0, .62, z);
  const cub = (r, l, s = 10) => new THREE.CylinderGeometry(r, r, l, s);
  // tamponlar
  for (const [z, y] of [[-2.2, .5], [2.2, .5]]) { const g = new THREE.CapsuleGeometry(.07, 1.5, 6, 14); g.rotateZ(Math.PI / 2); E(g, krom, 0, y, z); for (const x of [-.45, .45]) E(new THREE.BoxGeometry(.05, .2, .06), krom, x, y + .04, z + Math.sign(z) * .05); }
  // farlar
  const farM = std(0xfff4d8, .15, 0, { emissive: 0xffd9a0, emissiveIntensity: 1.2 }), stop = std(0x5a0805, .25, 0, { emissive: 0xff1a08, emissiveIntensity: .5 }), sinyal = std(0xc05a08, .25, 0, { emissive: 0xff7a10, emissiveIntensity: .15 });
  for (const x of [-.6, .6]) {
    E(new THREE.TorusGeometry(.125, .02, 8, 28), krom, x, .84, -2.115); const f = new THREE.SphereGeometry(.12, 20, 10); f.scale(1, 1, .4); E(f, farM, x, .84, -2.1);
    E(new THREE.BoxGeometry(.11, .06, .04), sinyal, x, .66, -2.13);
    E(new THREE.BoxGeometry(.12, .24, .05), krom, x * 1.12, .86, 2.105); E(new THREE.BoxGeometry(.09, .12, .07), stop, x * 1.12, .9, 2.105); E(new THREE.BoxGeometry(.09, .06, .07), sinyal, x * 1.12, .79, 2.105);
  }
  const plaka = std(0xffffff, .5); plaka.map = yazi(256, 64, (c, w, h) => { c.fillStyle = '#f3f1ea'; c.fillRect(0, 0, w, h); c.fillStyle = '#143a8c'; c.fillRect(0, 0, 28, h); c.fillStyle = '#141414'; c.font = 'bold 50px Arial'; c.textAlign = 'center'; c.fillText('53 YYL 08', 144, 51, 216); });
  E(new THREE.PlaneGeometry(.5, .125), plaka, 0, .7, 2.165); E(new THREE.PlaneGeometry(.5, .125), plaka, 0, .53, -2.285, [0, Math.PI, 0]);
  const arka = std(0xffffff, .5, 0, { transparent: true }); arka.map = yazi(512, 96, (c, w) => { c.fillStyle = '#f2e6c4'; c.font = '700 70px "Oleo Script",Georgia,serif'; c.textAlign = 'center'; c.fillText('Yayla Yolcusu', w / 2, 68); }); E(new THREE.PlaneGeometry(1.05, .2), arka, 0, .98, 2.168).castShadow = false;
  // kapı kolları, aynalar, silecekler, egzoz, paçalıklar
  for (const x of [-1, 1]) {
    for (const z of [-.95, -.55]) E(new THREE.BoxGeometry(.03, .03, .14), krom, x * .875, 1.03, z);
    E(cub(.012, .26), krom, x * .9, 1.36, -1.6, [0, 0, x * -.9]); const a = E(new THREE.BoxGeometry(.13, .19, .045), kara, x * 1.03, 1.47, -1.62); a.geometry = a.geometry.clone();
    E(new THREE.PlaneGeometry(.11, .16), krom, x * 1.03, 1.47, -1.595);
    E(cub(.008, .42), kara, x * .32, 1.3, -1.97, [-.35, 0, 1.15]);
    for (const z of [-TZ, TZ]) E(new THREE.BoxGeometry(.24, .26, .015), kara, x * .73, .4, z + .5);
  }
  E(cub(.03, .4), gri, -.45, .3, 2.08, [Math.PI / 2, 0, 0]);
  // stepne arkada değil, tavan bagajı
  const B = 2.12, boru = []; const bor = (l, x, y, z, eks) => { const g = cub(.014, l, 8); if (eks === 'x') g.rotateZ(Math.PI / 2); if (eks === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); boru.push(g); };
  for (const x of [-.68, .68]) { bor(2.7, x, B, .15, 'z'); bor(2.7, x, B + .2, .15, 'z'); for (let z = -1.2; z <= 1.51; z += .45) { bor(.24, x, B + .09, z); bor(.12, x * .98, B - .07, z); } }
  for (const z of [-1.2, 1.5]) { bor(1.36, 0, B, z, 'x'); bor(1.36, 0, B + .2, z, 'x'); }
  const lata = std(0x6b5338, .85); for (let z = -1.05; z < 1.4; z += .19) { const g = new THREE.BoxGeometry(1.34, .018, .09).toNonIndexed(); g.translate(0, B, z); const o = new THREE.Mesh(g, lata); o.castShadow = o.receiveShadow = true; ic.add(o); }
  E(mergeGeometries(boru), std(0x8f8b82, .4, .8));
  // merdiven
  const mer = []; for (const x of [.3, .62]) { const g = cub(.012, 1.1, 8); g.translate(x, 1.55, 2.2); mer.push(g); } for (let y = 1.1; y < 2.1; y += .22) { const g = cub(.01, .32, 8); g.rotateZ(Math.PI / 2); g.translate(.46, y, 2.2); mer.push(g); } E(mergeGeometries(mer), krom);

  // Aynı malzemeli parçaları birleştir (daha az çizim çağrısı)
  { const T = new Map(); for (const o of [...ic.children]) if (o.isMesh && o !== govde) { if (!T.has(o.material)) T.set(o.material, []); T.get(o.material).push(o); }
    for (const [m, L] of T) { if (L.length < 2) continue; const g = mergeGeometries(L.map(o => { o.updateMatrix(); const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix); for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); return q; })); ic.remove(...L); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; ic.add(o); } }

  const teker = []; for (const [x, z] of [[-TX, -TZ], [TX, -TZ], [-TX, TZ], [TX, TZ]]) { const d = new THREE.Group(), t = tekerlek(); if (x < 0) t.rotation.y = Math.PI; const don = new THREE.Group(); don.add(t); d.add(don); d.position.set(x, TR, z); ic.add(d); teker.push({ d, don }); }
  const Y = yukler(tahta); for (const y of Y) { y.o.position.set(y.ev[0], B + .012 + y.h, y.ev[1]); ic.add(y.o); }
  const farlar = new THREE.SpotLight(0xffe0ad, 0, 45, .5, .7, 1.4); farlar.position.set(0, .85, -2.1); farlar.target.position.set(0, .1, -14); ic.add(farlar, farlar.target);
  return { kok, ic, teker, yuk: Y, RAF: B + .012, u, stop, farlar };
}

// ================= Fizik =================
const V = () => new THREE.Vector3(), t1 = V(), t2 = V(), t3 = V(), n = V(), f = V(), l = V(), yk = V(), on = V(), sag = V(), kuv = V(), tork = V(), qi = new THREE.Quaternion(), dq = new THREE.Quaternion();
const KUTLE = 1450, ATALET = [2700, 2900, 1050], G = 9.81, YAY = 27000, SON = 2500, BOY = .47;
const KOSE = []; for (const x of [-.8, .8]) for (const [y, z] of [[-.36, -2.1], [-.36, 2.1], [-.4, 0], [1.1, -1.5], [1.1, 1.9], [.2, -2.15], [.2, 2.15]]) KOSE.push(new THREE.Vector3(x, y, z));

export class Arac {
  constructor(m) { this.m = m; this.p = V(); this.q = new THREE.Quaternion(); this.v = V(); this.w = V(); this.dir = 0; this.gaz = 0; this.fren = 0; this.ivme = V(); this.t = [0, 1, 2, 3].map(() => ({ s: .15, a: 0, w: 0, yer: 0, kay: 0, su: 0 })); this.darbe = 0; this.dusen = []; this.yer = 0; }
  koy(x, z, yon) { const y = yukseklik(x, z); this.p.set(x, y + .84, z); this.q.setFromAxisAngle(t1.set(0, 1, 0), yon); this.v.set(0, 0, 0); this.w.set(0, 0, 0); this.ivme.set(0, 0, 0); this.dir = 0; }
  yukSifirla() { for (const y of this.m.yuk) { if (y.o.parent !== this.m.ic) this.m.ic.add(y.o); y.o.visible = true; y.d = false; y.x = y.ev[0]; y.z = y.ev[1]; y.y = 0; y.vx = y.vy = y.vz = 0; y.o.rotation.set(0, 0, 0); } this.dusen.length = 0; }
  get hiz() { return this.v.length(); }
  adim(dt, g, engel) {   // g: {dir:-1..1, gaz:0..1, fren:0..1}
    const hz = this.v.dot(on.set(0, 0, -1).applyQuaternion(this.q));
    const mx = .56 / (1 + Math.abs(hz) * .055); this.dir += kis(g.dir * mx - this.dir, -dt * 1.7, dt * 1.7);
    this.gaz += (g.gaz - this.gaz) * Math.min(1, dt * 6); this.fren += (g.fren - this.fren) * Math.min(1, dt * 12);
    let motor = 0, fren = 0;
    if (hz > -1 && this.gaz > .02) motor = this.gaz * Math.min(7600, 62000 / Math.max(2, Math.abs(hz)));
    if (this.fren > .02) { if (hz > .7) fren = this.fren * 9500; else motor -= this.fren * Math.min(5200, 16000 / Math.max(1.5, -hz)); }
    if (hz < -.7 && this.gaz > .02) { fren = this.gaz * 9000; motor = 0; }
    if (hz > 17) motor *= kis(1 - (hz - 17) / 3);
    kuv.set(0, -G * KUTLE, 0); tork.set(0, 0, 0);
    yk.set(0, 1, 0).applyQuaternion(this.q); sag.set(1, 0, 0).applyQuaternion(this.q);
    const c4 = []; this.yer = 0;
    for (let i = 0; i < 4; i++) {
      const T = this.t[i], sol = i % 2 ? 1 : -1, one = i < 2;
      t1.set(sol * TX, -.12, one ? -TZ : TZ).applyQuaternion(this.q); t2.copy(t1).add(this.p);  // askı noktası
      const h = yukseklik(t2.x - yk.x * .7, t2.z - yk.z * .7), su = zemin.su, yol = zemin.yol;
      const uz = (t2.y - h) / Math.max(.35, yk.y); let c = BOY + TR - uz; c4[i] = c; T.su = Math.max(0, su); T.yol = yol;
      T.s = kis(BOY - Math.max(0, c), .02, BOY); T.yer = c > 0 ? 1 : 0;
      if (c <= 0) { T.kay = 0; T.w *= .995; T.a += T.w * dt; continue; }
      this.yer++;
      normal(t2.x, t2.z, n);
      t1.addScaledVector(yk, -(uz - .02)); t3.crossVectors(this.w, t1).add(this.v);              // temas hızı
      const vy = t3.dot(yk); let N = YAY * c - SON * vy; if (c > .27) N += (c - .27) * 150000; N = kis(N, 0, 26000);
      f.copy(on); if (one) f.applyAxisAngle(yk, -this.dir); f.addScaledVector(n, -f.dot(n)).normalize(); l.crossVectors(f, n);
      const vf = t3.dot(f), vl = t3.dot(l), mu = (yol > .5 ? .92 : .78) * (su > 0 ? .72 : 1);
      let Fl = -vl * KUTLE * .25 * 15, Ff = motor * .25 * (one ? .7 : 1.3) - vf * (22 + (1 - yol) * 60 + T.su * 900) - Math.sign(vf) * Math.min(Math.abs(vf) * 300, 34);
      if (fren) Ff -= kis(vf * KUTLE * 6, -fren * .25, fren * .25); else if (Math.abs(motor) < 50 && Math.abs(vf) < 1.2) Ff -= vf * KUTLE * 3;
      const k = Math.hypot(Fl, Ff), mk = mu * N; T.kay = kis((k - mk) / 3000); if (k > mk) { Fl *= mk / k; Ff *= mk / k; }
      T.w = vf / TR + (T.kay > .1 && motor > 0 ? 6 * T.kay : 0); if (fren > 6000 && T.kay > .3) T.w *= .4; T.a += T.w * dt;
      t2.copy(n).multiplyScalar(N * .75).addScaledVector(yk, N * .25).addScaledVector(l, Fl).addScaledVector(f, Ff); kuv.add(t2);
      t1.addScaledVector(yk, .34); tork.add(t3.crossVectors(t1, t2));                             // devrilmeyi zorlaştır
    }
    for (const a of [0, 2]) { const d = kis(Math.max(0, c4[a]) - Math.max(0, c4[a + 1]), -.2, .2) * 9500; tork.addScaledVector(on, d * TX * 1.4); }
    // Gövde zemine değerse
    this.darbe *= Math.exp(-dt * 5);
    for (const K of KOSE) {
      t1.copy(K).applyQuaternion(this.q); t2.copy(t1).add(this.p); const h = yukseklik(t2.x, t2.z) - t2.y; if (h <= 0) continue;
      t3.crossVectors(this.w, t1).add(this.v); const F = kis(h * 90000 - t3.y * 3500, 0, 42000); if (t3.y < -1.5) this.darbe = Math.max(this.darbe, -t3.y / 6);
      const yh = Math.hypot(t3.x, t3.z) || 1, s = Math.min(F * .45, yh * 1500); t2.set(-t3.x / yh * s, F, -t3.z / yh * s); kuv.add(t2); tork.add(t3.crossVectors(t1, t2));
    }
    // Ağaç, kaya, ev
    for (let i = 0; i < engel.length; i += 3) {
      const ex = engel[i], ez = engel[i + 1], er = engel[i + 2]; if (Math.abs(ex - this.p.x) > 8 || Math.abs(ez - this.p.z) > 8) continue;
      for (const o of [-1.35, 0, 1.35]) {
        t1.copy(on).multiplyScalar(o); const dx = this.p.x + t1.x - ex, dz = this.p.z + t1.z - ez, d = Math.hypot(dx, dz) || .01, g2 = er + .84 - d; if (g2 <= 0) continue;
        t3.crossVectors(this.w, t1).add(this.v); const vn = (t3.x * dx + t3.z * dz) / d; if (vn < -1) this.darbe = Math.max(this.darbe, -vn / 7);
        const F = kis(g2 * 110000 - vn * 9000, 0, 90000); t2.set(dx / d * F, 0, dz / d * F); kuv.add(t2); tork.add(t3.crossVectors(t1, t2));
      }
    }
    kuv.addScaledVector(this.v, -.9 * this.v.length());
    // Tümleştirme
    t1.copy(kuv).multiplyScalar(1 / KUTLE); this.ivme.lerp(t1, .25); this.v.addScaledVector(t1, dt); this.p.addScaledVector(this.v, dt);
    qi.copy(this.q).invert(); tork.applyQuaternion(qi); tork.x /= ATALET[0]; tork.y /= ATALET[1]; tork.z /= ATALET[2]; tork.applyQuaternion(this.q); this.w.addScaledVector(tork, dt).multiplyScalar(1 - dt * .55);
    const a = this.w.length(); if (a > 1e-5) { dq.setFromAxisAngle(t1.copy(this.w).multiplyScalar(1 / a), a * dt); this.q.premultiply(dq).normalize(); }
    this.yukAdim(dt);
  }
  // Yükler minibüsün kendi ekseninde kayar; korkuluğu aşan düşer
  yukAdim(dt) {
    qi.copy(this.q).invert(); t1.copy(this.ivme); t1.y += G; t1.multiplyScalar(-1).applyQuaternion(qi); const gx = t1.x, gy = Math.min(3, t1.y), gz = t1.z;
    for (const y of this.m.yuk) {
      if (y.d) continue;
      y.vy += gy * dt * (y.y > 0 ? 1 : 0); if (y.y <= 0) { y.y = 0; y.vy = gy > 0 ? gy * dt * 6 : Math.max(0, y.vy); }
      const N = y.y > .01 ? 0 : Math.max(0, -gy), yat = Math.hypot(gx, gz), v = Math.hypot(y.vx, y.vz);
      if (N > 0 && v < .06 && yat < y.surt * N) { y.vx = y.vz = 0; }
      else { y.vx += gx * dt; y.vz += gz * dt; const s = Math.min(v, y.surt * .62 * N * dt); if (v > 1e-4) { y.vx -= y.vx / v * s; y.vz -= y.vz / v * s; } }
      if (N > 0) { y.vx += (y.ev[0] - y.x) * dt * 1.1; y.vz += (y.ev[1] - y.z) * dt * 1.1; }      // gevşek ip
      y.x += y.vx * dt; y.z += y.vz * dt; y.y += y.vy * dt;
      const sx = .66 - y.r * .8, on_ = -1.2 + y.r * .8, ar = 1.5 - y.r * .8;
      if (y.y < .2) { if (Math.abs(y.x) > sx) { if (Math.abs(y.vx) > 1.5) y.y = .22; else { y.x = Math.sign(y.x) * sx; y.vx *= -.25; } } if (y.z < on_) { y.z = on_; y.vz *= -.25; } if (y.z > ar) { y.z = ar; y.vz *= -.25; } }
      y.o.position.set(y.x, this.m.RAF + y.h + y.y, y.z); y.o.rotation.z = kis(-gx * .02, -.16, .16); y.o.rotation.x = kis(gz * .015, -.12, .12);
      if (Math.abs(y.x) > .82 || y.z < -1.55 || y.z > 1.85 || yk.y < .25) this.dusur(y);
    }
  }
  dusur(y) {
    y.d = true; const o = y.o, s = this.sahne; this.m.kok.position.copy(this.p); this.m.kok.quaternion.copy(this.q); this.m.kok.updateMatrixWorld(true); s.attach(o);
    this.dusen.push({ o, v: t1.set(y.vx, y.vy + 1, y.vz).applyQuaternion(this.q).add(this.v).clone(), w: new THREE.Vector3(Math.random() * 6 - 3, 1, Math.random() * 6 - 3), h: y.h }); this.dusunce?.(y);
  }
  dusenAdim(dt) {
    for (const d of this.dusen) {
      if (d.dur) continue; d.v.y -= G * dt; d.o.position.addScaledVector(d.v, dt); const h = yukseklik(d.o.position.x, d.o.position.z) + d.h * .9;
      const a = d.w.length(); if (a > .01) { dq.setFromAxisAngle(t1.copy(d.w).multiplyScalar(1 / a), a * dt); d.o.quaternion.premultiply(dq); }
      if (d.o.position.y < h) { d.o.position.y = h; if (d.v.y < 0) d.v.y *= -.3; const s = Math.exp(-dt * 5); d.v.x *= s; d.v.z *= s; d.w.multiplyScalar(s); if (d.v.length() < .25) d.dur = true; }
    }
  }
  yansit() {
    const m = this.m; m.kok.position.copy(this.p); m.kok.quaternion.copy(this.q);
    this.t.forEach((T, i) => { const w = m.teker[i]; w.y = (w.y ?? .2) + (.68 - T.s - (w.y ?? .2)) * .45; w.d.position.y = w.y; w.d.rotation.y = i < 2 ? -this.dir : 0; w.don.rotation.x = -T.a; });
    m.stop.emissiveIntensity = this.fren > .1 ? 5 : .6;
  }
}
