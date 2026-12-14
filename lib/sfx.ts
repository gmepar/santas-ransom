/**
 * Pure Web Audio API 8-bit Chiptune SFX + Cozy Holiday Lo-Fi Music Loop Engine.
 * Zero external files; silent until explicit user interaction.
 * Cozy Background Music and Sound Effects have independent ON/OFF controls.
 */

const SFX_STORAGE_KEY = "sr_sfx_enabled_v1";

let sfxEnabled = true;
let initializedFromStorage = false;
const sfxListeners = new Set<() => void>();

let sharedCtx: AudioContext | null = null;

// Soundboard 8-bit trap beat loop state
let beatPlaying = false;
let beatIntervalId: number | null = null;
let beatStep = 0;
const beatListeners = new Set<() => void>();

// Cozy holiday background music state (independent from SFX, defaults OFF)
let musicPlaying = false;
let musicIntervalId: number | null = null;
let musicMasterGain: GainNode | null = null;
let musicStep = 0;
const musicListeners = new Set<() => void>();

function ensureStorageRead(): void {
  if (initializedFromStorage || typeof window === "undefined") return;
  initializedFromStorage = true;
  try {
    const raw = localStorage.getItem(SFX_STORAGE_KEY);
    if (raw === "0") sfxEnabled = false;
  } catch {
    // Ignore storage errors
  }
}

export function isSfxEnabled(): boolean {
  ensureStorageRead();
  return sfxEnabled;
}

export function setSfxEnabled(next: boolean): void {
  ensureStorageRead();
  sfxEnabled = next;
  if (!next && beatPlaying) {
    stopHolidayBeat();
  }
  try {
    localStorage.setItem(SFX_STORAGE_KEY, next ? "1" : "0");
  } catch {
    // Ignore storage errors
  }
  sfxListeners.forEach((cb) => cb());
}

export function subscribeSfx(cb: () => void): () => void {
  sfxListeners.add(cb);
  return () => sfxListeners.delete(cb);
}

export function isHolidayBeatPlaying(): boolean {
  return beatPlaying;
}

export function subscribeBeat(cb: () => void): () => void {
  beatListeners.add(cb);
  return () => beatListeners.delete(cb);
}

export function isCozyMusicPlaying(): boolean {
  return musicPlaying;
}

export function subscribeMusic(cb: () => void): () => void {
  musicListeners.add(cb);
  return () => musicListeners.delete(cb);
}

function getRawAudioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!sharedCtx || sharedCtx.state === "closed") {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      sharedCtx = new Ctor();
    }
    if (sharedCtx.state === "suspended") {
      void sharedCtx.resume();
    }
    return sharedCtx;
  } catch {
    return null;
  }
}

function getCtx(): AudioContext | null {
  if (!isSfxEnabled()) return null;
  return getRawAudioCtx();
}

function playTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    freq: number;
    endFreq?: number;
    startOffset?: number;
    duration: number;
    volume?: number;
    dest?: AudioNode;
  }
): void {
  const start = ctx.currentTime + (opts.startOffset ?? 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type ?? "square";
  osc.frequency.setValueAtTime(opts.freq, start);
  if (opts.endFreq) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(20, opts.endFreq),
      start + opts.duration
    );
  }
  const vol = opts.volume ?? 0.12;
  gain.gain.setValueAtTime(0.0008, start);
  gain.gain.linearRampToValueAtTime(vol, start + Math.min(0.015, opts.duration * 0.25));
  gain.gain.exponentialRampToValueAtTime(0.0008, start + opts.duration);
  osc.connect(gain);
  gain.connect(opts.dest ?? ctx.destination);
  osc.start(start);
  osc.stop(start + opts.duration + 0.02);
}

