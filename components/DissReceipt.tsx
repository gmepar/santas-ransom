"use client";

import { useEffect, useRef, useState } from "react";
import type { DissTrack, NaughtyReceipt, SolanaReceipt } from "@/lib/types";

interface DissReceiptProps {
  ransomId: string;
  dissTrack?: DissTrack;
  receipt?: NaughtyReceipt;
  solana: SolanaReceipt;
}

/**
 * Isolated Shelled AI Power-Up presentation module:
 * Renders the retro cassette Santa Diss Track player (Web Audio 92 BPM beat +
 * Web Speech vocals, or remote Shelled audioUrl when configured) and the
 * downloadable thermal Naughty/Nice receipt slip.
 */
export function DissReceipt({
  ransomId,
  dissTrack,
  receipt,
  solana,
}: DissReceiptProps) {
  const [playing, setPlaying] = useState(false);
  const [beatOnly, setBeatOnly] = useState(false);
  const [activeBar, setActiveBar] = useState<number>(-1);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const beatTimerRef = useRef<number | null>(null);
  const barTimerRef = useRef<number | null>(null);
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
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setPlaying(false);
    setActiveBar(-1);
  };

  useEffect(() => {
    return () => {
      stopPlayback();
    };
  }, []);

  const triggerBeatStep = (ctx: AudioContext, step: number) => {
    const now = ctx.currentTime;

    if (step === 0 || step === 6 || step === 10) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(128, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    }

    if (step === 4 || step === 12) {
      const bufferSize = Math.floor(ctx.sampleRate * 0.11);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1200, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start(now);
    }

    if (step % 2 === 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(step % 4 === 2 ? 3520 : 2637, now);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    }

    const bassNotes: Record<number, number> = {
      0: 65.41,
      8: 58.27,
      12: 51.91,
      14: 49.0,
    };
    if (bassNotes[step]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(220, now);

      osc.frequency.setValueAtTime(bassNotes[step], now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    }
  };

  const startPlayback = () => {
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

      triggerBeatStep(ctx, 0);
      beatTimerRef.current = window.setInterval(() => {
        stepRef.current = (stepRef.current + 1) % 16;
        if (audioCtxRef.current) {
          triggerBeatStep(audioCtxRef.current, stepRef.current);
        }
      }, sixteenthMs);

      setPlaying(true);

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
          utter.rate = 1.06;
          utter.pitch = 0.82;
          utter.onend = () => {
            barTimerRef.current = window.setTimeout(
              () => speakBar(index + 1),
              220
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
      "         NORTH POLE ESCROW DESK         ",
      "            SANTA'S RANSOM              ",
      "========================================",
      `RECEIPT : ${receipt.receiptNo}`,
      `CASE ID : ${ransomId}`,
      `VERDICT : ${receipt.verdict}`,
      `ISSUED  : ${receipt.issuedAt}`,
      "----------------------------------------",
      `GOAL    : ${receipt.goal}`,
      `STAKE   : ${receipt.stakeSol} SOL`,
      `ACTION  : ${receipt.settlementLine}`,
      `TX SIG  : ${solana.txSignature.slice(0, 28)}...`,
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
    <div className="space-y-5">
      {dissTrack && (
        <section className="pixel-panel p-5">
          {/* Retro Cassette Label Header */}
          <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-black pb-3">
            <div className="flex items-center gap-3">
              {/* Mini pixel cassette icon */}
              <svg
                width="44"
                height="28"
                viewBox="0 0 22 14"
                shapeRendering="crispEdges"
                className="shrink-0 border-2 border-black bg-[#FAF5E8]"
                aria-hidden="true"
              >
                <rect x="1" y="1" width="20" height="3" fill="#D9383A" />
                <rect x="3" y="5" width="16" height="5" fill="#162621" />
                <rect
                  x="5"
                  y="6"
                  width="3"
                  height="3"
                  fill={playing ? "#F2B705" : "#FAF5E8"}
                />
                <rect
                  x="14"
                  y="6"
                  width="3"
                  height="3"
                  fill={playing ? "#2EC4B6" : "#FAF5E8"}
                />
                <rect x="9" y="7" width="4" height="1" fill="#9FB3A9" />
                <rect x="5" y="11" width="12" height="2" fill="#0B0F0E" />
              </svg>
              <div>
                <p className="font-pixel text-[10px] uppercase text-[#F2B705]">
                  DISS TAPE · {dissTrack.bpm} BPM
                </p>
                <h2 className="mt-0.5 font-pixel text-sm font-bold text-[#FAF5E8] sm:text-base">
                  {dissTrack.title}
                </h2>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setBeatOnly((v) => !v)}
                disabled={playing}
                className="pixel-btn bg-[#0B1411] px-2.5 py-1.5 font-pixel text-[9px] uppercase text-[#9FB3A9] hover:text-[#FAF5E8]"
              >
                {beatOnly ? "Beat Only" : "Beat + Voice"}
              </button>

              {playing ? (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="pixel-btn bg-[#F2B705] px-3 py-1.5 font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]"
                >
                  Stop Tape
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startPlayback}
                  className="pixel-btn bg-[#D9383A] px-3 py-1.5 font-pixel text-[10px] font-bold uppercase text-[#FAF5E8]"
                >
                  Play Diss Track
                </button>
              )}
            </div>
          </div>

          {dissTrack.audioUrl && (
            <div className="mt-3 border-2 border-black bg-[#FAF5E8] p-2">
              <audio controls src={dissTrack.audioUrl} className="w-full" />
            </div>
          )}

          {audioError && (
            <p className="mt-2 text-xs font-bold text-[#F2B705]">{audioError}</p>
          )}

          <ol className="pixel-inset mt-4 space-y-1.5 p-3 text-xs leading-relaxed">
            {dissTrack.bars.map((bar, idx) => {
              const isCurrent = playing && activeBar === idx;
              return (
                <li
                  key={idx}
                  className={`flex gap-3 border-l-4 px-2.5 py-1.5 transition-colors ${
                    isCurrent
                      ? "border-[#F2B705] bg-[#D9383A] font-bold text-[#FAF5E8]"
                      : "border-[#2EC4B6]/40 text-[#FAF5E8]/90"
                  }`}
                >
                  <span className="tabular-mono shrink-0 font-pixel text-[10px] text-[#F2B705]">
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
        <section className="thermal-slip p-5 text-xs">
          <div className="flex items-start justify-between gap-2 border-b-2 border-dashed border-black pb-3">
            <div>
              <p className="font-pixel text-[10px] uppercase text-[#4A5550]">
                NORTH POLE RECEIPT
              </p>
              <p className="tabular-mono mt-0.5 text-sm font-bold text-[#0B0F0E]">
                {receipt.receiptNo}
              </p>
            </div>
            <span
              className={`border-2 border-black px-2 py-0.5 font-pixel text-[10px] font-bold uppercase ${
                receipt.verdict === "NICE"
                  ? "bg-[#2EC4B6] text-[#0B0F0E]"
                  : "bg-[#D9383A] text-[#FAF5E8]"
              }`}
            >
              {receipt.verdict} LIST
            </span>
          </div>

          <dl className="mt-3 space-y-1.5">
            <div className="flex justify-between gap-4">
              <dt className="text-[#4A5550]">CASE</dt>
              <dd className="font-bold">{ransomId}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#4A5550]">STAKE</dt>
              <dd className="tabular-mono font-bold">{receipt.stakeSol} SOL</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#4A5550]">RESULT</dt>
              <dd className="text-right font-bold">{receipt.settlementLine}</dd>
            </div>
          </dl>

          <p className="mt-3 border-t-2 border-dashed border-black/40 pt-3 leading-relaxed text-[#4A5550]">
            {receipt.santaNote}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-black pt-3">
            <a
              href={solana.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="tabular-mono font-bold text-[#0B0F0E] underline underline-offset-4 hover:text-[#D9383A]"
            >
              TX {solana.txSignature.slice(0, 12)}... (Devnet)
            </a>
            <button
              type="button"
              onClick={handleDownloadReceipt}
              className="pixel-btn bg-[#F2B705] px-3 py-1.5 font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]"
            >
              Download Receipt (.txt)
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
