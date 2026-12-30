export class SoundFX {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.engineOsc = null;
    this.engineGain = null;
    this.engineRunning = false;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.stopEngine();
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  startEngine() {
    if (!this.enabled || !this.ctx || this.engineRunning) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    osc.type = 'sawtooth';
    osc.frequency.value = 62;

    filter.type = 'lowpass';
    filter.frequency.value = 210;

    gain.gain.value = 0.025;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();

    this.engineOsc = osc;
    this.engineGain = gain;
    this.engineRunning = true;
  }

  updateEngine(speedRatio, isBoosting) {
    if (!this.enabled || !this.ctx || !this.engineRunning || !this.engineOsc) return;
    const now = this.ctx.currentTime;
    const baseFreq = 58 + speedRatio * 52 + (isBoosting ? 24 : 0);
    const vol = 0.02 + speedRatio * 0.018 + (isBoosting ? 0.01 : 0);
    this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.08);
  }

  stopEngine() {
    if (this.engineOsc) {
      try {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
      } catch (_) {}
      this.engineOsc = null;
    }
    if (this.engineGain) {
      try {
        this.engineGain.disconnect();
      } catch (_) {}
      this.engineGain = null;
    }
    this.engineRunning = false;
  }

  playTone({ freqStart, freqEnd = freqStart, duration = 0.12, type = 'sine', volume = 0.14, delay = 0 }) {
    if (!this.enabled || !this.ctx) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, start);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), start + duration);
    }

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playCrush() {
    if (!this.enabled || !this.ctx) return;
    // 통쾌한 콰직/팡 소리
    this.playTone({ freqStart: 220, freqEnd: 65, duration: 0.14, type: 'square', volume: 0.11 });
    this.playTone({ freqStart: 380, freqEnd: 120, duration: 0.1, type: 'triangle', volume: 0.14, delay: 0.02 });

    // 짧은 노이즈 버스트
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.12);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.14;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  playJump() {
    // 경쾌한 뽀잉~ 상승음
    this.playTone({ freqStart: 220, freqEnd: 620, duration: 0.22, type: 'sine', volume: 0.16 });
    this.playTone({ freqStart: 330, freqEnd: 740, duration: 0.16, type: 'triangle', volume: 0.08, delay: 0.03 });
  }

  playJumpSuccess() {
    // 짜잔!
    this.playTone({ freqStart: 523.25, duration: 0.1, type: 'triangle', volume: 0.14 });
    this.playTone({ freqStart: 659.25, duration: 0.1, type: 'triangle', volume: 0.14, delay: 0.07 });
    this.playTone({ freqStart: 783.99, duration: 0.18, type: 'triangle', volume: 0.16, delay: 0.14 });
  }

  playBump() {
    // 코믹한 띠용~
    this.playTone({ freqStart: 190, freqEnd: 95, duration: 0.18, type: 'sawtooth', volume: 0.11 });
    this.playTone({ freqStart: 260, freqEnd: 150, duration: 0.16, type: 'sine', volume: 0.16, delay: 0.09 });
    this.playTone({ freqStart: 150, freqEnd: 240, duration: 0.16, type: 'sine', volume: 0.12, delay: 0.22 });
  }

  playMud() {
    this.playTone({ freqStart: 160, freqEnd: 75, duration: 0.2, type: 'triangle', volume: 0.13 });
  }

  playStar() {
    this.playTone({ freqStart: 880, duration: 0.09, type: 'sine', volume: 0.12 });
    this.playTone({ freqStart: 1174.66, duration: 0.16, type: 'sine', volume: 0.13, delay: 0.06 });
  }

  playBoost() {
    this.playTone({ freqStart: 280, freqEnd: 880, duration: 0.34, type: 'sawtooth', volume: 0.09 });
    this.playTone({ freqStart: 440, freqEnd: 1046, duration: 0.28, type: 'triangle', volume: 0.11, delay: 0.04 });
  }

  playCountdown(go = false) {
    if (go) {
      this.playTone({ freqStart: 523.25, duration: 0.12, type: 'triangle', volume: 0.15 });
      this.playTone({ freqStart: 659.25, duration: 0.12, type: 'triangle', volume: 0.15, delay: 0.08 });
      this.playTone({ freqStart: 783.99, duration: 0.28, type: 'triangle', volume: 0.18, delay: 0.16 });
    } else {
      this.playTone({ freqStart: 440, duration: 0.14, type: 'sine', volume: 0.13 });
    }
  }

  playTick() {
    this.playTone({ freqStart: 660, duration: 0.07, type: 'sine', volume: 0.08 });
  }

  playFanfare() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({
        freqStart: n,
        duration: idx === notes.length - 1 ? 0.5 : 0.16,
        type: 'triangle',
        volume: 0.16,
        delay: idx * 0.11,
      });
    });
    this.playTone({ freqStart: 523.25, duration: 0.5, type: 'sine', volume: 0.1, delay: 0.34 });
    this.playTone({ freqStart: 659.25, duration: 0.5, type: 'sine', volume: 0.1, delay: 0.34 });
  }
}
