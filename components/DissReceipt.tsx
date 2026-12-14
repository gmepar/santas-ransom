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
 * Renders the playable Santa Diss Track (Web Audio 92 BPM beat + Web Speech vocals,
 * or remote Shelled audioUrl when configured) alongside the downloadable thermal receipt.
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

    // 808 Kick on steps 0, 6, 10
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

    // Crisp snare on steps 4, 12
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

    // Sleigh-bell metallic shimmer on even steps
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

    // Dark minor sub-bass groove
    const bassNotes: Record<number, number> = {
      0: 65.41, // C2
      8: 58.27, // Bb1
      12: 51.91, // Ab1
      14: 49.0, // G1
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
      `ENGINE  : ${receipt.engine.toUpperCase()}`,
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
    <div className="space-y-6">
      {dissTrack && (
        <section className="paper-sheet border-[#B81D13] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#141413] pb-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#B81D13]">
                AUDIO EXHIBIT · {dissTrack.bpm} BPM ·{" "}
                {dissTrack.engine.toUpperCase()}
              </p>
              <h2 className="mt-0.5 font-serif text-2xl font-semibold tracking-tight">
                {dissTrack.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setBeatOnly((v) => !v)}
                disabled={playing}
                className="border border-[#141413] bg-[#F3EFE6] px-2.5 py-1.5 font-mono text-[11px] uppercase hover:bg-[#141413] hover:text-[#FAF8F3] disabled:opacity-40"
              >
                {beatOnly ? "Beat Only" : "Beat + Voice"}
              </button>

              {playing ? (
                <button
                  type="button"
                  onClick={stopPlayback}
                  className="border border-[#141413] bg-[#141413] px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F3]"
                >
                  Stop Track
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startPlayback}
                  className="border border-[#141413] bg-[#B81D13] px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F3] hover:bg-[#99170F]"
                >
                  Play Diss Track
                </button>
              )}
            </div>
          </div>

          {dissTrack.audioUrl && (
            <div className="mt-3 border border-[#141413] bg-[#F3EFE6] p-2">
              <audio controls src={dissTrack.audioUrl} className="w-full" />
            </div>
          )}

          {audioError && (
            <p className="mt-2 font-mono text-xs text-[#B81D13]">{audioError}</p>
          )}

          <ol className="mt-4 space-y-1.5 font-mono text-xs leading-relaxed">
            {dissTrack.bars.map((bar, idx) => {
              const isCurrent = playing && activeBar === idx;
              return (
                <li
                  key={idx}
                  className={`flex gap-3 border-l-2 px-2.5 py-1.5 transition-colors ${
                    isCurrent
                      ? "border-[#B81D13] bg-[#141413] text-[#FAF8F3]"
                      : "border-[#C8C1B4] bg-[#F3EFE6]/60 text-[#141413]"
                  }`}
                >
                  <span className="shrink-0 opacity-60">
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
        <section className="thermal-slip p-5 font-mono text-xs">
          <div className="flex items-start justify-between gap-2 border-b border-dashed border-[#8A8275] pb-3">
            <div>
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#57534E]">
                NORTH POLE THERMAL SLIP
              </p>
              <p className="mt-0.5 text-sm font-bold">{receipt.receiptNo}</p>
            </div>
            <span
              className={`border px-2 py-0.5 text-[11px] font-bold uppercase ${
                receipt.verdict === "NICE"
                  ? "border-[#14532D] text-[#14532D]"
                  : "border-[#B81D13] text-[#B81D13]"
              }`}
            >
              {receipt.verdict} LIST
            </span>
          </div>

          <dl className="mt-3 space-y-1.5">
            <div className="flex justify-between gap-4">
              <dt className="text-[#57534E]">CASE</dt>
              <dd>{ransomId}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#57534E]">STAKE</dt>
              <dd>{receipt.stakeSol} SOL</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#57534E]">SETTLEMENT</dt>
              <dd className="text-right font-semibold">
                {receipt.settlementLine}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-[#57534E]">ENGINE</dt>
              <dd>{receipt.engine.toUpperCase()}</dd>
            </div>
          </dl>

          <p className="mt-3 border-t border-dashed border-[#8A8275] pt-3 leading-relaxed text-[#57534E]">
            {receipt.santaNote}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#141413] pt-3">
            <a
              href={solana.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-[#B81D13]"
            >
              TX {solana.txSignature.slice(0, 12)}... (Devnet)
            </a>
            <button
              type="button"
              onClick={handleDownloadReceipt}
              className="border border-[#141413] bg-[#F3EFE6] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] hover:bg-[#141413] hover:text-[#FAF8F3]"
            >
              Download Receipt (.txt)
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
