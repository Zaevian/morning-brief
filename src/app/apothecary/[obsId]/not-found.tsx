import Link from "next/link";

export default function SpecimenNotFound() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="apo-display text-3xl">Specimen not in the ledger</h1>
      <p className="mt-2 text-[var(--muted)]">That observation is missing from the public ledger.</p>
      <p className="mt-4">
        <Link href="/apothecary" className="text-[var(--accent)] underline-offset-4 hover:underline">
          Back to the collection
        </Link>
      </p>
    </main>
  );
}
