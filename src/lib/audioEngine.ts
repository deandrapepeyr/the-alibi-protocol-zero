/**
 * Procedural Web Audio Engine for "THE ALIBI: PROTOCOL ZERO"
 * 100% synthesized using Web Audio API — zero external audio files required.
 * Safely guards against browser autoplay restrictions before first user interaction.
 */

export type AmbientMode = 'rooftop' | 'penthouse';

class BunkerAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isMuted = false;

  // Dual-bed Procedural Musical Ambience (Rooftop Lo-Fi Chill <-> Penthouse Noir Mystery)
  private ambienceRunning = false;
  private desiredAmbientMode: AmbientMode | null = null;
  private rooftopGain: GainNode | null = null;
  private penthouseGain: GainNode | null = null;
  private rooftopDelayInput: GainNode | null = null;
  private penthouseDelayInput: GainNode | null = null;
  private ambientSources: Array<AudioScheduledSourceNode> = [];
  private ambientMusicTimer: number | null = null;
  private ambientChordStep = 0;

  // Looping Emergency Alarm & Accelerating Heartbeat
  private emergencyActive = false;
  private emergencyHeartbeatTimer: number | null = null;
  private emergencyAlarmTimer: number | null = null;
  private emergencyStartMs = 0;

  // Looping Midnight Blackout Heartbeat (slow, tense)
  private midnightHeartbeatActive = false;
  private midnightHeartbeatTimer: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;

      try {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -16;
        compressor.knee.value = 18;
        compressor.ratio.value = 6;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.15;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.isMuted ? 0.0001 : 0.85;

        this.masterGain.connect(compressor);
        compressor.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }

    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  /** Call on first user gesture (e.g. clicking CREATE ROOM / JOIN ROOM / START PROTOCOL) */
  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (this.desiredAmbientMode) {
            this.applyAmbientCrossfade(this.desiredAmbientMode);
          }
        })
        .catch(() => {
          // Silently ignore if browser still blocks until next gesture
        });
    } else if (this.desiredAmbientMode && !this.ambienceRunning) {
      this.applyAmbientCrossfade(this.desiredAmbientMode);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 0.85, now, 0.04);
    }
  }

  public toggleMute(): boolean {
    this.unlock();
    this.setMuted(!this.isMuted);
    return this.isMuted;
  }

  private getReadyContext(): AudioContext | null {
    if (this.isMuted) return null;
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
      return null;
    }
    return ctx;
  }

  /* =====================================================================
   * 1. DUAL-BED MUSICAL AMBIENCE
   *    - Rooftop Lobby: Warm Lo-Fi Midnight Lounge (mellow Rhodes chords & soft chimes)
   *    - Penthouse Match: Atmospheric Noir Mystery Synth Pad & subtle dark piano echoes
   *    Smooth ~1.5s crossfade, 100% Web Audio synthesized, zero wind noise!
   * ===================================================================== */
  private scheduleWarmPadChord(
    ctx: AudioContext,
    dest: AudioNode,
    freqs: number[],
    startTime: number,
    duration: number,
    peakGain: number,
    cutoffHz: number
  ): void {
    const chordFilter = ctx.createBiquadFilter();
    chordFilter.type = 'lowpass';
    chordFilter.frequency.setValueAtTime(cutoffHz * 0.65, startTime);
    chordFilter.frequency.linearRampToValueAtTime(cutoffHz, startTime + duration * 0.45);
    chordFilter.frequency.linearRampToValueAtTime(cutoffHz * 0.72, startTime + duration);
    chordFilter.Q.value = 0.7;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 1.35);
    env.gain.setValueAtTime(peakGain * 0.92, startTime + duration - 1.55);
    env.gain.linearRampToValueAtTime(0.0001, startTime + duration + 0.3);

    chordFilter.connect(env);
    env.connect(dest);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, startTime);
      // Gentle chorus detune for lush warm analog pad feel
      osc.detune.setValueAtTime((idx % 2 === 0 ? -1 : 1) * (3 + idx * 1.4), startTime);

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = idx === 0 ? 0.34 : 0.16;

      osc.connect(voiceGain);
      voiceGain.connect(chordFilter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.35);
    });
  }

  private scheduleRhodesNote(
    ctx: AudioContext,
    dest: AudioNode,
    echoDest: AudioNode | null,
    freq: number,
    startTime: number,
    gainPeak: number,
    decaySec: number
  ): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    // Subtle bell-like 2nd harmonic tine (electric piano warmth)
    const tine = ctx.createOscillator();
    tine.type = 'sine';
    tine.frequency.setValueAtTime(freq * 2, startTime);

    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.18, startTime);
    tineGain.gain.exponentialRampToValueAtTime(0.001, startTime + Math.min(0.45, decaySec * 0.35));

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(gainPeak, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + decaySec);

    osc.connect(env);
    tine.connect(tineGain);
    tineGain.connect(env);

    env.connect(dest);
    if (echoDest) {
      env.connect(echoDest);
    }

    osc.start(startTime);
    tine.start(startTime);
    osc.stop(startTime + decaySec + 0.05);
    tine.stop(startTime + decaySec + 0.05);
  }

  private startAmbientMusicScheduler(): void {
    if (this.ambientMusicTimer !== null) return;

    // Lush nocturnal chord progressions (Hz)
    // Rooftop: Warm Midnight Chill Lo-Fi (Cmaj9 -> Am9 -> Fmaj9 -> G6sus4)
    const rooftopChords: Array<{ pad: number[]; melody: number[] }> = [
      { pad: [130.81, 196.0, 246.94, 293.66, 329.63], melody: [523.25, 659.25, 587.33, 493.88] },
      { pad: [110.0, 164.81, 246.94, 261.63, 329.63], melody: [493.88, 523.25, 659.25, 440.0] },
      { pad: [87.31, 174.61, 220.0, 261.63, 329.63], melody: [523.25, 440.0, 659.25, 587.33] },
      { pad: [98.0, 196.0, 246.94, 293.66, 329.63], melody: [587.33, 493.88, 440.0, 392.0] },
    ];

    // Penthouse: Moody Detective Noir (Dm9 -> Bbmaj7 -> Gm9 -> A7sus4)
    const penthouseChords: Array<{ pad: number[]; melody: number[] }> = [
      { pad: [73.42, 146.83, 174.61, 220.0, 261.63], melody: [440.0, 523.25, 349.23] },
      { pad: [58.27, 116.54, 174.61, 220.0, 293.66], melody: [440.0, 349.23, 293.66] },
      { pad: [98.0, 146.83, 174.61, 233.08, 293.66], melody: [392.0, 440.0, 349.23] },
      { pad: [55.0, 110.0, 164.81, 196.0, 293.66], melody: [329.63, 392.0, 440.0] },
    ];

    const BAR_SECONDS = 5.4;

    const triggerBar = () => {
      if (!this.ambienceRunning || !this.ctx || !this.rooftopGain || !this.penthouseGain) return;
      if (this.ctx.state !== 'running') return;

      const ctx = this.ctx;
      const now = ctx.currentTime + 0.05;
      const idx = this.ambientChordStep % rooftopChords.length;
      this.ambientChordStep += 1;

      // 1) Schedule Rooftop Lo-Fi Lounge chord + delicate Rhodes notes
      const rc = rooftopChords[idx];
      this.scheduleWarmPadChord(ctx, this.rooftopGain, rc.pad, now, BAR_SECONDS + 0.4, 0.30, 680);
      const rOffsets = [0.35, 1.65, 2.95, 4.15];
      rc.melody.forEach((freq, i) => {
        if (i === 2 && this.ambientChordStep % 2 === 0) return; // gentle breathing space
        this.scheduleRhodesNote(
          ctx,
          this.rooftopGain!,
          this.rooftopDelayInput,
          freq,
          now + rOffsets[i],
          0.11,
          2.2
        );
      });

      // 2) Schedule Penthouse Noir Mystery chord + sparse moody Rhodes echoes
      const pc = penthouseChords[idx];
      this.scheduleWarmPadChord(ctx, this.penthouseGain, pc.pad, now, BAR_SECONDS + 0.5, 0.32, 460);
      const pOffsets = [0.8, 2.55, 4.0];
      pc.melody.forEach((freq, i) => {
        if (i === 1 && this.ambientChordStep % 3 === 0) return;
        this.scheduleRhodesNote(
          ctx,
          this.penthouseGain!,
          this.penthouseDelayInput,
          freq,
          now + pOffsets[i],
          0.085,
          2.6
        );
      });
    };

    triggerBar();
    this.ambientMusicTimer = window.setInterval(triggerBar, BAR_SECONDS * 1000);
  }

  private ensureAmbientBeds(): boolean {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    if (this.ambienceRunning && this.rooftopGain && this.penthouseGain) return true;

    const now = ctx.currentTime;
    const sources: AudioScheduledSourceNode[] = [];

    // --- BED A: ROOFTOP LO-FI LOUNGE BUS ---
    const rooftopGain = ctx.createGain();
    rooftopGain.gain.setValueAtTime(0.0001, now);
    rooftopGain.connect(this.masterGain);

    // --- BED B: PENTHOUSE NOIR MYSTERY BUS ---
    const penthouseGain = ctx.createGain();
    penthouseGain.gain.setValueAtTime(0.0001, now);
    penthouseGain.connect(this.masterGain);

    const createBusDelay = (targetBus: AudioNode, delaySec: number, feedbackAmt: number): GainNode => {
      const input = ctx.createGain();
      input.gain.value = 0.28;
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = delaySec;
      const feedback = ctx.createGain();
      feedback.gain.value = feedbackAmt;
      const tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 1450;

      input.connect(delay);
      delay.connect(tone);
      tone.connect(feedback);
      feedback.connect(delay);
      tone.connect(targetBus);
      return input;
    };

    const rooftopDelayInput = createBusDelay(rooftopGain, 0.42, 0.32);
    const penthouseDelayInput = createBusDelay(penthouseGain, 0.54, 0.36);

    // Ultra-soft warm sub-foundation drone for Penthouse depth (no wind hiss!)
    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 130;
    subFilter.connect(penthouseGain);

    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 55.0; // Warm A1 sub-bass
    const subGain = ctx.createGain();
    subGain.gain.value = 0.14;
    subOsc.connect(subGain);
    subGain.connect(subFilter);
    sources.push(subOsc);

    for (const src of sources) {
      src.start(now);
    }

    this.rooftopGain = rooftopGain;
    this.penthouseGain = penthouseGain;
    this.rooftopDelayInput = rooftopDelayInput;
    this.penthouseDelayInput = penthouseDelayInput;
    this.ambientSources = sources;
    this.ambienceRunning = true;
    this.startAmbientMusicScheduler();
    return true;
  }

  private applyAmbientCrossfade(mode: AmbientMode): void {
    if (!this.ensureAmbientBeds()) return;
    if (!this.ctx || !this.rooftopGain || !this.penthouseGain) return;

    const now = this.ctx.currentTime;
    const crossfadeSeconds = 1.5;

    const rooftopTarget = mode === 'rooftop' ? 0.36 : 0.0001;
    const penthouseTarget = mode === 'penthouse' ? 0.34 : 0.0001;

    this.rooftopGain.gain.cancelScheduledValues(now);
    this.rooftopGain.gain.setValueAtTime(
      Math.max(0.0001, this.rooftopGain.gain.value),
      now
    );
    this.rooftopGain.gain.linearRampToValueAtTime(
      rooftopTarget,
      now + crossfadeSeconds
    );

    this.penthouseGain.gain.cancelScheduledValues(now);
    this.penthouseGain.gain.setValueAtTime(
      Math.max(0.0001, this.penthouseGain.gain.value),
      now
    );
    this.penthouseGain.gain.linearRampToValueAtTime(
      penthouseTarget,
      now + crossfadeSeconds
    );
  }

  public setAmbientMode(mode: AmbientMode): void {
    this.desiredAmbientMode = mode;
    const ctx = this.ctx;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          if (this.desiredAmbientMode) {
            this.applyAmbientCrossfade(this.desiredAmbientMode);
          }
        })
        .catch(() => {});
      return;
    }
    this.applyAmbientCrossfade(mode);
  }

  public startAmbience(): void {
    this.setAmbientMode('penthouse');
  }

  public stopAmbience(): void {
    this.desiredAmbientMode = null;
    if (this.ambientMusicTimer !== null) {
      window.clearInterval(this.ambientMusicTimer);
      this.ambientMusicTimer = null;
    }
    if (!this.ambienceRunning || !this.ctx || !this.rooftopGain || !this.penthouseGain) return;
    const now = this.ctx.currentTime;
    try {
      this.rooftopGain.gain.cancelScheduledValues(now);
      this.rooftopGain.gain.setTargetAtTime(0.0001, now, 0.22);
      this.penthouseGain.gain.cancelScheduledValues(now);
      this.penthouseGain.gain.setTargetAtTime(0.0001, now, 0.22);
      const stopAt = now + 0.9;
      for (const src of this.ambientSources) {
        src.stop(stopAt);
      }
    } catch {
      // Ignore already stopped oscillators
    }
    this.ambienceRunning = false;
    this.rooftopGain = null;
    this.penthouseGain = null;
    this.rooftopDelayInput = null;
    this.penthouseDelayInput = null;
    this.ambientSources = [];
  }

  /* =====================================================================
   * 2. BLAST DOOR HYDRAULICS (Pressurized hiss + heavy steel thud)
   * ===================================================================== */
  public playBlastDoorHydraulics(direction: 'open' | 'close'): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // A) Pressurized pneumatic hiss (bandpass noise sweep)
    const hiss = ctx.createBufferSource();
    hiss.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.6;

    const hissGain = ctx.createGain();
    const duration = direction === 'open' ? 1.85 : 1.15;

    if (direction === 'open') {
      bp.frequency.setValueAtTime(1600, now);
      bp.frequency.exponentialRampToValueAtTime(360, now + duration);
      hissGain.gain.setValueAtTime(0.001, now);
      hissGain.gain.linearRampToValueAtTime(0.22, now + 0.12);
      hissGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    } else {
      bp.frequency.setValueAtTime(520, now);
      bp.frequency.exponentialRampToValueAtTime(1400, now + duration * 0.75);
      hissGain.gain.setValueAtTime(0.001, now);
      hissGain.gain.linearRampToValueAtTime(0.28, now + 0.1);
      hissGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    }

    hiss.connect(bp);
    bp.connect(hissGain);
    hissGain.connect(this.masterGain);
    hiss.start(now);
    hiss.stop(now + duration + 0.05);

    // B) Heavy steel latch / slam impact
    const impactTime = direction === 'open' ? now + 0.04 : now + 0.62;
    const thudOsc = ctx.createOscillator();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(direction === 'close' ? 125 : 95, impactTime);
    thudOsc.frequency.exponentialRampToValueAtTime(28, impactTime + 0.42);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(direction === 'close' ? 0.65 : 0.38, impactTime);
    thudGain.gain.exponentialRampToValueAtTime(0.001, impactTime + 0.48);

    thudOsc.connect(thudGain);
    thudGain.connect(this.masterGain);
    thudOsc.start(impactTime);
    thudOsc.stop(impactTime + 0.5);

    // Metallic clang overtone
    const clang = ctx.createOscillator();
    clang.type = 'square';
    clang.frequency.setValueAtTime(direction === 'close' ? 185 : 240, impactTime);
    clang.frequency.exponentialRampToValueAtTime(92, impactTime + 0.16);
    const clangFilter = ctx.createBiquadFilter();
    clangFilter.type = 'bandpass';
    clangFilter.frequency.value = 620;
    const clangGain = ctx.createGain();
    clangGain.gain.setValueAtTime(direction === 'close' ? 0.18 : 0.1, impactTime);
    clangGain.gain.exponentialRampToValueAtTime(0.001, impactTime + 0.18);

    clang.connect(clangFilter);
    clangFilter.connect(clangGain);
    clangGain.connect(this.masterGain);
    clang.start(impactTime);
    clang.stop(impactTime + 0.2);
  }

  /* =====================================================================
   * 3. CHAIR POWER-UP (Relay click + rising power hum)
   * ===================================================================== */
  public playChairPowerUp(seatIndex: number): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Relay click
    const click = ctx.createBufferSource();
    click.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1900;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.18, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    click.connect(hp);
    hp.connect(clickGain);
    clickGain.connect(this.masterGain);
    click.start(now);
    click.stop(now + 0.028);

    // Rising electrical power hum
    const baseFreq = 105 + seatIndex * 16;
    const hum = ctx.createOscillator();
    hum.type = 'triangle';
    hum.frequency.setValueAtTime(baseFreq, now + 0.01);
    hum.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.34);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 480;

    const humGain = ctx.createGain();
    humGain.gain.setValueAtTime(0.001, now + 0.01);
    humGain.gain.linearRampToValueAtTime(0.14, now + 0.06);
    humGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    hum.connect(lp);
    lp.connect(humGain);
    humGain.connect(this.masterGain);
    hum.start(now + 0.01);
    hum.stop(now + 0.4);
  }

  /* =====================================================================
   * 4. TYPING TICK & TERMINAL MESSAGE PING
   * ===================================================================== */
  public playTypingTick(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const tick = ctx.createBufferSource();
    tick.buffer = this.getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2300 + Math.random() * 900;
    bp.Q.value = 4.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);

    tick.connect(bp);
    bp.connect(gain);
    gain.connect(this.masterGain);
    tick.start(now);
    tick.stop(now + 0.02);
  }

  public playMessagePing(isAlert = false): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = isAlert ? 'sawtooth' : 'sine';

    const gain = ctx.createGain();
    if (isAlert) {
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(390, now + 0.065);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    } else {
      osc.frequency.setValueAtTime(860, now);
      osc.frequency.setValueAtTime(1140, now + 0.04);
      gain.gain.setValueAtTime(0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    }

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /* =====================================================================
   * 5. EMERGENCY SPOTLIGHT ALARM & ACCELERATING HEARTBEAT
   * ===================================================================== */
  private triggerHeartbeatDoubleThump(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const thumps = [
      { offset: 0, startFreq: 76, endFreq: 34, amp: 0.42 },
      { offset: 0.17, startFreq: 66, endFreq: 30, amp: 0.3 },
    ];

    for (const thump of thumps) {
      const t = now + thump.offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(thump.startFreq, t);
      osc.frequency.exponentialRampToValueAtTime(thump.endFreq, t + 0.14);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(thump.amp, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.19);
    }
  }

  private triggerEmergencyAlarmPulse(): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.linearRampToValueAtTime(205, now + 0.45);
    osc.frequency.linearRampToValueAtTime(155, now + 0.95);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    lp.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.02);
  }

  public startEmergencyLoop(): void {
    if (this.emergencyActive) return;
    this.emergencyActive = true;
    this.emergencyStartMs = performance.now();

    const scheduleHeartbeat = () => {
      if (!this.emergencyActive) return;
      this.triggerHeartbeatDoubleThump();

      // Smoothly accelerate heartbeat from 960ms down to 540ms over ~18 seconds
      const elapsedSec = (performance.now() - this.emergencyStartMs) / 1000;
      const intervalMs = Math.max(540, Math.round(960 - elapsedSec * 23));
      this.emergencyHeartbeatTimer = window.setTimeout(scheduleHeartbeat, intervalMs);
    };

    const scheduleAlarm = () => {
      if (!this.emergencyActive) return;
      this.triggerEmergencyAlarmPulse();
      this.emergencyAlarmTimer = window.setTimeout(scheduleAlarm, 1450);
    };

    scheduleHeartbeat();
    scheduleAlarm();
  }

  public stopEmergencyLoop(): void {
    this.emergencyActive = false;
    if (this.emergencyHeartbeatTimer !== null) {
      window.clearTimeout(this.emergencyHeartbeatTimer);
      this.emergencyHeartbeatTimer = null;
    }
    if (this.emergencyAlarmTimer !== null) {
      window.clearTimeout(this.emergencyAlarmTimer);
      this.emergencyAlarmTimer = null;
    }
  }

  /* =====================================================================
   * 5B. MIDNIGHT KILL BLACKOUT (Power-down hum + slow tense heartbeat)
   * ===================================================================== */
  public startMidnightHeartbeat(): void {
    if (this.midnightHeartbeatActive) return;
    this.midnightHeartbeatActive = true;

    // Power-down blackout sweep
    const ctx = this.getReadyContext();
    if (ctx && this.masterGain) {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.85);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 260;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.95);
    }

    const tick = () => {
      if (!this.midnightHeartbeatActive) return;
      this.triggerHeartbeatDoubleThump();
      this.midnightHeartbeatTimer = window.setTimeout(tick, 1280);
    };
    this.midnightHeartbeatTimer = window.setTimeout(tick, 450);
  }

  public stopMidnightHeartbeat(): void {
    this.midnightHeartbeatActive = false;
    if (this.midnightHeartbeatTimer !== null) {
      window.clearTimeout(this.midnightHeartbeatTimer);
      this.midnightHeartbeatTimer = null;
    }
  }

  /* =====================================================================
   * 6. REVEAL GLITCH & ENDING STING (Detected vs Innocent Eliminated)
   * ===================================================================== */
  public playRevealSting(isCorrect: boolean): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    if (isCorrect) {
      // Sharp digital glitch / static burst sequence (AI Parasite Detected!)
      const burstTimes = [0, 0.09, 0.21, 0.34, 0.5];
      for (const offset of burstTimes) {
        const t = now + offset;
        const burst = ctx.createBufferSource();
        burst.buffer = this.getNoiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1100 + Math.random() * 2600;
        bp.Q.value = 1.5;

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

        burst.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain);
        burst.start(t);
        burst.stop(t + 0.085);
      }

      // High-to-low data corruption sweep
      const sweep = ctx.createOscillator();
      sweep.type = 'sawtooth';
      sweep.frequency.setValueAtTime(1900, now);
      sweep.frequency.exponentialRampToValueAtTime(110, now + 0.72);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.18, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      sweep.connect(sg);
      sg.connect(this.masterGain);
      sweep.start(now);
      sweep.stop(now + 0.78);
    } else {
      // Dramatic heavy bass drop + dissonant dark chord (Innocent Eliminated!)
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(98, now);
      sub.frequency.exponentialRampToValueAtTime(24, now + 2.2);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.75, now + 0.05);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.4);

      sub.connect(subGain);
      subGain.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 2.45);

      // Dissonant minor-second dark bunker brass drone
      for (const freq of [55, 58.27, 110]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(420, now);
        lp.frequency.exponentialRampToValueAtTime(120, now + 2.2);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.11, now + 0.15);
        g.gain.exponentialRampToValueAtTime(0.001, now + 2.35);

        osc.connect(lp);
        lp.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 2.4);
      }
    }
  }
  public playSignalJamError(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Short descending digital disconnect tone
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.setValueAtTime(420, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.36);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.42);

    // Subtle static crackle burst
    const staticSrc = ctx.createBufferSource();
    staticSrc.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 2.0;

    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.14, now + 0.04);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    staticSrc.connect(bp);
    bp.connect(sg);
    sg.connect(this.masterGain);
    staticSrc.start(now + 0.04);
    staticSrc.stop(now + 0.3);
  }

  public playSoftLanding(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.085);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /** Realistic procedural footstep sound tailored to floor surface (tile, wood, carpet) */
  public playFootstep(surface: 'tile' | 'wood' | 'carpet' = 'tile'): void {
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const jitter = 0.88 + Math.random() * 0.24;

    // 1. Short filtered noise contact tap
    const bufferSize = Math.floor(ctx.sampleRate * 0.055);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.26));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(
      (surface === 'tile' ? 1280 : surface === 'wood' ? 760 : 420) * jitter,
      now
    );
    filter.Q.setValueAtTime(surface === 'tile' ? 2.1 : 1.4, now);

    const noiseGain = ctx.createGain();
    const vol = surface === 'carpet' ? 0.05 : surface === 'wood' ? 0.085 : 0.095;
    noiseGain.gain.setValueAtTime(vol, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now);

    // 2. Subtle heel weight thump
    const thump = ctx.createOscillator();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime((surface === 'wood' ? 125 : 92) * jitter, now);
    thump.frequency.exponentialRampToValueAtTime(36, now + 0.05);

    const thumpGain = ctx.createGain();
    thumpGain.gain.setValueAtTime(surface === 'carpet' ? 0.04 : 0.06, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    thump.connect(thumpGain);
    thumpGain.connect(this.masterGain);
    thump.start(now);
    thump.stop(now + 0.06);
  }

  public playEmotePing(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 880, offset: 0, dur: 0.08 },
      { freq: 1318.5, offset: 0.055, dur: 0.14 },
    ];

    for (const n of notes) {
      const t = now + n.offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + n.dur + 0.01);
    }
  }

  public playWrongVoteImpact(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Low cinematic sub-bass drop
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(108, now);
    sub.frequency.exponentialRampToValueAtTime(26, now + 1.9);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.65, now + 0.04);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 2.0);

    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 2.05);

    // Dark brooding lowpass chord
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, now);
    lp.frequency.exponentialRampToValueAtTime(90, now + 2.1);
    lp.connect(this.masterGain);

    for (const [freq, type] of [
      [58, 'sawtooth'],
      [61, 'triangle'],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.14, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.15);

      osc.connect(g);
      g.connect(lp);
      osc.start(now);
      osc.stop(now + 2.2);
    }
  }

  public playKillImpact(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;

    // Crimson slash filtered noise sweep
    const slash = ctx.createBufferSource();
    slash.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3400, now);
    bp.frequency.exponentialRampToValueAtTime(240, now + 0.26);
    bp.Q.value = 1.6;

    const slashGain = ctx.createGain();
    slashGain.gain.setValueAtTime(0.001, now);
    slashGain.gain.linearRampToValueAtTime(0.42, now + 0.015);
    slashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    slash.connect(bp);
    bp.connect(slashGain);
    slashGain.connect(this.masterGain);
    slash.start(now);
    slash.stop(now + 0.3);

    // Punchy sub thud impact
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(96, now);
    thud.frequency.exponentialRampToValueAtTime(28, now + 0.32);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.001, now);
    thudGain.gain.linearRampToValueAtTime(0.62, now + 0.012);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.38);

    // Eerie heartbeat flatline tone
    const flatline = ctx.createOscillator();
    flatline.type = 'sine';
    flatline.frequency.setValueAtTime(980, now + 0.38);

    const flatGain = ctx.createGain();
    flatGain.gain.setValueAtTime(0.0001, now + 0.38);
    flatGain.gain.linearRampToValueAtTime(0.075, now + 0.5);
    flatGain.gain.setValueAtTime(0.075, now + 1.9);
    flatGain.gain.exponentialRampToValueAtTime(0.001, now + 2.7);

    flatline.connect(flatGain);
    flatGain.connect(this.masterGain);
    flatline.start(now + 0.38);
    flatline.stop(now + 2.75);
  }

  /* =====================================================================
   * 7. MODERN UI BUTTON SOUND EFFECTS (Click, Confirm Chime, Soft Toggle)
   * ===================================================================== */
  public playUiClick(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.028);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.036);
  }

  public playUiConfirm(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 660, offset: 0, dur: 0.075 },
      { freq: 990, offset: 0.055, dur: 0.11 },
    ];

    for (const n of notes) {
      const t = now + n.offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, t);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + n.dur + 0.01);
    }
  }

  public playUiToggle(expanded?: boolean): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const startFreq = expanded === false ? 760 : 540;
    const endFreq = expanded === false ? 500 : 780;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.052);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Crisp sparkling gold coin pickup chime (B5 -> E6) */
  public playCoinCollect(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 987.77, offset: 0, dur: 0.11 },   // B5
      { freq: 1318.51, offset: 0.075, dur: 0.24 }, // E6
    ];

    for (const n of notes) {
      const t = now + n.offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, t);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(n.freq * 2, t);

      const overGain = ctx.createGain();
      overGain.gain.setValueAtTime(0.22, t);
      overGain.gain.exponentialRampToValueAtTime(0.001, t + n.dur * 0.6);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

      osc.connect(gain);
      overtone.connect(overGain);
      overGain.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + n.dur + 0.02);
      overtone.stop(t + n.dur + 0.02);
    }
  }

  /** Triumphant golden arpeggio fanfare when grabbing the Sky Summit Crown Coin! */
  public playParkourSummitWin(): void {
    this.unlock();
    const ctx = this.getReadyContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, offset: 0.0, dur: 0.18 },   // C5
      { freq: 659.25, offset: 0.08, dur: 0.18 },  // E5
      { freq: 783.99, offset: 0.16, dur: 0.22 },  // G5
      { freq: 1046.5, offset: 0.24, dur: 0.55 },  // C6
    ];

    for (const n of notes) {
      const t = now + n.offset;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.freq, t);

      const shimmer = ctx.createOscillator();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(n.freq * 2, t);
      const shimmerGain = ctx.createGain();
      shimmerGain.gain.setValueAtTime(0.25, t);
      shimmerGain.gain.exponentialRampToValueAtTime(0.001, t + n.dur * 0.75);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);

      osc.connect(gain);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      shimmer.start(t);
      osc.stop(t + n.dur + 0.03);
      shimmer.stop(t + n.dur + 0.03);
    }
  }
}

export const audioEngine = new BunkerAudioEngine();
