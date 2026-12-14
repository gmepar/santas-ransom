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

export default async function HomePage() {
  const [ransoms, turns, counts] = await Promise.all([
    listPublicRansoms(),
    getRecentRedactedTurns(5),
    getCounts(),
  ]);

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