function playNoise(
  ctx: AudioContext,
  opts: {
    startOffset?: number;
    duration: number;
    highpassHz?: number;
    volume?: number;
    dest?: AudioNode;
  }
): void {
  const start = ctx.currentTime + (opts.startOffset ?? 0);
  const length = Math.max(1, Math.floor(ctx.sampleRate * opts.duration));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.setValueAtTime(opts.highpassHz ?? 1100, start);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(opts.volume ?? 0.14, start);
  gain.gain.exponentialRampToValueAtTime(0.0008, start + opts.duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(opts.dest ?? ctx.destination);
  src.start(start);
}

export function playClick(): void {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, { type: "triangle", freq: 560, endFreq: 720, duration: 0.04, volume: 0.06 });
}

export function playPoke(pokeCount = 1): void {
  const ctx = getCtx();
  if (!ctx) return;
  if (pokeCount === 5) {
    const notes = [330, 392, 494, 659, 587, 659];
    notes.forEach((f, i) => {
      playTone(ctx, {
        type: "square",
        freq: f,
        startOffset: i * 0.06,
        duration: 0.09,
        volume: 0.11,
      });
    });
    playTone(ctx, {
      type: "sawtooth",
      freq: 140,
      endFreq: 48,
      startOffset: 0.34,
      duration: 0.24,
      volume: 0.16,
    });
    return;
  }
  const base = 320 + Math.min(pokeCount, 6) * 48;
  playTone(ctx, {
    type: "square",
    freq: base,
    endFreq: base * 1.45,
    duration: 0.08,
    volume: 0.1,
  });
}

export function playRudolphHonk(boopCount = 1): void {
  const ctx = getCtx();
  if (!ctx) return;
  // Playful 8-bit reindeer nose honk + brief snitch beacon chirp
  const root = 240 + (boopCount % 3) * 28;
  playTone(ctx, {
    type: "sawtooth",
    freq: root,
    endFreq: root * 1.18,
    duration: 0.11,
    volume: 0.09,
  });
  playTone(ctx, {
    type: "triangle",
    freq: root * 2,
    endFreq: root * 1.7,
    startOffset: 0.09,
    duration: 0.12,
    volume: 0.11,
  });
  playTone(ctx, {
    type: "sine",
    freq: 1046.5,
    startOffset: 0.18,
    duration: 0.07,
    volume: 0.08,
  });
}

export function playCookieChomp(): void {
  const ctx = getCtx();
  if (!ctx) return;
  playNoise(ctx, { startOffset: 0, duration: 0.055, highpassHz: 900, volume: 0.15 });
  playNoise(ctx, { startOffset: 0.09, duration: 0.055, highpassHz: 1100, volume: 0.14 });
  playNoise(ctx, { startOffset: 0.18, duration: 0.06, highpassHz: 800, volume: 0.13 });
  playTone(ctx, {
    type: "triangle",
    freq: 587,
    startOffset: 0.26,
    duration: 0.08,
    volume: 0.12,
  });
  playTone(ctx, {
    type: "triangle",
    freq: 880,
    startOffset: 0.34,
    duration: 0.12,
    volume: 0.12,
  });
}

export function playLockSol(): void {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, { type: "square", freq: 988, startOffset: 0, duration: 0.07, volume: 0.1 });
  playTone(ctx, { type: "square", freq: 1318, startOffset: 0.07, duration: 0.16, volume: 0.1 });
  playTone(ctx, { type: "triangle", freq: 160, endFreq: 55, startOffset: 0.18, duration: 0.14, volume: 0.18 });
}

export function playStamp(verdict: "CLEARED" | "LEAKED"): void {
  const ctx = getCtx();
  if (!ctx) return;
  if (verdict === "CLEARED") {
    playTone(ctx, { type: "triangle", freq: 110, endFreq: 45, duration: 0.12, volume: 0.18 });
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      playTone(ctx, {
        type: "triangle",
        freq,
        startOffset: 0.05 + i * 0.065,
        duration: 0.12,
        volume: 0.12,
      });
    });
  } else {
    playNoise(ctx, { duration: 0.09, highpassHz: 300, volume: 0.18 });
    playTone(ctx, { type: "sawtooth", freq: 135, endFreq: 42, duration: 0.22, volume: 0.2 });
    [349.23, 311.13, 277.18, 220].forEach((freq, i) => {
      playTone(ctx, {
        type: "sawtooth",
        freq,
        startOffset: 0.08 + i * 0.08,
        duration: 0.13,
        volume: 0.1,
      });
    });
  }
}

