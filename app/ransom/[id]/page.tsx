import { DossierClient } from "@/components/DossierClient";
import { MissingDossierFallback } from "@/components/MissingDossierFallback";
import { getPublicLinqNumber } from "@/lib/linq";
import {
  getCounts,
  getPublicRansomById,
  listPublicRansoms,
} from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function RansomDossierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [ransom, counts] = await Promise.all([
    getPublicRansomById(id),
    getCounts(),
  ]);
  const linqNumber = getPublicLinqNumber();

  if (!ransom) {
    const seededRansoms = (await listPublicRansoms()).slice(0, 3);
    return (
      <MissingDossierFallback
        id={id}
        seededRansoms={seededRansoms}
        initialCounts={counts}
        linqNumber={linqNumber}
      />
    );
  }

  return (
    <DossierClient
      initialRansom={ransom}
      initialCounts={counts}
      linqNumber={linqNumber}
    />
  );
}
