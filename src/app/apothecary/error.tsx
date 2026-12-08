"use client";

export default function ApothecaryError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="apo-display text-3xl">The ledger could not be opened</h1>
      <p className="mt-3 text-[var(--muted)]">Something went wrong while reading the collection.</p>
      <button type="button" onClick={reset} className="mt-5 rounded-full border border-white/20 px-4 py-2">
        Try again
      </button>
    </main>
  );
}
