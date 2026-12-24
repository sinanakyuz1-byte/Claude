import * as THREE from 'three';
export const GUNES = new THREE.Vector3(-.5, .40, -.77).normalize();
export const zaman = { value: 0 };
const g3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`, C = (...a) => new THREE.Color().setRGB(...a);

// ---- Hava ve vakit ayarları. sis: renk, yoğunluk, güneş (eksi: ay) parlaması
export const HAVALAR = {
  'gunduz-acik': { sis: [.372, .422, .434, 1, 1], gun: [1, .86, .65, 4.3], yer: .95, ust: [.20, .34, .50], b1: [1.35, 1.12, .82], b2: [.43, .45, .45], ort: 0, poz: 1.62, isin: 1, par: 1, uzak: 1, ton: [1, 1, 1], tz: [.62, .60, .56] },
  'gunduz-yagmur': { sis: [.30, .335, .352, 1.3, .07], gun: [.80, .88, 1, .95], yer: 1.15, ust: [.19, .23, .27], b1: [.52, .56, .60], b2: [.25, .28, .31], ort: .3, poz: 1.5, isin: .1, par: 1, uzak: .62, ton: [.96, 1, 1.04], tz: [.48, .50, .52] },
  'gunduz-kar': { sis: [.53, .575, .62, 1.15, .24], gun: [1, .90, .78, 1.9], yer: 1.15, ust: [.36, .43, .52], b1: [.86, .88, .92], b2: [.52, .56, .61], ort: .26, poz: 1.22, isin: .45, par: 1, uzak: .85, ton: [.98, 1, 1.03], tz: [.80, .83, .87] },
  'gece-acik': { sis: [.0135, .0205, .034, .8, -.085], gun: [.52, .68, 1, .85], yer: .27, ust: [.0065, .013, .031], b1: [.060, .078, .115], b2: [.010, .014, .022], ort: 0, poz: 2.75, isin: .35, par: 2.1, uzak: .055, ton: [.96, 1, 1.05], tz: [.040, .052, .076], gece: 1, yildiz: 1 },
  'gece-yagmur': { sis: [.0095, .0125, .0175, 1.25, -.012], gun: [.55, .7, 1, .3], yer: .24, ust: [.004, .006, .010], b1: [.016, .020, .028], b2: [.006, .008, .012], ort: .3, poz: 2.75, isin: 0, par: 2.1, uzak: .036, ton: [.96, 1, 1.05], tz: [.020, .026, .036], gece: 1 },
  'gece-kar': { sis: [.030, .038, .054, 1.1, -.022], gun: [.55, .7, 1, .40], yer: .15, ust: [.012, .017, .028], b1: [.042, .052, .072], b2: [.020, .026, .037], ort: .26, poz: 2.1, isin: .1, par: 2, uzak: .085, ton: [.97, 1, 1.05], tz: [.050, .062, .086], gece: 1 },
};
// Tüm malzemelerin paylaştığı değerler
export const O = { kar: { value: 0 }, islak: { value: 0 }, gece: { value: 0 }, uzak: { value: 1 }, sisR: { value: C(.372, .422, .434) }, sisY: { value: 1 }, sisG: { value: 1 }, ust: { value: C(0, 0, 0) }, b1: { value: C(0, 0, 0) }, b2: { value: C(0, 0, 0) }, ort: { value: 0 }, yildiz: { value: 0 }, tz: { value: C(1, 1, 1) }, gun: { value: C(1, 1, 1) }, farP: { value: new THREE.Vector3() }, farD: { value: new THREE.Vector3(0, 0, -1) }, far: { value: 0 }, stopP: { value: new THREE.Vector3() }, stop: { value: 0 }, camV: { value: new THREE.Vector3() }, simsek: { value: 0 } };
export function havaKur(ad, yolSis) {
  const h = HAVALAR[ad], k = (u, a) => u.value.setRGB(a[0], a[1], a[2]); k(O.sisR, h.sis); O.sisY.value = h.sis[3] * yolSis; O.sisG.value = h.sis[4]; k(O.ust, h.ust); k(O.b1, h.b1); k(O.b2, h.b2); O.ort.value = h.ort; O.yildiz.value = h.yildiz ?? 0; O.uzak.value = h.uzak; O.gece.value = h.gece ?? 0; k(O.tz, h.tz); O.gun.value.setRGB(...h.gun.slice(0, 3)).multiplyScalar(h.gun[3] / 4.3); return h;
}

// ---- Sis: yükseklikle incelen, güneşe (geceyse aya) doğru parlayan. Tüm malzemelere uygulanır.
export const SIS = `
uniform vec3 fogColor;uniform float fogNear,fogFar;
const vec3 GUNES=${g3(GUNES)};
vec3 sisRenk(vec3 d){float g=max(dot(d,GUNES),0.);vec3 c=mix(fogColor*vec3(.83,.82,.72),fogColor,smoothstep(-.1,.35,d.y));
 return c+(fogFar>0.?vec3(1.,.74,.40)*fogFar:vec3(.5,.68,1.)*-fogFar)*(pow(g,5.)*.52+pow(g,28.)*.55);}
