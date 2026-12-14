import { HomeDesk } from "@/components/HomeDesk";
import {
  buildSmsStartHref,
  getPublicLinqNumber,
  isLiveLinqConfigured,
} from "@/lib/linq";
import {
  getCounts,
  getRecentRedactedTurns,
  listPublicRansoms,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const ransoms = listPublicRansoms();
  const turns = getRecentRedactedTurns(5);
  const counts = getCounts();

  return (
    <HomeDesk
      initialRansoms={ransoms}
      initialTurns={turns}
      initialCounts={counts}
      smsHref={buildSmsStartHref("START")}
      linqNumber={getPublicLinqNumber()}
      linqLive={isLiveLinqConfigured()}
    />
  );
}
