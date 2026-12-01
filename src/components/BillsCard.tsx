import type { BillsSection } from "@/lib/types";
import {
  displayAccount,
  formatBillDate,
  formatBillsAsOf,
  formatUsd,
  monthEndTotal,
} from "@/lib/bills";

export function BillsCard({
  bills,
  maskAccounts = true,
  example = false,
}: {
  bills: BillsSection;
  /** When true (the production default), show only the account name and hide endings such as "Visa 4270". */
  maskAccounts?: boolean;
  /** Marks fixture data so a public preview cannot be mistaken for real bills. */
  example?: boolean;
}) {
  const total = monthEndTotal(bills.monthEndByAccount);
  const hasNewThisWeek = bills.newThisWeek.length > 0;

  return (
    <section
      className="card p-5 sm:p-6 border-[rgba(45,212,191,0.28)]"
      aria-label={example ? "Bills (example data)" : "Bills"}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-teal-300 mb-1">
            Bills
          </p>
          <h2 className="text-lg font-semibold">Upcoming bills</h2>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {example ? (
            <span className="rounded-full border border-teal-300/30 bg-teal-300/10 px-3 py-1 text-xs font-medium text-teal-200">
              Example data
            </span>
          ) : null}
          <span className="text-xs text-[var(--muted)]">
            as of {formatBillsAsOf(bills.asOf)}
          </span>
        </div>
      </div>

      {example ? (
        <p className="mb-4 text-sm text-[var(--muted)] leading-relaxed">
          This is fictional sample content for preview only. It is not real
          billing information.
        </p>
      ) : null}

      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)] mb-2">
          Next 7 days
        </p>
        {bills.next7Days.length > 0 ? (
          <ol className="divide-y divide-white/10">
            {bills.next7Days.map((item) => (
              <li
                key={`${item.date}-${item.name}-${item.account}`}
                className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="text-sm">
                    <span className="tabular-nums text-teal-200">
                      {formatBillDate(item.date)}
                    </span>
                    <span className="ml-2 font-medium">{item.name}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {displayAccount(item.account, maskAccounts)}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums text-sm font-medium">
                  {formatUsd(item.amount)}
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-sm text-[var(--muted)]">None in the next 7 days.</p>
        )}
      </div>

      <div className="mt-5">
        <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)] mb-2">
          Should be in account by month end
        </p>
        {bills.monthEndByAccount.length > 0 ? (
          <ul className="space-y-2">
            {bills.monthEndByAccount.map((row) => (
              <li key={row.account}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="min-w-0 font-medium">
                    {displayAccount(row.account, maskAccounts)}
                  </span>
                  <span className="shrink-0 tabular-nums text-[var(--muted)]">
                    {formatUsd(row.amount)}
                  </span>
                </div>
                {row.note ? (
                  <p className="mt-0.5 text-xs text-[var(--muted)] leading-relaxed">
                    {row.note}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--muted)]">No month-end totals.</p>
        )}
        <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-white/10 pt-3 text-sm">
          <span className="font-semibold">Total</span>
          <span className="tabular-nums font-semibold">{formatUsd(total)}</span>
        </div>
      </div>

      {hasNewThisWeek ? (
        <div className="mt-5">
          <p className="text-xs uppercase tracking-[0.16em] text-[var(--muted)] mb-2">
            New this week
          </p>
          <ul className="space-y-2">
            {bills.newThisWeek.map((item) => (
              <li
                key={`${item.name}-${item.account}`}
                className="flex items-baseline justify-between gap-3 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium">{item.name}</p>
                  <p className="mt-0.5 text-xs text-[var(--muted)]">
                    {item.cadence}
                    {" · "}
                    {displayAccount(item.account, maskAccounts)}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums text-[var(--muted)]">
                  {formatUsd(item.amount)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