float sisMiktar(vec3 v){float L=length(v),k=v.y*.035;float o=.0105*fogNear*L*(abs(k)<.001?1.:(1.-exp(-k))/k);return 1.-exp(-o-pow(L*.0034,3.));}`;
export const sisU = { fogColor: O.sisR, fogNear: O.sisY, fogFar: O.sisG };
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vSis;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvSis=mvPosition.xyz*mat3(viewMatrix);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vSis;' + SIS + '\n#endif';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,sisRenk(normalize(vSis)),sisMiktar(vSis));\n#endif';
const GUR = `float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;

// Ev, çit gibi düz malzemelere kar ve ıslaklık
export function karYama(m) {
  m.onBeforeCompile = s => { s.uniforms.uKar = O.kar; s.uniforms.uIslak = O.islak;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDn,vDp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDn=normal;vDp=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDn,vDp;uniform float uKar,uIslak;float gK;').replace('#include <color_fragment>', '#include <color_fragment>\ngK=uKar*smoothstep(.45,.75,vDn.y+.12*sin(vDp.x*5.)*sin(vDp.z*4.));diffuseColor.rgb*=1.-.4*uIslak;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.92),gK);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(1.-.55*uIslak),.8,gK);'); };
  return m;
}

export function gokyuzu(env) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: zaman, ust: O.ust, b1: O.b1, b2: O.b2, ort: O.ort, yl: O.yildiz, gc: O.gece, sm: O.simsek, ...sisU },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform float t,ort,yl,gc,sm;uniform vec3 ust,b1,b2;${SIS}${GUR}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float g=max(dot(v,GUNES),0.),gl=abs(fogFar);
      vec3 c=mix(sisRenk(vec3(v.x,0.,v.z)),ust,smoothstep(.06,.62,v.y));
      if(yl>0.){vec3 q=v*165.;vec3 i=floor(q);float r=h(i.xy+i.z*17.),r2=h(i.yz+i.x*7.);float s=step(.988,r)*smoothstep(.42,.05,length(fract(q)-.5))*(.35+r2*1.6)*(.75+.25*sin(t*(2.+r2*5.)+r*90.));c+=vec3(.75,.85,1.)*s*yl*smoothstep(.05,.35,v.y)*.8;}
      vec2 q=v.xz/(max(v.y,0.)+.16);float b=fb(q*1.3+vec2(t*.006,0.)),bb=fb(q*1.3+GUNES.xz*.12+vec2(t*.006,0.));
      float bl=smoothstep(.42-ort,.74-ort*.9,b)*smoothstep(.02,.2,v.y);
      float ay=smoothstep(.99935,.9995,g);if(gc>.5){float lk=.75+.25*n(v.xy*120.);c+=vec3(.9,.95,1.)*ay*2.6*lk*gl*11.+vec3(.4,.55,.85)*pow(g,260.)*gl*3.;}
      c=mix(c,mix(b2,b1,clamp((b-bb)*3.+.45,0.,1.))*(1.+pow(g,4.)*1.1*min(1.,gl*(gc>.5?9.:1.)))+sm*vec3(.5,.55,.7)*b,bl*mix(.85,.97,ort*3.));
      if(gc<.5)c+=vec3(1.,.78,.45)*(pow(g,60.)*.9+pow(g,${env ? '300.)*5.' : '900.)*26.'})*gl*gl;
      float az=atan(v.x,-v.z);
      for(int i=0;i<4;i++){float k=float(i);float r=(.235-k*.045)*(.45+.8*fb(vec2(az*(1.5+k*.9)+k*9.3,k)))+(fb(vec2(az*(18.+k*14.),k*3.))-.5)*(.012+.006*k);
        float a=smoothstep(r+.0025,r-.0025,v.y);vec3 kr=sisRenk(v),dc=mix(kr,fogColor*vec3(.22,.34,.32),.14+k*.095);c=mix(c,mix(dc,kr,smoothstep(r,r-.13,v.y)*.75),a);}
      gl_FragColor=vec4(c,1.);}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = 50; return o;
}

