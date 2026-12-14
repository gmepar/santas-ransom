"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveClientRansom } from "@/lib/clientCache";
import { playClick, playLockSol, playStamp } from "@/lib/sfx";
import type { BrainResponse } from "@/lib/types";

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
  onFailOutcome?: () => void;
}

export function BrowserTester({
  smsHref,
  linqNumber,
  linqLive,
  onTurnComplete,
  onFailOutcome,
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
        onFailOutcome?.();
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
          <h2 className="font-pixel text-base font-bold uppercase text-[#F7EAD7]">
            Santa&apos;s Hot Line
          </h2>
          <p className="mt-0.5 text-xs text-[#B8A38C]">
            Test the live iMessage loop right here, or text from your phone.
          </p>
        </div>

        <a
          href={smsHref}
          className="pixel-btn inline-flex items-center gap-1.5 bg-[#D9383A] px-2.5 py-1.5 font-pixel text-[10px] font-bold uppercase text-[#F7EAD7]"
        >
          Text on Phone
          {linqLive && (
            <span className="border border-black bg-[#130C08] px-1 text-[9px] text-[#F5B841]">
              {linqNumber}
            </span>
          )}
        </a>
      </div>

      {/* Warm Recessed Terminal Chat Viewport */}
      <div
        ref={scrollRef}
        className="noir-inset mt-3.5 h-52 overflow-y-auto p-3 text-xs"
      >
        {lines.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="font-pixel text-xs uppercase text-[#F5B841]">
              SANTA IS WATCHING · LINE OPEN
            </p>
            <p className="mt-1.5 max-w-md text-xs text-[#B8A38C]">
              Hit <strong className="text-[#F7EAD7]">DARE TO START</strong>{" "}
              below to run a full pass or roast in under 30 seconds.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {lines.map((line) => (
              <div
                key={line.id}
                className={`border-2 border-[#070402] p-2.5 shadow-[2px_2px_0_#070402] ${
                  line.role === "you"
                    ? "ml-8 bg-[#F2A93B] text-[#130C08]"
                    : "mr-8 bg-[#F7EAD7] text-[#1A100A]"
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
                      className="font-pixel text-[10px] font-bold uppercase text-[#D9383A] underline underline-offset-4 hover:text-[#130C08]"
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

      {/* Progressive Disclosure Actions */}
      <div className="mt-3">
        {stage === "idle" && (
          <div className="space-y-1">
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendMessage("START")}
              className="pixel-btn w-full bg-[#F5B841] px-4 py-2.5 font-pixel text-xs font-bold uppercase tracking-wider text-[#130C08] hover:bg-[#FFC95E]"
            >
              {busy ? "Dialing North Pole..." : "DARE TO START"}
            </button>
            <p className="text-center text-[11px] text-[#B8A38C]">
              Or chicken out.
            </p>
          </div>
        )}

        {stage === "started" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendMessage("DEMO")}
            className="pixel-btn w-full bg-[#F5B841] px-4 py-2.5 font-pixel text-xs font-bold uppercase tracking-wider text-[#130C08] hover:bg-[#FFC95E]"
          >
            {busy ? "Sealing Vault..." : "LOCK DEMO GOAL (0.1 SOL · 15M)"}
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
                className="pixel-btn bg-[#4CD4A9] px-3 py-2.5 font-pixel text-[10px] font-bold uppercase text-[#130C08]"
              >
                {busy ? "Checking..." : "SEND PHOTO PROOF (PASS)"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendMessage("FAIL")}
                className="pixel-btn bg-[#D9383A] px-3 py-2.5 font-pixel text-[10px] font-bold uppercase text-[#F7EAD7]"
              >
                {busy ? "Snitching..." : "FLAKE OUT (LEAK IT)"}
              </button>
            </div>
            {activeDossierUrl && (
              <Link
                href={activeDossierUrl}
                className="pixel-btn block w-full bg-[#261912] px-3 py-2 text-center font-pixel text-[10px] font-bold uppercase text-[#F5B841]"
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
                className="pixel-btn block bg-[#F5B841] px-3 py-2.5 text-center font-pixel text-[10px] font-bold uppercase text-[#130C08]"
              >
                Inspect Dossier {activeRansomId} -&gt;
              </Link>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="pixel-btn bg-[#261912] px-3 py-2.5 font-pixel text-[10px] font-bold uppercase text-[#F7EAD7]"
            >
              Double Down (New Test)
            </button>
          </div>
        )}
      </div>

      {error && (
        <p className="mt-2 border-2 border-[#D9383A] bg-[#D9383A]/15 px-3 py-1.5 text-xs font-bold text-[#F7EAD7]">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a pact (e.g. Run 5k | 15m | 0.2 SOL) or PROOF / FAIL"
          className="flex-1 border-2 border-[#8C6239] bg-[#100906] px-3 py-2 text-xs text-[#F7EAD7] placeholder-[#8A7561] outline-none focus:border-[#F5B841]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="pixel-btn bg-[#261912] px-4 py-2 font-pixel text-[11px] font-bold uppercase text-[#F5B841] hover:bg-[#38251B]"
        >
          {busy ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
}
