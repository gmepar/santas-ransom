const BULB_COLORS = [
  "#38bdf8",
  "#f43f5e",
  "#fbbf24",
  "#34d399",
  "#f43f5e",
  "#38bdf8",
  "#fbbf24",
  "#f8fafc",
];

export function FairyLights() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-4 w-full items-start justify-between overflow-hidden bg-[#070b17] px-3"
    >
      {/* Crisp midnight cable */}
      <span className="absolute inset-x-0 top-1 h-[2px] bg-[#26355e]" />
      {Array.from({ length: 26 }).map((_, idx) => {
        const color = BULB_COLORS[idx % BULB_COLORS.length];
        const animClass = idx % 2 === 0 ? "animate-fairy-a" : "animate-fairy-b";
        return (
          <span key={idx} className="relative flex flex-col items-center">
            <span className="h-1 w-1 bg-[#3b4d82]" />
            <span
              className={`h-2 w-2 border border-[#040710] ${animClass}`}
              style={{ backgroundColor: color }}
            />
          </span>
        );
      })}
    </div>
  );
}
