// Zero-asset procedural Web Audio SoundEngine (Wood, Arcade Synth, Minimal, Muted)
export type SoundPack = 'wood' | 'arcade' | 'minimal' | 'muted';

class UnifiedSoundEngine {
  private ctx: AudioContext | null = null;
  private pack: SoundPack = 'wood';
  private volume = 0.65;

  private ensureCtx(): AudioContext | null {
    if (this.pack === 'muted') return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) this.ctx = new Ctx();
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  setPack(pack: SoundPack) { this.pack = pack; }
  setVolume(vol: number) { this.volume = Math.max(0, Math.min(1, vol)); }

  private tone(freq: number, dur: number, type: OscillatorType = 'triangle', gainPeak = 0.2, delay = 0) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.002, gainPeak * this.volume), t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  playMove() {
    if (this.pack === 'arcade') this.tone(420, 0.07, 'square', 0.14);
    else if (this.pack === 'minimal') this.tone(260, 0.05, 'sine', 0.14);
    else this.tone(190, 0.065, 'triangle', 0.25);
  }

  playCapture() {
    this.tone(140, 0.11, 'sawtooth', 0.22);
    this.tone(290, 0.06, 'triangle', 0.18, 0.02);
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(18);
  }

  playCheck() {
    this.tone(660, 0.14, 'sine', 0.22);
    this.tone(880, 0.18, 'triangle', 0.18, 0.06);
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([25, 30, 25]);
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.22, i * 0.09));
  }

  playError() {
    this.tone(130, 0.12, 'sawtooth', 0.16);
  }
}

export const unifiedSfx = new UnifiedSoundEngine();
