import type { Settings } from '../settings';

type Ch = 'music' | 'env' | 'dialogue' | 'engine' | 'radio' | 'fx';

/** Tamamen prosedürel (özgün) ses: dosya gerektirmez. */
export class GameAudio {
  ctx: AudioContext | null = null;
  master!: GainNode;
  ch = {} as Record<Ch, GainNode>;
  noise!: AudioBuffer;
  engOsc: OscillatorNode[] = [];
  engGain!: GainNode;
  engFilter!: BiquadFilterNode;
  sirenOsc: OscillatorNode | null = null;
  sirenGain!: GainNode;
  ambGain!: GainNode;
  ambFilter!: BiquadFilterNode;
  musicT = 0;
  voiceT = 3;
  chord = 0;
  pad: OscillatorNode[] = [];
  padGain!: GainNode;
  vol: Settings | null = null;
  sirenOn = false;

  init() {
    if (this.ctx) { void this.ctx.resume(); return; }
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(ctx.destination);
      (['music', 'env', 'dialogue', 'engine', 'radio', 'fx'] as Ch[]).forEach((k) => { const g = ctx.createGain(); g.connect(this.master); this.ch[k] = g; });
      const len = ctx.sampleRate * 2;
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // ortam uğultusu
      const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
      this.ambFilter = ctx.createBiquadFilter(); this.ambFilter.type = 'lowpass'; this.ambFilter.frequency.value = 420;
      this.ambGain = ctx.createGain(); this.ambGain.gain.value = 0.2;
      src.connect(this.ambFilter).connect(this.ambGain).connect(this.ch.env); src.start();
      // motor
      this.engFilter = ctx.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 500;
      this.engGain = ctx.createGain(); this.engGain.gain.value = 0;
      for (const [type, mul] of [['sawtooth', 1], ['square', 0.5]] as [OscillatorType, number][]) {
        const o = ctx.createOscillator(); o.type = type; o.frequency.value = 50 * mul; o.connect(this.engFilter); o.start(); this.engOsc.push(o);
      }
      this.engFilter.connect(this.engGain).connect(this.ch.engine);
      // siren
      this.sirenGain = ctx.createGain(); this.sirenGain.gain.value = 0;
      const sf = ctx.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 2400;
      this.sirenOsc = ctx.createOscillator(); this.sirenOsc.type = 'sawtooth'; this.sirenOsc.frequency.value = 700;
      this.sirenOsc.connect(sf).connect(this.sirenGain).connect(this.ch.fx); this.sirenOsc.start();
      // müzik pedi
      this.padGain = ctx.createGain(); this.padGain.gain.value = 0.0;
      const pf = ctx.createBiquadFilter(); pf.type = 'lowpass'; pf.frequency.value = 900;
      for (let i = 0; i < 3; i++) { const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 110; o.detune.value = (i - 1) * 6; o.connect(pf); o.start(); this.pad.push(o); }
      pf.connect(this.padGain).connect(this.ch.music);
      if (this.vol) this.setVolumes(this.vol);
    } catch { this.ctx = null; }
  }

  setVolumes(s: Settings) {
    this.vol = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    (['music', 'env', 'dialogue', 'engine', 'radio', 'fx'] as Ch[]).forEach((k) => this.ch[k].gain.setTargetAtTime(s[k], t, 0.05));
  }

  update(dt: number, o: { speed: number; inCar: boolean; throttle: number; siren: boolean; indoors: boolean; playing: boolean }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    this.ambGain.gain.setTargetAtTime(o.indoors ? 0.07 : 0.2, t, 0.3);
    this.ambFilter.frequency.setTargetAtTime(o.indoors ? 260 : 460, t, 0.3);
    const sp = Math.abs(o.speed);
    const on = o.inCar && o.playing;
    this.engGain.gain.setTargetAtTime(on ? 0.16 + o.throttle * 0.1 : 0, t, 0.1);
    const f = 38 + sp * 3.2 + o.throttle * 8;
    this.engOsc[0].frequency.setTargetAtTime(f, t, 0.08);
    this.engOsc[1].frequency.setTargetAtTime(f * 0.5, t, 0.08);
    this.engFilter.frequency.setTargetAtTime(260 + sp * 22 + o.throttle * 200, t, 0.1);
    if (this.sirenOsc) {
      const wail = 780 + Math.sin(t * 2.6) * 420;
      this.sirenOsc.frequency.setTargetAtTime(wail, t, 0.03);
      this.sirenGain.gain.setTargetAtTime(o.siren && o.playing ? 0.12 : 0, t, 0.08);
    }
    // müzik
    this.padGain.gain.setTargetAtTime(o.playing ? 0.05 : 0.07, t, 1);
    this.musicT -= dt;
    if (this.musicT <= 0) {
      this.musicT = 7;
      const roots = [110, 87.3, 130.8, 98];
      const r = roots[this.chord++ % 4];
      [1, 1.5, 2].forEach((m, i) => this.pad[i].frequency.setTargetAtTime(r * m, t, 1.5));
    }
    // uzak sesler
    this.voiceT -= dt;
    if (this.voiceT <= 0 && o.playing) { this.voiceT = 4 + Math.random() * 7; this.voice(o.indoors ? 0.04 : 0.07); }
  }

  private burst(freq: number, q: number, dur: number, vol: number, ch: Ch, type: BiquadFilterType = 'bandpass', slide = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const s = ctx.createBufferSource(); s.buffer = this.noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    if (slide) f.frequency.linearRampToValueAtTime(freq + slide, ctx.currentTime + dur);
    const g = ctx.createGain(); const t = ctx.currentTime;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f).connect(g).connect(this.ch[ch]);
    s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  private tone(freq: number, dur: number, vol: number, ch: Ch, type: OscillatorType = 'sine', delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain(); const t = ctx.currentTime + delay;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ch[ch]); o.start(t); o.stop(t + dur + 0.05);
  }
  voice(v: number) {
    const base = 300 + Math.random() * 500;
    for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++) setTimeout(() => this.burst(base + Math.random() * 300, 3, 0.18, v, 'env'), i * 190);
  }
  step(run: boolean) { this.burst(180 + Math.random() * 60, 1.2, 0.09, run ? 0.35 : 0.22, 'fx'); }
  blip() { this.tone(170 + Math.random() * 150, 0.05, 0.06, 'dialogue', 'triangle'); }
  radio() { this.burst(2400, 0.7, 0.25, 0.25, 'radio'); this.tone(1200, 0.08, 0.07, 'radio', 'square', 0.02); this.tone(900, 0.1, 0.07, 'radio', 'square', 0.14); this.burst(1800, 0.6, 0.18, 0.18, 'radio', 'bandpass', 0); }
  crash(v = 1) { this.burst(120, 0.6, 0.35, 0.7 * v, 'fx', 'lowpass'); this.burst(900, 0.5, 0.15, 0.3 * v, 'fx'); }
  pickup() { this.tone(660, 0.12, 0.14, 'fx'); this.tone(990, 0.18, 0.14, 'fx', 'sine', 0.1); }
  click() { this.tone(520, 0.05, 0.09, 'fx', 'square'); }
  door() { this.burst(260, 0.8, 0.2, 0.4, 'fx', 'lowpass'); }
  success() { [523, 659, 784].forEach((f, i) => this.tone(f, 0.25, 0.12, 'fx', 'sine', i * 0.12)); }
  warn() { this.tone(220, 0.25, 0.14, 'fx', 'sawtooth'); }

  speak(text: string, vol: number) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'tr-TR'; u.volume = Math.min(1, vol);
      const v = window.speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith('tr'));
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch { /* sessiz */ }
  }
}
