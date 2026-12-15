"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { saveClientRansom } from "@/lib/clientCache";
import { playClick, playLockSol, playStamp } from "@/lib/sfx";
import type { BrainResponse } from "@/lib/types";
import { IconCamera, IconMessage, IconSkull } from "./PixelIcons";

interface TesterLine {
  id: string;
  role: "you" | "santa";
  text: string;
  imagePreview?: string;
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [input, setInput] = useState("");
  const [pendingPhotoUrl, setPendingPhotoUrl] = useState<string | undefined>(
    undefined
  );
  const [pendingPhotoName, setPendingPhotoName] = useState<string>("");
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

  const sendMessage = async (
    rawText: string,
    opts?: { photoDataUrl?: string; photoName?: string }
  ) => {
    const trimmed = rawText.trim();
    const photoUrl = opts?.photoDataUrl ?? pendingPhotoUrl;
    const photoName = opts?.photoName ?? pendingPhotoName;

    if ((!trimmed && !photoUrl) || busy) return;

    setBusy(true);
    setError(null);
    setLines((prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        role: "you",
        text: trimmed || `Uploaded photo proof (${photoName || "photo.jpg"})`,
        imagePreview: photoUrl,
      },
    ]);
    setInput("");
    setPendingPhotoUrl(undefined);
    setPendingPhotoName("");
    if (fileInputRef.current) fileInputRef.current.value = "";

