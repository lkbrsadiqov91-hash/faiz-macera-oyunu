/**
 * Offline Web Audio API Sound Effects & Toggleable Background Music Engine
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxMuted = false;
    this.musicMuted = false;
    this.musicPlaying = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.currentTier = 1;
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

  setSfxMuted(muted) {
    this.sfxMuted = muted;
  }

  setMusicMuted(muted) {
    this.musicMuted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  setTier(tier) {
    this.currentTier = tier;
  }

  playTone(freq, duration = 0.12, type = "sine", volume = 0.14, delay = 0, isMusic = false) {
    if (isMusic && this.musicMuted) return;
    if (!isMusic && this.sfxMuted) return;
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

  playJump(doubleJump = false) {
    if (this.sfxMuted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(doubleJump ? 390 : 270, now);
    osc.frequency.exponentialRampToValueAtTime(doubleJump ? 760 : 560, now + 0.13);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playCrouch() {
    if (this.sfxMuted) return;
    this.init();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.08);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playCoin() {
    this.playTone(987.77, 0.07, "sine", 0.1, 0);
    this.playTone(1318.51, 0.12, "sine", 0.11, 0.055);
  }

  playShieldPickup() {
    this.playTone(440, 0.09, "triangle", 0.12, 0);
    this.playTone(554.37, 0.09, "triangle", 0.12, 0.06);
    this.playTone(659.25, 0.11, "triangle", 0.13, 0.12);
    this.playTone(880, 0.2, "sine", 0.13, 0.18);
  }

  playShieldBlock() {
    this.playTone(620, 0.08, "square", 0.08, 0);
    this.playTone(880, 0.16, "triangle", 0.12, 0.05);
  }

  playHurt() {
    this.playTone(210, 0.14, "sawtooth", 0.11, 0);
    this.playTone(145, 0.22, "sawtooth", 0.11, 0.09);
  }

  playCorrect() {
    this.playTone(523.25, 0.11, "triangle", 0.14, 0);
    this.playTone(659.25, 0.11, "triangle", 0.14, 0.08);
    this.playTone(783.99, 0.16, "triangle", 0.15, 0.16);
    this.playTone(1046.5, 0.26, "sine", 0.15, 0.24);
  }

  playWrong() {
    this.playTone(250, 0.13, "sawtooth", 0.09, 0);
    this.playTone(185, 0.22, "sawtooth", 0.09, 0.11);
  }

  playGameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((f, idx) => {
      this.playTone(f, 0.24, "sawtooth", 0.1, idx * 0.18);
    });
  }

  playPowerup() {
    this.playTone(440, 0.09, "sine", 0.12, 0);
    this.playTone(554.37, 0.09, "sine", 0.12, 0.07);
    this.playTone(659.25, 0.16, "sine", 0.13, 0.14);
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

  startMusic() {
    if (this.musicMuted || this.musicPlaying) return;
    this.init();
    this.musicPlaying = true;
    // Gentle upbeat adventure loop (8-step pattern per bar)
    const patterns = {
      1: [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0],
      2: [293.66, 369.99, 440.0, 369.99, 329.63, 392.0, 493.88, 440.0],
      3: [329.63, 415.3, 493.88, 587.33, 493.88, 440.0, 392.0, 523.25]
    };
    const bass = {
      1: [130.81, 0, 146.83, 0, 164.81, 0, 146.83, 0],
      2: [146.83, 0, 164.81, 0, 174.61, 0, 196.0, 0],
      3: [164.81, 0, 196.0, 0, 220.0, 0, 246.94, 0]
    };

    const tick = () => {
      if (!this.musicPlaying || this.musicMuted) return;
      const tier = this.currentTier || 1;
      const leadSeq = patterns[tier];
      const bassSeq = bass[tier];
      const idx = this.musicStep % leadSeq.length;

      this.playTone(leadSeq[idx], 0.24, "sine", 0.035, 0, true);
      if (bassSeq[idx]) {
        this.playTone(bassSeq[idx], 0.34, "triangle", 0.03, 0, true);
      }
      this.musicStep += 1;
    };

    tick();
    this.musicTimer = setInterval(tick, 340);
  }

  stopMusic() {
    this.musicPlaying = false;
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const sound = new SoundEngine();
