import type { RansomStatus } from "@/lib/types";

interface StatusStampProps {
  status: RansomStatus;
  size?: "sm" | "md" | "lg";
}

export function StatusStamp({ status, size = "md" }: StatusStampProps) {
  const toneClass =
    status === "CLEARED"
      ? "bg-[#2EC4B6] text-[#0B0F0E] border-black -rotate-2"
      : status === "LEAKED"
      ? "bg-[#D9383A] text-[#FAF5E8] border-black rotate-2"
      : "bg-[#F2B705] text-[#0B0F0E] border-black -rotate-1";

  const sizeClass =
    size === "sm"
      ? "text-[10px] px-2 py-0.5"
      : size === "lg"
      ? "text-sm px-3 py-1"
      : "text-[11px] px-2.5 py-1";

  return (
    <span className={`pixel-stamp ${toneClass} ${sizeClass}`}>
      {status}
    </span>
  );
}
