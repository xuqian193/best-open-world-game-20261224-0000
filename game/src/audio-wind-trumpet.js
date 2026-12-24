// Generated sound only: wind bed, boot crunch, sled runners, ice crack,
// mammoth trumpet, discovery chime. No audio files, no network.
export class IceAudio {
  constructor() { this.ctx = null; this.muted = false; this.windGain = null; this.muteGain = null; }
  ensure() {
    if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    // Wind: filtered noise, slowly breathing.
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = last * 0.98 + (Math.random() * 2 - 1) * 0.02; data[i] = last * 3.2; }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass"; filter.frequency.value = 420; filter.Q.value = 0.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.05;
    this.muteGain = this.ctx.createGain();
    this.muteGain.gain.value = this.muted ? 0 : 1;
    src.connect(filter).connect(this.windGain).connect(this.muteGain).connect(this.ctx.destination);
    src.start();
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain).connect(this.windGain.gain);
    lfo.start();
  }
  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  noiseBurst(dur, freq, gain) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass"; filter.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t);
  }
  crunch() { this.noiseBurst(0.09, 900, 0.05); }
  crack() { this.noiseBurst(0.35, 1400, 0.22); this.tone(180, 0.3, "sine", 0.08, 60); }
  breakIce() { this.noiseBurst(0.8, 500, 0.3); this.tone(90, 0.9, "sine", 0.16, 38); }
  trumpet() { this.tone(146, 0.7, "sawtooth", 0.045, 196); this.tone(73, 0.7, "triangle", 0.07, 98); }
  chime() { this.tone(880, 0.5, "sine", 0.06); setTimeout(() => this.tone(1318, 0.6, "sine", 0.05), 130); }
  gate() { this.tone(523, 0.4, "triangle", 0.08); setTimeout(() => this.tone(784, 0.55, "triangle", 0.08), 160); }
  toggleMute() {
    this.muted = !this.muted;
    if (this.muteGain) this.muteGain.gain.value = this.muted ? 0 : 1;
    return this.muted;
  }
}
