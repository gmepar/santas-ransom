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
        // If a pact is already locked, verify the uploaded photo immediately!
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-pixel text-base font-bold uppercase text-[#F7EAD7]">
            Santa&apos;s Hot Line
          </h2>
          <p className="mt-0.5 text-xs text-[#B8A38C]">
            Talk naturally or upload a real photo for Santa&apos;s Vision check.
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
              below or type a real promise + secret in plain English.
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
                {line.imagePreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={line.imagePreview}
                    alt="Uploaded proof"
                    className="mt-1.5 max-h-28 w-auto border border-black"
                  />
                )}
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

      {/* Hidden shared photo input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoPick}
        className="sr-only"
      />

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
            {busy ? "Sealing Secret..." : "SEAL DEMO PACT (SPICY · 15M)"}
          </button>
        )}

        {stage === "locked" && (
          <div className="space-y-2">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="pixel-btn bg-[#4CD4A9] px-3 py-2.5 font-pixel text-[10px] font-bold uppercase text-[#130C08]"
              >
                {busy ? "Inspecting Photo..." : "UPLOAD PHOTO PROOF"}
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

      {pendingPhotoName && (
        <div className="mt-2 flex items-center justify-between border border-dashed border-[#8C6239] bg-[#100906] px-2.5 py-1 text-[11px] text-[#4CD4A9]">
          <span className="truncate">ATTACHED: {pendingPhotoName}</span>
          <button
            type="button"
            onClick={() => {
              setPendingPhotoUrl(undefined);
              setPendingPhotoName("");
            }}
            className="ml-2 font-pixel text-[9px] text-[#D9383A] underline"
          >
            Remove
          </button>
        </div>
      )}

      {error && (
        <p className="mt-2 border-2 border-[#D9383A] bg-[#D9383A]/15 px-3 py-1.5 text-xs font-bold text-[#F7EAD7]">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          title="Attach photo proof"
          className="pixel-btn bg-[#261912] px-2.5 py-2 font-pixel text-[10px] font-bold uppercase text-[#4CD4A9] hover:text-[#F5B841]"
        >
          +IMG
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. 30 push-ups in 15m, if I fail tell Alex my secret..."
          className="flex-1 border-2 border-[#8C6239] bg-[#100906] px-3 py-2 text-xs text-[#F7EAD7] placeholder-[#8A7561] outline-none focus:border-[#F5B841]"
        />
        <button
          type="submit"
          disabled={busy || (!input.trim() && !pendingPhotoUrl)}
          className="pixel-btn bg-[#261912] px-4 py-2 font-pixel text-[11px] font-bold uppercase text-[#F5B841] hover:bg-[#38251B]"
        >
          {busy ? "..." : "Send"}
        </button>
      </form>
    </div>
  );
}
