import Link from "next/link";

interface BrandLogoProps {
  compact?: boolean;
}

export function BrandLogo({ compact = false }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className="group inline-flex items-center gap-2.5 focus:outline-none"
    >
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border-2 border-[#D9A05B] bg-[#130C08] shadow-[2px_2px_0_#070402] transition-transform group-hover:-translate-y-0.5">
        <svg
          width="28"
          height="28"
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          <rect width="16" height="16" fill="#130C08" />
          <rect x="5" y="1" width="6" height="1" fill="#D9383A" />
          <rect x="4" y="2" width="8" height="2" fill="#D9383A" />
          <rect x="11" y="3" width="2" height="2" fill="#F7EAD7" />
          <rect x="3" y="4" width="9" height="1" fill="#F7EAD7" />
          <rect x="4" y="5" width="8" height="4" fill="#F5C097" />
          <rect x="3" y="6" width="10" height="1" fill="#0B0705" />
          <rect x="4" y="6" width="3" height="2" fill="#0B0705" />
          <rect x="9" y="6" width="3" height="2" fill="#0B0705" />
          <rect x="5" y="6" width="1" height="1" fill="#F5B841" />
          <rect x="10" y="6" width="1" height="1" fill="#F5B841" />
          <rect x="7" y="8" width="2" height="1" fill="#D9383A" />
          <rect x="3" y="9" width="10" height="3" fill="#F7EAD7" />
          <rect x="4" y="12" width="8" height="1" fill="#F7EAD7" />
          <rect x="7" y="10" width="3" height="1" fill="#3A1A14" />
          <rect x="2" y="13" width="12" height="2" fill="#D9383A" />
          <rect x="7" y="14" width="2" height="1" fill="#F5B841" />
        </svg>
      </span>
      <span className="leading-none">
        <span
          className={`block font-pixel font-bold uppercase tracking-tight text-[#F7EAD7] group-hover:text-[#F5B841] ${
            compact ? "text-base" : "text-lg sm:text-xl"
          }`}
        >
          SANTA&apos;S <span className="text-[#D9383A]">RANSOM</span>
        </span>
        {!compact && (
          <span className="mt-0.5 block font-mono text-[10px] tracking-wider text-[#B8A38C]">
            NORTH POLE RANSOM HQ
          </span>
        )}
      </span>
    </Link>
  );
}
