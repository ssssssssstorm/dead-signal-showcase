'use strict';
// ===== Procedural WebAudio sound: ambience (wind, crickets, campfire, water, music pad) + SFX. Live or offline. =====
class SoundEngine {
  constructor(ac, seed = 7, offline = false) {
    this.ac = ac; this.offline = offline; this.r = R.make(seed); this.ambUntil = 0; const sr = ac.sampleRate;
    this.master = ac.createGain(); this.master.gain.value = 0.8;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.25; this.master.connect(comp); comp.connect(ac.destination);
    const irLen = Math.floor(sr * 2.6), ir = ac.createBuffer(2, irLen, sr), rr = mulberry32(seed + 1);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < irLen; i++) d[i] = (rr() * 2 - 1) * Math.pow(1 - i / irLen, 3) * (i < sr * 0.01 ? i / (sr * 0.01) : 1); }
    this.rev = ac.createConvolver(); this.rev.buffer = ir; const rg = ac.createGain(); rg.gain.value = 0.45; this.rev.connect(rg); rg.connect(this.master);
    const nLen = sr * 6; this.noise = ac.createBuffer(1, nLen, sr); const nd = this.noise.getChannelData(0), nr = mulberry32(seed + 2); for (let i = 0; i < nLen; i++) nd[i] = nr() * 2 - 1;
    const loop = () => { const s = ac.createBufferSource(); s.buffer = this.noise; s.loop = true; s.start(0, this.r() * 5); return s; };
    // wind
    this.windF = ac.createBiquadFilter(); this.windF.type = 'bandpass'; this.windF.frequency.value = 420; this.windF.Q.value = 0.6; this.windG = ac.createGain(); this.windG.gain.value = 0.07;
    loop().connect(this.windF); this.windF.connect(this.windG); this.windG.connect(this.master);
    const wl = ac.createOscillator(); wl.frequency.value = 0.07; const wlg = ac.createGain(); wlg.gain.value = 160; wl.connect(wlg); wlg.connect(this.windF.frequency); wl.start(0);
    // fire bed (low rumble + hiss)
    const ff = ac.createBiquadFilter(); ff.type = 'lowpass'; ff.frequency.value = 520; this.fireG = ac.createGain(); this.fireG.gain.value = 0; this.fireP = ac.createStereoPanner(); loop().connect(ff); ff.connect(this.fireG); this.fireG.connect(this.fireP); this.fireP.connect(this.master);
    // water lapping
    const wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 600; wf.Q.value = 0.8; this.waterG = ac.createGain(); this.waterG.gain.value = 0; this.waterP = ac.createStereoPanner(); const wmod = ac.createGain(); wmod.gain.value = 1;
    loop().connect(wf); wf.connect(wmod); wmod.connect(this.waterG); this.waterG.connect(this.waterP); this.waterP.connect(this.master);
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.3; const lfoG = ac.createGain(); lfoG.gain.value = 0.6; lfo.connect(lfoG); lfoG.connect(wmod.gain); lfo.start(0);
    // music bus
    this.mus = ac.createGain(); this.mus.gain.value = 0.11; const mlp = ac.createBiquadFilter(); mlp.type = 'lowpass'; mlp.frequency.value = 1400; this.mus.connect(mlp); mlp.connect(this.master); const ms = ac.createGain(); ms.gain.value = 0.6; this.mus.connect(ms); ms.connect(this.rev);
    this.amb = { fire: 0, water: 0, night: 0.5, inside: 0, barrel: 0, firePan: 0, waterPan: 0 };
  }
  now(t) { return this.offline ? t : this.ac.currentTime + 0.02; }
  resume() { if (this.ac.state === 'suspended') this.ac.resume(); }
  ambience(a, t) { const w = this.offline ? t : this.ac.currentTime; this.amb = a;
    this.windG.gain.setTargetAtTime((0.05 + 0.04 * a.night) * (a.inside ? 0.4 : 1), w, 0.4);
    this.fireG.gain.setTargetAtTime(0.16 * Math.max(a.fire, a.barrel * 0.6) * (a.inside ? 0.4 : 1), w, 0.3); this.fireP.pan.setTargetAtTime(a.fire > a.barrel ? -a.firePan * 0.7 : 0, w, 0.3);
    this.waterG.gain.setTargetAtTime(0.14 * a.water, w, 0.4); this.waterP.pan.setTargetAtTime(-a.waterPan * 0.7, w, 0.4);
    if (!this.offline) this.scheduleAmbient(this.ac.currentTime, this.ac.currentTime + 1.2, () => this.amb); }
  scheduleAmbient(t0, t1, ambAt) {
    const r = this.r; let t = Math.max(t0, this.ambUntil);
    while (t < t1) {
      const a = ambAt(t), dt = 0.05;
      // fire crackles
      const fk = Math.max(a.fire, a.barrel * 0.6) * (a.inside ? 0.4 : 1);
      if (r() < fk * 0.55) { const b = this.bus(t, (0.15 + r() * 0.35) * fk, (a.fire > a.barrel ? -a.firePan * 0.6 : 0) + (r() - 0.5) * 0.3, 0.08); this.burst(t, 0.006 + r() * 0.02, 'highpass', 1500 + r() * 3000, 0.7, b, 0.8, 0.001); if (r() < 0.2) this.burst(t + 0.01, 0.05, 'bandpass', 700, 2, b, 0.3); }
      // crickets (night)
      if (r() < 0.06 * a.night * (a.inside ? 0.3 : 1)) { const f = 4200 + r() * 900, pan = (r() - 0.5) * 1.6, b = this.bus(t, 0.05 + r() * 0.05, pan, 0.25); const n = 3 + Math.floor(r() * 4); for (let i = 0; i < n; i++) this.tone('sine', t + i * 0.055, 0.035, f, f, b, 0.5, 0.004); }
      t += dt;
    }
    // music: one chord every 8 s, plus sparse plucks
    const bar = 8, prog = [[220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7], [164.8, 207.7, 246.9]];
    let k = Math.ceil(this.ambUntilMusic === undefined ? t0 / bar : this.ambUntilMusic);
    while (k * bar < t1) { const w = k * bar, ch = prog[k % 4]; for (const f of ch) { for (const det of [-3, 3]) { const o = this.ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f / 2; o.detune.value = det; const lp = this.ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; const g = this.ac.createGain(); g.gain.setValueAtTime(0.0001, w); g.gain.linearRampToValueAtTime(0.06, w + 2.5); g.gain.setValueAtTime(0.06, w + 5.5); g.gain.linearRampToValueAtTime(0.0001, w + 8.6); o.connect(lp); lp.connect(g); g.connect(this.mus); o.start(w); o.stop(w + 8.8); } }
      const pent = [440, 523.3, 587.3, 659.3, 784, 880]; for (let i = 0; i < 4; i++) if (r() < 0.6) { const f = pent[Math.floor(r() * pent.length)] * (k % 4 === 1 ? 0.8909 : 1), tt = w + 1 + i * 1.7 + r() * 0.3; this.tone('triangle', tt, 1.6, f, f, this.mus, 0.35, 0.004); this.tone('sine', tt, 1.2, f * 2, f * 2, this.mus, 0.08, 0.004); }
      k++; }
    this.ambUntilMusic = k; this.ambUntil = Math.max(this.ambUntil, t1);
  }
  bus(when, vol, pan = 0, rev = 0.15) { const g = this.ac.createGain(); g.gain.value = vol; const p = this.ac.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(this.master); if (rev > 0) { const s = this.ac.createGain(); s.gain.value = rev; p.connect(s); s.connect(this.rev); } return g; }
  env(param, when, a, d, peak, hold = 0) { param.setValueAtTime(0.0001, when); param.linearRampToValueAtTime(peak, when + a); if (hold) param.setValueAtTime(peak, when + a + hold); param.exponentialRampToValueAtTime(0.0001, when + a + hold + d); }
  tone(type, when, dur, f0, f1, dest, peak = 1, a = 0.005) { const o = this.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, when); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, when + dur); const g = this.ac.createGain(); this.env(g.gain, when, a, Math.max(0.01, dur - a), peak); o.connect(g); g.connect(dest); o.start(when); o.stop(when + dur + 0.05); return o; }
  burst(when, dur, filt, freq, q, dest, peak = 1, a = 0.003) { const s = this.ac.createBufferSource(); s.buffer = this.noise; const f = this.ac.createBiquadFilter(); f.type = filt; f.frequency.value = freq; f.Q.value = q; const g = this.ac.createGain(); this.env(g.gain, when, a, Math.max(0.01, dur - a), peak); s.connect(f); f.connect(g); g.connect(dest); s.start(when, this.r() * 5, dur + 0.1); return f; }
  voice(when, f0, f1, dur, formants, dest, peak = 0.6, type = 'sawtooth') { const o = this.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, when); o.frequency.linearRampToValueAtTime(f1, when + dur); const g = this.ac.createGain(); this.env(g.gain, when, 0.04, dur, peak); for (const [f, q, k] of formants) { const bp = this.ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const gg = this.ac.createGain(); gg.gain.value = k; o.connect(bp); bp.connect(gg); gg.connect(g); } g.connect(dest); o.start(when); o.stop(when + dur + 0.1); }
  event(e) { this.play(e, this.now(e.t)); }
  play(e, w) {
    const r = this.r, o = e.o || {}, pan = (e.pan || 0) * 0.8, vol = e.vol === undefined ? 1 : e.vol;
    switch (e.name) {
      case 'step': { const s = o.surf, k = (o.run ? 1.2 : 1) * (0.8 + r() * 0.3), p = 0.9 + r() * 0.2, b = this.bus(w, 0.5 * k, 0, 0.04);
        if (s === 'grass') { this.burst(w, 0.08, 'bandpass', 2400 * p, 0.7, b, 0.2); this.burst(w, 0.05, 'lowpass', 380, 0.7, b, 0.14); }
        else if (s === 'road') { this.burst(w, 0.05, 'bandpass', 1500 * p, 1.4, b, 0.2); this.tone('sine', w, 0.06, 120 * p, 60, b, 0.22); this.burst(w, 0.06, 'highpass', 4500, 0.6, b, 0.06); }
        else if (s === 'dirt') { this.burst(w, 0.08, 'lowpass', 900 * p, 0.7, b, 0.3); this.tone('sine', w, 0.07, 90 * p, 50, b, 0.2); }
        else { this.tone('sine', w, 0.12, 180 * p, 160 * p, b, 0.24); this.burst(w, 0.04, 'bandpass', 1000, 1.2, b, 0.14); } break; }
      case 'swing': { const b = this.bus(w, 0.6, pan, 0.05); const f = this.burst(w, 0.2, 'bandpass', 600, 1.2, b, 0.5, 0.05); f.frequency.exponentialRampToValueAtTime(2400, w + 0.18); break; }
      case 'hit': case 'hitAnimal': { const b = this.bus(w, 0.8 * Math.max(0.4, vol), pan, 0.1); this.tone('sine', w, 0.14, 160, 50, b, 0.8); this.burst(w, 0.08, 'lowpass', 1200, 0.8, b, 0.6); if (e.name === 'hitAnimal') this.voice(w + 0.02, 380, 260, 0.18, [[800, 4, 1], [1500, 5, 0.5]], b, 0.25); break; }
      case 'shot': { const b = this.bus(w, 0.9 * Math.max(0.35, vol), pan, 0.45); this.burst(w, 0.25, 'lowpass', 2400, 0.6, b, 1, 0.001); this.tone('sine', w, 0.16, 140, 40, b, 0.9, 0.001); this.burst(w, 0.06, 'highpass', 3000, 0.5, b, 0.7, 0.001); break; }
      case 'hurt': { const b = this.bus(w, 0.6, 0, 0.1); this.voice(w, 220, 160, 0.22, [[700, 5, 1], [1200, 6, 0.6]], b, 0.45); this.tone('sine', w, 0.12, 110, 60, b, 0.5); break; }
      case 'growl': { const b = this.bus(w, 0.7 * Math.max(0.3, vol), pan, 0.3); const k = o.key; const f = k === 'boss' ? 55 : k === 'zombie' ? 90 : 75; this.voice(w, f, f * 0.8, k === 'boss' ? 1.3 : 0.8, [[300, 3, 1], [650, 4, 0.7], [1100, 5, 0.3]], b, 0.5); this.burst(w, 0.6, 'bandpass', 400, 1, b, 0.18, 0.1); break; }
      case 'roar': { const b = this.bus(w, 0.6 * Math.max(0.3, vol), pan, 0.3); const k = o.key; if (k === 'wolf') { this.voice(w, 300, 420, 0.25, [[900, 4, 1], [1800, 5, 0.4]], b, 0.4); this.voice(w + 0.28, 320, 260, 0.2, [[900, 4, 1]], b, 0.35); } else if (k === 'boar') { for (let i = 0; i < 3; i++) this.voice(w + i * 0.12, 160, 120, 0.1, [[600, 3, 1], [1400, 4, 0.5]], b, 0.45); } else { this.voice(w, k === 'bear' ? 90 : 120, k === 'bear' ? 70 : 80, 0.9, [[400, 2.5, 1], [800, 3, 0.6], [1600, 4, 0.2]], b, 0.6); this.burst(w, 0.8, 'bandpass', 700, 0.8, b, 0.2, 0.1); } break; }
      case 'die': { const b = this.bus(w, 0.6 * Math.max(0.3, vol), pan, 0.3); this.voice(w, 180, 70, 0.6, [[500, 3, 1], [900, 4, 0.4]], b, 0.4); this.tone('sine', w + 0.2, 0.2, 90, 40, b, 0.5); break; }
      case 'coin': { const b = this.bus(w, 0.4, 0, 0.2); this.tone('square', w, 0.08, 1320, 1320, b, 0.15); this.tone('square', w + 0.07, 0.18, 1760, 1760, b, 0.15); this.tone('sine', w, 0.3, 2640, 2640, b, 0.1); break; }
      case 'quest': { const b = this.bus(w, 0.45, 0, 0.35); [523.3, 659.3, 784, 1046.5].forEach((f, i) => { this.tone('triangle', w + i * 0.09, 0.5, f, f, b, 0.4); this.tone('sine', w + i * 0.09, 0.6, f * 2, f * 2, b, 0.1); }); break; }
      case 'pickup': { const b = this.bus(w, 0.4, pan, 0.2); this.tone('triangle', w, 0.12, 880, 1320, b, 0.4); this.tone('sine', w + 0.06, 0.2, 1760, 1760, b, 0.15); break; }
      case 'chest': { const b = this.bus(w, 0.6, pan, 0.2); const c = this.ac.createOscillator(); c.type = 'sawtooth'; c.frequency.setValueAtTime(130, w); c.frequency.linearRampToValueAtTime(95, w + 0.4); const f = this.ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; f.Q.value = 6; const g = this.ac.createGain(); this.env(g.gain, w, 0.05, 0.4, 0.2); c.connect(f); f.connect(g); g.connect(b); c.start(w); c.stop(w + 0.5); this.tone('sine', w + 0.42, 0.1, 160, 90, b, 0.5); break; }
      case 'cast': { const b = this.bus(w, 0.5, pan, 0.2); const f = this.burst(w, 0.3, 'bandpass', 2000, 2, b, 0.3, 0.05); f.frequency.exponentialRampToValueAtTime(500, w + 0.3); this.burst(w + 0.5, 0.15, 'lowpass', 900, 0.8, b, 0.4); break; }
      case 'splash': case 'water': { const b = this.bus(w, 0.6 * Math.max(0.4, vol), pan, 0.3); for (let i = 0; i < (e.name === 'water' ? 14 : 5); i++) this.burst(w + i * 0.04 + r() * 0.03, 0.06, 'bandpass', 900 + r() * 1800, 1.5, b, 0.3); this.tone('sine', w, 0.1, 500, 1100, b, 0.2); break; }
      case 'reel': { const b = this.bus(w, 0.4, pan, 0.1); for (let i = 0; i < 10; i++) this.burst(w + i * 0.03, 0.015, 'highpass', 3000, 1, b, 0.4); this.tone('triangle', w + 0.3, 0.3, 660, 990, b, 0.3); break; }
      case 'moo': { const b = this.bus(w, 0.7 * Math.max(0.4, vol), pan, 0.3); this.voice(w, 120, 105, 1.1, [[400, 3, 1], [800, 4, 0.5], [2400, 6, 0.1]], b, 0.5); break; }
      case 'bark': { const b = this.bus(w, 0.6 * Math.max(0.4, vol), pan, 0.25); for (let i = 0; i < 2; i++) { this.voice(w + i * 0.22, 420, 300, 0.12, [[900, 3, 1], [1800, 4, 0.5]], b, 0.5); this.burst(w + i * 0.22, 0.08, 'bandpass', 1200, 1, b, 0.2); } break; }
      case 'meow': { const b = this.bus(w, 0.5 * Math.max(0.4, vol), pan, 0.25); this.voice(w, 600, 900, 0.18, [[1200, 5, 1], [2600, 6, 0.4]], b, 0.35, 'triangle'); this.voice(w + 0.18, 900, 520, 0.3, [[1000, 5, 1], [2400, 6, 0.4]], b, 0.35, 'triangle'); break; }
      case 'talk': { const b = this.bus(w, 0.35, 0, 0.1); this.tone('triangle', w, 0.06, 520, 620, b, 0.3); break; }
      case 'blip': { const b = this.bus(w, 0.12, 0, 0); this.tone('square', w, 0.025, 380 + r() * 140, 0, b, 0.2); break; }
      case 'click': case 'open': case 'equip': { const b = this.bus(w, 0.35, 0, 0.05); this.burst(w, 0.02, 'bandpass', e.name === 'open' ? 1400 : 2800, 2, b, 0.6); if (e.name === 'equip') this.tone('square', w + 0.03, 0.05, 260, 180, b, 0.2); if (e.name === 'open') this.burst(w + 0.03, 0.12, 'lowpass', 700, 1, b, 0.3); break; }
      case 'heal': { const b = this.bus(w, 0.4, 0, 0.3); this.tone('sine', w, 0.4, 440, 880, b, 0.35); this.tone('triangle', w + 0.1, 0.4, 660, 1320, b, 0.2); break; }
      case 'trash': case 'deny': { const b = this.bus(w, 0.4, 0, 0.05); this.tone('square', w, 0.12, 220, 140, b, 0.2); break; }
      case 'paper': { const b = this.bus(w, 0.4, 0, 0.1); for (let i = 0; i < 6; i++) this.burst(w + i * 0.03, 0.05, 'highpass', 2500 + r() * 2000, 0.5, b, 0.3); break; }
      case 'pick': { const b = this.bus(w, 0.5, pan, 0.1); this.burst(w, 0.1, 'bandpass', 1800, 1, b, 0.3); this.tone('triangle', w + 0.05, 0.12, 700, 1050, b, 0.25); break; }
      case 'owl': { const b = this.bus(w, 0.25 * Math.max(0.3, vol), pan, 0.6); for (const [d, f] of [[0, 400], [0.45, 380], [0.75, 400]]) this.voice(w + d, f, f * 0.94, 0.28, [[f, 6, 1], [f * 2, 6, 0.2]], b, 0.4, 'sine'); break; }
      case 'howl': { const b = this.bus(w, 0.2 * Math.max(0.3, vol), pan, 0.8); this.voice(w, 380, 560, 0.8, [[700, 4, 1], [1400, 5, 0.3]], b, 0.35, 'triangle'); this.voice(w + 0.8, 560, 420, 1.4, [[700, 4, 1], [1400, 5, 0.3]], b, 0.35, 'triangle'); break; }
      case 'cavewind': { const b = this.bus(w, 0.5, pan, 0.6); const f = this.burst(w, 2.2, 'bandpass', 200, 2, b, 0.5, 0.6); f.frequency.linearRampToValueAtTime(380, w + 2); this.voice(w + 0.5, 60, 50, 1.5, [[250, 2, 1]], b, 0.3); break; }
    }
  }
}
function audioBufferToWav(buf) {
  const ch = buf.numberOfChannels, sr = buf.sampleRate, n = buf.length, out = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); out.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, ch, true); out.setUint32(24, sr, true); out.setUint32(28, sr * ch * 2, true); out.setUint16(32, ch * 2, true); out.setUint16(34, 16, true); ws(36, 'data'); out.setUint32(40, n * ch * 2, true);
  const data = []; for (let c = 0; c < ch; c++) data.push(buf.getChannelData(c));
  let o = 44; for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = clamp(data[c][i], -1, 1); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
  return new Uint8Array(out.buffer);
}
