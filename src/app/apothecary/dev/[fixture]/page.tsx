import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpecimenCard } from "@/components/apothecary/SpecimenCard";
import { SAMPLE_TIERS, layoutSample, usesSample } from "@/components/apothecary/fixtures";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Layout sample | Apothecary", robots: { index: false, follow: false } };

export default async function FixturePage({ params }: { params: Promise<{ fixture: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { fixture } = await params;
  const tier = SAMPLE_TIERS.find((item) => item.toLowerCase() === fixture);
  let card = null;
  let initialUsesOpen = false;
  let initialCompareRank: 2 | 3 | null = null;
  if (fixture === "uses") {
    card = usesSample();
    initialUsesOpen = true;
  } else if (fixture === "compare") {
    card = layoutSample("Rare");
    initialCompareRank = 2;
  } else if (tier) {
    card = layoutSample(tier);
  } else {
    notFound();
  }

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-6">
      <p className="mb-4 inline-block rounded-full border border-white/15 px-3 py-1 text-xs uppercase tracking-[0.16em] text-[var(--warm)]">
        Layout sample. Not a field observation.
      </p>
      <SpecimenCard card={card} initialUsesOpen={initialUsesOpen} initialCompareRank={initialCompareRank} />
    </main>
  );
}