export function playHoHoNo(): void {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, { type: "square", freq: 392, startOffset: 0, duration: 0.1, volume: 0.11 });
  playTone(ctx, { type: "square", freq: 349, startOffset: 0.14, duration: 0.1, volume: 0.11 });
  playTone(ctx, {
    type: "sawtooth",
    freq: 293,
    endFreq: 146,
    startOffset: 0.28,
    duration: 0.34,
    volume: 0.13,
  });
}

export function playShameBell(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const hit = (offset: number) => {
    playTone(ctx, { type: "triangle", freq: 987.77, startOffset: offset, duration: 0.28, volume: 0.14 });
    playTone(ctx, { type: "sine", freq: 1480, startOffset: offset, duration: 0.2, volume: 0.07 });
    playTone(ctx, { type: "sine", freq: 2489, startOffset: offset, duration: 0.16, volume: 0.05 });
  };
  hit(0);
  hit(0.24);
}

export function playAirhorn(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const blast = (offset: number, dur: number) => {
    [466.16, 472.5, 587.33, 698.46].forEach((f) => {
      playTone(ctx, {
        type: "sawtooth",
        freq: f * 0.96,
        endFreq: f,
        startOffset: offset,
        duration: dur,
        volume: 0.06,
      });
    });
  };
  blast(0, 0.12);
  blast(0.15, 0.12);
  blast(0.3, 0.36);
}

function triggerTrapBeatStep(ctx: AudioContext, step: number): void {
  if (step === 0 || step === 6 || step === 10) {
    playTone(ctx, { type: "sine", freq: 122, endFreq: 38, duration: 0.19, volume: 0.26 });
  }
  if (step === 4 || step === 12) {
    playNoise(ctx, { duration: 0.095, highpassHz: 1400, volume: 0.13 });
  }
  if (step % 2 === 0 || step === 15) {
    playTone(ctx, {
      type: "triangle",
      freq: step % 4 === 2 ? 3520 : 2637,
      duration: 0.04,
      volume: 0.035,
    });
  }
  const lead: Record<number, number> = {
    0: 659.25,
    2: 659.25,
    4: 659.25,
    7: 783.99,
    8: 523.25,
    10: 587.33,
    12: 659.25,
    14: 493.88,
  };
  if (lead[step]) {
    playTone(ctx, {
      type: "triangle",
      freq: lead[step],
      duration: 0.11,
      volume: 0.07,
    });
  }
}

export function stopHolidayBeat(): void {
  if (beatIntervalId !== null && typeof window !== "undefined") {
    window.clearInterval(beatIntervalId);
    beatIntervalId = null;
  }
  beatPlaying = false;
  beatStep = 0;
  beatListeners.forEach((cb) => cb());
}

export function toggleHolidayBeat(): boolean {
  if (beatPlaying) {
    stopHolidayBeat();
    return false;
  }
  if (!isSfxEnabled()) {
    setSfxEnabled(true);
  }
  const ctx = getCtx();
  if (!ctx || typeof window === "undefined") return false;

  beatPlaying = true;
  beatStep = 0;
  triggerTrapBeatStep(ctx, 0);
  beatIntervalId = window.setInterval(() => {
    const activeCtx = getCtx();
    if (!activeCtx) {
      stopHolidayBeat();
      return;
    }
    beatStep = (beatStep + 1) % 16;
    triggerTrapBeatStep(activeCtx, beatStep);
  }, 139);

  beatListeners.forEach((cb) => cb());
  return true;
}

// Cozy Holiday Lo-Fi / Music-Box Chiptune Loop (warm F major jazz progression)
const COZY_CHORDS: Array<{ bass: number; pad: number[]; arp: number[] }> = [
  // Fmaj7
  { bass: 87.31, pad: [174.61, 220.0, 261.63, 329.63], arp: [523.25, 659.25, 587.33, 523.25] },
  // Dm7
  { bass: 73.42, pad: [146.83, 220.0, 261.63, 349.23], arp: [440.0, 523.25, 587.33, 440.0] },
  // Gm7
  { bass: 98.0, pad: [196.0, 233.08, 293.66, 349.23], arp: [466.16, 587.33, 523.25, 466.16] },
  // C9
  { bass: 65.41, pad: [196.0, 233.08, 293.66, 329.63], arp: [523.25, 587.33, 659.25, 523.25] },
];

