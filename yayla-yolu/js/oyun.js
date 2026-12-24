import * as THREE from 'three';
import { GLTFLoader } from '../lib/loaders/GLTFLoader.js';
import { YOL, PARCA, yolX, yolY, yolEgim, yukseklik, zemin, araziVeri, araziIndeks, kis, yum, kar, EVLER } from './dunya.js';
import { GUNES, zaman, gokyuzu, Parcacik, SonIslem, SIS } from './efekt.js';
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
    Object.assign(s.uniforms, { tC: { value: D.camur }, tCn: { value: D.camurN }, tO: { value: D.orman }, tG: { value: D.cim }, tK: { value: D.kaya }, tKn: { value: D.kayaN }, uT: zaman });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 kar;varying vec3 vK,vW,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=kar;vW=position;vNw=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vK,vW,vNw;uniform sampler2D tC,tCn,tO,tG,tK,tKn;uniform float uT;float gR;vec3 gN;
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
      float isl=smoothstep(.35,.62,n2(p*.31+9.)*.55+n2(p*1.6)*.25+.22*smoothstep(-.05,.02,vK.y));
      vec3 yc=mix(cm*vec3(1.75,1.72,1.50)+or*vec3(.13,.13,.12),cm*vec3(.86,.80,.68),isl);
      float tas=smoothstep(.80,.88,n2(p*7.))*(1.-isl*.6);yc=mix(yc,ky*.95,tas*.55);
      c=mix(c,yc,yl);
      float su=smoothstep(-.012,.012,vK.y+(texture2D(tC,p*.6).r-.12)*.05);
      float nem=smoothstep(-.09,.0,vK.y);c*=1.-.42*nem*(1.-su);
      c=mix(c,vec3(.050,.037,.024),su);
      gR=mix(.96,mix(.86,.42,isl),yl);gR=mix(gR,.34,nem*.8*yl);gR=mix(gR,.035,su);
      vec3 a1=texture2D(tCn,p*.42).xyz*2.-1.,a2=texture2D(tCn,p*.131+.3).xyz*2.-1.,a3=texture2D(tKn,p*.21).xyz*2.-1.;
      vec2 nx=mix(a3.xy*.7,(a1.xy*1.25+a2.xy*.9)*1.35,max(yl,.35));
      vec2 dl=vec2(n2(p*3.+uT*.7)-.5,n2(p*3.+40.-uT*.6)-.5)*.035;nx=mix(nx,dl,su);
      vec3 nb=mix(normalize(vNw),vec3(0.,1.,0.),su);gN=normalize(nb+vec3(nx.x,0.,nx.y));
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
  const sahne = new THREE.Scene(); sahne.fog = new THREE.FogExp2(0, .01); const gok = gokyuzu(); 
  // Ortam ışığı gökyüzünden çıkarılır
  { const p = new THREE.PMREMGenerator(r), s = new THREE.Scene(), z = new THREE.Mesh(new THREE.CircleGeometry(50, 32), new THREE.MeshBasicMaterial({ color: 0x2a2f18 })); z.rotation.x = -Math.PI / 2; z.position.y = -1; const g2 = gokyuzu(); g2.material = g2.material.clone(); g2.material.fragmentShader = g2.material.fragmentShader.replace('pow(g,900.)*26.', 'pow(g,300.)*5.'); s.add(g2, z); sahne.environment = p.fromScene(s, .02).texture; sahne.environmentIntensity = .85; }
  sahne.add(gok);
  const kamera = new THREE.PerspectiveCamera(58, 1, .1, 600);
  const gun = new THREE.DirectionalLight(0xffdca6, 4.3); gun.castShadow = true; const sc = gun.shadow.camera; sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.near = 1; sc.far = 170; gun.shadow.bias = -.0006; gun.shadow.normalBias = .05; gun.shadow.radius = 2.2; gun.shadow.intensity = .94; sahne.add(gun, gun.target);
  sahne.add(new THREE.HemisphereLight(0xbfd2d8, 0x4a4a26, .95));

  // Arazi parçaları
  const am = araziMat(D), ai = new THREE.BufferAttribute(araziIndeks(), 1), parcalar = new Map(); let engel = [];
  const bitki = new Bitkiler(sahne, D.doga, D, r, dokunmatik ? 44 : 60);
  const parcaYap = k => { const v = araziVeri(k), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(v.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(v.N, 3)); g.setAttribute('kar', new THREE.BufferAttribute(v.M, 3)); g.setIndex(ai); g.computeBoundingSphere(); const m = new THREE.Mesh(g, am); m.receiveShadow = true; sahne.add(m); parcalar.set(k, m); bitki.yukle(k); };
  const ILERI = 9, GERI = 2; let merkez = null;
  const parcaGuncel = (z, hepsi) => {
    const k0 = Math.floor(-z / PARCA); let yap = 0; for (let k = k0 - GERI; k <= k0 + ILERI; k++) if (!parcalar.has(k)) { parcaYap(k); yap++; if (!hepsi) break; }
    if (k0 !== merkez || yap) { merkez = k0; for (const [k, m] of parcalar) if (k < k0 - GERI - 1 || k > k0 + ILERI + 1) { sahne.remove(m); m.geometry.setIndex(null); m.geometry.dispose(); parcalar.delete(k); bitki.sil(k); } engel = []; for (let k = k0 - 1; k <= k0 + 1; k++) if (bitki.parca.has(k)) engel.push(...bitki.parca.get(k).engel); }
    return yap;
  };
  sahne.add(koyKur(D));
  const bus = minibusYap(D.tahta), arac = new Arac(bus); arac.sahne = sahne; sahne.add(bus.kok);
  const par = new Parcacik(dokunmatik ? 180 : 280); sahne.add(par.o); const son = new SonIslem(r), ses = new Ses();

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
  const yeni = () => { arac.yukSifirla(); dizil(3); sure = 0; enUzak = 0; sonYer = 3; parcaGuncel(arac.p.z, true); ort2(); yukHud(); };
  const kurtar = () => { if (durum !== 'oyun') return; dizil(Math.max(3, Math.min(YOL - 5, sonYer - 3))); for (const y of bus.yuk) if (!y.d) { y.x = y.ev[0]; y.z = y.ev[1]; y.vx = y.vy = y.vz = y.y = 0; } sure += 5; ort2(); mesaj('Yola geri döndün, süreye 5 saniye eklendi'); };
  const kamDeg = () => { kam = (kam + 1) % 3; son.ilk = true; ort2(); };
  const duraklat = () => { if (durum === 'oyun') { ekran('dur'); ses.c?.suspend(); } else if (durum === 'dur') { ekran('oyun'); ses.c?.resume(); } };
  const basTus = () => { ses.baslat(); yeni(); ekran('oyun'); mesaj(dokunmatik ? 'Solda direksiyon, sağda gaz ve fren' : 'Ok tuşlarıyla sür. C kamera, R yola dön.', 4200); if (dokunmatik) document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {}); };
  const zamanYaz = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  const bitir = () => { const n = bus.yuk.filter(y => !y.d).length, yil = n === 6 ? (sure < 210 ? 3 : 2) : n >= 4 ? 2 : n >= 1 ? 1 : 0, en = +oku('enIyi', 0); ses.zil(n >= 4 ? [523, 659, 784, 1046] : [392, 440, 523]); $('sonuc').textContent = n === 6 ? 'Yükün tamamı sağ salim yaylada.' : n ? `${bus.yuk.length} yükten ${n} tanesi yaylaya ulaştı.` : 'Yaylaya vardın, ama tavan bomboş.'; $('sSure').textContent = zamanYaz(sure); $('sYuk').textContent = n + '/6'; $('yildiz').innerHTML = [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < yil ? 'dolu' : ''}"><path d="M12 2l3 6.6 7 .8-5.2 4.8 1.4 7L12 17.7 5.8 21.200l1.4-7L2 9.400l7-.8z"/></svg>`).join(''); $('yildiz').setAttribute('aria-label', yil + ' yıldız'); if (n === 6 && (!en || sure < en)) { yaz('enIyi', sure.toFixed(1)); $('sEn').textContent = zamanYaz(sure); } else $('sEn').textContent = en ? zamanYaz(en) : 'yok'; ekran('son'); };
  $('baslaT').onclick = basTus; $('tekrar').onclick = basTus; $('devam').onclick = duraklat; $('bastan').onclick = () => { ses.c?.resume(); yeni(); ekran('oyun'); }; $('durT').onclick = duraklat; $('kamT').onclick = kamDeg; $('kurT').onclick = kurtar;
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

  // ---------- Parçacık üretimi
  const CMR = [.075, .045, .026], TOZ = [.52, .42, .30], SU = [.42, .38, .31], SISR = [.8, .82, .78]; let ts = 0;
  const sac = dt => {
    const hz = arac.hiz; arac.t.forEach((T, i) => {
      if (!T.yer || hz < 1.2) return; tv.set(i % 2 ? .76 : -.76, -.78, i < 2 ? -1.28 : 1.28).applyQuaternion(arac.q).add(arac.p); const R = Math.random, gv = arac.v;
      if (T.su > 0) for (let j = 0; j < 3; j++) if (R() < dt * hz * 9) { const y = (i % 2 ? 1 : -1) * (1 + R() * 2.4) * Math.min(1.5, hz * .14); ile.set(y, 0, 0).applyQuaternion(arac.q); par.at(tv.x, tv.y + .05, tv.z, gv.x * .4 + ile.x, 1 + R() * hz * .28, gv.z * .4 + ile.z, .75, .045 + R() * .07, .32, .75, 9, R() < .5 ? SU : CMR, 0); }
      if (R() < dt * hz * (T.su > 0 ? 3.2 : 1.1) * (1 + T.kay * 5)) par.at(tv.x, tv.y + .1, tv.z, gv.x * .45 + (R() - .5) * 1.6, 1 + R() * hz * .2, gv.z * .45 + (R() - .5) * 1.6, .9, .012 + R() * .032, 0, 1, 9.8, CMR, 1);
      if (i > 1 && R() < dt * (hz * .75 + T.kay * 16) * (T.su > 0 ? .3 : 1)) par.at(tv.x, tv.y + .15, tv.z, gv.x * .16 + (R() - .5), .35 + R() * .5, gv.z * .16 + (R() - .5), 1.5 + R(), .3 + R() * .3, 1.1, .075 + T.kay * .1, 0, TOZ);
    });
    if ((ts -= dt) < 0) { ts = .5; const s = -kamera.position.z + 14 + Math.random() * 55, u = (Math.random() < .5 ? -1 : 1) * (4 + Math.random() * 18), x = yolX(s) + u; par.at(x, yukseklik(x, -s) + .8, -s, .35, .02, .1, 11, 3.5 + Math.random() * 3, .18, .13, 0, SISR); }
    bus.u.camur.value = Math.min(1, bus.u.camur.value + (arac.t.some(t => t.su > 0) ? hz * dt * .006 : 0));
  };

  // ---------- Kare
  const hizY = $('hiz'), halka = $('halka'), isr = $('isaret'), isM = $('mesafe'), ilr = $('ilerle'); let son_ = 0, birik = 0, dx = 1e9, dz = 1e9, dyn = 0, kare = 0; const DT = 1 / 120; const bk = new THREE.Vector3();
  const adim = (dt) => {
    zaman.value += dt; girdi();
    if (durum === 'oyun' || durum === 'son' || durum === 'giris') {
      if (durum !== 'oyun') { G.dir = 0; G.gaz = 0; G.fren = durum === 'son' ? .7 : 0; if (durum === 'son' && arac.hiz < 1) G.fren = 0; }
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
    parcaGuncel(arac.p.z, false); sac(dt); par.adim(dt); kamera3(dt); ses.adim(dt, arac.hiz, arac.gaz, arac.yer / 4, arac.t.some(t => t.su > 0) ? 1 : 0, durum === 'oyun');
    // Güneş gölgesi minibüsü takip eder (piksel piksel titremesin diye yuvarlanır)
    { const b = 68 / gun.shadow.mapSize.x * 4; tv.copy(arac.p); kamera.getWorldDirection(ile); ile.y = 0; ile.normalize(); tv.addScaledVector(ile, 15); tv.set(Math.round(tv.x / b) * b, Math.round(tv.y / b) * b, Math.round(tv.z / b) * b); gun.target.position.copy(tv); gun.position.copy(tv).addScaledVector(GUNES, 85); }
    kamera.getWorldDirection(ile); if (Math.hypot(kamera.position.x - dx, kamera.position.z - dz) > 3 || bk.dot(ile) < .985 || kare < 3) { dx = kamera.position.x; dz = kamera.position.z; bk.copy(ile); const l = Math.hypot(ile.x, ile.z) || 1; bitki.doldur(dx, dz, ile.x / l, ile.z / l); }
    // Gösterge
    const kmh = Math.round(arac.hiz * 3.6); if (hizY.textContent != kmh) hizY.textContent = kmh; halka.style.strokeDashoffset = 100 - Math.min(75, kmh / 70 * 75);
    const kalan = Math.max(0, YOL + arac.p.z); ilr.style.transform = `scaleX(${1 - kalan / YOL})`; isM.textContent = kalan > 999 ? (kalan / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(kalan) + ' m';
    { const s = Math.min(YOL, -arac.p.z + 55), x = yolX(s); tv.set(x, yukseklik(x, -s) + 4.2, -s).project(kamera); const g = tv.z < 1 && Math.abs(tv.x) < 1.1; isr.style.opacity = g ? 1 : 0; isr.style.transform = `translate(${(kis(tv.x, -.85, .85) * .5 + .5) * innerWidth}px,${(-kis(tv.y, -.5, .8) * .5 + .5) * innerHeight}px)`; }
    kare++;
  };
  const dongu = t => { requestAnimationFrame(dongu); const ms = t - son_; son_ = t; if (document.hidden || window.__dur) return; const dt = Math.min(.1, Math.max(.001, ms / 1000)); if (durum === 'dur') return; adim(dt); r.info.reset(); son.ciz(sahne, kamera, dt); olc(ms); };
  // Kaldığı yerden devam (sayfa güncellenirse)
  const eski = window.claude?.hot?.data; window.claude?.hot?.snapshot?.(() => ({ s: durum === 'oyun' ? sonYer : 0, sure, d: bus.yuk.map(y => !!y.d) }));
  yeni(); ekran('giris'); parcaGuncel(arac.p.z, true); for (let i = 0; i < 90; i++) arac.adim(DT, G, engel);
  if (eski?.s > 10) { yeni(); dizil(eski.s); sonYer = eski.s; sure = eski.sure; eski.d.forEach((d, i) => { if (d) { bus.yuk[i].d = true; bus.yuk[i].o.visible = false; } }); yukHud(); parcaGuncel(arac.p.z, true); ort2(); ekran('dur'); }
  adim(.016); r.compile(sahne, kamera); son.ciz(sahne, kamera, .016); $('dolu').style.width = '100%'; html.classList.add('hazir');
  window.__oyun = { arac, bus, kamera, son, r, bitki, adim, dizil, parcaGuncel, basTus, ekran, sahne, par, gun, kamDeg, ort2, ciz: dt => { r.info.reset(); return son.ciz(sahne, kamera, dt); }, bilgi: () => ({ ort, olcek, oran: bitki.oran, cagri: r.info.render.calls, ucgen: r.info.render.triangles }) };
  requestAnimationFrame(t => { son_ = t; dongu(t); });
}
basla().catch(e => { console.error(e); $('durum').textContent = 'Oyun açılamadı: ' + (e.message || e) + '. Sayfayı yenileyip tekrar dene.'; });
