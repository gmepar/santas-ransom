import type { RansomStatus } from "@/lib/types";

interface StatusStampProps {
  status: RansomStatus;
  size?: "sm" | "md" | "lg";
}

export function StatusStamp({ status, size = "md" }: StatusStampProps) {
  const toneClass =
    status === "CLEARED"
      ? "border-[#14532D] text-[#14532D] bg-[#14532D]/[0.04] -rotate-2"
      : status === "LEAKED"
      ? "border-[#B81D13] text-[#B81D13] bg-[#B81D13]/[0.05] rotate-2"
      : "border-[#141413] text-[#141413] bg-[#141413]/[0.04] -rotate-1";

  const sizeClass =
    size === "sm"
      ? "text-[11px] px-1.5 py-0.5"
      : size === "lg"
      ? "text-base px-3 py-1"
      : "text-xs px-2 py-0.5";

  return (
    <span className={`stamp-box ${toneClass} ${sizeClass}`}>
      {status}
    </span>
  );
}
