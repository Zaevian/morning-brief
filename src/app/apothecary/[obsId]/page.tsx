import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SpecimenCard } from "@/components/apothecary/SpecimenCard";
import { displayName } from "@/components/apothecary/format";
import { loadCardById } from "../load";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ obsId: string }> }): Promise<Metadata> {
  const { obsId } = await params;
  const loaded = await loadCardById(obsId);
  if (!loaded.ok) return { title: "Specimen | Apothecary Collection" };
  const card = loaded.card;
  const primary = card.identification?.candidates.find((candidate) => candidate.rank_order === 1) ?? card.identification?.candidates[0];
  const name = displayName({
    common_name: card.species?.common_name ?? primary?.common_name,
    scientific_name: card.species?.scientific_name ?? primary?.scientific_name,
    fallback: obsId,
  });
  return { title: `${name} | Apothecary Collection`, description: `${name} in the Apothecary Collection.` };
}

export default async function SpecimenPage({ params }: { params: Promise<{ obsId: string }> }) {
  const { obsId } = await params;
  const loaded = await loadCardById(obsId);
  if (!loaded.ok) {
    if (loaded.status === 404) notFound();
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <p>
          <Link href="/apothecary" className="text-sm text-[var(--accent)] underline-offset-4 hover:underline">
            Back to the collection
          </Link>
        </p>
        <h1 className="apo-display mt-4 text-3xl">This specimen could not be opened</h1>
        <p className="mt-2 text-[var(--muted)]">{loaded.message}</p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:pt-8">
      <p className="mb-4">
        <Link href="/apothecary" className="text-sm text-[var(--accent)] underline-offset-4 hover:underline">
          Back to the collection
        </Link>
      </p>
      <SpecimenCard card={loaded.card} />
    </main>
  );
}
