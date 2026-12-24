import * as THREE from 'three';
export const GUNES = new THREE.Vector3(-.5, .40, -.77).normalize();
export const zaman = { value: 0 };
const g3 = v => `vec3(${v.x.toFixed(5)},${v.y.toFixed(5)},${v.z.toFixed(5)})`;

// ---- Sis: yükseklikle incelen, güneşe doğru altın rengine dönen. Tüm malzemelere uygulanır.
export const SIS = `
const vec3 GUNES=${g3(GUNES)};
vec3 sisRenk(vec3 d){float g=max(dot(d,GUNES),0.);vec3 c=mix(vec3(.50,.56,.50),vec3(.60,.68,.70),smoothstep(-.1,.35,d.y));
 return c*.62+vec3(1.,.74,.40)*(pow(g,5.)*.52+pow(g,28.)*.55);}
float sisMiktar(vec3 v){float L=length(v),k=v.y*.035;float o=.0105*L*(abs(k)<.001?1.:(1.-exp(-k))/k);return 1.-exp(-o-pow(L*.0034,3.));}`;
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vSis;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvSis=mvPosition.xyz*mat3(viewMatrix);\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vSis;' + SIS + '\n#endif';
THREE.ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,sisRenk(normalize(vSis)),sisMiktar(vSis));\n#endif';

