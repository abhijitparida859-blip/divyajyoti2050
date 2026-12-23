/**
 * Zero-Dependency 100% Offline Vedic Audio Synthesizer
 * Uses Web Audio API to create authentic soundscapes without requiring MP3 downloads
 */
class MeditationSynthesizer {
  private ctx: AudioContext | null = null;
  private omOscs: OscillatorNode[] = [];
  private omGain: GainNode | null = null;
  private binauralLeft: OscillatorNode | null = null;
  private binauralRight: OscillatorNode | null = null;
  private binauralGain: GainNode | null = null;
  private isPlayingOm: boolean = false;
  private isPlayingBinaural: boolean = false;

  private initContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Plays a resonant Temple Bell / Singing Bowl Chime (e.g. for Mala 108 or ending timer)
   */
  public playTempleChime(freq: number = 432) {
    this.initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    // Subtle natural overtone
    const overtone = this.ctx.createOscillator();
    const overtoneGain = this.ctx.createGain();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.76, this.ctx.currentTime);

    gain.gain.setValueAtTime(0.4, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 3.5);

    overtoneGain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    overtoneGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 2.0);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    gain.connect(this.ctx.destination);
    overtoneGain.connect(this.ctx.destination);

    osc.start();
    overtone.start();
    osc.stop(this.ctx.currentTime + 3.6);
    overtone.stop(this.ctx.currentTime + 2.1);
  }

  /**
   * Subtle mala bead clicking sound for tactile feedback
   */
  public playBeadClick() {
    this.initContext();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.06);
  }

  /**
   * Cosmic 136.1 Hz Vedic Om Drone with soft tanpura-inspired fifth & octave harmonics
   */
  public toggleOmDrone(volume: number = 0.3): boolean {
    this.initContext();
    if (!this.ctx) return false;

    if (this.isPlayingOm) {
      const oscs = [...this.omOscs];
      const g = this.omGain;
      if (g) {
        try { g.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.75); } catch { /* ignore */ }
      }
      setTimeout(() => {
        oscs.forEach(o => { try { o.stop(); } catch { /* ignore */ } try { o.disconnect(); } catch { /* ignore */ } });
        try { g?.disconnect(); } catch { /* ignore */ }
      }, 800);
      this.omOscs = [];
      this.omGain = null;
      this.isPlayingOm = false;
      return false;
    } else {
      const t = this.ctx.currentTime;
      const master = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, t);

      master.gain.setValueAtTime(0.0001, t);
      master.gain.linearRampToValueAtTime(Math.max(0.02, volume), t + 1.4);
      filter.connect(master);
      master.connect(this.ctx.destination);

      const partials: [number, number][] = [
        [136.1, 0.72],   // Sadja fundamental
        [204.15, 0.16],  // Soft Panchama fifth
        [272.2, 0.12],   // Warm upper octave
      ];
      const oscs: OscillatorNode[] = [];
      for (const [hz, weight] of partials) {
        const osc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(hz, t);
        subGain.gain.setValueAtTime(weight, t);
        osc.connect(subGain);
        subGain.connect(filter);
        osc.start();
        oscs.push(osc);
      }

      this.omOscs = oscs;
      this.omGain = master;
      this.isPlayingOm = true;
      return true;
    }
  }

  public setOmVolume(volume: number) {
    if (!this.ctx || !this.omGain || !this.isPlayingOm) return;
    try {
      this.omGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.omGain.gain.linearRampToValueAtTime(Math.max(0.02, volume), this.ctx.currentTime + 0.08);
    } catch { /* ignore */ }
  }

  /**
   * 432 Hz Binaural Beat with 7.83 Hz Earth Schumann Resonance
   */
  public toggleBinauralBeats(volume: number = 0.25): boolean {
    this.initContext();
    if (!this.ctx) return false;

    if (this.isPlayingBinaural) {
      if (this.binauralGain) {
        this.binauralGain.gain.linearRampToValueAtTime(0.0001, this.ctx.currentTime + 0.8);
      }
      setTimeout(() => {
        this.binauralLeft?.stop();
        this.binauralRight?.stop();
        this.binauralLeft?.disconnect();
        this.binauralRight?.disconnect();
        this.binauralLeft = null;
        this.binauralRight = null;
        this.binauralGain = null;
      }, 850);
      this.isPlayingBinaural = false;
      return false;
    } else {
      const merger = this.ctx.createChannelMerger(2);
      this.binauralGain = this.ctx.createGain();

      this.binauralLeft = this.ctx.createOscillator();
      this.binauralRight = this.ctx.createOscillator();

      const baseFreq = 432;
      const beatFreq = 7.83; // Theta / Schumann

      this.binauralLeft.type = 'sine';
      this.binauralLeft.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);

      this.binauralRight.type = 'sine';
      this.binauralRight.frequency.setValueAtTime(baseFreq + beatFreq, this.ctx.currentTime);

      this.binauralLeft.connect(merger, 0, 0);
      this.binauralRight.connect(merger, 0, 1);

      this.binauralGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.binauralGain.gain.linearRampToValueAtTime(volume, this.ctx.currentTime + 1.5);

      merger.connect(this.binauralGain);
      this.binauralGain.connect(this.ctx.destination);

      this.binauralLeft.start();
      this.binauralRight.start();
      this.isPlayingBinaural = true;
      return true;
    }
  }

  private fadeTimer: ReturnType<typeof setTimeout> | null = null;

  public stopAll() {
    if (this.fadeTimer !== null) clearTimeout(this.fadeTimer);
    this.fadeTimer = null;
    if (this.isPlayingOm) this.toggleOmDrone();
    if (this.isPlayingBinaural) this.toggleBinauralBeats();
    this.stopTone();
    this.stopAmbient();
  }

  /**
   * 2nd-Layer Offline Ambient Nature & Temple Soundscapes (Zero MP3 / Zero Server Cost)
   * Synthesized via procedural Pink/Brown Noise + BiquadFilter + Slow LFO or Harmonic Tanpura/Bowl
   */
  private ambientNodes: AudioNode[] = [];
  private ambientSources: (AudioScheduledSourceNode | OscillatorNode | AudioBufferSourceNode)[] = [];
  private ambientGain: GainNode | null = null;
  private activeAmbientId: string | null = null;

  public isAmbientActive(id?: string): boolean {
    return this.ambientGain !== null && (id === undefined || this.activeAmbientId === id);
  }

  public getActiveAmbientId(): string | null {
    return this.activeAmbientId;
  }

  public playAmbient(id: 'rain' | 'ganga' | 'forest' | 'tanpura' | 'bowl', volume: number = 0.25): boolean {
    this.initContext();
    if (!this.ctx) return false;
    // A sound begun while the old ones fade out must not be stopped with them
    if (this.fadeTimer !== null) this.stopAll();
    if (this.activeAmbientId === id) {
      this.stopAmbient();
      return false;
    }
    this.stopAmbient();
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t);
    master.gain.linearRampToValueAtTime(Math.max(0.02, volume), t + 1.4);
    master.connect(ctx.destination);
    this.ambientGain = master;
    this.activeAmbientId = id;

    const buildPinkBuffer = (seconds: number, brown: boolean) => {
      const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
      const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buffer.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          if (brown) {
            lastOut = (lastOut + 0.02 * white) / 1.02;
            data[i] = lastOut * 2.6;
          } else {
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            data[i] = (b0 + b1 + b2 + b3 + white * 0.12) * 0.14;
          }
        }
      }
      return buffer;
    };

    if (id === 'rain' || id === 'ganga' || id === 'forest') {
      const src = ctx.createBufferSource();
      src.buffer = buildPinkBuffer(4, id === 'ganga');
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = id === 'forest' ? 'bandpass' : 'lowpass';
      filter.frequency.setValueAtTime(id === 'rain' ? 1450 : id === 'ganga' ? 420 : 540, t);
      if (id === 'forest') filter.Q.setValueAtTime(1.1, t);

      // Gentle slow wave LFO so river/breeze/rain feels organic rather than static noise
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(id === 'ganga' ? 0.14 : id === 'forest' ? 0.11 : 0.22, t);
      lfoGain.gain.setValueAtTime(id === 'rain' ? 280 : id === 'ganga' ? 160 : 210, t);
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      const post = ctx.createGain();
      post.gain.setValueAtTime(id === 'rain' ? 0.85 : id === 'ganga' ? 1.05 : 0.95, t);
      src.connect(filter);
      filter.connect(post);
      post.connect(master);

      src.start();
      lfo.start();
      this.ambientSources.push(src, lfo);
      this.ambientNodes.push(filter, lfoGain, post, master);
      return true;
    }

    if (id === 'tanpura') {
      // Classic Pa-Sa-Sa-Sa Vedic Tanpura harmonic bed (Dha/Pa resonance on C# 136.1 Hz)
      const strings: [number, OscillatorType, number][] = [
        [204.15, 'triangle', 0.22], // Pa
        [272.2, 'sine', 0.30],      // Upper Sa
        [272.55, 'sine', 0.26],     // Jivari shimmer detuned Sa
        [136.1, 'sine', 0.40],      // Kharaja deep Sa
      ];
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1100, t);
      lp.connect(master);
      this.ambientNodes.push(lp, master);
      for (const [hz, type, weight] of strings) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(hz, t);
        g.gain.setValueAtTime(weight, t);
        osc.connect(g);
        g.connect(lp);
        osc.start();
        this.ambientSources.push(osc);
        this.ambientNodes.push(g);
      }
      return true;
    }

    // id === 'bowl' (Himalayan Bronze Bowl Overtones)
    const partials: [number, number][] = [
      [220.0, 0.45],
      [440.5, 0.22],
      [607.2, 0.12],
      [882.0, 0.06],
    ];
    this.ambientNodes.push(master);
    for (const [hz, w] of partials) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(w, t);
      osc.connect(g);
      g.connect(master);
      osc.start();
      this.ambientSources.push(osc);
      this.ambientNodes.push(g);
    }
    return true;
  }

  public setAmbientVolume(volume: number) {
    if (!this.ctx || !this.ambientGain) return;
    try {
      this.ambientGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.ambientGain.gain.linearRampToValueAtTime(Math.max(0.02, volume), this.ctx.currentTime + 0.08);
    } catch { /* ignore */ }
  }

  public stopAmbient() {
    if (!this.ctx || (this.ambientSources.length === 0 && !this.ambientGain)) {
      this.ambientSources = [];
      this.ambientNodes = [];
      this.ambientGain = null;
      this.activeAmbientId = null;
      return;
    }
    const t = this.ctx.currentTime;
    try { this.ambientGain?.gain.linearRampToValueAtTime(0.0001, t + 0.6); } catch { /* ignore */ }
    const srcs = [...this.ambientSources];
    const nodes = [...this.ambientNodes];
    setTimeout(() => {
      srcs.forEach(s => { try { s.stop(); } catch { /* ignore */ } try { s.disconnect(); } catch { /* ignore */ } });
      nodes.forEach(n => { try { n.disconnect(); } catch { /* ignore */ } });
    }, 700);
    this.ambientSources = [];
    this.ambientNodes = [];
    this.ambientGain = null;
    this.activeAmbientId = null;
  }

  /**
   * Gentle Sleep Auto-Fade at end of Yoga Nidra / Sleep Meditation timers
   */
  public fadeAllAndStop(fadeSeconds: number = 10) {
    if (!this.ctx) {
      this.stopAll();
      return;
    }
    const t = this.ctx.currentTime;
    const rampEnd = t + Math.max(2, fadeSeconds);
    try { this.toneGain?.gain.linearRampToValueAtTime(0.0001, rampEnd); } catch { /* ignore */ }
    try { this.omGain?.gain.linearRampToValueAtTime(0.0001, rampEnd); } catch { /* ignore */ }
    try { this.ambientGain?.gain.linearRampToValueAtTime(0.0001, rampEnd); } catch { /* ignore */ }
    this.fadeTimer = setTimeout(() => {
      this.stopAll();
    }, Math.max(2000, fadeSeconds * 1000 + 250));
  }

  private toneOsc: OscillatorNode[] = [];
  private toneGain: GainNode | null = null;
  private activeToneId: string | null = null;
  public isToneActive(id?: string): boolean {
    return this.toneGain !== null && (id === undefined || this.activeToneId === id);
  }

  public playTone(id: string, carrierHz: number, beatHz?: number, volume: number = 0.3): boolean {
    this.initContext();
    if (!this.ctx) return false;
    if (this.fadeTimer !== null) this.stopAll();
    if (this.activeToneId === id) { this.stopTone(); return false; }
    this.stopTone();
    const t = this.ctx.currentTime;
    this.toneGain = this.ctx.createGain();
    this.toneGain.gain.setValueAtTime(0.0001, t);
    this.toneGain.gain.linearRampToValueAtTime(volume, t + 1.2);
    this.toneGain.connect(this.ctx.destination);
    if (beatHz && beatHz > 0) {
      const merger = this.ctx.createChannelMerger(2);
      merger.connect(this.toneGain);
      const l = this.ctx.createOscillator();
      const r = this.ctx.createOscillator();
      l.type = 'sine'; r.type = 'sine';
      l.frequency.setValueAtTime(carrierHz, t);
      r.frequency.setValueAtTime(carrierHz + beatHz, t);
      l.connect(merger, 0, 0); r.connect(merger, 0, 1);
      l.start(); r.start();
      this.toneOsc.push(l, r);
    } else {
      const o = this.ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(carrierHz, t);
      o.connect(this.toneGain);
      o.start();
      this.toneOsc.push(o);
      // Warm gentle octave overtone so deep sub-bass carriers remain audible on compact speakers
      if (carrierHz < 220) {
        const h = this.ctx.createOscillator();
        const hGain = this.ctx.createGain();
        h.type = 'sine';
        h.frequency.setValueAtTime(carrierHz * 2, t);
        hGain.gain.setValueAtTime(0.1, t);
        h.connect(hGain);
        hGain.connect(this.toneGain);
        h.start();
        this.toneOsc.push(h);
      }
    }
    this.activeToneId = id;
    return true;
  }

  public setToneVolume(volume: number) {
    if (!this.ctx || !this.toneGain) return;
    try {
      this.toneGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.toneGain.gain.linearRampToValueAtTime(Math.max(0.02, volume), this.ctx.currentTime + 0.08);
    } catch { /* ignore */ }
  }
  public stopTone() {
    if (!this.ctx || this.toneOsc.length === 0) {
      this.toneOsc = []; this.toneGain = null; this.activeToneId = null; return;
    }
    const t = this.ctx.currentTime;
    try { this.toneGain?.gain.linearRampToValueAtTime(0.0001, t + 0.6); } catch { /* ignore */ }
    const oscs = [...this.toneOsc];
    const g = this.toneGain;
    setTimeout(() => {
      oscs.forEach((o) => { try { o.stop(); } catch { /* ignore */ } try { o.disconnect(); } catch { /* ignore */ } });
      try { g?.disconnect(); } catch { /* ignore */ }
    }, 700);
    this.toneOsc = []; this.toneGain = null; this.activeToneId = null;
  }
  public playPhaseCue(kind: 'inhale' | 'exhale' | 'hold' | 'done') {
    const base = kind === 'inhale' ? 528 : kind === 'exhale' ? 396 : kind === 'done' ? 639 : 471;
    this.playTempleChime(base);
  }

  public playAudioCue(kind: 'inhale' | 'exhale' | 'hold' | 'done') {
    this.playPhaseCue(kind);
  }
}

export const audioSynth = new MeditationSynthesizer();
