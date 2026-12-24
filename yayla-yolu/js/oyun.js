import * as THREE from 'three';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
import { YOLLAR, HAVA, Y, YOL, PARCA, yolSec, yolX, yolEgim, yukseklik, zemin, araziVeri, araziIndeks, kis } from './dunya.js';
import { GUNES, O, zaman, gokyuzu, havaKur, Parcacik, Yagis, Izler, SonIslem } from './efekt.js';
import { Bitkiler } from './bitki.js';
import { minibusYap, Arac } from './minibus.js';
import { koyKur } from './koy.js';
import { Ses } from './ses.js';

const $ = i => document.getElementById(i), html = document.documentElement;
const dokunmatik = matchMedia('(pointer:coarse)').matches; html.classList.toggle('dok', dokunmatik);
const azHareket = matchMedia('(prefers-reduced-motion:reduce)').matches;
const oku = (k, v) => { try { return localStorage.getItem('yayla.' + k) ?? v; } catch { return v; } }, yaz = (k, v) => { try { localStorage.setItem('yayla.' + k, v); } catch {} };

// ---------- Yükleme
const DOSYA = { doga: 'doga.json', cimen: 'cimen.webp', camur: 'camur_c.webp', camurN: 'camur_n.webp', orman: 'orman_c.webp', cim: 'cim_c.webp', kaya: 'kaya_c.webp', kayaN: 'kaya_n.webp', tahta: 'tahta_c.webp', tahtaN: 'tahta_n.webp', kabuk_oak: 'kabuk_oak.webp', kabuk_pine: 'kabuk_pine.webp', ash: 'yaprak_ash.webp', oak: 'yaprak_oak.webp', pine: 'yaprak_pine.webp' };
const BOYUT = 4.7e6; let inen = 0;
async function indir(ad) {
  const r = await fetch('assets/' + ad); if (!r.ok) throw Error(ad + ' ' + r.status); const o = r.body.getReader(), P = [];
  for (;;) { const { done, value } = await o.read(); if (done) break; P.push(value); inen += value.length; $('dolu').style.width = Math.min(96, inen / BOYUT * 100) + '%'; }
  return new Blob(P);
}
async function yukle() {
  const D = {}, gl = new GLTFLoader(), RENK = /N$/;
  await Promise.all(Object.entries(DOSYA).map(async ([k, ad]) => {
    const b = await indir(ad); if (ad.endsWith('.json')) { const v = atob(JSON.parse(await b.text()).glb), q = new Uint8Array(v.length); for (let i = 0; i < v.length; i++) q[i] = v.charCodeAt(i); D[k] = (await gl.parseAsync(q.buffer, '')).scene; return; }
    const t = new THREE.Texture(await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.flipY = false; if (!RENK.test(k)) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 6; t.needsUpdate = true; D[k] = t;
  })); return D;
}

// ---------- Arazi malzemesi: çamur, orman tabanı, çim ve kaya karışımı, su birikintileri
function araziMat(D) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tC: { value: D.camur }, tCn: { value: D.camurN }, tO: { value: D.orman }, tG: { value: D.cim }, tK: { value: D.kaya }, tKn: { value: D.kayaN }, uT: zaman, uKar: O.kar, uIslak: O.islak });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 kar;varying vec4 vK;varying vec3 vW,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kar;vW=position;vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vK;varying vec3 vW,vNw;uniform sampler2D tC,tCn,tO,tG,tK,tKn;uniform float uT,uKar,uIslak;float gR;vec3 gN;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`)
      .replace('#include <color_fragment>', `
      vec2 p=vW.xz;float b=n2(p*.16)*.6+n2(p*.55)*.3+n2(p*2.1)*.1,k2=n2(p*.9+20.);
      vec3 cm=texture2D(tC,p*.42).rgb*.62+texture2D(tC,p*.131+.3).rgb*.5;
      vec3 or=texture2D(tO,p*.36).rgb*.7+texture2D(tO,p*.09+.4).rgb*.3;
      vec3 ot=texture2D(tG,p*.27).rgb*.7+texture2D(tG,p*.061+.2).rgb*.4;
      vec3 ky=texture2D(tK,vec2(p.x+p.y,vW.y)*.21).rgb;
      float ld=dot(or,vec3(.4));
      vec3 c=mix(or*vec3(.30,.32,.20),ot*vec3(.50,.68,.34),smoothstep(.30,.52,b+ld*.25));
      c=mix(c,ky*vec3(.62,.64,.56),smoothstep(.27,.40,vK.z+(k2-.5)*.10));
      float yl=smoothstep(.22,.62,vK.x+(b-.5)*.55+(ld-.2)*.35);
      // yol: açık kuru toprak ile koyu ıslak çamur
      float isl=smoothstep(.35-uIslak*.32,.62-uIslak*.22,n2(p*.31+9.)*.55+n2(p*1.6)*.25+.22*smoothstep(-.05,.02,vK.y));
      vec3 yc=mix(cm*vec3(1.75,1.72,1.50)+or*vec3(.13,.13,.12),cm*vec3(.86,.80,.68),isl);
      float tas=smoothstep(.80,.88,n2(p*7.))*(1.-isl*.6);yc=mix(yc,ky*.95,tas*.55);
      c=mix(c,yc,yl);
      float su=smoothstep(-.012,.012,vK.y+uIslak*(vK.w*.030-.004)*smoothstep(.35,.6,n2(p*.5+3.))+(texture2D(tC,p*.6).r-.12)*.05);
      float nem=smoothstep(-.09,.0,vK.y);c*=1.-.42*nem*(1.-su);c*=1.-uIslak*(.20+.16*yl)*(1.-su);
      // kar örtüsü: tekerlek izlerinde ezilir, altından çamur çıkar
      float kr=uKar*smoothstep(.30,.52,vNw.y-.28+(k2-.5)*.25+(b-.5)*.2)*(1.-nem*.8*yl);kr*=1.-yl*smoothstep(.25,.75,vK.w*.95+(k2-.5)*.5)*.82;kr*=1.-yl*smoothstep(.62,.75,n2(p*2.3))*.45;c=mix(c,vec3(.74,.795,.875)*(.9+.14*k2),kr);
      c=mix(c,mix(vec3(.050,.037,.024),vec3(.030,.040,.036),smoothstep(.12,.25,vK.y)),su);
      gR=mix(.96,mix(.86,.42,isl),yl);gR=mix(gR,.34,nem*.8*yl);gR=mix(gR,.30,uIslak*.8*(yl*.75+.25));gR=mix(gR,.72,kr);gR=mix(gR,.035,su);
      vec3 a1=texture2D(tCn,p*.42).xyz*2.-1.,a2=texture2D(tCn,p*.131+.3).xyz*2.-1.,a3=texture2D(tKn,p*.21).xyz*2.-1.;
      vec2 nx=mix(a3.xy*.7,(a1.xy*1.25+a2.xy*.9)*1.35,max(yl,.35));
      nx*=1.-kr*.72;nx+=kr*vec2(n2(p*1.7)-.5,n2(p*1.7+9.)-.5)*.35;
      float ak=smoothstep(.10,.26,vK.y);vec2 dl=vec2(n2(p*3.+uT*.7)-.5,n2(p*3.+40.-uT*.6)-.5)*.035+ak*vec2(n2(p*vec2(2.2,6.)+vec2(uT*2.6,uT*.4))-.5,n2(p*vec2(3.,7.)+vec2(uT*3.1,9.))-.5)*.34;
      if(uIslak>.5&&su>.01){for(int i=0;i<2;i++){vec2 q=p*(2.6+float(i)*1.1)+float(i)*5.3,ci=floor(q),cf=fract(q)-.5;float r=h2(ci),z=fract(uT*(1.1+r)+r*7.);vec2 e=cf-(vec2(r,h2(ci+4.))-.5)*.4;float l=length(e);dl+=e/max(l,.01)*sin((l-z*.45)*46.)*smoothstep(.07,.0,abs(l-z*.45))*(1.-z)*.22;}}
      c+=su*ak*vec3(.35,.38,.36)*smoothstep(.60,.80,n2(p*vec2(1.6,5.)+vec2(uT*2.4,0.))+n2(p*9.+vec2(uT*3.,0.))*.18-.05)*.5;nx=mix(nx,dl,su);
      vec3 nb=mix(normalize(vNw),vec3(0.,1.,0.),su*(1.-ak*.6));gN=normalize(nb+vec3(nx.x,0.,nx.y));
      c*=mix(.62+.38*smoothstep(8.,2.5,abs(vK.x<.01?9.:0.)),1.,yl*.5+.5);
      diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_begin>', 'vec3 normal=normalize((viewMatrix*vec4(gN,0.)).xyz);vec3 nonPerturbedNormal=normal;');
  };
  return m;
}

