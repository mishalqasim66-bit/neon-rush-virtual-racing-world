class SoundController {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.06, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(540, 0.055, 'triangle', 0.04);
  }

  playPurchase() {
    this.tone(523.25, 0.09, 'sine', 0.06, 0);
    this.tone(659.25, 0.12, 'sine', 0.06, 0.07);
    this.tone(783.99, 0.16, 'sine', 0.07, 0.14);
  }

  playCountdown(go = false) {
    if (go) {
      this.tone(880, 0.24, 'triangle', 0.08, 0);
    } else {
      this.tone(440, 0.14, 'triangle', 0.06, 0);
    }
  }

  playLap() {
    this.tone(587.33, 0.1, 'sine', 0.06, 0);
    this.tone(880, 0.16, 'sine', 0.06, 0.08);
  }

  playFinish(won: boolean) {
    if (won) {
      this.tone(523.25, 0.12, 'triangle', 0.07, 0);
      this.tone(659.25, 0.12, 'triangle', 0.07, 0.1);
      this.tone(783.99, 0.14, 'triangle', 0.07, 0.2);
      this.tone(1046.5, 0.28, 'triangle', 0.08, 0.3);
    } else {
      this.tone(440, 0.12, 'sine', 0.06, 0);
      this.tone(554.37, 0.18, 'sine', 0.06, 0.11);
    }
  }
}

export const soundFX = new SoundController();