function triggerCozyMusicStep(
  ctx: AudioContext,
  dest: AudioNode,
  step: number
): void {
  const bar = Math.floor(step / 8) % COZY_CHORDS.length;
  const sub = step % 8;
  const chord = COZY_CHORDS[bar];

  // Warm fireplace Rhodes-style chord on beat 1 of each bar
  if (sub === 0) {
    playTone(ctx, {
      type: "sine",
      freq: chord.bass,
      duration: 1.85,
      volume: 0.14,
      dest,
    });
    chord.pad.forEach((freq, idx) => {
      playTone(ctx, {
        type: "triangle",
        freq,
        startOffset: idx * 0.025,
        duration: 1.9,
        volume: 0.045,
        dest,
      });
    });
  }

  // Soft music-box holiday arpeggio on alternating eighth steps
  if (sub === 0 || sub === 2 || sub === 4 || sub === 6) {
    const arpNote = chord.arp[sub / 2];
    if (arpNote) {
      playTone(ctx, {
        type: "sine",
        freq: arpNote,
        duration: 0.42,
        volume: 0.055,
        dest,
      });
    }
  }

  // Whisper-soft festive sleigh shimmer on off-beats
  if (sub === 2 || sub === 6) {
    playTone(ctx, {
      type: "sine",
      freq: sub === 2 ? 2637 : 2093,
      duration: 0.07,
      volume: 0.015,
      dest,
    });
  }

  // Subtle lo-fi brush tick on beat 3
  if (sub === 4) {
    playNoise(ctx, {
      duration: 0.045,
      highpassHz: 3200,
      volume: 0.022,
      dest,
    });
  }
}

export function stopCozyMusic(): void {
  if (musicIntervalId !== null && typeof window !== "undefined") {
    window.clearInterval(musicIntervalId);
    musicIntervalId = null;
  }
  if (musicMasterGain && sharedCtx) {
    try {
      const now = sharedCtx.currentTime;
      musicMasterGain.gain.cancelScheduledValues(now);
      musicMasterGain.gain.setValueAtTime(musicMasterGain.gain.value, now);
      musicMasterGain.gain.linearRampToValueAtTime(0.0001, now + 0.12);
      const oldNode = musicMasterGain;
      window.setTimeout(() => {
        try {
          oldNode.disconnect();
        } catch {
          // Already disconnected
        }
      }, 160);
    } catch {
      // Ignore cleanup errors
    }
    musicMasterGain = null;
  }
  musicPlaying = false;
  musicStep = 0;
  musicListeners.forEach((cb) => cb());
}

export function toggleCozyMusic(): boolean {
  if (musicPlaying) {
    stopCozyMusic();
    return false;
  }
  const ctx = getRawAudioCtx();
  if (!ctx || typeof window === "undefined") return false;

  // Warm lowpass filter + gentle master gain for cozy tavern feel
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1450, ctx.currentTime);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(0.65, ctx.currentTime + 0.35);

  filter.connect(master);
  master.connect(ctx.destination);
  musicMasterGain = master;

  musicPlaying = true;
  musicStep = 0;
  triggerCozyMusicStep(ctx, filter, 0);

  // Cozy ~84 BPM eighth-note step (~355ms)
  musicIntervalId = window.setInterval(() => {
    if (!musicPlaying || !sharedCtx || sharedCtx.state === "closed") {
      stopCozyMusic();
      return;
    }
    musicStep = (musicStep + 1) % (COZY_CHORDS.length * 8);
    triggerCozyMusicStep(sharedCtx, filter, musicStep);
  }, 355);

  musicListeners.forEach((cb) => cb());
  return true;
}
