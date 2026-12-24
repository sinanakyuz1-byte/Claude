// Tüm sesler anında üretilir: motor, çakıl, rüzgâr, kuş, çarpma, su
export class Ses {
  constructor() { this.acik = true; }
  baslat() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C(); this.ana = c.createGain(); this.ana.gain.value = this.acik ? .8 : 0; const k = c.createDynamicsCompressor(); this.ana.connect(k); k.connect(c.destination);
    const b = this.gur = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const G = (tip, f, q, g) => { const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(0, Math.random()); const l = c.createBiquadFilter(); l.type = tip; l.frequency.value = f; l.Q.value = q; const v = c.createGain(); v.gain.value = g; s.connect(l); l.connect(v); v.connect(this.ana); return { l, v }; };
    this.ruz = G('bandpass', 420, .5, .05); this.cak = G('bandpass', 900, .6, 0); this.su = G('highpass', 1800, .5, 0);
    const lp = this.mlp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = 1.2; const sh = c.createWaveShaper(), e = new Float32Array(257); for (let i = 0; i < 257; i++) e[i] = Math.tanh((i / 128 - 1) * 2.4); sh.curve = e; this.mg = c.createGain(); this.mg.gain.value = 0; sh.connect(lp); lp.connect(this.mg); this.mg.connect(this.ana);
    this.osc = [[.5, 'sawtooth', .5], [1, 'square', .28], [1.503, 'sawtooth', .16], [2.01, 'triangle', .3]].map(([o, t, g]) => { const s = c.createOscillator(); s.type = t; const v = c.createGain(); v.gain.value = g; s.connect(v); v.connect(sh); s.start(); return { s, o }; });
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 11; lg.gain.value = 3; lfo.connect(lg); this.osc.forEach(o => lg.connect(o.s.detune)); lfo.start(); this.dv = 750; this.kus = 1;
  }
  sesAc(a) { this.acik = a; if (this.c) this.ana.gain.setTargetAtTime(a ? .8 : 0, this.c.currentTime, .08); }
  adim(dt, hiz, gaz, yer, su, oyunda) {
    if (!this.c) return; const t = this.c.currentTime, S = (p, v, k = .06) => p.setTargetAtTime(v, t, k);
    const vit = hiz < 4 ? 0 : hiz < 8 ? 1 : hiz < 13 ? 2 : 3, or = [330, 215, 150, 112][vit]; this.dv += ((850 + hiz * or * .82 + gaz * 420) - this.dv) * Math.min(1, dt * 5);
    for (const o of this.osc) S(o.s.frequency, this.dv / 60 * 2 * o.o, .03); S(this.mlp.frequency, 190 + gaz * 520 + this.dv * .11); S(this.mg.gain, oyunda ? .13 + gaz * .12 : .035, .12);
    S(this.cak.v.gain, yer * Math.min(.22, hiz * .015)); S(this.cak.l.frequency, 500 + hiz * 55); S(this.su.v.gain, su * Math.min(.3, hiz * .035), .03); S(this.ruz.v.gain, .035 + hiz * .0035 + .015 * Math.sin(t * .4), .4);
    if ((this.kus -= dt) < 0) { this.kus = 1.2 + Math.random() * 4.5; const n = 2 + Math.random() * 5 | 0, f = 2300 + Math.random() * 2600, pan = this.c.createStereoPanner?.() ?? this.c.createGain(); if (pan.pan) pan.pan.value = Math.random() * 1.6 - .8; pan.connect(this.ana); for (let i = 0; i < n; i++) { const o = this.c.createOscillator(), g = this.c.createGain(), z = t + i * (.09 + Math.random() * .07); o.frequency.setValueAtTime(f, z); o.frequency.exponentialRampToValueAtTime(f * (.75 + Math.random() * .6), z + .07); g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(.022, z + .015); g.gain.exponentialRampToValueAtTime(.0004, z + .085); o.connect(g); g.connect(pan); o.start(z); o.stop(z + .1); } }
  }
  vur(g, f = 130) { if (!this.c) return; const t = this.c.currentTime, s = this.c.createBufferSource(), l = this.c.createBiquadFilter(), v = this.c.createGain(); s.buffer = this.gur; l.type = 'lowpass'; l.frequency.value = f * 4; v.gain.setValueAtTime(Math.min(.8, g), t); v.gain.exponentialRampToValueAtTime(.001, t + .25); s.connect(l); l.connect(v); v.connect(this.ana); s.start(t, Math.random()); s.stop(t + .3); }
  zil(n) { if (!this.c) return; n.forEach((f, i) => { const t = this.c.currentTime + i * .13, o = this.c.createOscillator(), g = this.c.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.0005, t + .5); o.connect(g); g.connect(this.ana); o.start(t); o.stop(t + .55); }); }
  korna() { if (!this.c) return; const t = this.c.currentTime; for (const f of [392, 494]) { const o = this.c.createOscillator(), g = this.c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.05, t); g.gain.setTargetAtTime(0, t + .32, .03); o.connect(g); g.connect(this.ana); o.start(t); o.stop(t + .6); } }
}
