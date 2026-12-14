import type { RansomStatus } from "@/lib/types";

interface StatusStampProps {
  status: RansomStatus;
  size?: "sm" | "md" | "lg";
}

export function StatusStamp({ status, size = "md" }: StatusStampProps) {
  const toneClass =
    status === "CLEARED"
      ? "bg-[#4CD4A9] text-[#130C08] -rotate-2"
      : status === "LEAKED"
      ? "bg-[#D9383A] text-[#F7EAD7] rotate-2"
      : "bg-[#F5B841] text-[#130C08] -rotate-1";

  const sizeClass =
    size === "sm"
      ? "text-[9px] px-2 py-0.5"
      : size === "lg"
      ? "text-sm px-3 py-1"
      : "text-[10px] px-2.5 py-1";

  return (
    <span className={`pixel-stamp ${toneClass} ${sizeClass}`}>
      {status}
    </span>
  );
}
