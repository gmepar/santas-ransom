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
import { SealPactModal } from "./SealPactModal";

const DEMO_FORM = {
  goal: "20 push-ups before midnight",
  deadlineMinutes: 15 as DeadlineMinutes,
  heatLevel: "SPICY" as HeatLevel,
  confession: "I still debug with console.log and tell everyone I'm senior",
  friendName: "Alex",
};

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
        barColor: "bg-[#D9383A]",
        textColor: "text-[#FF7B7D]",
        shake: true,
      };
    case 3:
      return {
        blocks: 9,
        label: "SOCIAL SUICIDE",
        barColor: "bg-[#E67E22]",
        textColor: "text-[#F5B841]",
        shake: false,
      };
    case 2:
      return {
        blocks: 6,
        label: "FRIENDSHIP RISK",
        barColor: "bg-[#F2A93B]",
        textColor: "text-[#F5B841]",
        shake: false,
      };
    default:
      return {
        blocks: 3,
        label: "MILD REGRET",
        barColor: "bg-[#4CD4A9]",
        textColor: "text-[#4CD4A9]",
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

  const handleFillDemo = () => {
    playClick();
    setGoal(DEMO_FORM.goal);
    setDeadlineMinutes(DEMO_FORM.deadlineMinutes);
    setHeatLevel(DEMO_FORM.heatLevel);
    setConfession(DEMO_FORM.confession);
    setFriendName(DEMO_FORM.friendName);
    setError(null);
    onSeverityRise?.("SPICY");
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
      setError("Name the promise you claim you'll finish.");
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
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-pixel text-base font-bold uppercase text-[#F7EAD7]">
            Seal a Social Ransom
          </h2>
          <p className="mt-0.5 text-xs text-[#B8A38C]">
            Risk a real secret + an AI Diss Track. Zero wallet or sign-in.
          </p>
        </div>

        <button
          type="button"
          onClick={handleFillDemo}
          className="pixel-btn bg-[#F5B841] px-3 py-1.5 font-pixel text-[10px] font-bold uppercase text-[#130C08] hover:bg-[#FFC95E]"
        >
          FILL DEMO
        </button>
      </div>

      <form onSubmit={handleSealPact} className="mt-3.5 space-y-3.5">
        <div>
          <label
            htmlFor="ransom-goal"
            className="block font-pixel text-[10px] font-bold uppercase text-[#D9A05B]"
          >
            Your Promise
          </label>
          <input
            id="ransom-goal"
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="20 push-ups before midnight"
            className="mt-1 w-full border-2 border-[#8C6239] bg-[#100906] px-3 py-2 text-xs text-[#F7EAD7] placeholder-[#8A7561] outline-none focus:border-[#F5B841]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <span className="block font-pixel text-[10px] font-bold uppercase text-[#D9A05B]">
              Countdown
            </span>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {DEADLINES.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => {
                    playClick();
                    setDeadlineMinutes(d.value);
                  }}
                  className={`pixel-btn py-1.5 font-pixel text-[11px] font-bold uppercase ${
                    deadlineMinutes === d.value
                      ? "bg-[#F5B841] text-[#130C08]"
                      : "bg-[#261912] text-[#F7EAD7]"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block font-pixel text-[10px] font-bold uppercase text-[#D9A05B]">
              Confession Heat
            </span>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {HEAT_LEVELS.map((h) => (
                <button
                  key={h.value}
                  type="button"
                  onClick={() => handleHeatSelect(h.value)}
                  className={`pixel-btn py-1.5 font-pixel text-[10px] font-bold uppercase ${
                    heatLevel === h.value
                      ? h.value === "NUCLEAR"
                        ? "bg-[#D9383A] text-[#F7EAD7]"
                        : h.value === "SPICY"
                        ? "bg-[#F2A93B] text-[#130C08]"
                        : "bg-[#4CD4A9] text-[#130C08]"
                      : "bg-[#261912] text-[#F7EAD7]"
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="ransom-confession"
              className="font-pixel text-[10px] font-bold uppercase text-[#D9A05B]"
            >
              Sealed Confession (Exposed on Fail)
            </label>
            <label className="cursor-pointer font-pixel text-[9px] uppercase text-[#F5B841] underline underline-offset-2 hover:text-[#F7EAD7]">
              {confessionImageName ? "Swap Photo" : "+ Silly Photo"}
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
            className="mt-1 w-full resize-none border-2 border-[#8C6239] bg-[#100906] px-3 py-2 text-xs text-[#F7EAD7] placeholder-[#8A7561] outline-none focus:border-[#F5B841]"
          />
          {confessionImageDataUrl && (
            <div className="mt-1.5 flex items-center justify-between border border-dashed border-[#8C6239] bg-[#100906] px-2.5 py-1 text-[11px] text-[#B8A38C]">
              <span className="truncate">ATTACHED: {confessionImageName}</span>
              <button
                type="button"
                onClick={() => {
                  setConfessionImageDataUrl(undefined);
                  setConfessionImageName("");
                }}
                className="ml-2 font-pixel text-[9px] text-[#D9383A] underline"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        <div>
          <label
            htmlFor="friend-name"
            className="block font-pixel text-[10px] font-bold uppercase text-[#B8A38C]"
          >
            Witness Name (Optional Live Join Code Generated After Seal)
          </label>
          <input
            id="friend-name"
            type="text"
            value={friendName}
            onChange={(e) => setFriendName(e.target.value)}
            placeholder="Optional (e.g. Maya)"
            className="mt-1 w-full border-2 border-[#8C6239] bg-[#100906] px-3 py-2 text-xs text-[#F7EAD7] placeholder-[#8A7561] outline-none focus:border-[#F5B841]"
          />
        </div>

        {/* Reactive Confession Damage Meter */}
        <div className="border-2 border-[#5A3C22] bg-[#100906] px-3 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[9px] font-bold uppercase text-[#B8A38C]">
              Damage Meter
            </span>
            <span
              className={`font-pixel text-[10px] font-bold uppercase ${damage.textColor}`}
            >
              {damage.label}
            </span>
          </div>
          <div
            className="mt-1.5 grid grid-cols-12 gap-1"
            aria-label={`Damage meter: ${damage.label}`}
          >
            {Array.from({ length: 12 }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2 border border-[#070402] transition-colors ${
                  idx < damage.blocks ? damage.barColor : "bg-[#261912]"
                }`}
              />
            ))}
          </div>
        </div>

        {error && (
          <p className="border-2 border-[#D9383A] bg-[#D9383A]/15 px-3 py-1.5 text-xs font-bold text-[#F7EAD7]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`pixel-btn w-full bg-[#D9383A] px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wider text-[#F7EAD7] hover:bg-[#E8484A] ${
            damage.shake ? "animate-danger-shake" : ""
          }`}
        >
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
