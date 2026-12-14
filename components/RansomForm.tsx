"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveClientRansom } from "@/lib/clientCache";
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
      setError("Enter a confession to hold as collateral.");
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
      setIntent(data.intent);
    } catch {
      setError("Network error while creating escrow slip.");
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
      saveClientRansom(data.ransom, confession.trim());
      router.push(`/ransom/${data.ransom.id}`);
    } catch {
      setError("Network error while locking ransom.");
      setLocking(false);
    }
  };

  return (
    <section className="paper-sheet p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#141413] pb-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
            FORM SR-01 · NEW PACT
          </p>
          <h2 className="mt-0.5 font-serif text-2xl font-semibold tracking-tight">
            File a Ransom
          </h2>
        </div>

        <button
          type="button"
          onClick={handleFillDemo}
          className="border border-[#141413] bg-[#F3EFE6] px-3 py-1.5 font-mono text-xs font-semibold uppercase tracking-[0.1em] hover:bg-[#141413] hover:text-[#FAF8F3]"
        >
          Fill Demo
        </button>
      </div>

      <form onSubmit={handleOpenLockSheet} className="mt-4 space-y-4">
        <div>
          <label
            htmlFor="ransom-goal"
            className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
          >
            Goal
          </label>
          <input
            id="ransom-goal"
            type="text"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder="20 push-ups before midnight"
            className="mt-1 w-full border border-[#141413] bg-[#FAF8F3] px-3 py-2 text-sm outline-none focus:border-[#B81D13]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <span className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em]">
              Deadline
            </span>
            <div className="mt-1 grid grid-cols-3 border border-[#141413]">
              {DEADLINES.map((d) => (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => setDeadlineMinutes(d.value)}
                  className={`py-2 font-mono text-xs font-semibold uppercase transition-colors ${
                    deadlineMinutes === d.value
                      ? "bg-[#141413] text-[#FAF8F3]"
                      : "bg-[#FAF8F3] text-[#141413] hover:bg-[#E7E0D2]"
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
              className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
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
                onChange={(e) => setStakeSol(e.target.value)}
                className="w-24 border border-[#141413] bg-[#FAF8F3] px-2.5 py-2 font-mono text-sm outline-none focus:border-[#B81D13]"
              />
              <div className="flex flex-1 gap-1">
                {STAKE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setStakeSol(preset)}
                    className={`flex-1 border border-[#141413] py-2 font-mono text-[11px] ${
                      stakeSol === preset
                        ? "bg-[#141413] text-[#FAF8F3]"
                        : "bg-[#FAF8F3] hover:bg-[#E7E0D2]"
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
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              Sealed Confession (Leaked on Fail)
            </label>
            <label className="cursor-pointer font-mono text-[11px] uppercase underline underline-offset-2 hover:text-[#B81D13]">
              {confessionImageName ? "Swap Image" : "+ Silly Photo"}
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
            className="mt-1 w-full resize-none border border-[#141413] bg-[#FAF8F3] px-3 py-2 text-sm outline-none focus:border-[#B81D13]"
          />
          {confessionImageDataUrl && (
            <div className="mt-1.5 flex items-center justify-between border border-dashed border-[#8A8275] bg-[#F3EFE6] px-2.5 py-1.5 font-mono text-[11px]">
              <span className="truncate">ATTACHED: {confessionImageName}</span>
              <button
                type="button"
                onClick={() => {
                  setConfessionImageDataUrl(undefined);
                  setConfessionImageName("");
                }}
                className="ml-2 text-[#B81D13] underline"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-dashed border-[#8A8275] pt-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="owner-phone"
              className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              Your iMessage
            </label>
            <input
              id="owner-phone"
              type="tel"
              value={ownerPhone}
              onChange={(e) => setOwnerPhone(e.target.value)}
              placeholder="+1 555-0188"
              className="mt-1 w-full border border-[#141413] bg-[#FAF8F3] px-2.5 py-2 font-mono text-xs outline-none focus:border-[#B81D13]"
            />
          </div>
          <div>
            <label
              htmlFor="friend-name"
              className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              Friend Name
            </label>
            <input
              id="friend-name"
              type="text"
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder="Alex"
              className="mt-1 w-full border border-[#141413] bg-[#FAF8F3] px-2.5 py-2 text-xs outline-none focus:border-[#B81D13]"
            />
          </div>
          <div>
            <label
              htmlFor="friend-phone"
              className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em]"
            >
              Friend iMessage
            </label>
            <input
              id="friend-phone"
              type="tel"
              value={friendPhone}
              onChange={(e) => setFriendPhone(e.target.value)}
              placeholder="+1 555-0199"
              className="mt-1 w-full border border-[#141413] bg-[#FAF8F3] px-2.5 py-2 font-mono text-xs outline-none focus:border-[#B81D13]"
            />
          </div>
        </div>

        {error && !intent && (
          <p className="border border-[#B81D13] bg-[#B81D13]/5 px-3 py-2 font-mono text-xs text-[#B81D13]">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loadingIntent}
          className="w-full border border-[#141413] bg-[#141413] px-4 py-3 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#FAF8F3] transition-colors hover:bg-[#B81D13] disabled:opacity-50"
        >
          {loadingIntent
            ? "Preparing Escrow Slip..."
            : `Lock ${Number(stakeSol) || 0.1} SOL`}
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
    </section>
  );
}
