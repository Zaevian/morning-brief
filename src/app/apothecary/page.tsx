import type { Metadata } from "next";
import Link from "next/link";
import { Gallery } from "@/components/apothecary/Gallery";
import { TrackingPanel } from "@/components/apothecary/TrackingPanel";
import { apiSearchParams, filtersActive, filtersFromRecord } from "@/components/apothecary/model";
import { loadCatalog } from "./load";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Apothecary | Zae",
  description: "A field ledger of photographed specimens, with identifications, cautions, and documented uses.",
};

export default async function ApothecaryPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const filters = filtersFromRecord(params);
  const catalog = await loadCatalog("");
  const grid = catalog.ok && filtersActive(filters) ? await loadCatalog(apiSearchParams(filters).toString()) : catalog;
  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:pt-8">
      <h1 className="apo-display mb-5 text-4xl font-semibold tracking-tight sm:mb-6 sm:text-5xl">Apothecary</h1>
      {catalog.ok && grid.ok ? (
        <Gallery
          initialRows={grid.results}
          truncated={grid.truncated}
          initialFilters={filters}
        >
          <TrackingPanel rows={catalog.results} total={catalog.total} truncated={catalog.truncated} />
        </Gallery>
      ) : (
        <section className="card p-5 sm:p-6" role="alert">
          <h2 className="apo-display text-2xl">The ledger could not be opened</h2>
          <p className="mt-2 text-[var(--muted)]">{!catalog.ok ? catalog.message : !grid.ok ? grid.message : ""}</p>
          <Link href="/apothecary" className="mt-4 inline-block text-[var(--accent)] underline-offset-2 hover:underline">
            Try again
          </Link>
        </section>
      )}
    </main>
  );
}
