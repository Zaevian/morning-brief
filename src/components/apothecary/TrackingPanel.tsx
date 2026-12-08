import Link from "next/link";
import { formatCaptureDate, rarityClass, visualLabel } from "./format";
import { isUnidentified, rowName, type SearchRow } from "./model";

const MILESTONES = [5, 10, 25, 50, 100, 250, 500];
const RARITIES = ["Legendary", "Elusive", "Rare", "Uncommon", "Common"] as const;

export function TrackingPanel({ rows, total, truncated }: { rows: SearchRow[]; total: number; truncated: boolean }) {
  const species = new Set(rows.map((row) => row.species_id).filter((id): id is string => Boolean(id)));
  const unidentified = rows.filter(isUnidentified).length;
  const groups = new Map<string, number>();
  for (const row of rows) {
    const key = row.visual_group ?? "unspecified";
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  const rarityCounts = new Map<string, number>(RARITIES.map((tier) => [tier, 0]));
  for (const row of rows) {
    if (row.rarity_tier && rarityCounts.has(row.rarity_tier)) {
      rarityCounts.set(row.rarity_tier, (rarityCounts.get(row.rarity_tier) ?? 0) + 1);
    }
  }
  const recent = [...rows].sort((a, b) => (a.created_at ?? "").localeCompare(b.created_at ?? "")).reverse().slice(0, 4);
  const next = MILESTONES.find((milestone) => total < milestone) ?? null;
  const progress = next ? Math.round((total / next) * 100) : 100;

  return (
    <section className="card mb-6 p-5 sm:p-6" aria-labelledby="ledger-heading">
      <h2 id="ledger-heading" className="apo-display text-2xl">
        Ledger
      </h2>
      <p className="mt-1 text-sm text-[var(--muted)]">
        {truncated ? `Figures use the ${rows.length} observations loaded of ${total}.` : "The whole public collection."}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Observations" value={String(total)} />
        <Stat label="Unique species" value={String(species.size)} />
        <Stat label="Unidentified" value={String(unidentified)} />
        <Stat label="Loaded" value={String(rows.length)} />
      </dl>

      <h3 className="mt-5 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">By organism</h3>
      <ul className="mt-2 flex flex-wrap gap-2">
        {[...groups.entries()].map(([group, count]) => (
          <li key={group} className="rounded-full border border-white/15 px-3 py-1 text-sm">
            {group === "unspecified" ? "Unspecified" : visualLabel(group)} ({count})
          </li>
        ))}
      </ul>

      <h3 className="mt-5 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Rarity</h3>
      <ul className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {RARITIES.map((tier) => (
          <li key={tier} className={`rounded-xl border border-white/10 px-3 py-2 text-sm ${rarityClass(tier)} !bg-transparent`}>
            <span className="block text-[var(--text)]">{tier}</span>
            <span className="text-[var(--text)]">{rarityCounts.get(tier) ?? 0}</span>
          </li>
        ))}
      </ul>

      <div className="mt-5">
        <h3 className="text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Milestone</h3>
        <p className="mt-1">
          {next ? `${total} of ${next} observations` : `${total} observations, past the listed milestones`}
        </p>
        <div
          className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={next ?? total}
          aria-valuenow={Math.min(total, next ?? total)}
          aria-label={next ? `Progress toward ${next} observations` : "Milestone progress"}
        >
          <div className="h-full bg-[var(--warm)]" style={{ width: `${progress}%` }} />
        </div>
      </div>

      <h3 className="mt-5 text-xs uppercase tracking-[0.16em] text-[var(--muted)]">Recent discoveries</h3>
      {recent.length > 0 ? (
        <ul className="mt-2 space-y-1">
          {recent.map((row) => (
            <li key={row.observation_id}>
              <Link href={`/apothecary/${row.observation_id}`} className="text-[var(--accent)] underline-offset-2 hover:underline">
                {rowName(row)}
              </Link>
              <span className="text-[var(--muted)]"> · {formatCaptureDate(row.observed_date)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-[var(--muted)]">No observations yet.</p>
      )}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-[0.14em] text-[var(--muted)]">{label}</dt>
      <dd className="apo-display mt-1 text-3xl">{value}</dd>
    </div>
  );
}
