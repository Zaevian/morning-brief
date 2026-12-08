"use client";

import { useMemo, useState } from "react";
import type { SpeciesProfile, UseCategory, UseItem } from "@/lib/apothecary/types";
import { formatCaptureDate, httpUrl, labelize, phraseLabel } from "./format";

const LONG_LIST = 5;

export function UsesPanel({ species, initialOpen = false }: { species: SpeciesProfile | null; initialOpen?: boolean }) {
  const categories = useMemo(() => orderedCategories(species), [species]);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => (initialOpen ? new Set(categories.map((category) => category.key)) : new Set()));
  const [queries, setQueries] = useState<Record<string, string>>({});
  const allOpen = categories.length > 0 && categories.every((category) => open.has(category.key));

  if (!species || categories.length === 0) {
    return (
      <section className="mt-6">
        <h2 className="apo-display text-xl">Uses</h2>
        <p className="mt-2">No documented uses found.</p>
      </section>
    );
  }

  const references = new Map(species.references.map((reference) => [reference.id, reference]));

  return (
    <section className="mt-6" id="uses" aria-labelledby={`${species.species_profile_id}-uses`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id={`${species.species_profile_id}-uses`} className="apo-display text-xl">
          Uses
        </h2>
        <button
          type="button"
          className="rounded-full border border-[rgba(70,48,24,0.35)] px-3 py-1 text-sm"
          aria-expanded={allOpen}
          onClick={() => setOpen(allOpen ? new Set() : new Set(categories.map((category) => category.key)))}
        >
          {allOpen ? "Collapse all" : "Expand all"}
        </button>
      </div>
      <div className="mt-2">
        {categories.map((category) => {
          const items = species.uses[category.key] ?? [];
          const expanded = open.has(category.key);
          const panelId = `${species.species_profile_id}-${category.key}`;
          const query = queries[category.key] ?? "";
          const visible = filterUses(items, query);
          return (
            <div key={category.key} className="apo-fold">
              <button
                type="button"
                className="apo-disclosure"
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() =>
                  setOpen((current) => {
                    const next = new Set(current);
                    if (next.has(category.key)) next.delete(category.key);
                    else next.add(category.key);
                    return next;
                  })
                }
              >
                <span>
                  {category.label} ({items.length})
                </span>
                <span aria-hidden="true">{expanded ? "–" : "+"}</span>
              </button>
              {expanded ? (
                <div id={panelId} className="pb-2">
                  {items.length >= LONG_LIST ? (
                    <label className="mb-2 grid gap-1 text-sm">
                      Search {category.label}
                      <input
                        value={query}
                        onChange={(event) => setQueries((current) => ({ ...current, [category.key]: event.target.value }))}
                        type="search"
                        className="rounded-md border border-[rgba(70,48,24,0.35)] bg-[#fffaf2] px-2 py-1 text-[#24180f]"
                      />
                    </label>
                  ) : null}
                  {query.trim() ? (
                    <p className="apo-quiet text-sm" aria-live="polite">
                      {visible.length === 0 ? "No uses match that search." : `${visible.length} of ${items.length}`}
                    </p>
                  ) : null}
                  <ul>
                    {visible.map((item) => (
                      <li key={item.id} className="apo-use">
                        <p className="font-semibold">{item.use}</p>
                        {item.detail ? <p className="mt-1 leading-relaxed">{item.detail}</p> : null}
                        {item.description && item.description.trim() !== item.detail?.trim() ? (
                          <p className="mt-1 leading-relaxed">{item.description}</p>
                        ) : null}
                        {item.cautions.length > 0 ? (
                          <ul className="mt-2 list-disc pl-5">
                            {item.cautions.map((caution) => (
                              <li key={caution}>{caution}</li>
                            ))}
                          </ul>
                        ) : null}
                        {item.evidence_level ? <p className="apo-badge mt-2">{phraseLabel(item.evidence_level)}</p> : null}
                        {item.source_ids.length > 0 ? (
                          <ul className="mt-2 space-y-1 text-sm">
                            {item.source_ids.map((sourceId) => {
                              const source = references.get(sourceId);
                              const title = source?.title ?? sourceId;
                              const href = httpUrl(source?.url);
                              return (
                                <li key={sourceId}>
                                  {href ? (
                                    <a href={href} target="_blank" rel="noreferrer noopener">
                                      {title}
                                      <span className="apo-sr"> (opens in a new tab)</span>
                                    </a>
                                  ) : (
                                    title
                                  )}
                                  {source?.accessed ? <span className="apo-quiet"> · {formatCaptureDate(source.accessed)}</span> : null}
                                </li>
                              );
                            })}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function orderedCategories(species: SpeciesProfile | null): { key: UseCategory; label: string; count: number }[] {
  if (!species) return [];
  const ordered = species.use_categories.filter((category) => (species.uses[category.key]?.length ?? 0) > 0);
  const seen = new Set(ordered.map((category) => category.key));
  for (const key of Object.keys(species.uses) as UseCategory[]) {
    const items = species.uses[key] ?? [];
    if (items.length > 0 && !seen.has(key)) ordered.push({ key, label: labelize(key), count: items.length });
  }
  return ordered.map((category) => ({ ...category, count: species.uses[category.key]?.length ?? category.count }));
}

function filterUses(items: UseItem[], query: string): UseItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  return items.filter((item) => `${item.use} ${item.detail ?? ""} ${item.description ?? ""}`.toLowerCase().includes(needle));
}
