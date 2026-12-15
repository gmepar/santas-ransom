import type { RansomStatus } from "@/lib/types";
import { IconPadlock, IconSkull, IconTrophy } from "./PixelIcons";

interface StatusStampProps {
  status: RansomStatus;
  size?: "sm" | "md" | "lg";
}

export function StatusStamp({ status, size = "md" }: StatusStampProps) {
  const toneClass =
    status === "CLEARED"
      ? "bg-[#34d399] text-[#040710]"
      : status === "LEAKED"
      ? "bg-[#e11d48] text-[#f8fafc]"
      : "bg-[#fbbf24] text-[#040710]";

  const sizeClass =
    size === "lg"
      ? "text-[16px] px-3.5 py-1.5"
      : "text-[12px] px-2.5 py-1";

  const iconSize = size === "lg" ? 16 : 14;

  return (
    <span className={`pixel-stamp ${toneClass} ${sizeClass}`}>
      {status === "CLEARED" ? (
        <IconTrophy size={iconSize} />
      ) : status === "LEAKED" ? (
        <IconSkull size={iconSize} />
      ) : (
        <IconPadlock size={iconSize} />
      )}
      {status}
    </span>
  );
}
