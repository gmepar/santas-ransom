"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveClientRansom } from "@/lib/clientCache";
import { playClick, playLockSol } from "@/lib/sfx";
import type {
  DeadlineMinutes,
  PublicRansomCase,
  SolanaStakeIntent,
} from "@/lib/types";
import { LockEscrowModal } from "./LockEscrowModal";

const DEMO_FORM = {
  goal: "20 push-ups before midnight",
  deadlineMinutes: 15 as DeadlineMinutes,
  stakeSol: "0.1",
  confession: "I still debug with console.log and tell everyone I'm senior",
  ownerPhone: "+1 555-0188",
  friendName: "Alex",
  friendPhone: "+1 555-0199",
};

const DEADLINES: Array<{ value: DeadlineMinutes; label: string }> = [
  { value: 1, label: "1m" },
  { value: 15, label: "15m" },
  { value: 60, label: "1h" },
];

const STAKE_PRESETS = ["0.05", "0.1", "0.25", "0.5"];

interface RansomFormProps {
  onStakeRise?: () => void;
}

function computeDamageTier(stakeNum: number, confessionLen: number) {
  let score = 1;
  if (stakeNum >= 0.1 || confessionLen >= 25) score = 2;
  if (stakeNum >= 0.25 || confessionLen >= 65) score = 3;
  if (stakeNum >= 0.5 || (stakeNum >= 0.25 && confessionLen >= 90)) score = 4;

  switch (score) {
    case 4:
      return {
        level: 4,
        blocks: 12,
        label: "TOTAL RUIN",
        barColor: "bg-[#D9383A]",
        textColor: "text-[#D9383A]",
        shake: true,
      };
    case 3:
      return {
        level: 3,
        blocks: 9,
        label: "SOCIAL SUICIDE",
        barColor: "bg-[#E66C2C]",
        textColor: "text-[#B84A14]",
        shake: false,
      };
    case 2:
      return {
        level: 2,
        blocks: 6,
        label: "FRIENDSHIP RISK",
        barColor: "bg-[#F2B705]",
        textColor: "text-[#8A6200]",
        shake: false,
      };
    default:
      return {
        level: 1,
        blocks: 3,
        label: "MILD REGRET",
        barColor: "bg-[#2EC4B6]",
        textColor: "text-[#147A70]",
        shake: false,
      };
  }
}

