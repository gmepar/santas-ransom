const BULB_COLORS = [
  "#F5B841",
  "#D9383A",
  "#F2A93B",
  "#F7EAD7",
  "#D9383A",
  "#F5B841",
  "#4CD4A9",
  "#F2A93B",
];

export function FairyLights() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-3.5 w-full items-start justify-between overflow-hidden px-3"
    >
      {/* Thin dark brass wire */}
      <span className="absolute inset-x-0 top-1 h-[2px] bg-[#5A3C22]" />
      {Array.from({ length: 24 }).map((_, idx) => {
        const color = BULB_COLORS[idx % BULB_COLORS.length];
        const animClass = idx % 2 === 0 ? "animate-fairy-a" : "animate-fairy-b";
        return (
          <span key={idx} className="relative flex flex-col items-center">
            <span className="h-1 w-1 bg-[#3A2515]" />
            <span
              className={`h-1.5 w-1.5 ${animClass}`}
              style={{
                backgroundColor: color,
                boxShadow: `0 0 6px ${color}`,
              }}
            />
          </span>
        );
      })}
    </div>
  );
}