// ---- Parçacık dokusu: 4 duman bulutu, 2 çamur saçıntısı, 1 su saçıntısı, 1 yumuşak nokta. RG eğim, A yoğunluk
function atlas() {
  const W = 1024, H = 512, B = 256, A = new Float32Array(W * H), P = new Uint8Array(W * H * 4); let s = 9; const R = () => (s = s * 16807 % 2147483647) / 2147483647;
  const T = new Float32Array(65536).map(R), n = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a, b) => T[((b & 255) << 8) | (a & 255)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  const fb = (x, y) => n(x, y) * .5 + n(x * 2.1, y * 2.1) * .26 + n(x * 4.3, y * 4.3) * .14 + n(x * 8.9, y * 8.9) * .07;
  for (let k = 0; k < 8; k++) {
    const ox = (k % 4) * B, oy = (k >> 2) * B, dm = [];
    if (k === 4 || k === 5) for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = Math.pow(R(), .75) * .84; dm.push([Math.cos(a) * d, Math.sin(a) * d, (.02 + R() * R() * .15) * (1.15 - d)]); }
    if (k === 6) for (let i = 0; i < 210; i++) { const a = R() * 6.28, d = Math.pow(R(), .6) * .92; dm.push([Math.cos(a) * d, Math.sin(a) * d, .008 + R() * R() * .05 * (1.1 - d)]); }
    for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
      const u = x / B * 2 - 1, v = y / B * 2 - 1, r = Math.hypot(u, v); let a = 0;
      if (k < 4) { const wx = fb(u * 2 + k * 31, v * 2 + 7) - .5, wy = fb(u * 2 + 90, v * 2 + k * 17) - .5, q = fb(u * 2.6 + wx * 2.2 + k * 13, v * 2.6 + wy * 2.2); a = Math.max(0, Math.min(1, (1 - r * 1.05) * 1.55 + (q - .5) * 2.1)); a *= Math.max(0, Math.min(1, (1 - r) * 5)); }
      else if (k < 7) { const w = (n(u * 9 + k * 5, v * 9) - .5) * .07; for (const m of dm) { const e = 1 - Math.hypot(u + w - m[0], v + w - m[1]) / m[2]; if (e > 0) a = Math.max(a, Math.min(1, e * (k === 6 ? 2 : 3))); } if (k === 6) a = Math.max(a, Math.max(0, fb(u * 6, v * 6) - .42 - r * .3) * 1.6); }
      else a = Math.max(0, 1 - r) ** 2;
      A[(oy + y) * W + ox + x] = a;
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, dx = A[y * W + Math.max(0, x - 2)] - A[y * W + Math.min(W - 1, x + 2)], dy = A[Math.max(0, y - 2) * W + x] - A[Math.min(H - 1, y + 2) * W + x]; P[i * 4] = 128 + Math.max(-127, Math.min(127, dx * 420)); P[i * 4 + 1] = 128 + Math.max(-127, Math.min(127, dy * 420)); P[i * 4 + 2] = 255; P[i * 4 + 3] = A[i] * 255; }
  const t = new THREE.DataTexture(P, W, H); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// Türler: 0 duman/toz/buhar, 1 çamur topağı, 2 çamur saçıntısı, 3 su saçıntısı