export function gokyuzu() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: zaman },
    vertexShader: 'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: `varying vec3 d;uniform float t;${SIS}
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.;a*=.5;}return s;}
    void main(){vec3 v=normalize(d);float g=max(dot(v,GUNES),0.);
      vec3 ust=vec3(.20,.34,.50),c=mix(sisRenk(vec3(v.x,0.,v.z)),ust,smoothstep(.06,.62,v.y));
      vec2 q=v.xz/(max(v.y,0.)+.16);float b=fb(q*1.3+vec2(t*.006,0.)),b2=fb(q*1.3+GUNES.xz*.12+vec2(t*.006,0.));
      float bl=smoothstep(.42,.74,b)*smoothstep(.02,.2,v.y);vec3 br=mix(vec3(.60,.62,.62),vec3(1.35,1.12,.82),clamp((b-b2)*3.+.45,0.,1.));
      c=mix(c,br*(.72+pow(g,4.)*.8),bl*.85);
      c+=vec3(1.,.78,.45)*(pow(g,60.)*.9+pow(g,900.)*26.);
      // uzak sıradağlar
      float az=atan(v.x,-v.z);
      for(int i=0;i<4;i++){float k=float(i);float r=(.235-k*.045)*(.45+.8*fb(vec2(az*(1.5+k*.9)+k*9.3,k)))+(fb(vec2(az*(18.+k*14.),k*3.))-.5)*(.012+.006*k);
        float a=smoothstep(r+.0025,r-.0025,v.y);vec3 dc=mix(sisRenk(v),vec3(.09,.15,.14),.12+k*.085);c=mix(c,mix(dc,sisRenk(v),smoothstep(r,r-.13,v.y)*.75),a);}
      gl_FragColor=vec4(c,1.);}` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), m); o.frustumCulled = false; o.renderOrder = 50; return o;
}

// ---- Parçacıklar: çamur, su, toz ve sis kümeleri
export class Parcacik {
  constructor(N = 260) {
    this.N = N; this.i = 0; this.d = Array.from({ length: N }, () => ({ o: 0, y: 1, x: new THREE.Vector3(), v: new THREE.Vector3(), b: 1, bb: 0, a: 0, g: 0, r: 0, c: [1, 1, 1], s: 0 }));
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.C = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); this.D = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2);
    g.setAttribute('iA', this.A); g.setAttribute('iC', this.C); g.setAttribute('iD', this.D);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { tD: { value: null }, yk: { value: new THREE.Vector2() }, nf: { value: new THREE.Vector2(.1, 600) } },
      vertexShader: 'attribute vec4 iA,iC;attribute vec2 iD;varying vec2 u;varying vec4 c;varying float sr;varying vec3 vS;void main(){u=position.xy;c=iC;sr=iD.y;float s=sin(iD.x),k=cos(iD.x);vec4 p=viewMatrix*vec4(iA.xyz,1.);vS=p.xyz*mat3(viewMatrix);p.xy+=mat2(k,s,-s,k)*position.xy*iA.w;gl_Position=projectionMatrix*p;}',
      fragmentShader: `varying vec2 u;varying vec4 c;varying float sr;varying vec3 vS;${SIS}
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      void main(){float r=length(u);float y=n(u*2.2+c.r*40.)*.6+n(u*5.+c.g*50.)*.4;float a=sr>.5?smoothstep(.75,.55,r+y*.5):smoothstep(1.,.1,r+(y-.5)*.8)*(.4+y);a*=c.a*(sr>.5?1.:smoothstep(1.,4.5,length(vS)));if(a<.004)discard;
      vec3 k=c.rgb;if(sr<.5)k*=.62+sisRenk(normalize(vS))*.9;gl_FragColor=vec4(mix(k,sisRenk(normalize(vS)),sisMiktar(vS)),a);}` });
    this.o = new THREE.Mesh(g, m); this.o.frustumCulled = false; this.o.renderOrder = 60;
  }
  at(x, y, z, vx, vy, vz, omur, boy, buyu, alfa, yer, renk, sert = 0) { const p = this.d[this.i = (this.i + 1) % this.N]; p.o = p.y = omur; p.x.set(x, y, z); p.v.set(vx, vy, vz); p.b = boy; p.bb = buyu; p.a = alfa; p.g = yer; p.c = renk; p.s = sert; p.r = Math.random() * 6.28; }
  adim(dt) {
    let j = 0; for (const p of this.d) {
      if (p.o <= 0) continue; p.o -= dt; p.v.y -= p.g * dt; p.x.addScaledVector(p.v, dt); if (!p.s) p.v.multiplyScalar(1 - Math.min(.9, dt * 1.4)); p.b += p.bb * dt; const k = 1 - p.o / p.y, a = p.a * Math.min(1, k * 7) * Math.min(1, (1 - k) * (p.s ? 6 : 1.6));
      this.A.setXYZW(j, p.x.x, p.x.y, p.x.z, p.b); this.C.setXYZW(j, p.c[0], p.c[1], p.c[2], Math.max(0, a)); this.D.setXY(j, p.r, p.s); j++;
    } this.o.geometry.instanceCount = j; this.A.needsUpdate = this.C.needsUpdate = this.D.needsUpdate = true;
  }
}

// ---- Son işlem: hız bulanıklığı, parlama, güneş ışınları, derinlik, renk
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class SonIslem {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.s = new THREE.Scene(); this.s.add(this.q);
    this.ornek = 2; this.hedefler(4, 4); this.onceki = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.ilk = true;
    const M = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false, toneMapped: false });
    this.parlak = M(`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i&1,i>>1)*2.-1.;c+=min(texture2D(t,u+o*p).rgb,vec3(6.));}c*=.25;gl_FragColor=vec4(c,max(0.,max(c.r,c.g)-1.));}`, { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.bul = M(`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec4 c=texture2D(t,u)*.227;c+=(texture2D(t,u+p*1.385)+texture2D(t,u-p*1.385))*.316;c+=(texture2D(t,u+p*3.23)+texture2D(t,u-p*3.23))*.0703;gl_FragColor=c;}`, { t: { value: null }, p: { value: new THREE.Vector2() } });
    this.isin = M(`varying vec2 u;uniform sampler2D t;uniform vec2 g;uniform float k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      void main(){vec2 d=(g-u)/22.;vec2 p=u+d*h(gl_FragCoord.xy);float s=0.,w=1.;for(int i=0;i<22;i++){vec3 c=texture2D(t,clamp(p,0.,1.)).rgb;s+=smoothstep(.75,2.4,dot(c,vec3(.33)))*w;w*=.955;p+=d;}gl_FragColor=vec4(vec3(s/14.*k),1.);}`, { t: { value: null }, g: { value: new THREE.Vector2() }, k: { value: 1 } });
    this.son = M(`varying vec2 u;uniform sampler2D t,b,g,z;uniform mat4 ters,onc;uniform float guc,zam,oran,kar,odak;uniform vec2 px;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 aces(vec3 x){const mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);x=a*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081);return clamp(b*x,0.,1.);}
      void main(){
        float dz=texture2D(z,u).r;vec4 m=texture2D(t,u);vec4 w=ters*vec4(vec3(u,dz)*2.-1.,1.);w/=w.w;vec4 o=onc*w;vec2 e=u-(o.xy/o.w*.5+.5);
        e*=guc;float L=length(e*vec2(oran,1.));e*=min(1.,.045/max(L,1e-5));
        vec3 c=m.rgb;float van=1.-m.a;
        if(van<.5&&L>.0012){float j=h(gl_FragCoord.xy+zam)-.5,a=1.;for(int i=0;i<8;i++){vec2 q=u+e*((float(i)+j)/7.-.5);vec4 s=texture2D(t,q);float k=step(.5,s.a);c+=s.rgb*k;a+=k;}c/=a;}
        vec4 bl=texture2D(b,u);
        float ln=.1*600./(600.-dz*(600.-.1));                       // doğrusal derinlik
        float bn=van>.5?0.:max(smoothstep(35.,170.,ln)*.62,smoothstep(3.6,1.2,ln)*.9*odak);
        vec2 kn=u-.5;bn=max(bn,smoothstep(.3,.75,length(kn))*.45*(1.-van)*odak);
        c=mix(c,bl.rgb,bn);
        c+=bl.rgb*bl.a*.22+bl.rgb*.045;
        c+=texture2D(g,u).r*vec3(1.,.76,.44)*.52;
        c*=1.02;c=aces(c*1.62);
        c=pow(c,vec3(1./2.2));
        float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(.012,.004,-.012)*(l-.35)*2.;
        c*=1.-smoothstep(.35,1.05,length(kn*vec2(1.1,1.)))*.42;c+=(h(gl_FragCoord.xy*.7+zam)-.5)*.022;c*=1.-kar;
        gl_FragColor=vec4(c,1.);}`, { t: { value: null }, b: { value: null }, g: { value: null }, z: { value: null }, ters: { value: new THREE.Matrix4() }, onc: { value: new THREE.Matrix4() }, guc: { value: .5 }, zam: { value: 0 }, oran: { value: 1 }, kar: { value: 0 }, odak: { value: 1 }, px: { value: new THREE.Vector2() } });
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
