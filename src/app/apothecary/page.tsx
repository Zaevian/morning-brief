import type { Metadata } from "next";
import Link from "next/link";
import { Gallery } from "@/components/apothecary/Gallery";
import { TrackingPanel } from "@/components/apothecary/TrackingPanel";
import { filtersFromRecord } from "@/components/apothecary/model";
import { loadCatalog } from "./load";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Apothecary Collection | Zae",
  description: "A field ledger of photographed specimens, with identifications, cautions, and documented uses.",
};

export default async function ApothecaryPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const catalog = await loadCatalog();
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:pt-8">
      <h1 className="apo-display mb-5 text-4xl font-semibold tracking-tight sm:mb-6 sm:text-5xl">Apothecary Collection</h1>
      {catalog.ok ? (
        <Gallery
          initialRows={catalog.results}
          total={catalog.total}
          truncated={catalog.truncated}
          initialFilters={filtersFromRecord(params)}
        >
          <TrackingPanel rows={catalog.results} total={catalog.total} truncated={catalog.truncated} />
        </Gallery>
      ) : (
        <section className="card p-5 sm:p-6" role="alert">
          <h2 className="apo-display text-2xl">The ledger could not be opened</h2>
          <p className="mt-2 text-[var(--muted)]">{catalog.message}</p>
          <Link href="/apothecary" className="mt-4 inline-block text-[var(--accent)] underline-offset-2 hover:underline">
            Try again
          </Link>
        </section>
      )}
    </main>
  );
}
