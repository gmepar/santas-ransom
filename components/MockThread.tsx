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
    <section className="pixel-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2.5">
        <div>
          <h2 className="font-pixel text-base font-bold uppercase text-[#0B0F0E]">
            Text Thread
          </h2>
          <p className="text-[11px] text-[#4A5550]">
            Line {ownerPhoneMasked} · {messages.length}{" "}
            {messages.length === 1 ? "message" : "messages"}
          </p>
        </div>
        <span className="border-2 border-black bg-[#162621] px-2 py-0.5 font-pixel text-[9px] uppercase text-[#2EC4B6]">
          IMESSAGE LOG
        </span>
      </div>

      <div className="pixel-inset mt-4 space-y-3 p-3.5 text-xs">
        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          const isBetrayal = msg.sender === "friend_alert";

          const boxStyle = isBetrayal
            ? "border-[#D9383A] bg-[#FAF5E8] text-[#0B0F0E]"
            : isUser
            ? "ml-6 border-black bg-[#2EC4B6] text-[#0B0F0E]"
            : "mr-6 border-black bg-[#FAF5E8] text-[#0B0F0E]";

          const label = isBetrayal
            ? "BETRAYAL ALERT -> FRIEND"
            : isUser
            ? "YOU"
            : "SANTA";

          return (
            <div
              key={msg.id}
              className={`border-2 p-3 shadow-[2px_2px_0_#000] ${boxStyle}`}
            >
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <span
                  className={`font-pixel font-bold uppercase ${
                    isBetrayal ? "text-[#D9383A]" : "text-[#0B0F0E]"
                  }`}
                >
                  {label}
                </span>
                <span className="tabular-mono opacity-70">
                  {formatClock(msg.timestamp)}
                </span>
              </div>
              {msg.imageLabel && (
                <div className="mt-2 inline-block border border-black bg-[#F2B705] px-2 py-0.5 font-pixel text-[9px] font-bold uppercase text-[#0B0F0E]">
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