export class Parcacik {
  constructor(N = 600) {
    this.N = N; this.i = 0; this.carp = null; this.d = Array.from({ length: N }, () => ({ o: 0, y: 1, x: new THREE.Vector3(), v: new THREE.Vector3(), b: 1, bb: 0, a: 0, g: 0, r: 0, rr: 0, c: null, k: 0, s: 0, z: 0, yer: -1e9 })); this.canli = [];
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (ad, k) => { const b = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(ad, b); return b; }; this.A = at('iA', 4); this.C = at('iC', 4); this.D = at('iD', 4); this.V = at('iV', 3);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: atlas() }, tz: O.tz, gun: O.gun, fp: O.farP, fd: O.farD, far: O.far, sp: O.stopP, st: O.stop, ...sisU },
      vertexShader: `attribute vec4 iA,iC,iD;attribute vec3 iV;varying vec2 u;varying vec4 c;varying vec3 vS,vI,vL;varying float k,er;uniform vec3 fp,fd,sp,gun;uniform float far,st;
      void main(){k=iD.z;er=iD.y;c=iC;vec4 p=viewMatrix*vec4(iA.xyz,1.);vS=p.xyz*mat3(viewMatrix);vec2 a=position.xy;float s=sin(iD.x),q=cos(iD.x);vec2 e=mat2(q,s,-s,q)*a*iA.w;
       vec3 gl=mat3(viewMatrix)*${g3(GUNES)};vL=vec3(mat2(q,-s,s,q)*gl.xy,gl.z);
       if(k>.5){vec2 w=(mat3(viewMatrix)*iV).xy;float h=length(w);if(k<1.5&&h>.2){w/=h;e=(w*a.y*(1.+min(h*.22,3.))+vec2(w.y,-w.x)*a.x)*iA.w;}}
       p.xy+=e;gl_Position=projectionMatrix*p;
       float til=k<.5?floor(iD.w*4.):k<1.5?7.:k<2.5?4.+floor(iD.w*2.):6.;u=(a*.49+.5+vec2(mod(til,4.),floor(til/4.)))*vec2(.25,.5);
       // far ışığı ve stop lambası parçacığı aydınlatır
       vec3 d=iA.xyz-fp;float L=length(d);vI=vec3(1.,.86,.62)*far*smoothstep(.80,.97,dot(d/L,fd))*3.2/(1.+L*L*.018);d=iA.xyz-sp;vI+=vec3(1.,.09,.04)*st*.2/(1.+dot(d,d)*2.2);}`,
      fragmentShader: `varying vec2 u;varying vec4 c;varying vec3 vS,vI,vL;varying float k,er;uniform sampler2D t;uniform vec3 tz,gun;${SIS}
      void main(){vec4 T=texture2D(t,u);float y=k<.5?smoothstep(er,er+.55,T.a):k<1.5?smoothstep(.10,.22,T.a):smoothstep(.1+er*.6,.45+er*.5,T.a);float a=y*c.a;if(a<.005)discard;
       vec3 g=vec3((T.rg*2.-1.)*1.5,1.);g=normalize(g);float l=clamp(dot(g,vL)*.5+.5,0.,1.);vec3 d=normalize(vS);float ark=pow(max(dot(d,GUNES),0.),6.);
       vec3 I=tz*(.62+.38*g.y)*.95+gun*(l*l*1.25+(k<.5?ark*(1.-y*.65)*2.2:ark*.5))+vI*(.45+.55*g.z);
       vec3 q=c.rgb*I;if(k>2.5)q+=gun*pow(l,8.)*.9+tz*.25*T.a;
       gl_FragColor=vec4(mix(q,sisRenk(d),sisMiktar(vS)),a);}` });
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 60;
  }
  // tur, konum, hız, ömür, boy, büyüme, saydamlık, yerçekimi, renk, sürtünme
  at(k, x, y, z, vx, vy, vz, omur, boy, buyu, alfa, yer, renk, sur = 1.3) { const p = this.d[this.i = (this.i + 1) % this.N]; p.o = p.y = omur; p.x.set(x, y, z); p.v.set(vx, vy, vz); p.b = boy; p.bb = buyu; p.a = alfa; p.g = yer; p.c = renk; p.k = k; p.s = sur; p.r = Math.random() * 6.28; p.rr = (Math.random() - .5) * (k ? 0 : .7); p.t = Math.random() * .999; return p; }
  adim(dt, kam, ruz, yuk) {
    const L = this.canli; L.length = 0; const t = zaman.value;
    for (const p of this.d) {
      if (p.o <= 0) continue; p.o -= dt; if (p.o <= 0) continue; p.v.y -= p.g * dt; const e = Math.exp(-dt * p.s);
      if (!p.k) { p.v.x = ruz.x + (p.v.x - ruz.x) * e + Math.sin(p.x.z * .9 + t * 1.3 + p.t * 6) * dt * .5; p.v.z = ruz.z + (p.v.z - ruz.z) * e + Math.cos(p.x.x * .9 + t * 1.1) * dt * .5; p.v.y *= e; } else p.v.multiplyScalar(e);
      p.x.addScaledVector(p.v, dt); p.b += p.bb * dt; p.bb *= Math.exp(-dt * .9); p.r += p.rr * dt;
      if (p.k === 1 && p.v.y < 0 && (p.t * 97 + (t * 60 | 0)) % 4 < 1) { const h = yuk(p.x.x, p.x.z); if (p.x.y < h) { p.o = 0; continue; } }
      p.z = (p.x.x - kam.x) ** 2 + (p.x.y - kam.y) ** 2 + (p.x.z - kam.z) ** 2; L.push(p);
    }
    L.sort((a, b) => b.z - a.z); let j = 0;
    for (const p of L) { const q = 1 - p.o / p.y, d = Math.sqrt(p.z); let a = p.a * Math.min(1, q * (p.k ? 30 : 9)); a *= p.k ? Math.min(1, (1 - q) * 4) : (1 - q) ** 1.3 * Math.min(1, Math.max(0, (d - .9) / (1 + p.b * 1.6)));
      this.A.setXYZW(j, p.x.x, p.x.y, p.x.z, p.b); this.C.setXYZW(j, p.c[0], p.c[1], p.c[2], a); this.D.setXYZW(j, p.r, p.k ? q * .5 : q * .42, p.k, p.t); this.V.setXYZ(j, p.v.x, p.v.y, p.v.z); j++; }
    this.o.geometry.instanceCount = j; for (const b of [this.A, this.C, this.D, this.V]) b.needsUpdate = true;
  }
}

