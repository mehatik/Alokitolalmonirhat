/**
 * Procedural Web Audio layered ambient engine (zero external audio files):
 * - Filtered Teesta river water bed
 * - Wind rush & subtle ferry engine chug for ferry ghat
 * - Courtyard quiet gathering murmur & night cricket chirps
 * - Heavy rain + tin-roof patter + occasional distant thunder for night storm
 * - Gentle baul-inspired plucked ektara/flute ambient intervals
 * - Quiet UI feedback tones
 */

export type AmbienceMode =
  | 'ch1_ghat'
  | 'ch1_erosion'
  | 'ch1_courtyard'
  | 'ch1_collapse'
  | 'ch1_ghat_night'
  | 'ch2_camp'
  | 'ch2_bazaar'
  | 'ch2_tea_stall'
  | 'ch2_school'
  | 'ch2_home'
  | 'ch2_camp_dawn'
  | 'ch3_library'
  | 'ch3_library_night'
  | 'ch3_rice_field'
  | 'ch3_library_open'
  | 'ch4_repair'
  | 'ch4_courtyard'
  | 'ch4_school'
  | 'ch4_verandah'
  | 'ch4_example'
  | 'ch4_crisis'
  | 'ch4_wedding'
  | 'ch4_dawn'
  | 'default';

