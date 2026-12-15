"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveClientRansom } from "@/lib/clientCache";
import { playClick, playLockSol } from "@/lib/sfx";
import type {
  DeadlineMinutes,
  HeatLevel,
  PublicRansomCase,
} from "@/lib/types";
import { IconFlame, IconPadlock, IconSpark } from "./PixelIcons";
import { SealPactModal } from "./SealPactModal";

interface PresetCase {
  label: string;
  goal: string;
  deadlineMinutes: DeadlineMinutes;
  heatLevel: HeatLevel;
  confession: string;
  friendName: string;
}

const QUICK_PRESETS: PresetCase[] = [
  {
    label: "New Year's Resolution",
    goal: "Finish my New Year's resolution: 30 push-ups",
    deadlineMinutes: 15,
    heatLevel: "SPICY",
    confession: "I bought a gym membership in January and only went once for the free smoothie",
    friendName: "",
  },
  {
    label: "Ship Tonight Demo",
    goal: "20 push-ups before midnight",
    deadlineMinutes: 15,
    heatLevel: "SPICY",
    confession: "I still debug with console.log and tell everyone I'm senior",
    friendName: "Alex",
  },
];

const DEADLINES: Array<{ value: DeadlineMinutes; label: string }> = [
  { value: 1, label: "1m" },
  { value: 15, label: "15m" },
  { value: 60, label: "1h" },
];

const HEAT_LEVELS: Array<{ value: HeatLevel; label: string }> = [
  { value: "MILD", label: "MILD" },
  { value: "SPICY", label: "SPICY" },
  { value: "NUCLEAR", label: "NUCLEAR" },
];

interface RansomFormProps {
  linqNumber: string;
  onSeverityRise?: (level: HeatLevel) => void;
  onCaseCreated?: () => void;
}

function computeDamageTier(heat: HeatLevel, confessionLen: number) {
  let score = heat === "NUCLEAR" ? 3 : heat === "SPICY" ? 2 : 1;
  if (confessionLen >= 35) score = Math.min(4, score + 1);
  if (heat === "NUCLEAR" && confessionLen >= 20) score = 4;

  switch (score) {
    case 4:
      return {
        blocks: 12,
        label: "TOTAL RUIN",
        barColor: "bg-[#f43f5e]",
        textColor: "text-[#fda4af]",
        shake: true,
      };
    case 3:
      return {
        blocks: 9,
        label: "SOCIAL SUICIDE",
        barColor: "bg-[#fb923c]",
        textColor: "text-[#fbbf24]",
        shake: false,
      };
    case 2:
      return {
        blocks: 6,
        label: "FRIENDSHIP RISK",
        barColor: "bg-[#fbbf24]",
        textColor: "text-[#fbbf24]",
        shake: false,
      };
    default:
      return {
        blocks: 3,
        label: "MILD REGRET",
        barColor: "bg-[#34d399]",
        textColor: "text-[#34d399]",
        shake: false,
      };
  }
}