async function basla() {
  const r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false });
  r.info.autoReset = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace;
  try { await Promise.race([document.fonts.load('700 40px "Oleo Script"', 'Yayla ğş'), new Promise(o => setTimeout(o, 2500))]); } catch {}
  const D = await yukle(); $('durum').textContent = 'Orman büyütülüyor';
  await new Promise(o => setTimeout(o, 30));
  const sahne = new THREE.Scene(); const sis = sahne.fog = new THREE.Fog(0, 1, 1); const gok = gokyuzu();
  // Ortam ışığı gökyüzünden çıkarılır, hava değişince yenilenir
  const pm = new THREE.PMREMGenerator(r), es = new THREE.Scene(), eyer = new THREE.Mesh(new THREE.CircleGeometry(50, 32), new THREE.MeshBasicMaterial()); eyer.rotation.x = -Math.PI / 2; eyer.position.y = -1; es.add(gokyuzu(true), eyer); let ert = null;
  const ortamYenile = h => { eyer.material.color.setRGB(h.tz[0] * .055 + O.kar.value * h.tz[0] * .7, h.tz[1] * .065 + O.kar.value * h.tz[1] * .7, h.tz[2] * .03 + O.kar.value * h.tz[2] * .7); ert?.dispose(); ert = pm.fromScene(es, .02); sahne.environment = ert.texture; sahne.environmentIntensity = .85; };
  sahne.add(gok);
  const kamera = new THREE.PerspectiveCamera(58, 1, .1, 600);
  const gun = new THREE.DirectionalLight(0xffdca6, 4.3); gun.castShadow = true; const sc = gun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 170; gun.shadow.bias = -.0006; gun.shadow.normalBias = .05; gun.shadow.radius = 2.2; gun.shadow.intensity = .94; sahne.add(gun, gun.target);
  const yari = new THREE.HemisphereLight(0xbfd2d8, 0x4a4a26, .95); sahne.add(yari);
  const lambaI = dokunmatik ? null : new THREE.PointLight(0xffb060, 0, 17, 1.3); if (lambaI) sahne.add(lambaI);

  // Arazi parçaları
  const am = araziMat(D), ai = new THREE.BufferAttribute(araziIndeks(), 1), parcalar = new Map(); let engel = [];
  const bitki = new Bitkiler(sahne, D.doga, D, r, dokunmatik ? 44 : 60);
  const parcaYap = k => { const v = araziVeri(k), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(v.N, 3)); g.setAttribute('kar', new THREE.BufferAttribute(v.M, 4)); g.setIndex(ai); g.computeBoundingSphere(); const m = new THREE.Mesh(g, am); m.receiveShadow = true; sahne.add(m); parcalar.set(k, m); bitki.yukle(k); };
  const ILERI = 9, GERI = 2; let merkez = null;
  const parcaGuncel = (z, hepsi) => {
    const k0 = Math.floor(-z / PARCA); let yap = 0; for (let k = k0 - GERI; k <= k0 + ILERI; k++) if (!parcalar.has(k)) { parcaYap(k); yap++; if (!hepsi) break; }
    if (k0 !== merkez || yap) { merkez = k0; for (const [k, m] of parcalar) if (k < k0 - GERI - 1 || k > k0 + ILERI + 1) { sahne.remove(m); m.geometry.setIndex(null); m.geometry.dispose(); parcalar.delete(k); bitki.sil(k); } engel = []; for (let k = k0 - 1; k <= k0 + 1; k++) if (bitki.parca.has(k)) engel.push(...bitki.parca.get(k).engel); }
    return yap;
  };
  const bus = minibusYap(D.tahta), arac = new Arac(bus); arac.sahne = sahne; sahne.add(bus.kok);
  const par = new Parcacik(dokunmatik ? 420 : 760), yagis = new Yagis(dokunmatik ? 1500 : 3200), izler = new Izler(yukseklik); sahne.add(par.o, yagis.o, izler.o); const son = new SonIslem(r), ses = new Ses();

  // ---------- Yol, hava ve vakit seçimi
  const sec = { yol: +oku('yol', 0) % 3 || 0, hava: ['acik', 'yagmur', 'kar'].includes(oku('hava')) ? oku('hava') : 'acik', vakit: oku('vakit') === 'gece' ? 'gece' : 'gunduz' };
  let koy = null, isik = null, H = null, parla = [];
  const parlaT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,220,160,1)'); g.addColorStop(.15, 'rgba(255,190,110,.55)'); g.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const isikGrup = new THREE.Group(); sahne.add(isikGrup); const parlaM = new THREE.SpriteMaterial({ map: parlaT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
  const yolKur = () => {
    yolSec(sec.yol); for (const [k, m] of parcalar) { sahne.remove(m); m.geometry.setIndex(null); m.geometry.dispose(); bitki.sil(k); } parcalar.clear(); bitki.parca.clear(); merkez = null;
    if (koy) { sahne.remove(koy); koy.traverse(o => o.geometry?.dispose()); } sahne.add(koy = koyKur(D)); isikGrup.clear(); for (const l of koy.lamba) { const s = new THREE.Sprite(parlaM); s.position.copy(l); s.scale.setScalar(2.6); isikGrup.add(s); } izler.sil();
  };
  const havaUygula = () => {
    O.kar.value = HAVA.kar = sec.hava === 'kar' ? 1 : 0; O.islak.value = HAVA.islak = sec.hava === 'yagmur' ? 1 : 0; H = havaKur(sec.vakit + '-' + sec.hava, Y.sis); const g = !!H.gece;
    sis.color.setRGB(...H.sis.slice(0, 3)); sis.near = O.sisY.value; sis.far = O.sisG.value; gun.color.setRGB(...H.gun.slice(0, 3)); gun.intensity = H.gun[3]; yari.intensity = H.yer; ortamYenile(H);
    const S = son.son.uniforms; S.poz.value = H.poz; S.isn.value = H.isin; S.par.value = H.par; S.ton.value.setRGB(...H.ton);
    yagis.o.visible = sec.hava !== 'acik'; const far = g ? 1 : sec.hava === 'acik' ? 0 : .35; bus.farlar.intensity = g ? 430 : far * 30; bus.farlar.castShadow = g && !dokunmatik; bus.farM.emissiveIntensity = g ? 26 : far ? 9 : 1.2; bus.huzme.visible = g || far > 0; bus.hzm.uniforms.g.value = (g ? .30 : .16) * (sec.hava === 'acik' ? .75 : 1.25); O.far.value = g ? 1 : 0; bus.gece = g; isikGrup.visible = g; koy.cam.emissiveIntensity = g ? 3.2 : .55; bus.u.camur.value = sec.hava === 'kar' ? .3 : .55;
  };
  const secYaz = () => { for (const k of ['yol', 'hava', 'vakit']) $('s_' + k).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === String(sec[k]))); $('yolAd').textContent = Y.ad; };
  const secim = (k, v) => { if (String(sec[k]) === v) return; sec[k] = k === 'yol' ? +v : v; yaz(k, v); if (k !== 'vakit') yolKur(); havaUygula(); secYaz(); yeni(); for (let i = 0; i < 70; i++) arac.adim(DT, G, engel); par.d.forEach(p => p.o = 0); };
  for (const k of ['yol', 'hava', 'vakit']) $('s_' + k).onclick = e => { const v = e.target.closest('button')?.dataset.v; if (v) secim(k, v); };

  // ---------- Kalite: kare süresine göre çözünürlük ayarı
  let kalite = oku('kalite', 'oto'), olcek = dokunmatik ? .8 : 1; const px = () => Math.min(devicePixelRatio || 1, dokunmatik ? 2 : 1.5);
  const golgeBoy = n => { if (gun.shadow.mapSize.x !== n) { gun.shadow.mapSize.set(n, n); gun.shadow.map?.dispose(); gun.shadow.map = null; } };
  const boyutla = () => { const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), o = px() * olcek; r.setPixelRatio(1); const W = Math.round(w * o / 2) * 2, H = Math.round(h * o / 2) * 2; if (r.domElement.width !== W || r.domElement.height !== H) r.setSize(W, H, false); son.boyut(W, H); kamera.aspect = w / h; };
  const kaliteUygula = () => { olcek = { oto: dokunmatik ? .72 : 1, yuksek: dokunmatik ? .95 : 1.15, dusuk: .5 }[kalite]; bitki.oran = { oto: dokunmatik ? .62 : 1, yuksek: 1, dusuk: .35 }[kalite]; golgeBoy(kalite === 'dusuk' || (dokunmatik && kalite === 'oto') ? 1024 : 2048); $('kalite').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === kalite)); boyutla(); };
  $('kalite').onclick = e => { const k = e.target.dataset?.k; if (k) { kalite = k; yaz('kalite', k); kaliteUygula(); } };
  addEventListener('resize', boyutla); kaliteUygula();
  let ort = 16, bekle = 0; const olc = ms => { if (ms > 250) return; ort += (ms - ort) * .05; if (kalite !== 'oto' || (bekle += ms) < 1600) return; bekle = 0; if (ort > 24 && olcek > .42) olcek = Math.max(.42, olcek * .87); else if (ort > 24 && bitki.oran > .35) bitki.oran -= .15; else if (ort < 17.4 && olcek < (dokunmatik ? .85 : 1.1)) olcek *= 1.05; else return; boyutla(); };

  // ---------- Girdi
  const tus = {}, dok = { dir: 0, gaz: 0, fren: 0 }, G = { dir: 0, gaz: 0, fren: 0 }; let durum = 'giris', kam = 0, sure = 0, enUzak = 0, tersSure = 0, sonYer = 3;
  addEventListener('keydown', e => { if (e.repeat) return; tus[e.code] = 1; if (/Arrow|Space/.test(e.code) && durum === 'oyun') e.preventDefault(); if (e.code === 'KeyC') kamDeg(); if (e.code === 'KeyR') kurtar(); if (e.code === 'KeyH' && durum === 'oyun') ses.korna(); if (e.code === 'Escape' || e.code === 'KeyP') duraklat(); });
  addEventListener('keyup', e => tus[e.code] = 0); addEventListener('blur', () => { for (const k in tus) tus[k] = 0; dok.gaz = dok.fren = dok.dir = 0; });
  const pedal = (id, k) => { const b = $(id), ac = e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); dok[k] = 1; b.classList.add('bas'); }, kap = () => { dok[k] = 0; b.classList.remove('bas'); }; b.onpointerdown = ac; b.onpointerup = b.onpointercancel = b.onlostpointercapture = kap; b.oncontextmenu = e => e.preventDefault(); }; pedal('gaz', 'gaz'); pedal('fren', 'fren');
  { const d = $('direksiyon'), t = $('topuz'); let id = null, x0 = 0; const yer = v => { dok.dir = v; t.style.transform = `translateX(${v * 52}px)`; };
    d.onpointerdown = e => { e.preventDefault(); id = e.pointerId; d.setPointerCapture?.(id); const q = d.getBoundingClientRect(); x0 = q.left + q.width / 2; yer(kis((e.clientX - x0) / 62, -1, 1)); }; d.onpointermove = e => { if (e.pointerId === id) yer(kis((e.clientX - x0) / 62, -1, 1)); }; d.onpointerup = d.onpointercancel = () => { id = null; yer(0); }; d.oncontextmenu = e => e.preventDefault(); }
  const girdi = () => {
    let x = (tus.ArrowRight || tus.KeyD ? 1 : 0) - (tus.ArrowLeft || tus.KeyA ? 1 : 0), g = tus.ArrowUp || tus.KeyW ? 1 : 0, f = tus.ArrowDown || tus.KeyS || tus.Space ? 1 : 0;
    for (const p of navigator.getGamepads?.() ?? []) if (p?.connected) { if (Math.abs(p.axes[0]) > .12) x += p.axes[0]; g = Math.max(g, p.buttons[7]?.value ?? 0); f = Math.max(f, p.buttons[6]?.value ?? 0); break; }
    G.dir = kis(x + Math.sign(dok.dir) * Math.abs(dok.dir) ** 1.35, -1, 1); G.gaz = Math.max(g, dok.gaz); G.fren = Math.max(f, dok.fren);
  };

  // ---------- Oyun akışı
  let mesajT; const mesaj = (t, ms = 2600) => { const m = $('mesaj'); m.textContent = t; m.classList.add('ac'); clearTimeout(mesajT); mesajT = setTimeout(() => m.classList.remove('ac'), ms); };
  const ekran = d => { durum = d; html.dataset.durum = d; };
  const yukHud = () => { $('yukler').innerHTML = bus.yuk.map(y => `<i class="${y.d ? 'yok' : ''}"></i>`).join(''); $('yukSay').textContent = bus.yuk.filter(y => !y.d).length + '/' + bus.yuk.length; };
  arac.dusunce = y => { if (durum !== 'oyun') return; mesaj(y.ad + ' düştü!'); ses.vur(.5, 200); navigator.vibrate?.(60); yukHud(); };
  const dizil = s => { const x = yolX(s); arac.koy(x, -s, -Math.atan(yolEgim(s))); son.ilk = true; kamHiz.set(0, 0, 0); };
  const kamHiz = new THREE.Vector3(), kp = new THREE.Vector3(), kb = new THREE.Vector3();
  const yeni = () => { arac.yukSifirla(); izler.sil(); dizil(3); sure = 0; enUzak = 0; sonYer = 3; parcaGuncel(arac.p.z, true); ort2(); yukHud(); };
  const kurtar = () => { if (durum !== 'oyun') return; dizil(Math.max(3, Math.min(YOL - 5, sonYer - 3))); for (const y of bus.yuk) if (!y.d) { y.x = y.ev[0]; y.z = y.ev[1]; y.vx = y.vy = y.vz = y.y = 0; } sure += 5; ort2(); mesaj('Yola geri döndün, süreye 5 saniye eklendi'); };
  const kamDeg = () => { kam = (kam + 1) % 3; son.ilk = true; ort2(); };
  const duraklat = () => { if (durum === 'oyun') { ekran('dur'); ses.c?.suspend(); } else if (durum === 'dur') { ekran('oyun'); ses.c?.resume(); } };
  const basTus = () => { ses.baslat(); yeni(); ekran('oyun'); mesaj(dokunmatik ? 'Solda direksiyon, sağda gaz ve fren' : sec.hava === 'kar' ? 'Yol kaygan, gazı yavaş ver' : 'Ok tuşlarıyla sür. C kamera, R yola dön.', 4200); if (dokunmatik) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); };
  const zamanYaz = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const bitir = () => { const n = bus.yuk.filter(y => !y.d).length, yil = n === 6 ? (sure < YOL / (sec.hava === 'acik' ? 7.1 : 6.2) ? 3 : 2) : n >= 4 ? 2 : n >= 1 ? 1 : 0, rek = sec.yol || sec.hava !== 'acik' || sec.vakit !== 'gunduz' ? `en.${sec.yol}.${sec.hava}.${sec.vakit}` : 'enIyi', en = +oku(rek, 0); ses.zil(n >= 4 ? [523, 659, 784, 1046] : [392, 440, 523]); $('sonuc').textContent = n === 6 ? 'Yükün tamamı sağ salim yaylada.' : n ? `${bus.yuk.length} yükten ${n} tanesi yaylaya ulaştı.` : 'Yaylaya vardın, ama tavan bomboş.'; $('sSure').textContent = zamanYaz(sure); $('sYuk').textContent = n + '/6'; $('yildiz').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < yil ? 'dolu' : ''}"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.200l1.4-7L2 9.400l7-.8z"/></svg>`).join(''); $('yildiz').setAttribute('aria-label', yil + ' yıldız'); if (n === 6 && (!en || sure < en)) { yaz(rek, sure.toFixed(1)); $('sEn').textContent = zamanYaz(sure); } else $('sEn').textContent = en ? zamanYaz(en) : 'yok'; ekran('son'); };
  $('baslaT').onclick = basTus; $('tekrar').onclick = basTus; $('devam').onclick = duraklat; $('bastan').onclick = () => { ses.c?.resume(); yeni(); ekran('oyun'); }; $('durT').onclick = duraklat; $('kamT').onclick = kamDeg; $('kurT').onclick = kurtar; $('sec').onclick = $('sec2').onclick = () => { ses.c?.resume(); yeni(); ekran('giris'); };
  const sesYaz = () => $('sesT').setAttribute('aria-pressed', ses.acik), sesT = () => { ses.sesAc(!ses.acik); sesYaz(); }; $('sesT').onclick = sesT; sesYaz();
  document.addEventListener('visibilitychange', () => { if (document.hidden && durum === 'oyun') duraklat(); });

  // ---------- Kamera
  const bak = new THREE.Vector3(), hed = new THREE.Vector3(), ile = new THREE.Vector3(), tv = new THREE.Vector3(), tq = new THREE.Quaternion(); let sars = 0, fov = 58, acil = 0;
  const kamera3 = (dt, an) => {
    const dik = kamera.aspect < 1; bus.kok.visible = true;
    if (durum === 'giris') { const t = acil += azHareket ? 0 : dt; const a = .62 + Math.sin(t * .13) * .22; hed.copy(arac.p); kp.set(hed.x + Math.sin(a) * (dik ? 9.6 : 5.9), 0, hed.z + Math.cos(a) * (dik ? 9.6 : 5.9)); kp.y = Math.max(yukseklik(kp.x, kp.z) + .7, hed.y + .15); bak.copy(hed); if (dik) bak.y += 1.1; else { tv.set(-Math.cos(a), 0, Math.sin(a)); bak.addScaledVector(tv, 2.05); bak.y += .38; } kamera.position.copy(kp); kamera.lookAt(bak); fov = dik ? 60 : 50; }
    else {
      ile.set(0, 0, -1).applyQuaternion(arac.q); const hz = arac.hiz; sars = Math.max(sars * Math.exp(-dt * 6), arac.darbe * .5);
      if (kam === 2) { tv.set(0, .62, -1.55).applyQuaternion(arac.q).add(arac.p); kamera.position.copy(tv); bak.copy(tv).addScaledVector(ile, 10); kamera.up.set(0, 1, 0).lerp(tv.set(0, 1, 0).applyQuaternion(arac.q), .6).normalize(); kamera.lookAt(bak); kamera.up.set(0, 1, 0); bus.kok.visible = false; }
      else {
        const uz = (kam ? 9.5 : 6.1) + (dik ? 1.4 : 0) + hz * .07, yk = (kam ? 3.6 : 1.75) + (dik ? .5 : 0); ile.y *= .55; ile.normalize(); hed.copy(arac.p).addScaledVector(ile, -uz); hed.y = arac.p.y + yk - ile.y * uz * .2; const z = yukseklik(hed.x, hed.z) + .75; if (hed.y < z) hed.y = z;
        if (an) kp.copy(hed); else { const k = 1 - Math.exp(-dt * 5.2); kp.x += (hed.x - kp.x) * k; kp.z += (hed.z - kp.z) * k; kp.y += (hed.y - kp.y) * (1 - Math.exp(-dt * 4)); kp.addScaledVector(arac.v, dt * .72); }
        kamera.position.copy(kp); if (!azHareket) { const t = zaman.value, s = sars * .1 + hz * .0011; kamera.position.x += Math.sin(t * 47) * s; kamera.position.y += Math.sin(t * 61) * s; }
        bak.copy(arac.p).addScaledVector(ile, 3.4); bak.y += .75; if (an) kb.copy(bak); else kb.lerp(bak, 1 - Math.exp(-dt * 11)).addScaledVector(arac.v, dt * .8); kamera.lookAt(kb);
      }
      fov += ((dik ? 66 : 56) + hz * .75 - fov) * Math.min(1, dt * 3);
    }
    kamera.fov = fov; kamera.updateProjectionMatrix(); kamera.updateMatrixWorld();
  };
  function ort2() { kamera3(.016, true); }

  // ---------- Parçacık üretimi: her teker, altındaki zemine göre çamur, su, toz ya da kar savurur
  const ruz = new THREE.Vector3(.7, 0, .35), fv = new THREE.Vector3(), sv = new THREE.Vector3(), TOP = [.085, .054, .033], TOP2 = [.135, .092, .060], TOZ = [.50, .40, .29], SU = [.46, .42, .35], SIS_ = [.92, .94, .94], KAR = [.90, .94, 1], is = [.05, .05, .05];
  const R = Math.random, borc = {}; const kac = (ad, hiz, dt) => { const v = (borc[ad] = Math.min(9, (borc[ad] ?? 0) + hiz * dt)) | 0; borc[ad] -= v; return v; }; let ts = 0, tb = 0, simT = 6, damla = 0, sik = dokunmatik ? .6 : 1;
  const sac = dt => {
    const hz = arac.hiz, gv = arac.v, karli = O.kar.value > 0, isl = O.islak.value > 0; fv.set(0, 0, -1).applyQuaternion(arac.q); sv.set(1, 0, 0).applyQuaternion(arac.q);
    arac.t.forEach((T, i) => {
      const yon = i % 2 ? 1 : -1; tv.set(yon * .74, -.12 - T.s - .33, i < 2 ? -1.28 : 1.28).applyQuaternion(arac.q).add(arac.p); const x = tv.x, y = tv.y, z = tv.z;
      izler.ekle(i, x, z, sv.x, sv.z, T.yer && T.su < .05 && T.yol > -1 ? kis(.2 + T.camur * .75 + (karli ? .55 : 0) + T.kay * .08, 0, .95) * (T.yol > .5 || karli ? 1 : .6) : 0);
      if (!T.yer) return; const wr = Math.abs(T.w) * .35, kay = Math.min(12, T.kay), pat = Math.max(0, T.vs), geri = Math.sign(T.w || 1);
      const b = (hiz, yuk, yan) => [gv.x * .35 - fv.x * hiz * geri + sv.x * yan, yuk, gv.z * .35 - fv.z * hiz * geri + sv.z * yan];
      if (T.su > .015 && hz > .8) {                                    // su perdesi
        const g = Math.min(1, T.su * 5 + .25), q = Math.min(1, hz / 11);
        for (let j = kac('su' + i, sik * hz * 6 * g, dt); j--;) { const a = (.9 + R() * 2.6) * q * 1.5; par.at(3, x + yon * .12 * sv.x, y + .1, z + yon * .12 * sv.z, gv.x * (.3 + R() * .3) + sv.x * yon * a, (1 + R() * 3.4) * q * (.7 + g * .6), gv.z * (.3 + R() * .3) + sv.z * yon * a, .55 + R() * .5, .14 + R() * .22 * g, 1.1 + g, .62, 9.2, R() < .7 ? SU : SIS_, .5); }
        for (let j = kac('sb' + i, sik * hz * 1.6 * g, dt); j--;) par.at(0, x, y + .2, z, gv.x * .3 + sv.x * yon * R() * 2, .8 + R(), gv.z * .3 + sv.z * yon * R() * 2, 1 + R() * .8, .25, .9, .22, 0, SIS_);
        if (!karli) for (let j = kac('sc' + i, sik * hz * 3, dt); j--;) { const v = b(wr * .3 * R(), 1 + R() * hz * .28, yon * R() * 2.4); par.at(1, x, y + .1, z, ...v, 1.1, .014 + R() * .03, 0, 1, 9.8, TOP, .15); }
        if (i < 2 && hz > 5) damla = Math.max(damla, T.su * hz * .10);
      } else if (karli && T.camur < .55) {                              // kar tozu
        for (let j = kac('kt' + i, sik * (hz * .9 + kay * 3), dt); j--;) { const v = b(Math.min(9, wr * .25 + pat * .5) * R(), .4 + R() * (.8 + kay * .25), (R() - .5) * 1.5); par.at(0, x, y + .1, z, ...v, .9 + R() * 1.1, .14 + R() * .16, .8 + kay * .05, .24 + kay * .012, .5, KAR); }
        for (let j = kac('kp' + i, sik * (hz * .8 + kay * 9), dt); j--;) { const v = b(Math.min(10, wr * .45 + pat * .5) * (.3 + R() * .7), 1 + R() * (1 + wr * .22), (R() - .5) * 1.8); par.at(R() < .8 ? 1 : 2, x, y + .08, z, ...v, 1, .016 + R() * .035, .0, .95, 9.8, R() < .75 ? KAR : TOP2, .3); }
      } else if (T.camur > .3 || isl) {                                 // çamur: lastiğin arkasından fışkırır
        const c = kis(T.camur * 1.3), g = c * (hz * 1.15 + kay * 11);
        for (let j = kac('ct' + i, sik * g, dt); j--;) { const e = R(), v = b(Math.min(12, wr * .5 + pat * .35) * (.25 + e * .75), .8 + R() * (1.2 + wr * .30 + pat * .16), (R() - .5) * (1.4 + kay * .12)); par.at(1, x - fv.x * .25 * geri, y + .10 + R() * .15, z - fv.z * .25 * geri, ...v, 1.5, .016 + R() * R() * .066, 0, 1, 9.8, R() < .6 ? TOP : TOP2, .12); }
        for (let j = kac('cs' + i, sik * c * (kay * 5 + hz * .45), dt); j--;) { const v = b(Math.min(9, wr * .4 + pat * .3) * (.4 + R() * .5), 1 + R() * (1 + wr * .18), (R() - .5) * 1.6); par.at(2, x, y + .15, z, ...v, .6 + R() * .35, .18 + R() * .30, 1.3, 1, 8.5, R() < .5 ? TOP : TOP2, .6); }
        if (isl) for (let j = kac('cb' + i, sik * hz * .8, dt); j--;) par.at(0, x, y + .15, z, gv.x * .45, .5 + R() * .5, gv.z * .45, .8 + R() * .7, .2, .8, .16, 0, SIS_);
      }
      if (!karli && !isl && T.su < .01) {                               // toz bulutu
        const k = (1 - T.camur * .85) * (T.yol > .4 ? 1 : .35); for (let j = kac('tz' + i, sik * k * (hz * (i > 1 ? 1.3 : .5) + kay * 6), dt); j--;) { const v = b(Math.min(6, wr * .12 + pat * .35) * R(), .3 + R() * (.5 + kay * .1), (R() - .5) * 1.3); par.at(0, x, y + .12, z, ...v, 1.8 + R() * 2.1, .26 + R() * .24, 1.05 + kay * .08, kis(.24 + hz * .014 + kay * .05, 0, .62), -.05, TOZ); }
        for (let j = kac('tas' + i, sik * (kay * 3.5 + hz * .22), dt); j--;) { const v = b(Math.min(10, wr * .4 + pat * .4) * R(), 1 + R() * (1 + wr * .15), (R() - .5) * 2); par.at(1, x, y + .05, z, ...v, 1, .009 + R() * .017, 0, 1, 9.8, TOP2, .1); }
      }
    });
    // Egzoz: gaza basınca kara duman, soğukta beyaz buhar
    const yuk = arac.yuk, soguk = karli || O.gece.value > .5; tv.set(-.45, -.5, 2.3).applyQuaternion(arac.q).add(arac.p);
    for (let j = kac('eg', sik * (9 + yuk * 30 + (arac.deg > 0 ? 25 : 0)), dt); j--;) { const kr = kis(yuk * 1.15 - arac.rpm / 9000 + (arac.deg > 0 ? .4 : 0)), k = .50 - kr * .44; is[0] = is[1] = is[2] = k; const c = soguk && kr < .45 ? [.75, .78, .82] : [k * 1.02, k, k * .97]; par.at(0, tv.x, tv.y, tv.z, gv.x * .75 - fv.x * (1.2 + yuk * 2.2) + (R() - .5) * .3, .15 + R() * .35, gv.z * .75 - fv.z * (1.2 + yuk * 2.2) + (R() - .5) * .3, .9 + R() * 1.1 + yuk * .5, .055 + R() * .03, .55 + yuk * .45, .26 + kr * .5 + (soguk ? .12 : 0), -.35, c, 1.7); }
    // Bacalar
    if ((tb -= dt) < 0) { tb = dokunmatik ? .34 : .2; for (const b of koy.baca) if (Math.hypot(b.x - kamera.position.x, b.z - kamera.position.z) < 75) { const k = .60 + R() * .12; par.at(0, b.x, b.y, b.z, .1, .9 + R() * .3, .1, 5.5 + R() * 2.5, .22, .42, .42, -.05, [k, k * .99, k * .97], .35); } }
    // Vadide gezinen sis kümeleri
    if ((ts -= dt) < 0) { ts = .8; const s = -kamera.position.z + 16 + R() * 55, u = (R() < .5 ? -1 : 1) * (6 + R() * 18), x = yolX(s) + u; par.at(0, x, yukseklik(x, -s) + 1, -s, .35, .03, .1, 11, 3.4 + R() * 2.6, .18, .10, 0, SIS_); }
    const su = arac.t.some(t => t.su > .01), cm = arac.t.reduce((a, t) => a + t.camur * t.yer, 0) / 4; bus.u.camur.value = kis(bus.u.camur.value + dt * (hz * (cm * .0045 + (su ? .003 : 0)) - (isl ? .012 : 0)), .15, 1);
    // Camdaki damlalar ve şimşek
    damla *= Math.exp(-dt * .8); son.son.uniforms.damla.value = azHareket ? 0 : kis(damla, 0, .8) + (isl ? .30 : 0);
    if (isl && (simT -= dt) < 0) { simT = 9 + R() * 16; O.simsek.value = azHareket ? .25 : 1.6; const g = .25 + R() * .35; setTimeout(() => ses.gok(g), 500 + R() * 2200); }
    O.simsek.value *= Math.exp(-dt * (R() < .3 ? -3 : 9)); if (O.simsek.value < .01) O.simsek.value = 0; O.simsek.value = Math.min(1.8, O.simsek.value); yari.intensity = H.yer + O.simsek.value * .8;
    // Farlar parçacıkları da aydınlatır
    O.farP.value.set(0, .05, -2.2).applyQuaternion(arac.q).add(arac.p); O.farD.value.set(0, -.07, -1).normalize().applyQuaternion(arac.q); O.stopP.value.set(0, .1, 2.35).applyQuaternion(arac.q).add(arac.p); O.stop.value = (H.gece ? .35 : .03) * (arac.fren > .1 && arac.vites > 0 ? 3 : 1); O.camV.value.copy(durum === 'giris' ? tv.set(0, 0, 0) : gv);
    if (lambaI) { let en = 1e9, l = null; if (H.gece) for (const q of koy.lamba) { const m = Math.hypot(q.x - arac.p.x - fv.x * 7, q.z - arac.p.z - fv.z * 7); if (m < en) { en = m; l = q; } } if (l) lambaI.position.copy(l); lambaI.intensity = l ? 26 * kis(2 - en / 20) : 0; }
  };

  // ---------- Kare
  const hizY = $('hiz'), vitY = $('vites'), halka = $('halka'), isr = $('isaret'), isM = $('mesafe'), ilr = $('ilerle'); let son_ = 0, birik = 0, dx = 1e9, dz = 1e9, dyn = 0, kare = 0; const DT = 1 / 120; const bk = new THREE.Vector3();
  const adim = (dt) => {
    zaman.value += dt; girdi();
    if (durum === 'oyun' || durum === 'son' || durum === 'giris') {
      if (durum !== 'oyun') { G.dir = 0; G.gaz = 0; G.fren = durum === 'son' && arac.v.dot(ile.set(0, 0, -1).applyQuaternion(arac.q)) > 1 ? .7 : 0; if (arac.hiz < 1.2) for (const T of arac.t) T.w = 0; }
      if (window.__pilot && durum === 'oyun') window.__pilot(arac, G);
      birik += dt; let n = 0; while (birik >= DT && n++ < 14) { arac.adim(DT, G, engel); birik -= DT; } if (n >= 14) birik = 0; arac.dusenAdim(dt);
      if (arac.darbe > .45 && !(dyn > 0)) { ses.vur(arac.darbe * .7); dyn = .25; if (arac.darbe > .8) navigator.vibrate?.(35); } dyn -= dt;
    }
    arac.yansit();
    if (durum === 'oyun') {
      sure += dt; const s = -arac.p.z; yukseklik(arac.p.x, arac.p.z); if (zemin.yol > .5 && arac.yer > 2) sonYer = s; enUzak = Math.max(enUzak, s);
      tv.set(0, 1, 0).applyQuaternion(arac.q); tersSure = tv.y < .35 ? tersSure + dt : 0; if (tersSure > 2.2 || Math.abs(zemin.d) > 45) { tersSure = 0; kurtar(); }
      if (s >= YOL - 1) bitir();
    }
    parcaGuncel(arac.p.z, false); sac(dt); par.adim(dt, kamera.position, ruz, yukseklik); kamera3(dt); ses.adim(dt, { hiz: arac.hiz, rpm: arac.rpm, yuk: arac.yuk, yer: arac.yer / 4, su: arac.t.some(t => t.su > .01) ? 1 : 0, kay: Math.max(...arac.t.map(t => t.kay)), oyunda: durum === 'oyun', yagmur: O.islak.value, kar: O.kar.value, gece: O.gece.value });
    // Güneş gölgesi minibüsü takip eder (piksel piksel titremesin diye yuvarlanır)
    { const b = 68 / gun.shadow.mapSize.x * 4; tv.copy(arac.p); kamera.getWorldDirection(ile); ile.y = 0; ile.normalize(); tv.addScaledVector(ile, 15); tv.set(Math.round(tv.x / b) * b, Math.round(tv.y / b) * b, Math.round(tv.z / b) * b); gun.target.position.copy(tv); gun.position.copy(tv).addScaledVector(GUNES, 85); }
    kamera.getWorldDirection(ile); if (Math.hypot(kamera.position.x - dx, kamera.position.z - dz) > 3 || bk.dot(ile) < .985 || kare < 3) { dx = kamera.position.x; dz = kamera.position.z; bk.copy(ile); const l = Math.hypot(ile.x, ile.z) || 1; bitki.doldur(dx, dz, ile.x / l, ile.z / l); }
    // Gösterge
    const kmh = Math.round(arac.hiz * 3.6); if (hizY.textContent != kmh) hizY.textContent = kmh; halka.style.strokeDashoffset = 100 - Math.min(75, arac.rpm / 4700 * 75); const vt = arac.vites < 0 ? 'G' : arac.vites; if (vitY.textContent != vt) vitY.textContent = vt;
    const kalan = Math.max(0, YOL + arac.p.z); ilr.style.transform = `scaleX(${1 - kalan / YOL})`; isM.textContent = kalan > 999 ? (kalan / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(kalan) + ' m';
    { const s = Math.min(YOL, -arac.p.z + 55), x = yolX(s); tv.set(x, yukseklik(x, -s) + 4.2, -s).project(kamera); const g = tv.z < 1 && Math.abs(tv.x) < 1.1; isr.style.opacity = g ? 1 : 0; isr.style.transform = `translate(${(kis(tv.x, -.85, .85) * .5 + .5) * innerWidth}px,${(-kis(tv.y, -.5, .8) * .5 + .5) * innerHeight}px)`; }
    kare++;
  };
  const dongu = t => { requestAnimationFrame(dongu); const ms = t - son_; son_ = t; if (document.hidden || window.__dur) return; const dt = Math.min(.1, Math.max(.001, ms / 1000)); if (durum === 'dur') return; adim(dt); r.info.reset(); son.ciz(sahne, kamera, dt); olc(ms); };
  // Kaldığı yerden devam (sayfa güncellenirse)
  const eski = window.claude?.hot?.data; window.claude?.hot?.snapshot?.(() => ({ s: durum === 'oyun' ? sonYer : 0, k: { ...sec }, sure, d: bus.yuk.map(y => !!y.d) }));
  yolKur(); havaUygula(); if (eski?.k) { Object.assign(sec, eski.k); yolKur(); havaUygula(); } secYaz(); yeni(); ekran('giris'); parcaGuncel(arac.p.z, true); for (let i = 0; i < 90; i++) arac.adim(DT, G, engel);
  if (eski?.s > 10) { yeni(); dizil(eski.s); sonYer = eski.s; sure = eski.sure; eski.d.forEach((d, i) => { if (d) { bus.yuk[i].d = true; bus.yuk[i].o.visible = false; } }); yukHud(); parcaGuncel(arac.p.z, true); ort2(); ekran('dur'); }
  adim(.016); r.compile(sahne, kamera); son.ciz(sahne, kamera, .016); $('dolu').style.width = '100%'; html.classList.add('hazir');
  window.__oyun = { secim, O, izler, arac, bus, kamera, son, r, bitki, adim, dizil, parcaGuncel, basTus, ekran, sahne, par, gun, kamDeg, ort2, ciz: dt => { r.info.reset(); return son.ciz(sahne, kamera, dt); }, bilgi: () => ({ ort, olcek, oran: bitki.oran, cagri: r.info.render.calls, ucgen: r.info.render.triangles }) };
  requestAnimationFrame(t => { son_ = t; dongu(t); });
}
basla().catch(e => { console.error(e); $('durum').textContent = 'Oyun açılamadı: ' + (e.message || e) + '. Sayfayı yenileyip tekrar dene.'; });
