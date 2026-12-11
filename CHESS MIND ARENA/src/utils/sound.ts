// Pure Web Audio API tactile sound synthesizer (no external audio assets required)

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.16,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playMove() {
    this.playTone(210, 85, 0.085, 'triangle', 0.22);
    this.playTone(520, 180, 0.035, 'sine', 0.08);
  }

  playCapture() {
    this.playTone(280, 65, 0.11, 'sawtooth', 0.16);
    this.playTone(620, 140, 0.06, 'triangle', 0.14, 0.015);
  }

  playCastle() {
    this.playTone(210, 90, 0.08, 'triangle', 0.2);
    this.playTone(240, 95, 0.08, 'triangle', 0.2, 0.09);
  }

  playCheck() {
    this.playTone(540, 420, 0.14, 'sine', 0.16);
    this.playTone(810, 620, 0.16, 'triangle', 0.1, 0.03);
  }

  playPromote() {
    this.playTone(392, 392, 0.1, 'sine', 0.14, 0);
    this.playTone(523.25, 523.25, 0.12, 'sine', 0.14, 0.07);
    this.playTone(659.25, 659.25, 0.18, 'sine', 0.16, 0.14);
  }

  playGameOver() {
    this.playTone(330, 330, 0.18, 'triangle', 0.14, 0);
    this.playTone(415.3, 415.3, 0.2, 'triangle', 0.14, 0.1);
    this.playTone(493.88, 493.88, 0.35, 'sine', 0.16, 0.2);
  }

  playFlip() {
    this.playTone(360, 160, 0.06, 'sine', 0.14);
  }

  playSelect() {
    this.playTone(460, 300, 0.04, 'sine', 0.07);
  }
}

export const sound = new SoundEngine();
