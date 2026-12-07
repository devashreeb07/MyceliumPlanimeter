/**
 * Procedural Web Audio Synthesizer
 * Generates clean bioluminescent sound effects without external audio file dependencies.
 */
export class AudioManager {
  constructor(enabled = true) {
    this.enabled = Boolean(enabled);
    this.ctx = null;
  }

  ensureContext() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggleMute() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  playTone({ freq = 440, endFreq = null, duration = 0.12, type = 'sine', gain = 0.1, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    vol.gain.setValueAtTime(0.0001, now);
    vol.gain.linearRampToValueAtTime(gain, now + 0.015);
    vol.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(vol);
    vol.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone({ freq: 520, endFreq: 740, duration: 0.06, type: 'triangle', gain: 0.07 });
  }

  playMove() {
    this.playTone({ freq: 290, endFreq: 350, duration: 0.07, type: 'sine', gain: 0.06 });
  }

  playCapture() {
    this.playTone({ freq: 440, duration: 0.12, type: 'sine', gain: 0.09, delay: 0 });
    this.playTone({ freq: 554.37, duration: 0.14, type: 'sine', gain: 0.09, delay: 0.07 });
    this.playTone({ freq: 659.25, duration: 0.22, type: 'triangle', gain: 0.1, delay: 0.14 });
  }

  playBarrierShift(phase) {
    const map = { CYAN: 587, AMBER: 415, RED: 247 };
    this.playTone({
      freq: map[phase] || 440,
      duration: 0.09,
      type: 'triangle',
      gain: 0.045
    });
  }

  playCollision() {
    this.playTone({ freq: 190, endFreq: 75, duration: 0.22, type: 'sawtooth', gain: 0.11 });
  }

  playLevelComplete() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.18, type: 'triangle', gain: 0.09, delay: idx * 0.09 });
    });
  }

  playGameOver() {
    const notes = [330, 261.63, 196];
    notes.forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.22, type: 'sawtooth', gain: 0.07, delay: idx * 0.13 });
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      this.playTone({ freq: f, duration: 0.24, type: 'sine', gain: 0.1, delay: idx * 0.1 });
    });
  }
}
