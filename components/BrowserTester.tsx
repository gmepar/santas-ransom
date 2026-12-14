"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveClientRansom } from "@/lib/clientCache";
import { playClick, playLockSol, playStamp } from "@/lib/sfx";
import type { BrainResponse } from "@/lib/types";
import { SoundboardStrip } from "./SoundboardStrip";

interface TesterLine {
  id: string;
  role: "you" | "santa";
  text: string;
  dossierUrl?: string;
  ransomId?: string;
}

type FlowStage = "idle" | "started" | "locked" | "resolved";

interface BrowserTesterProps {
  smsHref: string;
  linqNumber: string;
  linqLive: boolean;
  onTurnComplete: () => void;
}

export function BrowserTester({
  smsHref,
  linqNumber,
  linqLive,
  onTurnComplete,
}: BrowserTesterProps) {
  const senderRef = useRef<string>("");
  const [input, setInput] = useState("");
  const [stage, setStage] = useState<FlowStage>("idle");
  const [activeRansomId, setActiveRansomId] = useState<string | undefined>(
    undefined
  );
  const [activeDossierUrl, setActiveDossierUrl] = useState<string | undefined>(
    undefined
  );
  const [lines, setLines] = useState<TesterLine[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const getSenderId = () => {
    if (senderRef.current) return senderRef.current;
    try {
      const key = "sr_tester_sender_v1";
      let stored = sessionStorage.getItem(key);
      if (!stored) {
        stored = `web-${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem(key, stored);
      }
      senderRef.current = stored;
      return stored;
    } catch {
      senderRef.current = "web-tester-local";
      return senderRef.current;
    }
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || busy) return;

    setBusy(true);
    setError(null);
    setLines((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "you", text: trimmed },
    ]);
    setInput("");

    try {
      const res = await fetch("/api/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          sender: getSenderId(),
          channel: "web",
          ransomId: activeRansomId,
        }),
      });
      const data = (await res.json()) as BrainResponse & { error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Santa's line dropped. Try again.");
        return;
      }

      if (data.ransomId) setActiveRansomId(data.ransomId);
      if (data.dossierUrl) setActiveDossierUrl(data.dossierUrl);
      if (data.ransom) saveClientRansom(data.ransom);

      if (data.action === "START") {
        playClick();
        setStage("started");
      } else if (data.action === "CREATE") {
        playLockSol();
        setStage("locked");
      } else if (data.action === "PROOF") {
        playStamp("CLEARED");
        setStage("resolved");
      } else if (data.action === "FAIL") {
        playStamp("LEAKED");
        setStage("resolved");
      }

      setLines((prev) => [
        ...prev,
        {
          id: `s-${Date.now()}`,
          role: "santa",
          text: data.reply,
          dossierUrl: data.dossierUrl,
          ransomId: data.ransomId,
        },
      ]);
      onTurnComplete();
    } catch {
      setError("Could not reach Santa's desk. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleReset = () => {
    playClick();
    setStage("idle");
    setActiveRansomId(undefined);
    setActiveDossierUrl(undefined);
    setLines([]);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-pixel text-lg font-bold uppercase text-[#0B0F0E]">
            Live iMessage Simulator
          </h2>
          <p className="mt-0.5 text-xs text-[#4A5550]">
            Test the full text loop right here, or jump straight to iMessage.
          </p>
        </div>

        <a
          href={smsHref}
          className="pixel-btn inline-flex items-center gap-2 bg-[#D9383A] px-3 py-2 font-pixel text-[11px] font-bold uppercase text-[#FAF5E8]"
        >
          START on iMessage
          {linqLive && (
            <span className="border border-black bg-[#0B0F0E] px-1.5 py-0.5 text-[9px] text-[#F2B705]">
              {linqNumber}
            </span>
          )}
        </a>
      </div>

      {/* Chat Viewport */}
      <div
        ref={scrollRef}
        className="pixel-inset mt-4 h-60 overflow-y-auto p-3.5 text-xs"
      >
        {lines.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="font-pixel text-xs uppercase text-[#F2B705]">
              LINE OPEN · WAITING FOR START
            </p>
            <p className="mt-2 max-w-sm text-xs text-[#9FB3A9]">
              Hit <strong className="text-[#FAF5E8]">Send START</strong> below
              to wake Santa up and test a pass or a roast in under 30 seconds.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {lines.map((line) => (
              <div
                key={line.id}
                className={`border-2 border-black p-3 shadow-[2px_2px_0_#000] ${
                  line.role === "you"
                    ? "ml-8 bg-[#2EC4B6] text-[#0B0F0E]"
                    : "mr-8 bg-[#FAF5E8] text-[#0B0F0E]"
                }`}
              >
                <p className="font-pixel text-[9px] font-bold uppercase tracking-wider opacity-75">
                  {line.role === "you" ? "YOU" : "SANTA"}
                </p>
                <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                  {line.text}
                </p>
                {line.dossierUrl && (
                  <div className="mt-2 border-t border-dashed border-black/30 pt-1.5">
                    <Link
                      href={line.dossierUrl}
                      className="font-pixel text-[10px] font-bold uppercase text-[#D9383A] underline underline-offset-4 hover:text-[#0B0F0E]"
                    >
                      Open Case {line.ransomId} -&gt;
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Progressive Disclosure Controls */}
      <div className="mt-3">
        {stage === "idle" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendMessage("START")}
            className="pixel-btn w-full bg-[#F2B705] px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wider text-[#0B0F0E]"
          >
            {busy ? "Dialing Santa..." : "Send START"}
          </button>
        )}

        {stage === "started" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendMessage("DEMO")}
            className="pixel-btn w-full bg-[#F2B705] px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wider text-[#0B0F0E]"
          >
            {busy ? "Locking Escrow..." : "Lock Demo Goal (0.1 SOL · 15m)"}
          </button>
        )}

        {stage === "locked" && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void sendMessage("PROOF Completed 20 push-ups on camera.")
                }
                className="pixel-btn bg-[#2EC4B6] px-3 py-2.5 font-pixel text-[11px] font-bold uppercase text-[#0B0F0E]"
              >
                {busy ? "Checking..." : "Send Photo Proof (Pass)"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendMessage("FAIL")}
                className="pixel-btn bg-[#D9383A] px-3 py-2.5 font-pixel text-[11px] font-bold uppercase text-[#FAF5E8]"
              >
                {busy ? "Leaking..." : "Miss Deadline (Fail)"}
              </button>
            </div>
            {activeDossierUrl && (
              <Link
                href={activeDossierUrl}
                className="pixel-btn block w-full bg-[#162621] px-3 py-2 text-center font-pixel text-[11px] font-bold uppercase text-[#F2B705]"
              >
                Open Live Dossier {activeRansomId} -&gt;
              </Link>
            )}
          </div>
        )}

        {stage === "resolved" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {activeDossierUrl && (
              <Link
                href={activeDossierUrl}
                className="pixel-btn block bg-[#F2B705] px-3 py-2.5 text-center font-pixel text-[11px] font-bold uppercase text-[#0B0F0E]"
              >
                Inspect Dossier {activeRansomId} -&gt;
              </Link>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="pixel-btn bg-[#162621] px-3 py-2.5 font-pixel text-[11px] font-bold uppercase text-[#FAF5E8]"
            >
              Run Another Test
            </button>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-2 border-2 border-black bg-[#D9383A]/15 px-3 py-1.5 text-xs font-bold text-[#D9383A]">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Or type your own message (e.g. Run 5k | 15m | 0.2 SOL)"
          className="flex-1 border-2 border-black bg-white px-3 py-2 text-xs text-[#0B0F0E] outline-none focus:border-[#D9383A]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="pixel-btn bg-[#0B0F0E] px-4 py-2 font-pixel text-xs font-bold uppercase text-[#FAF5E8]"
        >
          {busy ? "..." : "Send"}
        </button>
      </form>

      <SoundboardStrip />
    </div>
  );
}