// ---- Yağmur ve kar: kamera çevresindeki kutuda sonsuz döner
export class Yagis {
  constructor(N) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const S = new Float32Array(N * 4).map(Math.random); g.setAttribute('sd', new THREE.InstancedBufferAttribute(S, 4)); g.instanceCount = N; this.N = N;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: zaman, kr: O.kar, tz: O.tz, gun: O.gun, fp: O.farP, fd: O.farD, far: O.far, cv: O.camV, sm: O.simsek, ...sisU },
      vertexShader: `attribute vec4 sd;uniform float t,kr,far,sm;uniform vec3 fp,fd,cv,tz,gun;varying vec2 u;varying float a;varying vec3 I;
      void main(){u=position.xy;vec3 B=vec3(26.,15.,26.),v=mix(vec3(1.6,-15.-sd.w*4.,.8),vec3(.9+sin(t*.7+sd.w*6.)*.5,-1.25-sd.w*.8,.5),kr);
       vec3 p=sd.xyz*B+v*t+kr*vec3(sin(t*1.1+sd.w*40.),0.,cos(t*.9+sd.x*50.))*.35;vec3 o=cameraPosition+vec3(0.,1.5,0.);p=mod(p-o,B)-B*.5+o;
       float L=length(p-cameraPosition);vec3 iz=(v-cv)*mix(.030,.012,kr);vec4 q=viewMatrix*vec4(p,1.);vec3 e=mat3(viewMatrix)*iz;vec2 y=length(e.xy)>1e-4?normalize(e.xy):vec2(0.,1.);float w=mix(.0042,.013+sd.w*.014,kr)*(1.+L*.05);
       q.xyz+=e*(position.y-.5)*mix(1.,.8,kr);q.xy+=vec2(y.y,-y.x)*position.x*w+y*(position.y-.5)*w*2.*kr;gl_Position=projectionMatrix*q;
       a=smoothstep(.5,1.8,L)*smoothstep(13.,7.,L)*mix(.34,.85,kr);vec3 d=p-fp;float l=length(d);I=tz*mix(1.15,1.2,kr)+gun*.35+vec3(1.,.88,.68)*far*smoothstep(.80,.96,dot(d/l,fd))*3./(1.+l*l*.02)+sm*.6;}`,
      fragmentShader: 'varying vec2 u;varying float a;varying vec3 I;uniform float kr;void main(){float r=length(vec2(u.x,(u.y*2.-1.)*mix(.6,1.,kr)));float k=mix((1.-abs(u.x))*smoothstep(0.,.3,u.y)*smoothstep(1.,.6,u.y),smoothstep(1.,.35,r),kr);gl_FragColor=vec4(I,a*k);}' });
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 70; this.o.visible = false;
  }
}

