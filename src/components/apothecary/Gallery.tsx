"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  formatApproxTime,
  formatCaptureDate,
  formatScore,
  presentLocation,
  rankLabel,
  visualLabel,
} from "./format";
import { Frame } from "./Frame";
import { OrganismIcon } from "./icons";
import {
  apiSearchParams,
  DEFAULT_FILTERS,
  EDIBLE_OPTIONS,
  fetchCatalog,
  filtersActive,
  filtersToSearchParams,
  groupSpecies,
  NATIVE_OPTIONS,
  ORGANISM_OPTIONS,
  RARITY_OPTIONS,
  rowName,
  TOXICITY_OPTIONS,
  type CatalogFilters,
  type SearchRow,
} from "./model";
import { SpecimenPhoto } from "./Photo";

export function Gallery({
  initialRows,
  truncated,
  initialFilters,
  children,
}: {
  initialRows: SearchRow[];
  truncated: boolean;
  initialFilters: CatalogFilters;
  children?: ReactNode;
}) {
  const [rows, setRows] = useState(initialRows);
  const [more, setMore] = useState(truncated);
  const [filters, setFilters] = useState(initialFilters);
  const [pending, setPending] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialRequestKey] = useState(() => apiSearchParams(initialFilters).toString());
  const requestKey = apiSearchParams(filters).toString();

  useEffect(() => {
    const params = filtersToSearchParams(filters);
    const next = params.toString();
    const current = window.location.search.replace(/^\?/, "");
    if (next === current) return;
    const url = next ? `${window.location.pathname}?${next}` : window.location.pathname;
    window.history.replaceState(null, "", url);
  }, [filters]);

  useEffect(() => {
    if (requestKey === initialRequestKey) return;
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void (async () => {
        setPending(true);
        const loaded = await fetchCatalog(filters, controller.signal);
        if (controller.signal.aborted) return;
        setPending(false);
        if (!loaded.ok) {
          if (loaded.message) setLoadError(loaded.message);
          return;
        }
        setLoadError(null);
        setRows(loaded.results);
        setMore(loaded.truncated);
      })();
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [filters, requestKey, initialRequestKey]);

  const visible = rows;

  async function loadMore() {
    const loaded = await fetchCatalog(filters);
    if (!loaded.ok) return;
    setRows(loaded.results);
    setMore(loaded.truncated);
  }

  function patch(partial: Partial<CatalogFilters>) {
    setFilters((current) => ({ ...current, ...partial }));
  }

  return (
    <div>
      <section aria-label="Specimens">
        {visible.length === 0 ? (
          <p className="text-[var(--muted)]">No specimens match these filters.</p>
        ) : filters.view === "species" ? (
          <SpeciesLedger rows={visible} />
        ) : (
          <ul className={filters.view === "grid" ? "grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-4"}>
            {visible.map((row) => (
              <li key={row.observation_id}>
                <CatalogCard row={row} layout={filters.view} />
              </li>
            ))}
          </ul>
        )}
        {more ? (
          <button type="button" className="mt-6 rounded-full border border-white/20 px-4 py-2" onClick={() => void loadMore()}>
            Load older observations
          </button>
        ) : null}
      </section>

      <p className="mt-8 max-w-2xl text-sm leading-relaxed text-[var(--muted)]">
        Match scores are independent estimates. An edibility line is never a safety verification.
      </p>

      <search aria-label="Search the collection" className="apo-filters mt-6 grid gap-3">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto] lg:items-end">
          <label className="grid gap-1 text-[0.68rem] uppercase tracking-[0.14em] text-[var(--muted)]">
            Search names
            <input
              type="search"
              value={filters.q}
              onChange={(event) => patch({ q: event.target.value })}
              placeholder="Common or scientific name"
              className="apo-control"
            />
          </label>
          <label className="grid gap-1 text-[0.68rem] uppercase tracking-[0.14em] text-[var(--muted)]">
            Sort
            <select className="apo-control" value={filters.sort} onChange={(event) => patch({ sort: event.target.value as CatalogFilters["sort"] })}>
              <option value="newest">Newest captured</option>
              <option value="oldest">Oldest captured</option>
              <option value="name">Name</option>
              <option value="rarity">Rarity</option>
              <option value="confidence">Confidence</option>
            </select>
          </label>
          <div role="group" aria-label="Layout" className="flex gap-1">
            {(
              [
                ["grid", "Grid"],
                ["list", "List"],
                ["species", "Species"],
              ] as const
            ).map(([view, label]) => (
              <button
                key={view}
                type="button"
                aria-pressed={filters.view === view}
                className={`rounded-full px-3 py-2 text-sm ${filters.view === view ? "bg-white/15 text-white" : "text-[var(--muted)]"}`}
                onClick={() => patch({ view })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select label="Organism" value={filters.organism} onChange={(organism) => patch({ organism })}>
            <option value="">Any</option>
            {ORGANISM_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Select label="Rarity" value={filters.rarity} onChange={(rarity) => patch({ rarity })}>
            <option value="">Any</option>
            {RARITY_OPTIONS.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </Select>
          <Select label="Edibility" value={filters.edible} onChange={(edible) => patch({ edible })}>
            <option value="">Any</option>
            {EDIBLE_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
          <Select label="Confidence" value={filters.confidence} onChange={(confidence) => patch({ confidence })}>
            <option value="">Any</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </Select>
          <label className="grid gap-1 text-[0.68rem] uppercase tracking-[0.14em] text-[var(--muted)]">
            Location
            <input className="apo-control" value={filters.location} onChange={(event) => patch({ location: event.target.value })} type="search" />
          </label>
          <label className="grid gap-1 text-[0.68rem] uppercase tracking-[0.14em] text-[var(--muted)]">
            From
            <input className="apo-control" value={filters.from} onChange={(event) => patch({ from: event.target.value })} type="date" />
          </label>
          <label className="grid gap-1 text-[0.68rem] uppercase tracking-[0.14em] text-[var(--muted)]">
            To
            <input className="apo-control" value={filters.to} onChange={(event) => patch({ to: event.target.value })} type="date" />
          </label>
          <Select label="Toxicity" value={filters.toxicity} onChange={(toxicity) => patch({ toxicity })}>
            <option value="">Any</option>
            {TOXICITY_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <Select label="Native status" value={filters.nativeStatus} onChange={(nativeStatus) => patch({ nativeStatus })}>
            <option value="">Any</option>
            {NATIVE_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p aria-live="polite" className="text-sm text-[var(--muted)]">
            {pending ? "Updating the ledger…" : `${visible.length} ${visible.length === 1 ? "specimen" : "specimens"}`}
          </p>
          {filtersActive(filters) ? (
            <button type="button" className="text-sm text-[var(--accent)] underline-offset-2 hover:underline" onClick={() => setFilters({ ...DEFAULT_FILTERS, view: filters.view })}>
              Clear refinements
            </button>
          ) : null}
          {loadError ? <p className="text-sm text-[var(--warm)]">{loadError}</p> : null}
        </div>
      </search>

      {children ? <div className="mt-8">{children}</div> : null}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1 text-[0.68rem] uppercase tracking-[0.14em] text-[var(--muted)]">
      {label}
      <select className="apo-control" value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}

function CatalogCard({ row, layout }: { row: SearchRow; layout: "grid" | "list" | "species" }) {
  const place = presentLocation({
    label: row.location_label,
    lat: null,
    lon: null,
    precision_km: null,
    source: "none",
    is_precise: false,
  });
  const rank = rankLabel(row.resolved_rank);
  const score = formatScore(row.top_score);
  const name = rowName(row);
  return (
    <Link href={`/apothecary/${row.observation_id}`} className="block h-full rounded-[1.35rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]">
      <Frame tier={row.rarity_tier} tilt={layout === "grid"} compact className="h-full">
        <div className={layout === "list" ? "grid gap-3 p-3 pb-5 sm:grid-cols-[8.5rem_1fr]" : "p-3 pb-5"}>
          <div className="relative">
            <SpecimenPhoto src={row.cover_url} alt={`${name} photograph`} />
            {score || row.identification_confidence_label ? (
              <p className="apo-match apo-match-float">
                {score ? <span>{score} MATCH</span> : null}
                {row.identification_confidence_label ? <span>{row.identification_confidence_label}</span> : null}
              </p>
            ) : null}
          </div>
          <div>
            <div className="flex items-start justify-between gap-2 pr-6">
              <p className="text-xs font-semibold uppercase tracking-[0.12em]">{row.rarity_tier ?? "Unranked"}</p>
              <OrganismIcon group={row.visual_group} className="apo-icon h-6 w-6" />
            </div>
            {row.rarity_provisional ? <p className="apo-provisional mt-1">Provisional</p> : null}
            <h2 className="apo-title mt-2 text-xl">{name}</h2>
            {row.scientific_name ? (
              <p className="apo-sci text-sm" translate="no">
                {row.scientific_name}
              </p>
            ) : null}
            {rank ? <p className="apo-rank mt-2">{rank}</p> : null}
            <p className="apo-quiet mt-2 text-sm">
              {formatCaptureDate(row.observed_date)}
              {row.approx_time ? ` · ${formatApproxTime(row.approx_time)}` : ""}
            </p>
            <p className="apo-quiet text-sm">{place.place}</p>
            <p className="mt-1 text-sm">{visualLabel(row.visual_group)}{row.edible ? ` · Edible: ${row.edible}` : ""}</p>
          </div>
        </div>
      </Frame>
    </Link>
  );
}

function SpeciesLedger({ rows }: { rows: SearchRow[] }) {
  const groups = groupSpecies(rows);
  return (
    <div className="grid gap-4">
      {groups.map((group) => {
        const name = rowName({
          common_name: group.commonName,
          scientific_name: group.scientificName,
          top_candidate: null,
        });
        return (
          <section key={group.key} className="card p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="apo-display text-2xl">{name}</h2>
                {group.scientificName ? (
                  <p className="apo-sci text-[var(--muted)]" translate="no">
                    {group.scientificName}
                  </p>
                ) : null}
              </div>
              <OrganismIcon group={group.visualGroup} className="h-7 w-7 text-[var(--accent)]" />
            </div>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {group.rarity ?? "Unranked"}
              {group.provisional ? " · Provisional" : ""} · {group.rows.length} {group.rows.length === 1 ? "observation" : "observations"}
            </p>
            <ol className="mt-3 space-y-2">
              {group.rows.map((row) => {
                const place = presentLocation({
                  label: row.location_label,
                  lat: null,
                  lon: null,
                  precision_km: null,
                  source: "none",
                  is_precise: false,
                });
                return (
                  <li key={row.observation_id}>
                    <Link href={`/apothecary/${row.observation_id}`} className="text-[var(--accent)] underline-offset-2 hover:underline">
                      {formatCaptureDate(row.observed_date)}
                    </Link>
                    <span className="text-[var(--muted)]">
                      {" "}
                      · {formatApproxTime(row.approx_time)} · {place.place}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
