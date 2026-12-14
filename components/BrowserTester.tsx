"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveClientRansom } from "@/lib/clientCache";
import type { BrainResponse } from "@/lib/types";

interface TesterLine {
  id: string;
  role: "you" | "santa";
  text: string;
  dossierUrl?: string;
  ransomId?: string;
}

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
  const [activeRansomId, setActiveRansomId] = useState<string | undefined>(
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
    const userLineId = `u-${Date.now()}`;
    setLines((prev) => [
      ...prev,
      { id: userLineId, role: "you", text: trimmed },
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
        setError(data.error || "Brain endpoint returned an error.");
        return;
      }
      if (data.ransomId) {
        setActiveRansomId(data.ransomId);
      }
      if (data.ransom) {
        saveClientRansom(data.ransom);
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
      setError("Could not reach /api/brain.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <section className="paper-sheet flex flex-col p-5 sm:p-6">
      <div className="border-b border-[#141413] pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
              LINQ DESK · IMESSAGE + WEB BRAIN
            </p>
            <h2 className="mt-0.5 font-serif text-2xl font-semibold tracking-tight">
              Text Santa
            </h2>
          </div>
          <span className="border border-[#141413] px-2 py-0.5 font-mono text-[11px] uppercase">
            {linqLive ? linqNumber : "DEMO LINE"}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a
            href={smsHref}
            className="flex items-center justify-center border border-[#141413] bg-[#B81D13] px-3 py-2.5 text-center font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F3] transition-colors hover:bg-[#99170F]"
          >
            START on iMessage
          </a>
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendMessage("START")}
            className="border border-[#141413] bg-[#141413] px-3 py-2.5 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F3] transition-colors hover:bg-[#2F2E2B] disabled:opacity-50"
          >
            Send START in Tester
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="mt-4 h-56 overflow-y-auto border border-[#141413] bg-[#F3EFE6] p-3 font-mono text-xs"
      >
        {lines.length === 0 ? (
          <div className="flex h-full flex-col justify-between text-[#57534E]">
            <p>POST /api/brain live. Send START or pick a shortcut below.</p>
            <p className="text-[11px]">START -&gt; DEMO -&gt; PROOF or FAIL</p>
          </div>
        ) : (
          <div className="space-y-3">
            {lines.map((line) => (
              <div
                key={line.id}
                className={`border p-2.5 ${
                  line.role === "you"
                    ? "ml-6 border-[#141413] bg-[#FAF8F3]"
                    : "mr-6 border-[#141413] bg-[#141413] text-[#FAF8F3]"
                }`}
              >
                <p
                  className={`text-[10px] uppercase tracking-[0.14em] ${
                    line.role === "you" ? "text-[#57534E]" : "text-[#C8C1B4]"
                  }`}
                >
                  {line.role === "you" ? "YOU" : "SANTA"}
                </p>
                <p className="mt-1 whitespace-pre-wrap leading-relaxed">
                  {line.text}
                </p>
                {line.dossierUrl && (
                  <div className="mt-2 border-t border-dashed border-[#57534E] pt-1.5">
                    <Link
                      href={line.dossierUrl}
                      className="inline-block font-semibold uppercase tracking-[0.1em] text-[#F3EFE6] underline underline-offset-4 hover:text-[#FF8E85]"
                    >
                      Open Dossier {line.ransomId} -&gt;
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => void sendMessage("START")}
          className="border border-[#141413] bg-[#FAF8F3] px-2.5 py-1 font-mono text-[11px] uppercase hover:bg-[#141413] hover:text-[#FAF8F3] disabled:opacity-40"
        >
          1. START
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void sendMessage("DEMO")}
          className="border border-[#141413] bg-[#FAF8F3] px-2.5 py-1 font-mono text-[11px] uppercase hover:bg-[#141413] hover:text-[#FAF8F3] disabled:opacity-40"
        >
          2. Lock Goal (Demo)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void sendMessage("PROOF Completed 20 push-ups on camera.")
          }
          className="border border-[#14532D] bg-[#FAF8F3] px-2.5 py-1 font-mono text-[11px] uppercase text-[#14532D] hover:bg-[#14532D] hover:text-[#FAF8F3] disabled:opacity-40"
        >
          3a. PROOF (Pass)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void sendMessage("FAIL")}
          className="border border-[#B81D13] bg-[#FAF8F3] px-2.5 py-1 font-mono text-[11px] uppercase text-[#B81D13] hover:bg-[#B81D13] hover:text-[#FAF8F3] disabled:opacity-40"
        >
          3b. FAIL (Leak)
        </button>
      </div>

      {error && (
        <p className="mt-2 font-mono text-xs text-[#B81D13]">{error}</p>
      )}

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="START, DEMO, PROOF, FAIL, or Goal | 15m | 0.1 SOL"
          className="flex-1 border border-[#141413] bg-[#FAF8F3] px-3 py-2 font-mono text-xs outline-none focus:border-[#B81D13]"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="border border-[#141413] bg-[#141413] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.1em] text-[#FAF8F3] hover:bg-[#B81D13] disabled:opacity-40"
        >
          {busy ? "..." : "Send"}
        </button>
      </form>
    </section>
  );
}
