/**
 * Lightweight Web Audio API sound effects generator (works completely offline).
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx && typeof window !== "undefined") {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
  }

  playTone(freq, duration = 0.12, type = "sine", volume = 0.14, delay = 0) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playCoin() {
    this.playTone(880, 0.08, "sine", 0.1, 0);
    this.playTone(1318.5, 0.12, "sine", 0.1, 0.06);
  }

  playCorrect() {
    this.playTone(523.25, 0.12, "triangle", 0.14, 0);
    this.playTone(659.25, 0.12, "triangle", 0.14, 0.08);
    this.playTone(783.99, 0.18, "triangle", 0.16, 0.16);
    this.playTone(1046.5, 0.25, "sine", 0.15, 0.24);
  }

  playWrong() {
    this.playTone(240, 0.14, "sawtooth", 0.09, 0);
    this.playTone(180, 0.22, "sawtooth", 0.09, 0.12);
  }

  playPowerup() {
    this.playTone(440, 0.1, "sine", 0.12, 0);
    this.playTone(554.37, 0.1, "sine", 0.12, 0.07);
    this.playTone(659.25, 0.18, "sine", 0.14, 0.14);
  }

  playEvolution() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.22, "triangle", 0.15, idx * 0.08);
    });
  }

  playVictory() {
    const melody = [
      { f: 523.25, d: 0.15, t: 0 },
      { f: 659.25, d: 0.15, t: 0.12 },
      { f: 783.99, d: 0.15, t: 0.24 },
      { f: 1046.5, d: 0.35, t: 0.36 },
      { f: 783.99, d: 0.15, t: 0.65 },
      { f: 1046.5, d: 0.5, t: 0.8 }
    ];
    melody.forEach((m) => this.playTone(m.f, m.d, "triangle", 0.16, m.t));
  }
}

export const sound = new SoundEngine();
