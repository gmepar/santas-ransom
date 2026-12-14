import type { ThreadMessage } from "@/lib/types";

interface MockThreadProps {
  messages: ThreadMessage[];
  ownerPhoneMasked: string;
}

function formatClock(iso: string): string {
  try {
    return new Date(iso).toISOString().slice(11, 19) + "Z";
  } catch {
    return "";
  }
}

export function MockThread({ messages, ownerPhoneMasked }: MockThreadProps) {
  return (
    <section className="paper-sheet p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#141413] pb-2.5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#57534E]">
            LINQ THREAD · {ownerPhoneMasked}
          </p>
          <h2 className="font-serif text-xl font-semibold">
            Mock iMessage Log
          </h2>
        </div>
        <span className="font-mono text-[11px] uppercase text-[#57534E]">
          {messages.length} {messages.length === 1 ? "MSG" : "MSGS"}
        </span>
      </div>

      <div className="mt-4 space-y-3 font-mono text-xs">
        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          const isBetrayal = msg.sender === "friend_alert";

          const boxStyle = isBetrayal
            ? "border-[#B81D13] bg-[#B81D13]/[0.06] text-[#141413]"
            : isUser
            ? "ml-6 border-[#141413] bg-[#F3EFE6] text-[#141413]"
            : "mr-6 border-[#141413] bg-[#141413] text-[#FAF8F3]";

          const label = isBetrayal
            ? "BETRAYAL DISPATCH -> FRIEND"
            : isUser
            ? "YOU (IMESSAGE)"
            : "SANTA (LINQ DESK)";

          return (
            <div key={msg.id} className={`border p-3 ${boxStyle}`}>
              <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.12em] opacity-75">
                <span className={isBetrayal ? "font-bold text-[#B81D13]" : ""}>
                  {label}
                </span>
                <span>{formatClock(msg.timestamp)}</span>
              </div>
              {msg.imageLabel && (
                <div className="mt-2 inline-block border border-[#141413] bg-[#FAF8F3] px-2 py-0.5 text-[10px] font-semibold uppercase text-[#141413]">
                  [IMG: {msg.imageLabel}]
                </div>
              )}
              <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                {msg.text}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