export function RansomForm({
  linqNumber,
  onSeverityRise,
  onCaseCreated,
}: RansomFormProps) {
  const router = useRouter();
  const [goal, setGoal] = useState("");
  const [deadlineMinutes, setDeadlineMinutes] = useState<DeadlineMinutes>(15);
  const [heatLevel, setHeatLevel] = useState<HeatLevel>("SPICY");
  const [confession, setConfession] = useState("");
  const [confessionImageDataUrl, setConfessionImageDataUrl] = useState<
    string | undefined
  >(undefined);
  const [confessionImageName, setConfessionImageName] = useState<string>("");
  const [friendName, setFriendName] = useState("");

  const [sealedCase, setSealedCase] = useState<PublicRansomCase | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleHeatSelect = (next: HeatLevel) => {
    playClick();
    const rank: Record<HeatLevel, number> = { MILD: 1, SPICY: 2, NUCLEAR: 3 };
    if (rank[next] > rank[heatLevel] || next === "NUCLEAR") {
      onSeverityRise?.(next);
    }
    setHeatLevel(next);
  };

  const handleApplyPreset = (preset: PresetCase) => {
    playClick();
    setGoal(preset.goal);
    setDeadlineMinutes(preset.deadlineMinutes);
    setHeatLevel(preset.heatLevel);
    setConfession(preset.confession);
    setFriendName(preset.friendName);
    setError(null);
    onSeverityRise?.(preset.heatLevel);
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_200_000) {
      setError("Keep collateral images under 1.2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setConfessionImageDataUrl(reader.result);
        setConfessionImageName(file.name);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSealPact = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!goal.trim()) {
      setError("Name the promise or New Year's resolution you claim you'll finish.");
      return;
    }
    if (!confession.trim()) {
      setError("Drop a real confession as leverage.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/ransoms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          goal: goal.trim(),
          deadlineMinutes,
          heatLevel,
          confession: confession.trim(),
          confessionImageDataUrl,
          friendName: friendName.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        ransom?: PublicRansomCase;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.ransom) {
        setError(data.error || "Could not seal your ransom pact.");
        return;
      }
      playLockSol();
      saveClientRansom(data.ransom, confession.trim());
      setSealedCase(data.ransom);
      onCaseCreated?.();
    } catch {
      setError("Network error while sealing pact.");
    } finally {
      setSubmitting(false);
    }
  };

  const damage = computeDamageTier(heatLevel, confession.trim().length);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="inline-flex items-center gap-2 font-pixel text-[16px] font-bold uppercase text-[#f8fafc]">
            <IconPadlock size={18} />
            Seal a Social Ransom
          </h2>
          <p className="mt-1 font-mono text-[13px] text-[#cbd5e1]">
            Lock a deadline or New Year&apos;s resolution + secret. Zero wallet or sign-in.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {QUICK_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="pixel-btn inline-flex items-center gap-1.5 bg-[#fbbf24] px-3 py-1.5 font-mono text-[12px] font-bold uppercase text-[#040710] hover:bg-[#fcd34d]"
            >
              <IconSpark size={14} />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSealPact} className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="ransom-goal"
            className="block font-mono text-[13px] font-bold uppercase text-[#38bdf8]"
          >
            Your Promise or New Year&apos;s Resolution
          </label>
          <input
            id="ransom-goal"
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="Finish my New Year's resolution: 30 push-ups"
            className="pixel-input mt-1.5 w-full px-3.5 py-2.5 font-mono text-[14px]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <span className="block font-mono text-[13px] font-bold uppercase text-[#38bdf8]">
              Countdown
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {DEADLINES.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => {
                    playClick();
                    setDeadlineMinutes(d.value);
                  }}
                  className={`pixel-btn py-2 font-pixel text-[12px] font-bold uppercase ${
                    deadlineMinutes === d.value
                      ? "bg-[#38bdf8] text-[#040710]"
                      : "bg-[#192340] text-[#f8fafc]"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block font-mono text-[13px] font-bold uppercase text-[#38bdf8]">
              Confession Heat
            </span>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {HEAT_LEVELS.map((h) => (
                <button
                  key={h.value}
                  type="button"
                  onClick={() => handleHeatSelect(h.value)}
                  className={`pixel-btn py-2 font-mono text-[12px] font-bold uppercase ${
                    heatLevel === h.value
                      ? h.value === "NUCLEAR"
                        ? "bg-[#e11d48] text-[#f8fafc]"
                        : h.value === "SPICY"
                        ? "bg-[#fbbf24] text-[#040710]"
                        : "bg-[#34d399] text-[#040710]"
                      : "bg-[#192340] text-[#f8fafc]"
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="ransom-confession"
              className="font-mono text-[13px] font-bold uppercase text-[#38bdf8]"
            >
              Sealed Confession (Exposed on Fail)
            </label>
            <label className="cursor-pointer font-mono text-[12px] font-bold uppercase text-[#fbbf24] underline underline-offset-4 hover:text-[#f8fafc]">
              {confessionImageName ? "Swap Photo" : "+ Attach Silly Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handleImagePick}
                className="sr-only"
              />
            </label>
          </div>
          <textarea
            id="ransom-confession"
            rows={2}
            value={confession}
            onChange={(e) => setConfession(e.target.value)}
            placeholder="I still debug with console.log and tell everyone I'm senior"
            className="pixel-input mt-1.5 w-full resize-none px-3.5 py-2.5 font-mono text-[14px]"
          />
          {confessionImageDataUrl && (
            <div className="noir-inset mt-2 flex items-center justify-between px-3 py-1.5 font-mono text-[13px] text-[#34d399]">
              <span className="truncate">ATTACHED: {confessionImageName}</span>
              <button
                type="button"
                onClick={() => {
                  setConfessionImageDataUrl(undefined);
                  setConfessionImageName("");
                }}
                className="ml-2 font-bold uppercase text-[#f43f5e] underline"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="friend-name"
            className="block font-mono text-[13px] font-bold uppercase text-[#cbd5e1]"
          >
            Witness Name (Optional Live Join Code Generated After Seal)
          </label>
          <input
            id="friend-name"
            type="text"
            value={friendName}
            onChange={(e) => setFriendName(e.target.value)}
            placeholder="Optional (e.g. Maya)"
            className="pixel-input mt-1.5 w-full px-3.5 py-2.5 font-mono text-[14px]"
          />
        </div>

        {/* Reactive 32-Bit Confession Damage Meter */}
        <div className="noir-inset px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-bold uppercase text-[#cbd5e1]">
              <IconFlame size={15} />
              Damage Meter
            </span>
            <span
              className={`font-pixel text-[12px] font-bold uppercase ${damage.textColor}`}
            >
              {damage.label}
            </span>
          </div>
          <div
            className="mt-2 grid grid-cols-12 gap-1.5"
            aria-label={`Damage meter: ${damage.label}`}
          >
            {Array.from({ length: 12 }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2.5 border border-[#040710] transition-colors ${
                  idx < damage.blocks ? damage.barColor : "bg-[#192340]"
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <p className="border-2 border-[#f43f5e] bg-[#e11d48]/20 px-3.5 py-2 font-mono text-[13px] font-bold text-[#f8fafc]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`pixel-btn inline-flex w-full items-center justify-center gap-2 bg-[#e11d48] px-4 py-3 font-pixel text-[12px] font-bold uppercase text-[#f8fafc] hover:bg-[#f43f5e] ${
            damage.shake ? "animate-danger-shake" : ""
          }`}
        >
          <IconPadlock size={16} />
          {submitting
            ? "Sealing Secret..."
            : `SEAL ${heatLevel} PACT (NO BACKING OUT)`}
        </button>
      </form>

      {sealedCase && (
        <SealPactModal
          ransom={sealedCase}
          linqNumber={linqNumber}
          onOpenDossier={() => router.push(`/ransom/${sealedCase.id}`)}
          onClose={() => setSealedCase(null)}
        />
      )}
    </div>
  );
}
