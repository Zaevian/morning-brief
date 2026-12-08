import type { ReactNode } from "react";
import type { CardPayload } from "@/lib/apothecary/types";
import { iucnLabel, phraseLabel } from "./format";

export function BiologyPanel({ card }: { card: CardPayload }) {
  const species = card.species;
  const identification = card.identification;
  const prefix = card.observation.observation_id;
  const taxonomy = species
    ? (
        [
          ["Kingdom", species.taxonomy.kingdom],
          ["Phylum", species.taxonomy.phylum],
          ["Class", species.taxonomy.class],
          ["Order", species.taxonomy.order],
          ["Family", species.taxonomy.family],
          ["Genus", species.taxonomy.genus],
          ["Species", species.taxonomy.species],
        ] as const
      ).filter(([, value]) => value && value.trim())
    : [];

  return (
    <section className="mt-6" aria-labelledby={`${prefix}-biology`}>
      <h2 id={`${prefix}-biology`} className="apo-display text-xl">
        Natural history
      </h2>
      <div className="mt-1">
        <Fold title="Taxonomy">
          {taxonomy.length > 0 ? (
            <dl className="mb-3 grid gap-1">
              {taxonomy.map(([label, value]) => (
                <div key={label} className="grid grid-cols-[7rem_1fr] gap-2">
                  <dt className="apo-quiet">{label}</dt>
                  <dd className={label === "Genus" || label === "Species" ? "apo-sci" : undefined}>{value}</dd>
                </div>
              ))}
              <div className="grid grid-cols-[7rem_1fr] gap-2">
                <dt className="apo-quiet">Profile</dt>
                <dd>{species?.species_profile_id}</dd>
              </div>
            </dl>
          ) : (
            <Empty />
          )}
        </Fold>
        <Fold title="Identification characteristics">
          {(species?.distinguishing_characteristics.length ?? 0) > 0 || (identification?.diagnostic_features_observed.length ?? 0) > 0 ? (
            <div className="mb-3 space-y-3">
              {species && species.distinguishing_characteristics.length > 0 ? (
                <div>
                  <h3 className="font-semibold">On the species profile</h3>
                  <BulletList items={species.distinguishing_characteristics} />
                </div>
              ) : null}
              {identification && identification.diagnostic_features_observed.length > 0 ? (
                <div>
                  <h3 className="font-semibold">Seen in this photograph</h3>
                  <BulletList items={identification.diagnostic_features_observed} />
                </div>
              ) : null}
            </div>
          ) : (
            <Empty />
          )}
        </Fold>
        <Fold title="Range">
          <Prose text={species?.geographic_distribution} />
        </Fold>
        <Fold title="Habitat">
          <Prose text={species?.typical_habitat} />
        </Fold>
        <Fold title="Seasonality">
          <Prose text={species?.seasonal_occurrence} />
        </Fold>
        <Fold title="Ecological role">
          <Prose text={species?.ecological_role} />
        </Fold>
        <Fold title="Conservation">
          {species?.conservation_status.iucn || species?.conservation_status.regional || species?.conservation_status.source ? (
            <div className="mb-3 space-y-1">
              {species.conservation_status.iucn ? <p>{iucnLabel(species.conservation_status.iucn)}</p> : null}
              {species.conservation_status.regional ? <p>{species.conservation_status.regional}</p> : null}
              {species.conservation_status.source ? <p className="apo-quiet">{species.conservation_status.source}</p> : null}
            </div>
          ) : (
            <Empty />
          )}
        </Fold>
        <Fold title="Native status">
          {species?.native_status.status || species?.native_status.region ? (
            <p className="mb-3">
              {[species.native_status.region, phraseLabel(species.native_status.status)].filter(Boolean).join(" · ")}
            </p>
          ) : (
            <Empty />
          )}
        </Fold>
        <Fold title="Facts">
          {(species?.interesting_facts.length ?? 0) > 0 || (species?.chemical_constituents.length ?? 0) > 0 ? (
            <div className="mb-3 space-y-3">
              {species && species.interesting_facts.length > 0 ? <BulletList items={species.interesting_facts} /> : null}
              {species && species.chemical_constituents.length > 0 ? (
                <div>
                  <h3 className="font-semibold">Constituents</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5">
                    {species.chemical_constituents.map((item) => (
                      <li key={item.name}>
                        {item.name}
                        {item.note ? ` — ${item.note}` : ""}
                        {item.source ? ` (${item.source})` : ""}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : (
            <Empty />
          )}
        </Fold>
      </div>
    </section>
  );
}

function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="apo-fold">
      <summary>{title}</summary>
      {children}
    </details>
  );
}

function Empty() {
  return <p className="apo-quiet mb-3">Not recorded.</p>;
}

function Prose({ text }: { text: string | null | undefined }) {
  const value = text?.trim();
  if (!value) return <Empty />;
  return <p className="mb-3 leading-relaxed">{value}</p>;
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-1 list-disc space-y-1 pl-5">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
