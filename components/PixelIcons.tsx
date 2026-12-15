interface PixelIconProps {
  size?: number;
  className?: string;
}

export function IconPadlock({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="5" y="2" width="6" height="2" fill="#cbd5e1" />
      <rect x="4" y="3" width="2" height="4" fill="#cbd5e1" />
      <rect x="10" y="3" width="2" height="4" fill="#cbd5e1" />
      <rect x="3" y="7" width="10" height="7" fill="#fbbf24" />
      <rect x="3" y="7" width="10" height="1" fill="#fde68a" />
      <rect x="3" y="13" width="10" height="1" fill="#b45309" />
      <rect x="2" y="7" width="1" height="7" fill="#040710" />
      <rect x="13" y="7" width="1" height="7" fill="#040710" />
      <rect x="3" y="14" width="10" height="1" fill="#040710" />
      <rect x="7" y="9" width="2" height="2" fill="#0a0f1e" />
      <rect x="7" y="11" width="2" height="2" fill="#0a0f1e" />
    </svg>
  );
}

export function IconCamera({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="5" y="3" width="6" height="2" fill="#38bdf8" />
      <rect x="2" y="5" width="12" height="8" fill="#1e293b" />
      <rect x="2" y="5" width="12" height="1" fill="#64748b" />
      <rect x="1" y="5" width="1" height="8" fill="#040710" />
      <rect x="14" y="5" width="1" height="8" fill="#040710" />
      <rect x="2" y="13" width="12" height="1" fill="#040710" />
      <rect x="5" y="6" width="6" height="6" fill="#040710" />
      <rect x="6" y="7" width="4" height="4" fill="#38bdf8" />
      <rect x="7" y="8" width="2" height="2" fill="#0a0f1e" />
      <rect x="6" y="7" width="1" height="1" fill="#f8fafc" />
      <rect x="11" y="6" width="2" height="1" fill="#f43f5e" />
    </svg>
  );
}

export function IconSkull({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="2" width="8" height="2" fill="#f8fafc" />
      <rect x="3" y="4" width="10" height="6" fill="#f8fafc" />
      <rect x="4" y="10" width="8" height="2" fill="#cbd5e1" />
      <rect x="5" y="12" width="6" height="2" fill="#f8fafc" />
      <rect x="4" y="6" width="3" height="3" fill="#e11d48" />
      <rect x="9" y="6" width="3" height="3" fill="#e11d48" />
      <rect x="7" y="9" width="2" height="2" fill="#0a0f1e" />
      <rect x="6" y="12" width="1" height="2" fill="#0a0f1e" />
      <rect x="9" y="12" width="1" height="2" fill="#0a0f1e" />
    </svg>
  );
}

export function IconMessage({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="12" height="9" fill="#38bdf8" />
      <rect x="2" y="2" width="12" height="1" fill="#bae6fd" />
      <rect x="1" y="3" width="1" height="7" fill="#040710" />
      <rect x="14" y="3" width="1" height="7" fill="#040710" />
      <rect x="3" y="11" width="3" height="2" fill="#38bdf8" />
      <rect x="3" y="13" width="2" height="1" fill="#0284c7" />
      <rect x="4" y="5" width="8" height="1" fill="#0a0f1e" />
      <rect x="4" y="7" width="6" height="1" fill="#0a0f1e" />
    </svg>
  );
}

export function IconScroll({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="3" y="2" width="10" height="12" fill="#f1f5f9" />
      <rect x="3" y="2" width="10" height="2" fill="#fbbf24" />
      <rect x="2" y="2" width="1" height="12" fill="#040710" />
      <rect x="13" y="2" width="1" height="12" fill="#040710" />
      <rect x="3" y="14" width="10" height="1" fill="#040710" />
      <rect x="5" y="6" width="6" height="1" fill="#0f172a" />
      <rect x="5" y="8" width="6" height="1" fill="#0f172a" />
      <rect x="5" y="10" width="4" height="1" fill="#e11d48" />
    </svg>
  );
}

