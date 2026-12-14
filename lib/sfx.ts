/**
 * Pure Web Audio API 8-bit Chiptune SFX & Holiday Trap Loop Engine.
 * Zero external files; remains silent until explicit user interaction.
 */

const SFX_STORAGE_KEY = "sr_sfx_enabled_v1";

let sfxEnabled = true;
let initializedFromStorage = false;
const sfxListeners = new Set<() => void>();

let sharedCtx: AudioContext | null = null;

// Background 8-bit holiday trap beat state
let beatPlaying = false;
let beatIntervalId: number | null = null;
let beatStep = 0;
const beatListeners = new Set<() => void>();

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

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!isSfxEnabled()) return null;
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

function playTone(
  ctx: AudioContext,
  opts: {
    type?: OscillatorType;
    freq: number;
    endFreq?: number;
    startOffset?: number;
    duration: number;
    volume?: number;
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
  gain.gain.setValueAtTime(vol, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + opts.duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + opts.duration + 0.01);
}

function playNoise(
  ctx: AudioContext,
  opts: {
    startOffset?: number;
    duration: number;
    highpassHz?: number;
    volume?: number;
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
  gain.gain.exponentialRampToValueAtTime(0.001, start + opts.duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(start);
}

export function playClick(): void {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, { type: "square", freq: 620, endFreq: 780, duration: 0.04, volume: 0.05 });
}

export function playPoke(pokeCount = 1): void {
  const ctx = getCtx();
  if (!ctx) return;
  if (pokeCount === 5) {
    // 5-poke Deal With It Easter Egg fanfare
    const notes = [330, 392, 494, 659, 587, 659];
    notes.forEach((f, i) => {
      playTone(ctx, {
        type: "square",
        freq: f,
        startOffset: i * 0.06,
        duration: 0.09,
        volume: 0.12,
      });
    });
    playTone(ctx, {
      type: "sawtooth",
      freq: 140,
      endFreq: 48,
      startOffset: 0.34,
      duration: 0.24,
      volume: 0.18,
    });
    return;
  }
  const base = 320 + Math.min(pokeCount, 6) * 48;
  playTone(ctx, {
    type: "square",
    freq: base,
    endFreq: base * 1.45,
    duration: 0.08,
    volume: 0.11,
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
  // Arcade coin insert + vault lock clank
  playTone(ctx, { type: "square", freq: 988, startOffset: 0, duration: 0.07, volume: 0.11 });
  playTone(ctx, { type: "square", freq: 1318, startOffset: 0.07, duration: 0.16, volume: 0.11 });
  playTone(ctx, { type: "triangle", freq: 160, endFreq: 55, startOffset: 0.18, duration: 0.14, volume: 0.18 });
}

export function playStamp(verdict: "CLEARED" | "LEAKED"): void {
  const ctx = getCtx();
  if (!ctx) return;
  if (verdict === "CLEARED") {
    playTone(ctx, { type: "triangle", freq: 110, endFreq: 45, duration: 0.12, volume: 0.2 });
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      playTone(ctx, {
        type: "square",
        freq,
        startOffset: 0.05 + i * 0.065,
        duration: 0.11,
        volume: 0.1,
      });
    });
  } else {
    // Heavy LEAKED stamp slam + descending fail alarm
    playNoise(ctx, { duration: 0.09, highpassHz: 300, volume: 0.2 });
    playTone(ctx, { type: "sawtooth", freq: 135, endFreq: 42, duration: 0.22, volume: 0.22 });
    [349.23, 311.13, 277.18, 220].forEach((freq, i) => {
      playTone(ctx, {
        type: "sawtooth",
        freq,
        startOffset: 0.08 + i * 0.08,
        duration: 0.13,
        volume: 0.11,
      });
    });
  }
}

export function playHoHoNo(): void {
  const ctx = getCtx();
  if (!ctx) return;
  // Ho - Ho - NOOOO
  playTone(ctx, { type: "square", freq: 392, startOffset: 0, duration: 0.1, volume: 0.12 });
  playTone(ctx, { type: "square", freq: 349, startOffset: 0.14, duration: 0.1, volume: 0.12 });
  playTone(ctx, {
    type: "sawtooth",
    freq: 293,
    endFreq: 146,
    startOffset: 0.28,
    duration: 0.34,
    volume: 0.14,
  });
}

export function playShameBell(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const hit = (offset: number) => {
    playTone(ctx, { type: "triangle", freq: 987.77, startOffset: offset, duration: 0.28, volume: 0.14 });
    playTone(ctx, { type: "square", freq: 1480, startOffset: offset, duration: 0.2, volume: 0.06 });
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
        volume: 0.065,
      });
    });
  };
  blast(0, 0.12);
  blast(0.15, 0.12);
  blast(0.3, 0.36);
}

function triggerTrapBeatStep(ctx: AudioContext, step: number): void {
  // 16-step 8-bit festive trap groove (minor jingle bells lead)
  if (step === 0 || step === 6 || step === 10) {
    playTone(ctx, { type: "sine", freq: 122, endFreq: 38, duration: 0.19, volume: 0.28 });
  }
  if (step === 4 || step === 12) {
    playNoise(ctx, { duration: 0.095, highpassHz: 1400, volume: 0.14 });
  }
  if (step % 2 === 0 || step === 15) {
    // Sleigh-bell ticks
    playTone(ctx, {
      type: "triangle",
      freq: step % 4 === 2 ? 3520 : 2637,
      duration: 0.04,
      volume: 0.035,
    });
  }
  // Minor festive melody (E minor / Phrygian jingle flip)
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
      type: "square",
      freq: lead[step],
      duration: 0.1,
      volume: 0.055,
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
  // 108 BPM sixteenth note (~139ms)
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
