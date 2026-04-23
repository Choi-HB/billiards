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

    const now = this.ctx.currentTime;

    // 1. Solid Resin "Click" - High-mid focus, very short
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    clickOsc.type = 'sine';
    clickOsc.frequency.setValueAtTime(1400, now);
    clickOsc.frequency.exponentialRampToValueAtTime(1000, now + 0.005);
    clickGain.gain.setValueAtTime(vol * 0.3, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.01);
    clickOsc.connect(clickGain);
    clickGain.connect(this.masterGain);

    // 2. Heavy Body "Thump" - Deep and thick
    const bodyOsc = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    const bodyFilter = this.ctx.createBiquadFilter();
    
    bodyOsc.type = 'triangle'; // Richer body
    bodyOsc.frequency.setValueAtTime(220, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(180, now + 0.02);
    
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.value = 400; // Muffle the triangle harmonics
    
    bodyGain.gain.setValueAtTime(vol * 0.8, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    
    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(this.masterGain);

    // 3. Sub-Frequency Layer - For "Mass"
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(80, now);
    subGain.gain.setValueAtTime(vol * 0.5, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);

    clickOsc.start();
    bodyOsc.start();
    subOsc.start();
    clickOsc.stop(now + 0.02);
    bodyOsc.stop(now + 0.05);
    subOsc.stop(now + 0.05);
  }

  playWall(velocity: number) {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    
    const vol = Math.min(velocity / 10, 1);
    if (vol < 0.03) return;

    const now = this.ctx.currentTime;
    
    // Low, heavy "Thud"
    const rawOsc = this.ctx.createOscillator();
    const lowPass = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    rawOsc.type = 'sine';
    rawOsc.frequency.setValueAtTime(65, now); // Very low fundamental
    rawOsc.frequency.linearRampToValueAtTime(45, now + 0.15);

    lowPass.type = 'lowpass';
    lowPass.frequency.setValueAtTime(80, now);
    lowPass.frequency.linearRampToValueAtTime(30, now + 0.15);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(vol * 0.7, now + 0.015); // Slightly slower attack for "heaviness"
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    rawOsc.connect(lowPass);
    lowPass.connect(gain);
    gain.connect(this.masterGain);

    rawOsc.start();
    rawOsc.stop(now + 0.3);

    // Deep muffled felt vibration
    const bufferSize = this.ctx.sampleRate * 0.1;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = this.ctx.createGain();
    const nFilter = this.ctx.createBiquadFilter();
    nFilter.type = 'lowpass';
    nFilter.frequency.value = 120; // Very muffled
    nGain.gain.setValueAtTime(vol * 0.15, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    noise.connect(nFilter);
    nFilter.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start();
  }

  playCueHit(velocity: number) {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    
    const vol = Math.min(velocity / 15, 1);
    if (vol < 0.05) return;

    const now = this.ctx.currentTime;

    // Solid wood hit
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now); // Much lower fundamental
    osc.frequency.exponentialRampToValueAtTime(100, now + 0.08);

    filter.type = 'lowpass';
    filter.frequency.value = 400;

    gain.gain.setValueAtTime(vol * 0.8, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(now + 0.15);

    // Deep "tock" transient
    const subOsc = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(120, now);
    subGain.gain.setValueAtTime(vol * 0.3, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subOsc.start();
    subOsc.stop(now + 0.04);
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

  playClick() {
    this.init();
    if (!this.ctx || !this.masterGain || this.muted) return;
    
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1200, this.ctx.currentTime + 0.05);

    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }
}

export const soundManager = new SoundManager();
