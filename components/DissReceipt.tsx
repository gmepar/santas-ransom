"use client";

import { useEffect, useRef, useState } from "react";
import type { DissTrack, NaughtyReceipt } from "@/lib/types";

interface DissReceiptProps {
  ransomId: string;
  dissTrack?: DissTrack;
  receipt?: NaughtyReceipt;
}

/**
 * Isolated Shelled AI Power-Up presentation module:
 * Renders Rudolph's 32-bit Midnight Noir cassette Diss Track player
 * (calls POST /api/diss-audio for ElevenLabs Callum/George character vocals
 * over a warm ducked 92 BPM beat, falling back cleanly to Web Audio + Web Speech)
 * alongside the downloadable frost-dossier Naughty/Nice receipt slip.
 */
export function DissReceipt({
  ransomId,
  dissTrack,
  receipt,
}: DissReceiptProps) {
  const [playing, setPlaying] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [beatOnly, setBeatOnly] = useState(false);
  const [activeBar, setActiveBar] = useState<number>(-1);
  const [voiceMode, setVoiceMode] = useState<"elevenlabs" | "synth" | null>(
    null
  );
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const beatBusRef = useRef<GainNode | null>(null);
  const beatTimerRef = useRef<number | null>(null);
  const barTimerRef = useRef<number | null>(null);
  const voiceElRef = useRef<HTMLAudioElement | null>(null);
  const cachedAudioRef = useRef<{ key: string; url: string } | null>(null);
  const stepRef = useRef<number>(0);

  const stopPlayback = () => {
    if (beatTimerRef.current !== null) {
      window.clearInterval(beatTimerRef.current);
      beatTimerRef.current = null;
    }
    if (barTimerRef.current !== null) {
      window.clearTimeout(barTimerRef.current);
      barTimerRef.current = null;
    }
    if (voiceElRef.current) {
      voiceElRef.current.pause();
      voiceElRef.current.currentTime = 0;
      voiceElRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    beatBusRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setPlaying(false);
    setLoadingAudio(false);
    setActiveBar(-1);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
      if (cachedAudioRef.current) {
        URL.revokeObjectURL(cachedAudioRef.current.url);
        cachedAudioRef.current = null;
      }
    };
  }, []);

  const triggerBeatStep = (
    ctx: AudioContext,
    dest: AudioNode,
    step: number
  ) => {
    const now = ctx.currentTime;

    // Warm subby boom-bap kick
    if (step === 0 || step === 6 || step === 10) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(118, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.17);
      gain.gain.setValueAtTime(0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.24);
    }

    // Soft brushed noir snare (band-limited so it never masks vocal consonants)
    if (step === 4 || step === 12) {
      const bufferSize = Math.floor(ctx.sampleRate * 0.095);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufferSize, 1.4);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1150, now);
      filter.Q.setValueAtTime(0.9, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(now);
    }

    // Gentle festive bell-hat pulse
    if (step % 2 === 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(step % 4 === 2 ? 2960 : 2349, now);
      gain.gain.setValueAtTime(0.022, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.05);
    }

    // Warm mellow bassline
    const bassNotes: Record<number, number> = {
      0: 65.41,
      8: 58.27,
      12: 51.91,
      14: 49.0,
    };
    if (bassNotes[step]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(190, now);

      osc.frequency.setValueAtTime(bassNotes[step], now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.36);
    }
  };

  const fetchElevenLabsAudioUrl = async (
    bars: string[]
  ): Promise<string | null> => {
    const cacheKey = bars.join("\n");
    if (cachedAudioRef.current?.key === cacheKey) {
      return cachedAudioRef.current.url;
    }
    try {
      const res = await fetch("/api/diss-audio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bars, text: cacheKey }),
      });
      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || !contentType.includes("audio/")) {
        return null;
      }
      const blob = await res.blob();
      if (blob.size === 0) return null;
      if (cachedAudioRef.current) {
        URL.revokeObjectURL(cachedAudioRef.current.url);
      }
      const url = URL.createObjectURL(blob);
      cachedAudioRef.current = { key: cacheKey, url };
      return url;
    } catch {
      return null;
    }
  };

  const startPlayback = async () => {
    if (!dissTrack || dissTrack.bars.length === 0) return;
    stopPlayback();
    setAudioError(null);

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      stepRef.current = 0;

      const bpm = dissTrack.bpm || 92;
      const sixteenthMs = Math.round((60 / bpm / 4) * 1000);
      const barMs = sixteenthMs * 16;

      let voiceUrl: string | null = null;
      if (!beatOnly) {
        setLoadingAudio(true);
        voiceUrl = await fetchElevenLabsAudioUrl(dissTrack.bars);
        setLoadingAudio(false);
        if (!audioCtxRef.current) return;
      }

      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      // Dedicated beat bus: duck volume & roll off highs when spoken vocals lead
      const beatMaster = ctx.createGain();
      const beatFilter = ctx.createBiquadFilter();
      beatFilter.type = "lowpass";
      beatFilter.frequency.setValueAtTime(
        beatOnly ? 12000 : 2400,
        ctx.currentTime
      );

      const targetBeatGain = beatOnly ? 0.92 : 0.28;
      beatMaster.gain.setValueAtTime(0.001, ctx.currentTime);
      beatMaster.gain.linearRampToValueAtTime(
        targetBeatGain,
        ctx.currentTime + 0.16
      );

      beatMaster.connect(beatFilter);
      beatFilter.connect(ctx.destination);
      beatBusRef.current = beatMaster;

      triggerBeatStep(ctx, beatMaster, 0);
      beatTimerRef.current = window.setInterval(() => {
        stepRef.current = (stepRef.current + 1) % 16;
        if (audioCtxRef.current && beatBusRef.current) {
          triggerBeatStep(
            audioCtxRef.current,
            beatBusRef.current,
            stepRef.current
          );
        }
      }, sixteenthMs);

      setPlaying(true);

      // Path A: Expressive ElevenLabs character voice leading cleanly over ducked 92 BPM beat
      if (voiceUrl && !beatOnly) {
        setVoiceMode("elevenlabs");
        const audio = new Audio(voiceUrl);
        audio.volume = 1.0;
        voiceElRef.current = audio;

        audio.ontimeupdate = () => {
          if (!audio.duration || !Number.isFinite(audio.duration)) return;
          const ratio = audio.currentTime / audio.duration;
          const idx = Math.min(
            dissTrack.bars.length - 1,
            Math.floor(ratio * dissTrack.bars.length)
          );
          setActiveBar(idx);
        };
        audio.onended = () => {
          if (audioCtxRef.current && beatBusRef.current) {
            const now = audioCtxRef.current.currentTime;
            beatBusRef.current.gain.cancelScheduledValues(now);
            beatBusRef.current.gain.setValueAtTime(
              beatBusRef.current.gain.value,
              now
            );
            beatBusRef.current.gain.linearRampToValueAtTime(0.001, now + 0.22);
            barTimerRef.current = window.setTimeout(() => stopPlayback(), 240);
          } else {
            stopPlayback();
          }
        };
        audio.onerror = () => {
          stopPlayback();
        };

        setActiveBar(0);
        await audio.play();
        return;
      }

      // Path B: Built-in Web Speech + ducked 92 BPM beat fallback (zero external dependencies)
      setVoiceMode(beatOnly ? null : "synth");
      const hasSpeech =
        !beatOnly &&
        typeof window !== "undefined" &&
        "speechSynthesis" in window;

      const speakBar = (index: number) => {
        if (!audioCtxRef.current) return;
        if (index >= dissTrack.bars.length) {
          stopPlayback();
          return;
        }
        setActiveBar(index);

        if (hasSpeech) {
          const utter = new SpeechSynthesisUtterance(dissTrack.bars[index]);
          utter.rate = 0.98;
          utter.pitch = 0.88;
          utter.onend = () => {
            barTimerRef.current = window.setTimeout(
              () => speakBar(index + 1),
              240
            );
          };
          utter.onerror = () => {
            barTimerRef.current = window.setTimeout(
              () => speakBar(index + 1),
              barMs
            );
          };
          window.speechSynthesis.speak(utter);
        } else {
          barTimerRef.current = window.setTimeout(
            () => speakBar(index + 1),
            barMs
          );
        }
      };

      speakBar(0);
    } catch {
      setAudioError("Browser blocked audio playback. Click Play again.");
      stopPlayback();
    }
  };

  const handleDownloadReceipt = () => {
    if (!receipt) return;
    const lines = [
      "========================================",
      "         NORTH POLE RANSOM DESK         ",
      "            SANTA'S RANSOM              ",
      "========================================",
      `RECEIPT : ${receipt.receiptNo}`,
      `CASE ID : ${ransomId}`,
      `VERDICT : ${receipt.verdict}`,
      `HEAT    : ${receipt.heatLevel}`,
      `ISSUED  : ${receipt.issuedAt}`,
      "----------------------------------------",
      `GOAL    : ${receipt.goal}`,
      `OUTCOME : ${receipt.outcomeLine}`,
      "----------------------------------------",
      `NOTE    : ${receipt.santaNote}`,
      "========================================",
    ];
    if (dissTrack) {
      lines.push("", `TRACK   : ${dissTrack.title} (${dissTrack.bpm} BPM)`, "");
      dissTrack.bars.forEach((bar, i) => {
        lines.push(`${String(i + 1).padStart(2, "0")}. ${bar}`);
      });
      lines.push("========================================");
    }

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${receipt.receiptNo.toLowerCase()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {dissTrack && (
        <section className="noir-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[#26355e] pb-3.5">
            <div className="flex items-center gap-3">
              <svg
                width="48"
                height="32"
                viewBox="0 0 22 14"
                shapeRendering="crispEdges"
                className="shrink-0 border-2 border-[#040710] bg-[#192340] shadow-[2px_2px_0_#040710]"
                aria-hidden="true"
              >
                <rect x="1" y="1" width="20" height="3" fill="#e11d48" />
                <rect x="3" y="5" width="16" height="5" fill="#070b17" />
                <rect
                  x="5"
                  y="6"
                  width="3"
                  height="3"
                  fill={playing ? "#fbbf24" : "#cbd5e1"}
                />
                <rect
                  x="14"
                  y="6"
                  width="3"
                  height="3"
                  fill={playing ? "#38bdf8" : "#cbd5e1"}
                />
                <rect x="9" y="7" width="4" height="1" fill="#34d399" />
                <rect x="5" y="11" width="12" height="2" fill="#040710" />
              </svg>
              <div>
                <p className="font-mono text-[12px] font-bold uppercase text-[#38bdf8]">
                  RUDOLPH&apos;S DISS TAPE · {dissTrack.bpm} BPM
                  {voiceMode === "elevenlabs" ? " · STUDIO VOICE" : ""}
                </p>
                <h2 className="mt-0.5 font-pixel text-[16px] font-bold text-[#f8fafc]">
                  {dissTrack.title}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setBeatOnly((v) => !v)}
                disabled={playing || loadingAudio}
                className="pixel-btn bg-[#192340] px-3 py-2 font-mono text-[12px] font-bold uppercase text-[#cbd5e1] hover:text-[#f8fafc]"
              >
                {beatOnly ? "Beat Only" : "Beat + Voice"}
              </button>

              {playing ? (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="pixel-btn bg-[#fbbf24] px-3.5 py-2 font-pixel text-[12px] font-bold uppercase text-[#040710]"
                >
                  Stop Tape
                </button>
              ) : (
                <button
                  type="button"
                  disabled={loadingAudio}
                  onClick={() => void startPlayback()}
                  className="pixel-btn bg-[#e11d48] px-3.5 py-2 font-pixel text-[12px] font-bold uppercase text-[#f8fafc]"
                >
                  {loadingAudio ? "Mastering..." : "Play Diss Track"}
                </button>
              )}
            </div>
          </div>

          {audioError && (
            <p className="mt-2.5 font-mono text-[13px] font-bold text-[#fbbf24]">
              {audioError}
            </p>
          )}

          <ol className="noir-inset mt-4 space-y-2 p-3.5 font-mono text-[13px] leading-[1.55]">
            {dissTrack.bars.map((bar, idx) => {
              const isCurrent = playing && activeBar === idx;
              return (
                <li
                  key={idx}
                  className={`flex gap-3 border-l-4 px-3 py-2 transition-colors ${
                    isCurrent
                      ? "border-[#fbbf24] bg-[#e11d48] font-bold text-[#f8fafc]"
                      : "border-[#3b4d82] text-[#f8fafc]"
                  }`}
                >
                  <span className="tabular-mono shrink-0 font-bold text-[#38bdf8]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{bar}</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {receipt && (
        <section className="thermal-slip p-5 font-mono text-[13px]">
          <div className="flex items-start justify-between gap-2 border-b-2 border-dashed border-[#64748b] pb-3">
            <div>
              <p className="font-bold uppercase text-[#475569]">
                NORTH POLE RECEIPT
              </p>
              <p className="tabular-mono mt-0.5 font-pixel text-[16px] font-bold text-[#0f172a]">
                {receipt.receiptNo}
              </p>
            </div>
            <span
              className={`border-2 border-[#040710] px-2.5 py-1 font-pixel text-[12px] font-bold uppercase ${
                receipt.verdict === "NICE"
                  ? "bg-[#34d399] text-[#040710]"
                  : "bg-[#e11d48] text-[#f8fafc]"
              }`}
            >
              {receipt.verdict} LIST
            </span>
          </div>

          <dl className="mt-3.5 space-y-2">
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-[#475569]">CASE</dt>
              <dd className="font-bold text-[#0f172a]">{ransomId}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-[#475569]">HEAT</dt>
              <dd className="font-bold text-[#0f172a]">{receipt.heatLevel}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="font-bold text-[#475569]">RESULT</dt>
              <dd className="text-right font-bold text-[#0f172a]">
                {receipt.outcomeLine}
              </dd>
            </div>
          </dl>

          <p className="mt-3.5 border-t-2 border-dashed border-[#64748b] pt-3 leading-[1.5] text-[#334155]">
            {receipt.santaNote}
          </p>

          <div className="mt-4 flex items-center justify-end border-t-2 border-[#94a3b8] pt-3.5">
            <button
              type="button"
              onClick={handleDownloadReceipt}
              className="pixel-btn bg-[#fbbf24] px-4 py-2 font-pixel text-[12px] font-bold uppercase text-[#040710]"
            >
              Download Receipt (.txt)
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