export class ProceduralAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private riverGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private roofRainGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private enabled = true;
  private started = false;
  private mode: AmbienceMode = 'default';
  private rainForced = false;
  private moodTimer = 0;
  private birdTimer = 0;
  private cricketTimer = 0;
  private thunderTimer = 0;

  public unlock(): void {
    if (this.started || !this.enabled) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.24;
      this.master.connect(this.ctx.destination);

      this.riverGain = this.ctx.createGain();
      this.riverGain.gain.value = 0.2;
      this.riverGain.connect(this.master);

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.08;
      this.windGain.connect(this.master);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.0;
      this.rainGain.connect(this.master);

      this.roofRainGain = this.ctx.createGain();
      this.roofRainGain.gain.value = 0.0;
      this.roofRainGain.connect(this.master);

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.0;
      this.engineGain.connect(this.master);

      // Shared filtered pink-ish noise buffer
      const bufferSize = this.ctx.sampleRate * 3;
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

      // River water flow
      const riverSrc = this.ctx.createBufferSource();
      riverSrc.buffer = noiseBuf;
      riverSrc.loop = true;
      const riverFilter = this.ctx.createBiquadFilter();
      riverFilter.type = 'lowpass';
      riverFilter.frequency.value = 340;
      riverSrc.connect(riverFilter);
      riverFilter.connect(this.riverGain);
      riverSrc.start();

      // Open riverbank wind
      const windSrc = this.ctx.createBufferSource();
      windSrc.buffer = noiseBuf;
      windSrc.loop = true;
      const windFilter = this.ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 520;
      windFilter.Q.value = 1.6;
      windSrc.connect(windFilter);
      windFilter.connect(this.windGain);
      windSrc.start();

      // Heavy rain bed
      const rainSrc = this.ctx.createBufferSource();
      rainSrc.buffer = noiseBuf;
      rainSrc.loop = true;
      const rainFilter = this.ctx.createBiquadFilter();
      rainFilter.type = 'bandpass';
      rainFilter.frequency.value = 1700;
      rainFilter.Q.value = 0.7;
      rainSrc.connect(rainFilter);
      rainFilter.connect(this.rainGain);
      rainSrc.start();

      // Tin-roof rainfall splatter (brighter upper band)
      const roofSrc = this.ctx.createBufferSource();
      roofSrc.buffer = noiseBuf;
      roofSrc.loop = true;
      const roofFilter = this.ctx.createBiquadFilter();
      roofFilter.type = 'highpass';
      roofFilter.frequency.value = 2800;
      roofSrc.connect(roofFilter);
      roofFilter.connect(this.roofRainGain);
      roofSrc.start();

      // Very subtle distant wooden ferry engine hum
      const engOsc = this.ctx.createOscillator();
      engOsc.type = 'sawtooth';
      engOsc.frequency.value = 46;
      const engLfo = this.ctx.createOscillator();
      engLfo.frequency.value = 4.2;
      const engLfoGain = this.ctx.createGain();
      engLfoGain.gain.value = 0.014;
      const engFilter = this.ctx.createBiquadFilter();
      engFilter.type = 'lowpass';
      engFilter.frequency.value = 110;
      engLfo.connect(engLfoGain);
      engLfoGain.connect(this.engineGain.gain);
      engOsc.connect(engFilter);
      engFilter.connect(this.engineGain);
      engOsc.start();
      engLfo.start();

      this.started = true;
      this.applyMix();
      this.scheduleAmbientNote();
      this.scheduleBirdChirp();
      this.scheduleCricket();
      this.scheduleThunder();
    } catch {
      // Gracefully disable if browser blocks audio
    }
  }

  private applyMix(): void {
    if (!this.ctx || !this.started) return;
    const now = this.ctx.currentTime;
    const active = this.enabled;
    const isRain = this.rainForced || this.mode === 'ch1_collapse';

    const riverLvl =
      this.mode === 'ch1_ghat' || this.mode === 'ch1_ghat_night'
        ? 0.24
        : this.mode === 'ch4_dawn'
        ? 0.22
        : this.mode === 'ch1_erosion'
        ? 0.2
        : this.mode === 'ch1_courtyard'
        ? 0.06
        : this.mode.startsWith('ch2_') || this.mode.startsWith('ch3_') || this.mode.startsWith('ch4_')
        ? 0.025
        : 0.16;

    const windLvl =
      this.mode === 'ch1_erosion'
        ? 0.22
        : this.mode === 'ch1_collapse'
        ? 0.26
        : this.mode === 'ch1_ghat' ||
          this.mode === 'ch2_camp_dawn' ||
          this.mode === 'ch3_rice_field' ||
          this.mode === 'ch4_dawn'
        ? 0.09
        : this.mode === 'ch2_bazaar' ||
          this.mode === 'ch3_library_open' ||
          this.mode === 'ch4_wedding' ||
          this.mode === 'ch4_repair'
        ? 0.08
        : 0.05;

    const rainLvl = isRain ? 0.34 : this.mode === 'ch1_ghat_night' ? 0.06 : 0.0;
    const roofLvl = this.mode === 'ch1_collapse' && isRain ? 0.12 : 0.0;
    const engLvl = this.mode === 'ch1_ghat' ? 0.035 : 0.0;

    this.riverGain?.gain.setTargetAtTime(active ? riverLvl : 0, now, 0.45);
    this.windGain?.gain.setTargetAtTime(active ? windLvl : 0, now, 0.45);
    this.rainGain?.gain.setTargetAtTime(active ? rainLvl : 0, now, 0.4);
    this.roofRainGain?.gain.setTargetAtTime(active ? roofLvl : 0, now, 0.4);
    this.engineGain?.gain.setTargetAtTime(active ? engLvl : 0, now, 0.6);
  }

  public setMode(mode: AmbienceMode): void {
    this.mode = mode;
    this.applyMix();
  }

  private scheduleAmbientNote(): void {
    if (this.moodTimer) window.clearTimeout(this.moodTimer);
    const notes = [220, 246.94, 293.66, 329.63, 392.0, 440];
    this.moodTimer = window.setTimeout(() => {
      const calm = this.mode !== 'ch1_collapse';
      if (calm && this.enabled && this.ctx && this.master && this.ctx.state === 'running') {
        const freq = notes[Math.floor(Math.random() * notes.length)];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const now = this.ctx.currentTime;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.032, now + 0.14);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 2.8);
      }
      this.scheduleAmbientNote();
    }, 5200 + Math.random() * 4200);
  }

  private scheduleBirdChirp(): void {
    if (this.birdTimer) window.clearTimeout(this.birdTimer);
    this.birdTimer = window.setTimeout(() => {
      const daytime =
        this.mode === 'ch1_ghat' ||
        this.mode === 'ch1_erosion' ||
        this.mode === 'ch2_camp' ||
        this.mode === 'ch2_school' ||
        this.mode === 'ch2_home' ||
        this.mode === 'ch2_camp_dawn' ||
        this.mode === 'ch3_library' ||
        this.mode === 'ch3_rice_field' ||
        this.mode === 'ch3_library_open' ||
        this.mode === 'ch4_courtyard' ||
        this.mode === 'ch4_school' ||
        this.mode === 'ch4_example' ||
        this.mode === 'ch4_wedding' ||
        this.mode === 'ch4_dawn';
      if (daytime && this.enabled && this.ctx && this.master && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const f0 = 2100 + Math.random() * 900;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f0, now);
        osc.frequency.exponentialRampToValueAtTime(f0 * 1.32, now + 0.08);
        osc.frequency.exponentialRampToValueAtTime(f0 * 0.92, now + 0.18);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.exponentialRampToValueAtTime(0.022, now + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.25);
      }
      this.scheduleBirdChirp();
    }, 3600 + Math.random() * 4500);
  }

  private scheduleCricket(): void {
    if (this.cricketTimer) window.clearTimeout(this.cricketTimer);
    this.cricketTimer = window.setTimeout(() => {
      const evening =
        this.mode === 'ch1_courtyard' ||
        this.mode === 'ch1_ghat_night' ||
        this.mode === 'ch2_tea_stall' ||
        this.mode === 'ch3_library_night' ||
        this.mode === 'ch4_repair' ||
        this.mode === 'ch4_verandah' ||
        this.mode === 'ch4_crisis';
      if (evening && this.enabled && this.ctx && this.master && this.ctx.state === 'running') {
        const now = this.ctx.currentTime;
        const base = 3900 + Math.random() * 420;
        for (let i = 0; i < 3; i++) {
          const t0 = now + i * 0.085;
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = base;
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.exponentialRampToValueAtTime(0.014, t0 + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
          osc.connect(g);
          g.connect(this.master);
          osc.start(t0);
          osc.stop(t0 + 0.06);
        }
      }
      this.scheduleCricket();
    }, 2400 + Math.random() * 3200);
  }

  private scheduleThunder(): void {
    if (this.thunderTimer) window.clearTimeout(this.thunderTimer);
    this.thunderTimer = window.setTimeout(() => {
      if (
        this.mode === 'ch1_collapse' &&
        this.enabled &&
        this.ctx &&
        this.master &&
        this.ctx.state === 'running'
      ) {
        const dur = 2.8;
        const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        let lp = 0;
        for (let i = 0; i < ch.length; i++) {
          lp = lp * 0.96 + (Math.random() * 2 - 1) * 0.08;
          const env = Math.sin((i / ch.length) * Math.PI);
          ch[i] = lp * env;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const f = this.ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 160;
        const g = this.ctx.createGain();
        g.gain.value = 0.22;
        src.connect(f);
        f.connect(g);
        g.connect(this.master);
        src.start();
      }
      this.scheduleThunder();
    }, 11000 + Math.random() * 9000);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(enabled ? 0.24 : 0.0, this.ctx.currentTime, 0.12);
    }
    this.applyMix();
  }

  public setRain(active: boolean): void {
    this.rainForced = active;
    this.applyMix();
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
    if (this.birdTimer) window.clearTimeout(this.birdTimer);
    if (this.cricketTimer) window.clearTimeout(this.cricketTimer);
    if (this.thunderTimer) window.clearTimeout(this.thunderTimer);
    this.ctx?.close?.().catch(() => {});
    this.ctx = null;
    this.started = false;
  }
}
