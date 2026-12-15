import type { ThreadMessage } from "@/lib/types";
import { IconMessage } from "./PixelIcons";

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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#26355e] pb-3">
        <div>
          <h2 className="inline-flex items-center gap-2 font-pixel text-[16px] font-bold uppercase text-[#38bdf8]">
            <IconMessage size={18} />
            Text Thread
          </h2>
          <p className="mt-1 font-mono text-[13px] text-[#cbd5e1]">
            Line {ownerPhoneMasked} · {messages.length}{" "}
            {messages.length === 1 ? "message" : "messages"}
          </p>
        </div>
        <span className="border-2 border-[#040710] bg-[#070b17] px-2.5 py-1 font-mono text-[12px] font-bold uppercase text-[#34d399]">
          IMESSAGE LOG
        </span>
      </div>

      <div className="noir-inset mt-4 space-y-3 p-3.5">
        {messages.map((msg) => {
          const isUser = msg.sender === "user";
          const isBetrayal = msg.sender === "friend_alert";

          const boxStyle = isBetrayal
            ? "border-[#e11d48] bg-[#f8fafc] text-[#0f172a]"
            : isUser
            ? "ml-6 border-[#040710] bg-[#38bdf8] text-[#040710]"
            : "mr-6 border-[#040710] bg-[#f1f5f9] text-[#0f172a]";

          const label = isBetrayal
            ? "BETRAYAL ALERT -> FRIEND"
            : isUser
            ? "YOU"
            : "SANTA";

          return (
            <div
              key={msg.id}
              className={`border-2 p-3 shadow-[3px_3px_0_#040710] ${boxStyle}`}
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[12px]">
                <span
                  className={`font-bold uppercase ${
                    isBetrayal ? "text-[#e11d48]" : "text-[#0f172a]"
                  }`}
                >
                  {label}
                </span>
                <span className="tabular-mono opacity-80">
                  {formatClock(msg.timestamp)}
                </span>
              </div>
              {msg.imageLabel && (
                <div className="mt-2 inline-block border-2 border-[#040710] bg-[#34d399] px-2 py-0.5 font-mono text-[12px] font-bold uppercase text-[#040710]">
                  PHOTO: {msg.imageLabel}
                </div>
              )}
              <p className="mt-1.5 whitespace-pre-wrap font-mono text-[13px] leading-[1.5]">
                {msg.text}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