export function IconCassette({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="3" width="14" height="10" fill="#1e293b" />
      <rect x="1" y="3" width="14" height="2" fill="#f43f5e" />
      <rect x="3" y="6" width="10" height="4" fill="#0a0f1e" />
      <rect x="4" y="7" width="2" height="2" fill="#fbbf24" />
      <rect x="10" y="7" width="2" height="2" fill="#38bdf8" />
      <rect x="7" y="7" width="2" height="1" fill="#cbd5e1" />
      <rect x="4" y="11" width="8" height="2" fill="#334155" />
    </svg>
  );
}

export function IconFlame({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="7" y="1" width="2" height="2" fill="#f43f5e" />
      <rect x="6" y="3" width="4" height="2" fill="#f43f5e" />
      <rect x="4" y="5" width="8" height="4" fill="#e11d48" />
      <rect x="3" y="8" width="10" height="4" fill="#e11d48" />
      <rect x="5" y="12" width="6" height="2" fill="#e11d48" />
      <rect x="6" y="7" width="4" height="5" fill="#fbbf24" />
      <rect x="7" y="9" width="2" height="3" fill="#fef08a" />
    </svg>
  );
}

export function IconSpark({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="7" y="1" width="2" height="14" fill="#fbbf24" />
      <rect x="1" y="7" width="14" height="2" fill="#fbbf24" />
      <rect x="5" y="5" width="6" height="6" fill="#fde68a" />
      <rect x="7" y="7" width="2" height="2" fill="#ffffff" />
      <rect x="3" y="3" width="2" height="2" fill="#38bdf8" />
      <rect x="11" y="11" width="2" height="2" fill="#38bdf8" />
    </svg>
  );
}

export function IconTrophy({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="2" width="8" height="6" fill="#fbbf24" />
      <rect x="2" y="3" width="2" height="3" fill="#f59e0b" />
      <rect x="12" y="3" width="2" height="3" fill="#f59e0b" />
      <rect x="5" y="8" width="6" height="2" fill="#f59e0b" />
      <rect x="7" y="10" width="2" height="2" fill="#fbbf24" />
      <rect x="5" y="12" width="6" height="2" fill="#34d399" />
      <rect x="5" y="3" width="2" height="2" fill="#fef08a" />
    </svg>
  );
}

export function IconRadar({ size = 16, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="2" width="8" height="2" fill="#38bdf8" />
      <rect x="2" y="4" width="2" height="8" fill="#38bdf8" />
      <rect x="12" y="4" width="2" height="8" fill="#38bdf8" />
      <rect x="4" y="12" width="8" height="2" fill="#38bdf8" />
      <rect x="4" y="4" width="8" height="8" fill="#070b17" />
      <rect x="7" y="7" width="2" height="2" fill="#34d399" />
      <rect x="9" y="5" width="2" height="2" fill="#f43f5e" />
      <rect x="5" y="9" width="1" height="1" fill="#38bdf8" />
    </svg>
  );
}

export function IconMusic({ size = 14, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="6" y="2" width="7" height="2" fill="currentColor" />
      <rect x="6" y="4" width="2" height="8" fill="currentColor" />
      <rect x="11" y="4" width="2" height="7" fill="currentColor" />
      <rect x="3" y="10" width="5" height="3" fill="currentColor" />
      <rect x="8" y="9" width="5" height="3" fill="currentColor" />
    </svg>
  );
}

export function IconSpeaker({ size = 14, className }: PixelIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="2" y="6" width="3" height="4" fill="currentColor" />
      <rect x="5" y="4" width="2" height="8" fill="currentColor" />
      <rect x="7" y="2" width="2" height="12" fill="currentColor" />
      <rect x="11" y="5" width="2" height="6" fill="currentColor" />
      <rect x="13" y="3" width="1" height="10" fill="currentColor" />
    </svg>
  );
}
