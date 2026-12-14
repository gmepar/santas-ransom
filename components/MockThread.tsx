import type { ThreadMessage } from "@/lib/types";

interface MockThreadProps {
  messages: ThreadMessage[];
  ownerPhoneMasked: string;
}

function formatClock(iso: string): string {
  try {
    return new Date(iso).toISOString().slice(11, 19) + " UTC";
  } catch {
    return "";
  }
}

export function MockThread({ messages, ownerPhoneMasked }: MockThreadProps) {
  return (
    <section className="noir-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8C6239]/50 pb-2.5">
        <div>
          <h2 className="font-pixel text-sm font-bold uppercase text-[#F5B841]">
            Text Thread
          </h2>
          <p className="text-[11px] text-[#B8A38C]">
            Line {ownerPhoneMasked} · {messages.length}{" "}
            {messages.length === 1 ? "message" : "messages"}
          </p>
        </div>
        <span className="border border-[#8C6239] bg-[#100906] px-2 py-0.5 font-pixel text-[9px] uppercase text-[#4CD4A9]">
          IMESSAGE LOG
        </span>
      </div>

      <div className="noir-inset mt-3.5 space-y-2.5 p-3.5 text-xs">
        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          const isBetrayal = msg.sender === "friend_alert";

          const boxStyle = isBetrayal
            ? "border-[#D9383A] bg-[#F7EAD7] text-[#1A100A]"
            : isUser
            ? "ml-6 border-[#070402] bg-[#F2A93B] text-[#130C08]"
            : "mr-6 border-[#070402] bg-[#F7EAD7] text-[#1A100A]";

          const label = isBetrayal
            ? "BETRAYAL ALERT -> FRIEND"
            : isUser
            ? "YOU"
            : "SANTA";

          return (
            <div
              key={msg.id}
              className={`border-2 p-3 shadow-[2px_2px_0_#070402] ${boxStyle}`}
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span
                  className={`font-pixel font-bold uppercase ${
                    isBetrayal ? "text-[#D9383A]" : "text-[#1A100A]"
                  }`}
                >
                  {label}
                </span>
                <span className="tabular-mono opacity-70">
                  {formatClock(msg.timestamp)}
                </span>
              </div>
              {msg.imageLabel && (
                <div className="mt-2 inline-block border border-[#070402] bg-[#4CD4A9] px-2 py-0.5 font-pixel text-[9px] font-bold uppercase text-[#130C08]">
                  PHOTO: {msg.imageLabel}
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
