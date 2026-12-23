/**
 * Procedural Web Audio ambient engine (zero external audio files):
 * - Soft river water filtered noise
 * - Subtle night cricket chirps / soft rain noise
 * - Gentle baul-inspired plucked ektara/flute ambient intervals
 * - Quiet UI feedback tones
 */
export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private enabled = true;
  private started = false;
  private moodTimer = 0;

  public unlock(): void {
    if (this.started || !this.enabled) return;
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.25;
      this.master.connect(this.ctx.destination);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = 0.22;
      this.ambientGain.connect(this.master);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.0;
      this.rainGain.connect(this.master);

      // Soft filtered pink-ish noise for Teesta river breeze
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + w * 0.05;
        b1 = 0.96 * b1 + w * 0.09;
        data[i] = (b0 + b1) * 0.45;
      }

      const riverSrc = this.ctx.createBufferSource();
      riverSrc.buffer = noiseBuf;
      riverSrc.loop = true;
      const riverFilter = this.ctx.createBiquadFilter();
      riverFilter.type = 'lowpass';
      riverFilter.frequency.value = 340;
      riverSrc.connect(riverFilter);
      riverFilter.connect(this.ambientGain);
      riverSrc.start();

      // Rain bed
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1800;
      rainFilter.Q.value = 0.8;
      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      rainSrc.start();

      this.started = true;
      this.scheduleAmbientNote();
    } catch {
      // Gracefully disable if browser blocks audio
    }
  }

  private scheduleAmbientNote(): void {
    if (this.moodTimer) window.clearTimeout(this.moodTimer);
    // Pentatonic gentle frequencies (inspired by Bengal folk modes)
    const notes = [220, 246.94, 293.66, 329.63, 392.0, 440];
    this.moodTimer = window.setTimeout(() => {
      if (this.enabled && this.ctx && this.master && this.ctx.state === 'running') {
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const now = this.ctx.currentTime;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.04, now + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 2.8);
      }
      this.scheduleAmbientNote();
    }, 4500 + Math.random() * 4000);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(enabled ? 0.25 : 0.0, this.ctx.currentTime, 0.12);
    }
  }

  public setRain(active: boolean): void {
    if (!this.rainGain || !this.ctx) return;
    this.rainGain.gain.setTargetAtTime(active && this.enabled ? 0.32 : 0.0, this.ctx.currentTime, 0.3);
  }

  public playChime(tone: 'positive' | 'negative' | 'tap' = 'tap'): void {
    if (!this.enabled || !this.ctx || !this.master || this.ctx.state !== 'running') return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const now = this.ctx.currentTime;
    osc.type = tone === 'negative' ? 'sine' : 'triangle';
    const base = tone === 'positive' ? 523.25 : tone === 'negative' ? 233.08 : 392;
    osc.frequency.setValueAtTime(base, now);
    if (tone === 'positive') {
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.14);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public pause(): void {
    this.ctx?.suspend?.().catch(() => {});
  }

  public resume(): void {
    if (this.enabled) {
      this.ctx?.resume?.().catch(() => {});
    }
  }

  public dispose(): void {
    if (this.moodTimer) window.clearTimeout(this.moodTimer);
    this.ctx?.close?.().catch(() => {});
    this.ctx = null;
    this.started = false;
  }
}
