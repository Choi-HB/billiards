class SoundManager {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  volume: number = 0.5;
  muted: boolean = false;

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);
      }
    }
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.masterGain) {
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
    }
    return this.muted;
  }

  playCollision(velocity: number) {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    
    const vol = Math.min(velocity / 12, 1);
    if (vol < 0.05) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.03);

    gain.gain.setValueAtTime(vol * 0.8, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.04);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.04);
  }

  playWall(velocity: number) {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    
    // Extremely deep, soft "cushion" thump
    const vol = Math.min(velocity / 12, 1);
    if (vol < 0.03) return;

    const osc = this.ctx.createOscillator();
    const noise = this.ctx.createBufferSource();
    const noiseGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // 1. Very Deep Fundamental Thump
    osc.type = 'sine';
    osc.frequency.setValueAtTime(85, this.ctx.currentTime); // Start low
    osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + 0.15); // Drop to sub-bass

    // 2. Barely audible, heavily muffled noise for 'Felt' texturing
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    noise.buffer = buffer;

    // Filter almost all high end out
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(150, this.ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(60, this.ctx.currentTime + 0.1);

    noiseGain.gain.setValueAtTime(vol * 0.08, this.ctx.currentTime); // Whisper quiet noise
    noiseGain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);

    // Very soft attack
    gain.gain.setValueAtTime(0, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol * 0.35, this.ctx.currentTime + 0.025); // slow 25ms attack
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.2); // long subtle fade

    osc.connect(gain);
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(this.ctx.currentTime);
    noise.start(this.ctx.currentTime);
    osc.stop(this.ctx.currentTime + 0.25);
    noise.stop(this.ctx.currentTime + 0.25);
  }

  playCueHit(velocity: number) {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    
    const vol = Math.min(velocity / 20, 1);
    if (vol < 0.05) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(200, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, this.ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(vol * 0.7, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

    // subtle lowpass filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1000;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  }

  playPocketDrop() {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    
    const duration = 0.3;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(40, this.ctx.currentTime + duration);

    gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, this.ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(100, this.ctx.currentTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }
}

export const soundManager = new SoundManager();