// ---- Tekerlek izleri: zemine çarpılarak basılan şeritler
export class Izler {
  constructor(yuk, S = 260) {
    this.yuk = yuk; this.S = S; this.i = 0; this.son = [null, null, null, null]; const n = S * 4, g = this.g = new THREE.BufferGeometry(), I = new Uint16Array(n * 6);
    this.P = new THREE.BufferAttribute(new Float32Array(n * 12), 3); this.U = new THREE.BufferAttribute(new Float32Array(n * 16), 4); for (let k = 0; k < n; k++) I.set([0, 1, 2, 1, 3, 2].map(a => a + k * 4), k * 6);
    g.setAttribute('position', this.P); g.setAttribute('iz', this.U); g.setIndex(new THREE.BufferAttribute(I, 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, side: THREE.DoubleSide, uniforms: { t: zaman, kr: O.kar },
      vertexShader: 'attribute vec4 iz;varying vec4 v;varying float L;void main(){v=iz;vec4 p=viewMatrix*vec4(position,1.);L=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying vec4 v;varying float L;uniform float t,kr;void main(){float e=smoothstep(1.,.72,abs(v.x)),y=v.y*7.;float d=smoothstep(.25,.5,abs(fract(y+abs(v.x)*1.4)-.5)*2.)*mix(1.,.35,smoothstep(.1,0.,abs(v.x)));float a=e*v.z*smoothstep(48.,22.,L)*smoothstep(60.,35.,t-v.w);vec3 k=mix(vec3(.50,.46,.42),vec3(.46,.42,.40),kr);gl_FragColor=vec4(mix(vec3(1.),mix(k*1.35,k*.85,d),a),1.);}` });
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 40;
  }
  sil() { this.U.array.fill(0); this.U.needsUpdate = true; this.son.fill(null); }
  ekle(w, x, z, sx, sz, guc) {   // w: teker, s: teker yanı yönü
    const s = this.son[w]; if (guc < .03) { this.son[w] = null; return; } const d = s ? Math.hypot(x - s.x, z - s.z) : 0; if (s && d < .2) return;
    const L = [], G = .095; for (const e of [-1, 1]) L.push(x + sx * G * e, this.yuk(x + sx * G * e, z + sz * G * e) + .022, z + sz * G * e); const c = { x, z, L, m: (s?.m ?? 0) + d, g: guc };
    if (s && d < 1.6) { const k = this.i = (this.i + 1) % (this.S * 4), p = this.P.array, u = this.U.array; p.set(s.L, k * 12); p.set(L, k * 12 + 6); const t = zaman.value; u.set([-1, s.m, s.g, t, 1, s.m, s.g, t, -1, c.m, c.g, t, 1, c.m, c.g, t], k * 16); this.P.needsUpdate = this.U.needsUpdate = true; } this.son[w] = c;
  }
}

// ---- Son işlem: hız bulanıklığı, parlama, güneş ışınları, derinlik, renk
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class SonIslem {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    this.ornek = 2; this.hedefler(4, 4); this.onceki = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.ilk = true;
    const M = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
    const M2 = (fs, un) => { const m = M(fs, un); m.vertexShader = 'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}'; return m; };
    this.parlak = M(`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;c+=min(texture2D(t,u+o*p).rgb,vec3(6.));}c*=.25;gl_FragColor=vec4(c,max(0.,max(c.r,c.g)-1.));}`, { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.bul = M(`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec4 c=texture2D(t,u)*.227;c+=(texture2D(t,u+p*1.385)+texture2D(t,u-p*1.385))*.316;c+=(texture2D(t,u+p*3.23)+texture2D(t,u-p*3.23))*.0703;gl_FragColor=c;}`, { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.isin = M(`varying vec2 u;uniform sampler2D t;uniform vec2 g;uniform float k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      void main(){vec2 d=(g-u)/22.;vec2 p=u+d*h(gl_FragCoord.xy);float s=0.,w=1.;for(int i=0;i<22;i++){vec3 c=texture2D(t,clamp(p,0.,1.)).rgb;s+=smoothstep(.75,2.4,dot(c,vec3(.33)))*w;w*=.955;p+=d;}gl_FragColor=vec4(vec3(s/14.*k),1.);}`, { t: { value: null }, g: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.son = M2(`varying vec2 uv0;uniform sampler2D t,b,g,z;uniform mat4 ters,onc;uniform float guc,zam,oran,kar,odak,poz,isn,par,damla,zmn;uniform vec3 ton;uniform vec2 px;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
      // camdaki su damlaları görüntüyü kırar
      vec2 dam(vec2 u,float S,float sd){vec2 g=u*vec2(oran,1.)*S;g.y+=sd;vec2 i=floor(g),f=fract(g)-.5;float r=h(i+sd),z=fract(zmn*(.09+r*.12)+r*9.);if(h(i+19.+floor(zmn*(.09+r*.12)+r*9.))>damla)return vec2(0.);vec2 m=(vec2(h(i+3.),h(i+7.))-.5)*.5;m.y-=z*z*.35;float R=.05+.10*h(i+11.)*h(i+23.)*2.;vec2 e=(f-m)*vec2(1.,.8+z*.0);float a=smoothstep(R,R*.35,length(e));return e*a*(1.-z)*-.75/S*3.;}
      void main(){
        vec2 kr=damla>.01?dam(uv0,7.,0.)+dam(uv0,15.,4.3):vec2(0.);vec2 u=clamp(uv0+kr,.001,.999);
        float dz=texture2D(z,u).r;vec4 m=texture2D(t,u);vec4 w=ters*vec4(vec3(u,dz)*2.-1.,1.);w/=w.w;vec4 o=onc*w;vec2 e=u-(o.xy/o.w*.5+.5);
        e*=guc;float L=length(e*vec2(oran,1.));e*=min(1.,.045/max(L,1e-5));
        vec3 c=m.rgb;float van=1.-m.a;
        if(van<.5&&L>.0012){float j=h(gl_FragCoord.xy+zam)-.5,a=1.;for(int i=0;i<8;i++){vec2 q=u+e*((float(i)+j)/7.-.5);vec4 s=texture2D(t,q);float k=step(.5,s.a);c+=s.rgb*k;a+=k;}c/=a;}
        vec4 bl=texture2D(b,u);
        float ln=.1*600./(600.-dz*(600.-.1));                       // doğrusal derinlik
        float bn=van>.5?0.:max(smoothstep(35.,170.,ln)*.62,smoothstep(3.6,1.2,ln)*.9*odak);
        vec2 kn=u-.5;bn=max(bn,smoothstep(.3,.75,length(kn))*.45*(1.-van)*odak);
        c=mix(c,bl.rgb,bn);
        c+=(bl.rgb*bl.a*.22+bl.rgb*.045)*par;c+=bl.rgb*max(0.,-kr.y)*7.;
        c+=texture2D(g,u).r*mix(vec3(.5,.68,1.),vec3(1.,.76,.44),step(1.1,3.-par))*.52*isn;
        c=aces(c*poz*ton);
        c=pow(c,vec3(1./2.2));
        float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(.012,.004,-.012)*(l-.35)*2.;
        c*=1.-smoothstep(.35,1.05,length(kn*vec2(1.1,1.)))*.42;c+=(h(gl_FragCoord.xy*.7+zam)-.5)*.022;c*=1.-kar;
        gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, g: { value: null }, z: { value: null }, ters: { value: new THREE.Matrix4() }, onc: { value: new THREE.Matrix4() }, guc: { value: .5 }, zam: { value: 0 }, oran: { value: 1 }, kar: { value: 0 }, odak: { value: 1 }, poz: { value: 1.6 }, isn: { value: 1 }, par: { value: 1 }, damla: { value: 0 }, zmn: zaman, ton: { value: new THREE.Color(1, 1, 1) }, px: { value: new THREE.Vector2() } });
  }
  hedefler(w, h) {
    this.a?.dispose(); this.b?.dispose(); this.c?.dispose(); this.d?.dispose(); const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.a = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.ornek }); this.a.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const q = Math.max(1, w >> 2), y = Math.max(1, h >> 2); this.b = new THREE.WebGLRenderTarget(q, y, o); this.c = new THREE.WebGLRenderTarget(q, y, o); this.d = new THREE.WebGLRenderTarget(Math.max(1, q >> 1), Math.max(1, y >> 1), o); this.w = w; this.h = h;
  }
  boyut(w, h) { if (w !== this.w || h !== this.h) this.hedefler(w, h); }
  gec(m, hedef) { this.q.material = m; this.r.setRenderTarget(hedef); this.r.render(this.s, this.cam); }
  ciz(sahne, cam, dt) {
    const r = this.r, S = this.son.uniforms; r.setRenderTarget(this.a); r.render(sahne, cam); const bilgi = { ...r.info.render };
    this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.ilk) { this.onceki.copy(this.vp); this.ilk = false; }
    this.parlak.uniforms.t.value = this.a.texture; this.parlak.uniforms.p.value.set(1 / this.w, 1 / this.h); this.gec(this.parlak, this.b);
    const g = GUNES.clone().multiplyScalar(500).add(cam.position).project(cam), on = GUNES.dot(cam.getWorldDirection(new THREE.Vector3()));
    this.isin.uniforms.t.value = this.b.texture; this.isin.uniforms.g.value.set(g.x * .5 + .5, g.y * .5 + .5); this.isin.uniforms.k.value = Math.max(0, Math.min(1, on * 1.6 - .2)); this.gec(this.isin, this.d);
    for (let i = 0; i < 2; i++) { this.bul.uniforms.t.value = this.b.texture; this.bul.uniforms.p.value.set((1 + i) / this.b.width, 0); this.gec(this.bul, this.c); this.bul.uniforms.t.value = this.c.texture; this.bul.uniforms.p.value.set(0, (1 + i) / this.b.height); this.gec(this.bul, this.b); }
    S.t.value = this.a.texture; S.b.value = this.b.texture; S.g.value = this.d.texture; S.z.value = this.a.depthTexture; S.ters.value.copy(this.vp).invert(); S.onc.value.copy(this.onceki); S.oran.value = this.w / this.h; S.zam.value = (S.zam.value + 1.37) % 61;
    S.guc.value = Math.min(1.1, .0105 / Math.max(.004, dt)); this.gec(this.son, null); this.onceki.copy(this.vp); return bilgi;
  }
}
