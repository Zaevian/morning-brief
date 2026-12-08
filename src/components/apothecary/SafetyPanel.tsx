import type { CardPayload } from "@/lib/apothecary/types";
import { formatTimestampUTC, phraseLabel } from "./format";

export function SafetyPanel({ card }: { card: CardPayload }) {
  const species = card.species;
  const identification = card.identification;
  const edible = species?.edibility;
  const toxicity = species?.toxicity;
  const prefix = card.observation.observation_id;
  const lookalikes = toxicity?.dangerous_lookalikes ?? [];
  const animals = toxicity?.animals ?? [];
  const uncertainties = identification?.uncertainties ?? [];

  return (
    <section className="mt-6" aria-labelledby={`${prefix}-safety`}>
      <h2 id={`${prefix}-safety`} className="apo-display text-xl">
        Safety
      </h2>

      <div className="mt-3">
        <h3 className="text-base font-semibold">Edible?</h3>
        <p className="mt-1 text-lg">{phraseLabel(edible?.edible) ?? "Unknown"}</p>
        {edible?.conditions ? <p className="mt-2 leading-relaxed">{edible.conditions}</p> : null}
        {edible && edible.edible_parts.length > 0 ? (
          <p className="mt-2 leading-relaxed">Parts named: {edible.edible_parts.join("; ")}</p>
        ) : null}
        {edible && edible.cautions.length > 0 ? (
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {edible.cautions.map((caution) => (
              <li key={caution}>{caution}</li>
            ))}
          </ul>
        ) : null}
        <p className="apo-warning">
          <strong>Not verified safe to eat.</strong>{" "}
          {edible?.warning && !/is not a safety verification/i.test(edible.warning)
            ? edible.warning
            : edible
              ? "Edibility here is a species-level note."
              : "This specimen has no edibility assessment."}
        </p>
      </div>

      <div className="mt-5">
        <h3 className="text-base font-semibold">Toxic?</h3>
        <p className="mt-1">
          <span className="apo-quiet">Humans: </span>
          {phraseLabel(toxicity?.humans.level) ?? "Unknown"}
        </p>
        {toxicity?.humans.details ? <p className="mt-2 leading-relaxed">{toxicity.humans.details}</p> : null}
        {toxicity && toxicity.humans.compounds.length > 0 ? (
          <p className="mt-2">Compounds: {toxicity.humans.compounds.join(", ")}</p>
        ) : null}
        {animals.length > 0 ? (
          <ul className="mt-3 space-y-2">
            {animals.map((animal) => (
              <li key={`${animal.group}-${animal.level}`}>
                <span className="font-semibold">{phraseLabel(animal.group) ?? animal.group}: </span>
                {phraseLabel(animal.level) ?? animal.level}
                {animal.details ? ` — ${animal.details}` : ""}
              </li>
            ))}
          </ul>
        ) : (
          <p className="apo-quiet mt-2">No animal toxicity is recorded in this profile.</p>
        )}
        {toxicity && toxicity.allergens.length > 0 ? (
          <p className="mt-2">Allergens: {toxicity.allergens.join(", ")}</p>
        ) : null}
      </div>

      <div className="mt-5">
        <h3 className="text-base font-semibold">Identification verified?</h3>
        <p className="mt-1">{identification?.verified_by_human ? "Yes" : "No"}</p>
        <p className="apo-quiet mt-1">
          {identification
            ? `${phraseLabel(identification.status) ?? identification.status}${identification.author ? ` · ${identification.author}` : ""}${identification.identification_confidence_label ? ` · ${identification.identification_confidence_label} confidence` : ""}`
            : "No identification has been filed."}
        </p>
      </div>

      <div className="apo-lookalike">
        <h3 className="text-base font-semibold">Lookalike warnings</h3>
        {lookalikes.length > 0 ? (
          <ul className="mt-2 space-y-3">
            {lookalikes.map((lookalike) => (
              <li key={lookalike.name}>
                <p className="font-semibold">{lookalike.name}</p>
                {lookalike.how_to_tell ? <p className="mt-1 leading-relaxed">{lookalike.how_to_tell}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2">No dangerous lookalikes are recorded on this species profile.</p>
        )}
        <p className="apo-quiet mt-2">Alternate candidates on this card are comparisons.</p>
      </div>

      {uncertainties.length > 0 ? (
        <details className="apo-fold mt-4">
          <summary>Uncertainties ({uncertainties.length})</summary>
          <ul className="mb-3 list-disc space-y-1 pl-5">
            {uncertainties.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </details>
      ) : null}

      {card.identification_history.length > 0 ? (
        <details className="apo-fold">
          <summary>Identification history ({card.identification_history.length})</summary>
          <ol className="mb-3 space-y-3">
            {card.identification_history.map((revision) => (
              <li key={revision.id}>
                <p className="font-semibold">
                  Revision {revision.revision} · {phraseLabel(revision.status) ?? revision.status}
                  {revision.verified_by_human ? " · verified" : ""}
                </p>
                <p className="apo-quiet">
                  {revision.author}
                  {formatTimestampUTC(revision.created_at) ? ` · ${formatTimestampUTC(revision.created_at)}` : ""}
                </p>
                {revision.change_note ? <p className="mt-1 leading-relaxed">{revision.change_note}</p> : null}
              </li>
            ))}
          </ol>
        </details>
      ) : null}
    </section>
  );
}
