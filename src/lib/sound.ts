class SoundManager {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  volume: number = 0.5;
  muted: boolean = false;

  init() {
    if (!this.ctx) {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.muted ? 0 : this.volume;
          this.masterGain.connect(this.ctx.destination);
        }
      } catch (e) {
        console.error('Audio init failed:', e);
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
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
    
    // Increased volume mapping from /12 to /8 for better impact
    const vol = Math.min(velocity / 8, 1.2); 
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
    
    // Increased volume mapping to make it audible even at lower speeds
    const vol = Math.min(velocity / 4, 1.5); 
    if (vol < 0.005) return;

    const now = this.ctx.currentTime;
    
    // 1. Solid "Thud" (Low frequencies)
    const thudOsc = this.ctx.createOscillator();
    const thudLowPass = this.ctx.createBiquadFilter();
    const thudGain = this.ctx.createGain();

    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(120, now); 
    thudOsc.frequency.linearRampToValueAtTime(60, now + 0.2);

    thudLowPass.type = 'lowpass';
    thudLowPass.frequency.setValueAtTime(200, now);
    thudLowPass.frequency.linearRampToValueAtTime(50, now + 0.2);

    thudGain.gain.setValueAtTime(0, now);
    thudGain.gain.linearRampToValueAtTime(vol * 1.0, now + 0.01); 
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    thudOsc.connect(thudLowPass);
    thudLowPass.connect(thudGain);
    thudGain.connect(this.masterGain);

    thudOsc.start();
    thudOsc.stop(now + 0.45);

    // 2. High-frequency "Snap" (Makes it audible on all speakers)
    const snapOsc = this.ctx.createOscillator();
    const snapGain = this.ctx.createGain();
    
    snapOsc.type = 'triangle';
    snapOsc.frequency.setValueAtTime(600, now);
    snapOsc.frequency.exponentialRampToValueAtTime(400, now + 0.05);
    
    snapGain.gain.setValueAtTime(0, now);
    snapGain.gain.linearRampToValueAtTime(vol * 0.4, now + 0.005);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    
    snapOsc.connect(snapGain);
    snapGain.connect(this.masterGain);
    snapOsc.start();
    snapOsc.stop(now + 0.1);

    // 3. Noise vibration (Felt/Rubber texture)
    const bufferSize = this.ctx.sampleRate * 0.15;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.5));
    
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const nGain = this.ctx.createGain();
    const nFilter = this.ctx.createBiquadFilter();
    nFilter.type = 'lowpass';
    nFilter.frequency.value = 300; 
    
    nGain.gain.setValueAtTime(vol * 0.3, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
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
