/* ============================================================================
   Fixed Romantic Audio Engine
   - Plays CUSTOM_SONG_URL (song.mp3) if configured and available
   - Falls back cleanly to loud, warm Web Audio felt-piano / music box / ambient
   ============================================================================ */
class RomanticAudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.compressor = null;
    this.filter = null;
    this.delay = null;
    this.delayFeedback = null;
    this.delayMix = null;

    this.customUrl = (window.SITE_CONFIG && window.SITE_CONFIG.CUSTOM_SONG_URL || '').trim();
    this.customAudio = null;
    this.customFailed = false;

    this.mood = this.customUrl ? 'custom' : 'piano';
    this.isPlaying = false;
    this.timer = null;
    this.step = 0;

    // Fmaj7 – Em7 – Dm7 – Cmaj7 (warm 90s ballad progression)
    this.chords = [
      [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj7
      [164.81, 196.00, 246.94, 293.66, 392.00], // Em7
      [146.83, 174.61, 220.00, 261.63, 329.63], // Dm7
      [130.81, 164.81, 196.00, 246.94, 329.63], // Cmaj7
    ];

    if (this.customUrl) {
      this.customAudio = new Audio(this.customUrl);
      this.customAudio.loop = true;
      this.customAudio.preload = 'auto';
      this.customAudio.volume = 0.6;
      this.customAudio.addEventListener('error', () => {
        console.warn('Could not load CUSTOM_SONG_URL, falling back to built-in piano.');
        this.customFailed = true;
        if (this.mood === 'custom') {
          this.mood = 'piano';
          this.updateLabel();
          if (this.isPlaying) {
            this.stopSynthTimer();
            this.startSynthLoop();
          }
        }
      });
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();

      // Master bus boosted so phone speakers hear it clearly
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.68;

      // Soft warm filter (higher cutoff so notes stay crisp & audible)
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 3600;
      this.filter.Q.value = 0.5;

      // Gentle room echo delay for dreamy piano warmth
      this.delay = this.ctx.createDelay(1.0);
      this.delay.delayTime.value = 0.36;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.24;
      this.delayMix = this.ctx.createGain();
      this.delayMix.gain.value = 0.22;

      // Compressor prevents clipping while keeping perceived volume rich
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.005;
      this.compressor.release.value = 0.2;

      this.master.connect(this.filter);
      this.filter.connect(this.compressor);

      // Delay wet path
      this.filter.connect(this.delay);
      this.delay.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delay);
      this.delay.connect(this.delayMix);
      this.delayMix.connect(this.compressor);

      this.compressor.connect(this.ctx.destination);
    }

    // Unlock iOS/Safari audio synchronously inside user gesture
    try {
      const silent = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = silent;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch (_) {
      // Safe to ignore
    }

    return true;
  }

  async unlockAndResume() {
    if (!this.ensureContext()) return false;
    if (this.ctx.state !== 'running') {
      try {
        await this.ctx.resume();
      } catch (err) {
        console.warn('AudioContext resume waiting for user gesture:', err);
      }
    }
    return this.ctx.state === 'running';
  }

  playNote(freq, duration = 2.6, gainVal = 0.28, type = 'triangle', detune = 0) {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.detune.value = detune;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.06);
  }

  tick() {
    if (!this.isPlaying || this.mood === 'custom') return;
    const chordIdx = Math.floor(this.step / 4) % this.chords.length;
    const noteIdx = this.step % 4;
    const chord = this.chords[chordIdx];

    if (this.mood === 'piano') {
      if (noteIdx === 0) {
        this.playNote(chord[0] / 2, 4.0, 0.34, 'sine');
        this.playNote(chord[0], 3.2, 0.14, 'triangle', -3);
      }
      const f = chord[noteIdx + 1];
      this.playNote(f, 2.7, 0.26, 'triangle', 2.5);
      this.playNote(f * 2, 1.8, 0.09, 'sine');
    } else if (this.mood === 'musicbox') {
      const f = chord[(noteIdx + 1) % chord.length] * 2;
      this.playNote(f, 2.2, 0.24, 'sine');
      this.playNote(f * 1.5, 1.5, 0.08, 'sine');
      if (noteIdx === 0) this.playNote(chord[0], 3.0, 0.14, 'sine');
    } else {
      // Quiet Balcony ambient pad + gentle chimes
      if (noteIdx === 0) {
        this.playNote(chord[0] / 2, 5.2, 0.30, 'sine');
        this.playNote(chord[2], 4.8, 0.16, 'sine');
      }
      if (noteIdx === 2) {
        this.playNote(chord[4], 3.6, 0.18, 'sine');
      }
    }
    this.step++;
  }

  startSynthLoop() {
    this.stopSynthTimer();
    const interval = this.mood === 'musicbox' ? 660 : this.mood === 'balcony' ? 1320 : 940;
    this.tick();
    this.timer = setInterval(() => this.tick(), interval);
  }

  stopSynthTimer() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async start() {
    await this.unlockAndResume();
    this.isPlaying = true;

    if (this.mood === 'custom' && this.customAudio && !this.customFailed) {
      this.stopSynthTimer();
      try {
        await this.customAudio.play();
      } catch (err) {
        console.warn('Custom MP3 blocked or unavailable, switching to built-in piano:', err);
        this.customFailed = true;
        this.mood = 'piano';
        this.startSynthLoop();
      }
    } else {
      if (this.customAudio) this.customAudio.pause();
      this.startSynthLoop();
    }

    this.updateUI();
  }

  stop() {
    this.isPlaying = false;
    this.stopSynthTimer();
    if (this.customAudio) this.customAudio.pause();
    this.updateUI();
  }

  toggle() {
    if (this.isPlaying) this.stop();
    else this.start();
  }

  async setMood(m) {
    if (m === 'custom' && (!this.customAudio || this.customFailed)) {
      m = 'piano';
    }
    this.mood = m;
    this.updateLabel();
    if (this.isPlaying) {
      await this.start();
    }
  }

  updateLabel() {
    const label = document.getElementById('musicTrackLabel');
    if (!label) return;
    const names = {
      custom: 'Our Song',
      piano: 'Midnight Piano',
      musicbox: 'Music Box',
      balcony: 'Quiet Balcony',
    };
    label.textContent = this.isPlaying ? (names[this.mood] || 'Midnight Piano') : 'Play music';
  }

  updateUI() {
    const eq = document.getElementById('eqBars');
    if (eq) eq.classList.toggle('eq-playing', this.isPlaying);
    this.updateLabel();
  }

  async playEnvelopeOpen() {
    const ready = await this.unlockAndResume();
    if (!ready) return;
    this.playNote(320, 0.18, 0.24, 'triangle');
    setTimeout(() => this.playNote(480, 0.34, 0.18, 'sine'), 80);

    // Gentle filtered noise burst for paper rustle
    const now = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * 0.26);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.42));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1600;
    bp.Q.value = 0.8;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.18, now);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.compressor);
    noise.start(now);
  }

  async playSparkleChime() {
    const ready = await this.unlockAndResume();
    if (!ready) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => setTimeout(() => this.playNote(n, 1.4, 0.2, 'sine'), i * 85));
  }

  async playOwnerChime() {
    const ready = await this.unlockAndResume();
    if (!ready) return;
    this.playNote(587.33, 1.0, 0.26, 'sine');
    setTimeout(() => this.playNote(880, 1.6, 0.24, 'sine'), 160);
  }
}

window.romanticAudio = new RomanticAudioEngine();
