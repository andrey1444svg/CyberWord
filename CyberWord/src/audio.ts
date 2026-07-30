/**
 * Relaxing Web Audio API sound generator for Chamomile Word Game.
 * Features:
 * - Soft marimba/kalimba petal key press sound effects
 * - Harmonious success chord chimes
 * - Gentle error/shake thud
 * - Procedurally generated ambient background music for deep relaxation
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private musicGainNode: GainNode | null = null;
  private sfxGainNode: GainNode | null = null;
  private masterGainNode: GainNode | null = null;
  
  private musicPlaying = false;
  private musicInterval: number | null = null;
  private sfxEnabled = true;
  private musicEnabled = true;

  private sfxVolume = 0.7;
  private musicVolume = 0.35;

  // Pentatonic scale frequencies for soothing petal tap sounds (C4 - E5)
  private scaleFreqs = [
    261.63, // C4
    293.66, // D4
    329.63, // E4
    392.00, // G4
    440.00, // A4
    523.25, // C5
    587.33, // D5
    659.25, // E5
  ];

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGainNode = this.ctx.createGain();
      this.masterGainNode.gain.setValueAtTime(1.0, this.ctx.currentTime);
      this.masterGainNode.connect(this.ctx.destination);

      this.sfxGainNode = this.ctx.createGain();
      this.sfxGainNode.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
      this.sfxGainNode.connect(this.masterGainNode);

      this.musicGainNode = this.ctx.createGain();
      this.musicGainNode.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
      this.musicGainNode.connect(this.masterGainNode);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    if (this.sfxGainNode && this.ctx) {
      this.sfxGainNode.gain.setValueAtTime(this.sfxVolume, this.ctx.currentTime);
    }
  }

  public setMusicVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    if (this.musicGainNode && this.ctx) {
      this.musicGainNode.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
    }
  }

  public toggleSfx(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  public toggleMusic(enabled: boolean) {
    this.musicEnabled = enabled;
    if (enabled && !this.musicPlaying) {
      this.startAmbientMusic();
    } else if (!enabled && this.musicPlaying) {
      this.stopAmbientMusic();
    }
  }

  /**
   * Play soft acoustic marimba chime on key press / petal touch
   */
  public playKeyTap(noteIndex = 0) {
    if (!this.sfxEnabled) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGainNode) return;

    const freq = this.scaleFreqs[noteIndex % this.scaleFreqs.length];
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();

    // Warm triangle/sine blend for wooden kalimba/marimba texture
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Warm low-pass filter
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(300, now + 0.2);

    // Envelope
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + 0.36);
  }

  /**
   * Soft click sound for UI buttons
   */
  public playClick() {
    if (!this.sfxEnabled) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.05);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * Play success chime when a target word is found
   */
  public playWordSuccess() {
    if (!this.sfxEnabled) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    // Pleasant C major 7 chord arpeggio (C5 - E5 - G5 - B5 - C6)
    const chord = [523.25, 659.25, 783.99, 987.77, 1046.50];

    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGainNode) return;
      const noteTime = now + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.001, noteTime);
      gain.gain.linearRampToValueAtTime(0.2, noteTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.6);

      osc.connect(gain);
      gain.connect(this.sfxGainNode);

      osc.start(noteTime);
      osc.stop(noteTime + 0.65);
    });
  }

  /**
   * Play honey bonus word sound
   */
  public playBonusWord() {
    if (!this.sfxEnabled) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    // Warm bubbly glissando (G4 -> C5 -> G5)
    [392.00, 523.25, 783.99].forEach((freq, idx) => {
      if (!this.ctx || !this.sfxGainNode) return;
      const noteTime = now + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteTime);

      gain.gain.setValueAtTime(0.001, noteTime);
      gain.gain.linearRampToValueAtTime(0.18, noteTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.4);

      osc.connect(gain);
      gain.connect(this.sfxGainNode);

      osc.start(noteTime);
      osc.stop(noteTime + 0.45);
    });
  }

  /**
   * Soft error sound when an invalid word is entered
   */
  public playError() {
    if (!this.sfxEnabled) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.linearRampToValueAtTime(140, now + 0.15);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + 0.21);
  }

  /**
   * Play victory celebration sound on level completed
   */
  public playVictory() {
    if (!this.sfxEnabled) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const notes = [
      { freq: 523.25, delay: 0 },    // C5
      { freq: 659.25, delay: 0.12 }, // E5
      { freq: 783.99, delay: 0.24 }, // G5
      { freq: 1046.50, delay: 0.36 },// C6
      { freq: 1318.51, delay: 0.52 },// E6
    ];

    notes.forEach((n) => {
      if (!this.ctx || !this.sfxGainNode) return;
      const noteTime = now + n.delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, noteTime);

      gain.gain.setValueAtTime(0.001, noteTime);
      gain.gain.linearRampToValueAtTime(0.22, noteTime + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, noteTime + 0.8);

      osc.connect(gain);
      gain.connect(this.sfxGainNode);

      osc.start(noteTime);
      osc.stop(noteTime + 0.85);
    });
  }

  /**
   * Hint sound
   */
  public playHintSound() {
    if (!this.sfxEnabled) return;
    this.initCtx();
    if (!this.ctx || !this.sfxGainNode) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); // D5
    osc.frequency.exponentialRampToValueAtTime(880.00, now + 0.25); // A5

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.15, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);

    osc.connect(gain);
    gain.connect(this.sfxGainNode);

    osc.start(now);
    osc.stop(now + 0.42);
  }

  /**
   * Start procedural ambient background music
   * Plays soft ambient swells and gentle pentatonic chime notes
   */
  public startAmbientMusic() {
    if (this.musicPlaying || !this.musicEnabled) return;
    this.initCtx();
    if (!this.ctx) return;

    this.musicPlaying = true;

    // Ambient chords schedule (soft warm pad notes)
    const ambientChords = [
      [261.63, 329.63, 392.00, 493.88], // Cmaj7 (C4, E4, G4, B4)
      [220.00, 261.63, 329.63, 392.00], // Am7 (A3, C4, E4, G4)
      [174.61, 261.63, 329.63, 440.00], // Fmaj7 (F3, C4, E4, A4)
      [196.00, 246.94, 293.66, 392.00]  // G6 (G3, B3, D4, G4)
    ];

    let chordIdx = 0;

    const playAmbientSwell = () => {
      if (!this.musicPlaying || !this.ctx || !this.musicGainNode || !this.musicEnabled) return;

      const now = this.ctx.currentTime;
      const chord = ambientChords[chordIdx % ambientChords.length];
      chordIdx++;

      // Play soft pad notes for the current chord
      chord.forEach((freq) => {
        if (!this.ctx || !this.musicGainNode) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450, now);

        // Long gentle swell envelope (3s attack, 5s sustain/decay)
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.04, now + 2.5);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 7.5);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.musicGainNode);

        osc.start(now);
        osc.stop(now + 7.6);
      });

      // Also trigger a gentle random chime note
      const chimeFreqs = [523.25, 659.25, 783.99, 880.00, 1046.50];
      const randomChimeFreq = chimeFreqs[Math.floor(Math.random() * chimeFreqs.length)];
      const chimeTime = now + 1.2 + Math.random() * 2.5;

      const chimeOsc = this.ctx.createOscillator();
      const chimeGain = this.ctx.createGain();

      chimeOsc.type = 'sine';
      chimeOsc.frequency.setValueAtTime(randomChimeFreq, chimeTime);

      chimeGain.gain.setValueAtTime(0.0001, chimeTime);
      chimeGain.gain.linearRampToValueAtTime(0.025, chimeTime + 0.05);
      chimeGain.gain.exponentialRampToValueAtTime(0.0001, chimeTime + 2.0);

      chimeOsc.connect(chimeGain);
      chimeGain.connect(this.musicGainNode);

      chimeOsc.start(chimeTime);
      chimeOsc.stop(chimeTime + 2.1);
    };

    // Play first swell immediately
    playAmbientSwell();

    // Loop swells every 7 seconds
    this.musicInterval = window.setInterval(() => {
      playAmbientSwell();
    }, 7000);
  }

  public stopAmbientMusic() {
    this.musicPlaying = false;
    if (this.musicInterval !== null) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
  }
}

export const audioEngine = new AudioEngine();