export function RansomForm({ onStakeRise }: RansomFormProps) {
  const router = useRouter();
  const [goal, setGoal] = useState("");
  const [deadlineMinutes, setDeadlineMinutes] = useState<DeadlineMinutes>(15);
  const [stakeSol, setStakeSol] = useState("0.1");
  const [confession, setConfession] = useState("");
  const [confessionImageDataUrl, setConfessionImageDataUrl] = useState<
    string | undefined
  >(undefined);
  const [confessionImageName, setConfessionImageName] = useState<string>("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [friendName, setFriendName] = useState("");
  const [friendPhone, setFriendPhone] = useState("");

  const [intent, setIntent] = useState<SolanaStakeIntent | null>(null);
  const [loadingIntent, setLoadingIntent] = useState(false);
  const [locking, setLocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleStakeChange = (nextStr: string) => {
    const prevNum = Number(stakeSol) || 0;
    const nextNum = Number(nextStr) || 0;
    setStakeSol(nextStr);
    if (nextNum > prevNum) {
      onStakeRise?.();
    }
  };

  const handleFillDemo = () => {
    playClick();
    setGoal(DEMO_FORM.goal);
    setDeadlineMinutes(DEMO_FORM.deadlineMinutes);
    handleStakeChange(DEMO_FORM.stakeSol);
    setConfession(DEMO_FORM.confession);
    setOwnerPhone(DEMO_FORM.ownerPhone);
    setFriendName(DEMO_FORM.friendName);
    setFriendPhone(DEMO_FORM.friendPhone);
    setError(null);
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

  const handleOpenLockSheet = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!goal.trim()) {
      setError("Enter a goal to stake against.");
      return;
    }
    if (!confession.trim()) {
      setError("Enter a secret confession as collateral.");
      return;
    }

    setLoadingIntent(true);
    try {
      const res = await fetch("/api/ransoms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "intent",
          goal: goal.trim(),
          stakeSol: Number(stakeSol) || 0.1,
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        intent?: SolanaStakeIntent;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.intent) {
        setError(data.error || "Could not prepare escrow slip.");
        return;
      }
      playClick();
      setIntent(data.intent);
    } catch {
      setError("Network error while preparing escrow.");
    } finally {
      setLoadingIntent(false);
    }
  };

  const handleConfirmDemoLock = async () => {
    if (!intent) return;
    setLocking(true);
    setError(null);
    try {
      const res = await fetch("/api/ransoms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "lock",
          intentId: intent.intentId,
          goal: goal.trim(),
          deadlineMinutes,
          stakeSol: Number(stakeSol) || 0.1,
          confession: confession.trim(),
          confessionImageDataUrl,
          ownerPhone: ownerPhone.trim() || "+1 555-0188",
          friendName: friendName.trim() || "Alex",
          friendPhone: friendPhone.trim() || "+1 555-0199",
        }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        ransom?: PublicRansomCase;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.ransom) {
        setError(data.error || "Failed to lock ransom.");
        setLocking(false);
        return;
      }
      playLockSol();
      saveClientRansom(data.ransom, confession.trim());
      router.push(`/ransom/${data.ransom.id}`);
    } catch {
      setError("Network error while locking ransom.");
      setLocking(false);
    }
  };

  const stakeNum = Number(stakeSol) || 0.1;
  const damage = computeDamageTier(stakeNum, confession.trim().length);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-pixel text-lg font-bold uppercase text-[#0B0F0E]">
            Create a Ransom
          </h2>
          <p className="mt-0.5 text-xs text-[#4A5550]">
            Stake fake Devnet SOL + a real secret. Zero wallet needed.
          </p>
        </div>

        <button
          type="button"
          onClick={handleFillDemo}
          className="pixel-btn bg-[#F2B705] px-3 py-2 font-pixel text-[11px] font-bold uppercase text-[#0B0F0E]"
        >
          Try Instant Demo
        </button>
      </div>

      <form onSubmit={handleOpenLockSheet} className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="ransom-goal"
            className="block font-pixel text-[11px] font-bold uppercase text-[#0B0F0E]"
          >
            Your Goal
          </label>
          <input
            id="ransom-goal"
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="20 push-ups before midnight"
            className="mt-1 w-full border-2 border-black bg-white px-3 py-2 text-xs text-[#0B0F0E] outline-none focus:border-[#D9383A]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block font-pixel text-[11px] font-bold uppercase text-[#0B0F0E]">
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
                  className={`pixel-btn py-2 font-pixel text-xs font-bold uppercase ${
                    deadlineMinutes === d.value
                      ? "bg-[#0B0F0E] text-[#F2B705]"
                      : "bg-white text-[#0B0F0E]"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="ransom-stake"
              className="block font-pixel text-[11px] font-bold uppercase text-[#0B0F0E]"
            >
              Stake (SOL)
            </label>
            <div className="mt-1 flex gap-1.5">
              <input
                id="ransom-stake"
                type="number"
                step="0.01"
                min="0.01"
                max="10"
                value={stakeSol}
                onChange={(e) => handleStakeChange(e.target.value)}
                className="tabular-mono w-20 border-2 border-black bg-white px-2 py-2 text-xs font-bold text-[#0B0F0E] outline-none focus:border-[#D9383A]"
              />
              <div className="grid flex-1 grid-cols-4 gap-1">
                {STAKE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      playClick();
                      handleStakeChange(preset);
                    }}
                    className={`border-2 border-black py-2 font-mono text-[11px] font-bold ${
                      stakeSol === preset
                        ? "bg-[#D9383A] text-[#FAF5E8]"
                        : "bg-white text-[#0B0F0E] hover:bg-[#EFE7D4]"
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="ransom-confession"
              className="font-pixel text-[11px] font-bold uppercase text-[#0B0F0E]"
            >
              Secret Confession
            </label>
            <label className="cursor-pointer font-pixel text-[10px] uppercase text-[#D9383A] underline underline-offset-2 hover:text-[#0B0F0E]">
              {confessionImageName ? "Swap Image" : "+ Add Silly Photo"}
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
            className="mt-1 w-full resize-none border-2 border-black bg-white px-3 py-2 text-xs text-[#0B0F0E] outline-none focus:border-[#D9383A]"
          />
          {confessionImageDataUrl && (
            <div className="mt-1.5 flex items-center justify-between border-2 border-dashed border-black bg-[#EFE7D4] px-2.5 py-1 text-[11px]">
              <span className="truncate">ATTACHED: {confessionImageName}</span>
              <button
                type="button"
                onClick={() => {
                  setConfessionImageDataUrl(undefined);
                  setConfessionImageName("");
                }}
                className="ml-2 font-pixel text-[10px] text-[#D9383A] underline"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t-2 border-dashed border-black/25 pt-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="owner-phone"
              className="block font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]"
            >
              Your Phone
            </label>
            <input
              id="owner-phone"
              type="tel"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="+1 555-0188"
              className="mt-1 w-full border-2 border-black bg-white px-2.5 py-2 text-xs outline-none focus:border-[#D9383A]"
            />
          </div>
          <div>
            <label
              htmlFor="friend-name"
              className="block font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]"
            >
              Friend Name
            </label>
            <input
              id="friend-name"
              type="text"
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="Alex"
              className="mt-1 w-full border-2 border-black bg-white px-2.5 py-2 text-xs outline-none focus:border-[#D9383A]"
            />
          </div>
          <div>
            <label
              htmlFor="friend-phone"
              className="block font-pixel text-[10px] font-bold uppercase text-[#0B0F0E]"
            >
              Friend Phone
            </label>
            <input
              id="friend-phone"
              type="tel"
              value={friendPhone}
              onChange={(e) => setFriendPhone(e.target.value)}
              placeholder="+1 555-0199"
              className="mt-1 w-full border-2 border-black bg-white px-2.5 py-2 text-xs outline-none focus:border-[#D9383A]"
            />
          </div>
        </div>

        {/* Reactive Pixel Damage Meter */}
        <div className="border-2 border-black bg-[#EFE7D4] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-pixel text-[10px] font-bold uppercase text-[#4A5550]">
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
                className={`h-2.5 border border-black transition-colors ${
                  idx < damage.blocks ? damage.barColor : "bg-[#FAF5E8]"
                }`}
              />
            ))}
          </div>
        </div>

        {error && !intent && (
          <p className="border-2 border-black bg-[#D9383A]/15 px-3 py-2 text-xs font-bold text-[#D9383A]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loadingIntent}
          className={`pixel-btn w-full bg-[#D9383A] px-4 py-3 font-pixel text-xs font-bold uppercase tracking-wider text-[#FAF5E8] ${
            damage.shake ? "animate-danger-shake" : ""
          }`}
        >
          {loadingIntent
            ? "Preparing Vault..."
            : `Lock ${stakeNum} SOL & Seal Secret`}
        </button>
      </form>

      {intent && (
        <LockEscrowModal
          intent={intent}
          goal={goal}
          deadlineMinutes={deadlineMinutes}
          friendName={friendName || "Alex"}
          submitting={locking}
          error={error}
          onConfirmDemo={handleConfirmDemoLock}
          onClose={() => {
            setIntent(null);
            setError(null);
          }}
        />
      )}
    </div>
  );
}
