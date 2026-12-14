import Link from "next/link";
import { DossierClient } from "@/components/DossierClient";
import { getPublicRansomById } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function RansomDossierPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ransom = getPublicRansomById(id);

  if (!ransom) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16">
        <div className="paper-sheet p-8">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#B81D13]">
            FILE NOT FOUND · 404
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold">
            No Dossier for {id}
          </h1>
          <p className="mt-2 text-sm text-[#57534E]">
            This case either never existed or was cleared from local demo
            memory.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block border border-[#141413] bg-[#141413] px-4 py-2 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#FAF8F3] hover:bg-[#B81D13]"
          >
            Return to Ledger
          </Link>
        </div>
      </main>
    );
  }

  return <DossierClient initialRansom={ransom} />;
}
