import Link from "next/link";

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-3 focus:outline-none"
    >
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#040710] bg-[#0a0f1e] shadow-[inset_2px_2px_0_#38bdf8,inset_-2px_-2px_0_#040710,3px_3px_0_#040710]">
        <svg
          width="32"
          height="32"
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect width="16" height="16" fill="#0a0f1e" />
          <rect x="5" y="1" width="6" height="1" fill="#e11d48" />
          <rect x="4" y="2" width="8" height="2" fill="#e11d48" />
          <rect x="11" y="3" width="2" height="2" fill="#f8fafc" />
          <rect x="3" y="4" width="9" height="1" fill="#f8fafc" />
          <rect x="4" y="5" width="8" height="4" fill="#f6c39a" />
          <rect x="3" y="6" width="10" height="1" fill="#040710" />
          <rect x="4" y="6" width="3" height="2" fill="#040710" />
          <rect x="9" y="6" width="3" height="2" fill="#040710" />
          <rect x="5" y="6" width="1" height="1" fill="#38bdf8" />
          <rect x="10" y="6" width="1" height="1" fill="#38bdf8" />
          <rect x="7" y="8" width="2" height="1" fill="#f43f5e" />
          <rect x="3" y="9" width="10" height="3" fill="#f8fafc" />
          <rect x="4" y="12" width="8" height="1" fill="#f8fafc" />
          <rect x="7" y="10" width="3" height="1" fill="#0f172a" />
          <rect x="2" y="13" width="12" height="2" fill="#e11d48" />
          <rect x="7" y="14" width="2" height="1" fill="#fbbf24" />
        </svg>
      </span>
      <span className="leading-none">
        <span
          className={`block font-pixel font-bold uppercase tracking-normal text-[#f8fafc] group-hover:text-[#38bdf8] ${
            compact ? "text-[16px]" : "text-[16px] sm:text-[20px]"
          }`}
        >
          SANTA&apos;S <span className="text-[#f43f5e]">RANSOM</span>
        </span>
        {!compact && (
          <span className="mt-1 block font-mono text-[12px] font-semibold uppercase tracking-wider text-[#cbd5e1]">
            MIDNIGHT NORTH POLE HQ
          </span>
        )}
      </span>
    </Link>
  );
}