    try {
      const res = await fetch("/api/brain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed || (photoUrl ? "PROOF" : ""),
          sender: getSenderId(),
          channel: "web",
          ransomId: activeRansomId,
          proofCaption: trimmed || photoName || undefined,
          proofImageDataUrl: photoUrl,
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
        if (data.status === "CLEARED") {
          playStamp("CLEARED");
          setStage("resolved");
        } else {
          // Real Vision check rejected the fake/unrelated photo - keep LOCKED!
          playStamp("LEAKED");
          setStage("locked");
        }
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

  const handlePhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2_000_000) {
      setError("Keep proof photos under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const dataUrl = reader.result;
        setError(null);
        if (stage === "locked") {
          void sendMessage(input || `PROOF (${file.name})`, {
            photoDataUrl: dataUrl,
            photoName: file.name,
          });
        } else {
          setPendingPhotoUrl(dataUrl);
          setPendingPhotoName(file.name);
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReset = () => {
    playClick();
    setStage("idle");
    setActiveRansomId(undefined);
    setActiveDossierUrl(undefined);
    setLines([]);
    setPendingPhotoUrl(undefined);
    setPendingPhotoName("");
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 font-pixel text-[16px] font-bold uppercase text-[#f8fafc]">
            <IconMessage size={18} />
            Santa&apos;s Hot Line
          </h2>
          <p className="mt-1 font-mono text-[13px] text-[#cbd5e1]">
            Chat naturally or upload a real photo for Gemini Vision verification.
          </p>
        </div>

        <a
          href={smsHref}
          className="pixel-btn inline-flex items-center gap-2 bg-[#e11d48] px-3 py-1.5 font-mono text-[12px] font-bold uppercase text-[#f8fafc]"
        >
          Text on Phone
          {linqLive && (
            <span className="border-2 border-[#040710] bg-[#0a0f1e] px-1.5 py-0.5 text-[12px] text-[#fbbf24]">
              {linqNumber}
            </span>
          )}
        </a>
      </div>

      {/* Sunken 32-Bit Terminal Chat Viewport */}
      <div
        ref={scrollRef}
        className="noir-inset mt-4 h-56 overflow-y-auto p-3.5"
      >
        {lines.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="font-pixel text-[12px] font-bold uppercase text-[#38bdf8]">
              SANTA IS WATCHING · LINE OPEN
            </p>
            <p className="mt-2 max-w-md font-mono text-[13px] leading-[1.5] text-[#cbd5e1]">
              Hit <strong className="text-[#fbbf24]">DARE TO START</strong>{" "}
              below or type a deadline or New Year&apos;s resolution + secret in
              plain English.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {lines.map((line) => (
              <div
                key={line.id}
                className={`border-2 border-[#040710] p-3 shadow-[3px_3px_0_#040710] ${
                  line.role === "you"
                    ? "ml-6 bg-[#38bdf8] text-[#040710]"
                    : "mr-6 bg-[#f1f5f9] text-[#0f172a]"
                }`}
              >
                <p className="font-mono text-[12px] font-bold uppercase tracking-wide opacity-80">
                  {line.role === "you" ? "YOU" : "SANTA"}
                </p>
                {line.imagePreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={line.imagePreview}
                    alt="Uploaded proof"
                    className="mt-2 max-h-28 w-auto border-2 border-[#040710]"
                  />
                )}
                <p className="mt-1 whitespace-pre-wrap font-mono text-[13px] leading-[1.5]">
                  {line.text}
                </p>
                {line.dossierUrl && (
                  <div className="mt-2.5 border-t-2 border-dashed border-[#0f172a]/25 pt-2">
                    <Link
                      href={line.dossierUrl}
                      className="font-pixel text-[12px] font-bold uppercase text-[#e11d48] underline underline-offset-4 hover:text-[#040710]"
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

      {/* Hidden shared photo input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoPick}
        className="sr-only"
      />

      {/* Progressive Disclosure Actions */}
      <div className="mt-3.5">
        {stage === "idle" && (
          <div className="space-y-1.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => void sendMessage("START")}
              className="pixel-btn w-full bg-[#fbbf24] px-4 py-3 font-pixel text-[12px] font-bold uppercase text-[#040710] hover:bg-[#fcd34d]"
            >
              {busy ? "Dialing North Pole..." : "DARE TO START"}
            </button>
            <p className="text-center font-mono text-[13px] text-[#cbd5e1]">
              Or chicken out.
            </p>
          </div>
        )}

        {stage === "started" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendMessage("DEMO")}
            className="pixel-btn w-full bg-[#fbbf24] px-4 py-3 font-pixel text-[12px] font-bold uppercase text-[#040710] hover:bg-[#fcd34d]"
          >
            {busy ? "Sealing Secret..." : "SEAL DEMO PACT (SPICY · 15M)"}
          </button>
        )}

        {stage === "locked" && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="pixel-btn inline-flex items-center justify-center gap-2 bg-[#34d399] px-3 py-2.5 font-pixel text-[12px] font-bold uppercase text-[#040710]"
              >
                <IconCamera size={16} />
                {busy ? "Inspecting..." : "UPLOAD PROOF"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void sendMessage("FAIL")}
                className="pixel-btn inline-flex items-center justify-center gap-2 bg-[#e11d48] px-3 py-2.5 font-pixel text-[12px] font-bold uppercase text-[#f8fafc]"
              >
                <IconSkull size={16} />
                {busy ? "Snitching..." : "FLAKE OUT"}
              </button>
            </div>
            {activeDossierUrl && (
              <Link
                href={activeDossierUrl}
                className="pixel-btn block w-full bg-[#192340] px-3 py-2.5 text-center font-mono text-[13px] font-bold uppercase text-[#38bdf8]"
              >
                Open Live Dossier {activeRansomId} -&gt;
              </Link>
            )}
          </div>
        )}

        {stage === "resolved" && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {activeDossierUrl && (
              <Link
                href={activeDossierUrl}
                className="pixel-btn block bg-[#fbbf24] px-3 py-2.5 text-center font-pixel text-[12px] font-bold uppercase text-[#040710]"
              >
                Inspect {activeRansomId} -&gt;
              </Link>
            )}
            <button
              type="button"
              onClick={handleReset}
              className="pixel-btn bg-[#192340] px-3 py-2.5 font-mono text-[13px] font-bold uppercase text-[#f8fafc]"
            >
              Double Down (New Test)
            </button>
          </div>
        )}
      </div>

      {pendingPhotoName && (
        <div className="noir-inset mt-2.5 flex items-center justify-between px-3 py-1.5 font-mono text-[13px] text-[#34d399]">
          <span className="truncate">ATTACHED: {pendingPhotoName}</span>
          <button
            type="button"
            onClick={() => {
              setPendingPhotoUrl(undefined);
              setPendingPhotoName("");
            }}
            className="ml-2 font-bold uppercase text-[#f43f5e] underline"
          >
            Remove
          </button>
        </div>
      )}

      {error && (
        <p className="mt-2.5 border-2 border-[#f43f5e] bg-[#e11d48]/20 px-3.5 py-2 font-mono text-[13px] font-bold text-[#f8fafc]">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-3.5 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          title="Attach photo proof"
          className="pixel-btn inline-flex items-center gap-1.5 bg-[#192340] px-3 py-2 font-mono text-[13px] font-bold uppercase text-[#34d399] hover:text-[#fbbf24]"
        >
          <IconCamera size={16} />
          IMG
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Finish my New Year's resolution in 15m, if I fail tell Maya..."
          className="pixel-input flex-1 px-3.5 py-2 font-mono text-[13px]"
        />
        <button
          type="submit"
          disabled={busy || (!input.trim() && !pendingPhotoUrl)}
          className="pixel-btn bg-[#192340] px-4 py-2 font-pixel text-[12px] font-bold uppercase text-[#fbbf24] hover:bg-[#233158]"
        >
          {busy ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
}
