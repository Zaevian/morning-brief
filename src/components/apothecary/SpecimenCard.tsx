"use client";

import Link from "next/link";
import { useState } from "react";
import type { Candidate, CardPayload, SpeciesProfile } from "@/lib/apothecary/types";
import { BiologyPanel } from "./BiologyPanel";
import { ComparisonDialog } from "./ComparisonDialog";
import {
  captureSourceNote,
  displayName,
  formatApproxTime,
  formatCaptureDate,
  formatExifStamp,
  formatScore,
  formatTimestampUTC,
  httpUrl,
  organismLabel,
  presentLocation,
  rankLabel,
  specimenPhoto,
  visualLabel,
} from "./format";
import { Frame } from "./Frame";
import { OrganismIcon } from "./icons";
import { ReferencePlate, SpecimenPhoto } from "./Photo";
import { SafetyPanel } from "./SafetyPanel";
import { UsesPanel } from "./UsesPanel";

export function SpecimenCard({
  card,
  initialUsesOpen = false,
  initialCompareRank = null,
}: {
  card: CardPayload;
  initialUsesOpen?: boolean;
  initialCompareRank?: 2 | 3 | null;
}) {
  const species = card.species;
  const identification = card.identification;
  const candidates = [...(identification?.candidates ?? [])].sort((a, b) => a.rank_order - b.rank_order);
  const primary = candidates.find((candidate) => candidate.rank_order === 1) ?? candidates[0] ?? null;
  const alternates = candidates.filter((candidate) => candidate !== primary).slice(0, 2);
  const [compare, setCompare] = useState<Candidate | null>(
    initialCompareRank ? (alternates.find((candidate) => candidate.rank_order === initialCompareRank) ?? null) : null,
  );
  const photo = specimenPhoto(card.observation.media);
  const title = displayName({
    common_name: species?.common_name ?? primary?.common_name,
    scientific_name: species?.scientific_name ?? primary?.scientific_name,
  });
  const scientific = species?.scientific_name ?? primary?.scientific_name ?? null;
  const rank = rankLabel(identification?.resolved_rank);
  const provisional = species?.collectible_rarity.provisional === true;
  const tier = species?.collectible_rarity.tier ?? null;
  const location = presentLocation(card.observation.location);
  const score = formatScore(primary?.match_score ?? null);
  const confidence = identification?.identification_confidence_label ?? primary?.confidence_label ?? null;
  const camera = photo?.camera;
  const cameraLabel = [camera?.make, camera?.model].filter(Boolean).join(" ");
  const clock = formatExifStamp(photo?.datetime_original, photo?.offset_time);
  const description = species?.ecological_role?.trim() || species?.distinguishing_characteristics.find((item) => item.trim()) || null;
  const notes = card.observation.user_notes?.trim() || null;
  const sources = collectSources(card);

  return (
    <article aria-labelledby={`${card.observation.observation_id}-title`}>
      <Frame tier={tier}>
        <div className="p-4 pb-8 sm:p-6 sm:pb-10">
          <header className="flex items-start justify-between gap-3 pr-8 sm:pr-10">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold tracking-wide">{tier ?? "Unranked"}</p>
              {provisional ? <p className="apo-provisional">Provisional</p> : null}
            </div>
            <OrganismIcon group={species?.visual_group ?? null} className="apo-icon shrink-0" />
          </header>

          <h1 id={`${card.observation.observation_id}-title`} className="apo-title mt-3 text-3xl sm:text-4xl">
            {title}
          </h1>
          {scientific ? (
            <p className="apo-sci mt-1 text-lg" translate="no">
              {scientific}
            </p>
          ) : null}
          {rank ? <p className="apo-rank mt-2">{rank}</p> : null}

          <div className="relative mt-4">
            <SpecimenPhoto src={photo?.url ?? null} alt={`${title} photograph`} />
            {score || confidence ? (
              <p className="apo-match apo-match-float">
                {score ? <span>{score} MATCH</span> : null}
                {confidence ? <span>{confidence}</span> : null}
              </p>
            ) : null}
          </div>
          {identification?.score_disclaimer ? (
            <p className="apo-quiet mt-2 text-sm leading-relaxed">{identification.score_disclaimer}</p>
          ) : null}
          {cameraLabel ? <p className="apo-quiet mt-1 text-sm">{cameraLabel}</p> : null}

          {alternates.length > 0 ? (
            <ul className="mt-4 grid grid-cols-2 gap-3">
              {alternates.map((candidate) => {
                const order = candidate.rank_order;
                const comparable = order === 2 || order === 3;
                return (
                  <li key={candidate.rank_order}>
                    <button
                      type="button"
                      className="w-full rounded-md border border-[rgba(70,48,24,0.28)] p-2 text-left"
                      disabled={!comparable}
                      onClick={() => {
                        if (comparable) setCompare(candidate);
                      }}
                    >
                      <ReferencePlate
                        src={candidate.portrait_url}
                        alt=""
                        illustration={candidate.portrait_source === "generated_illustration"}
                      />
                      <span className="mt-2 block font-semibold leading-snug">{candidate.common_name || candidate.scientific_name}</span>
                      <span className="apo-sci mt-0.5 block text-sm" translate="no">
                        {candidate.scientific_name}
                      </span>
                      <span className="apo-match mt-2">
                        {formatScore(candidate.match_score) ? <span>{formatScore(candidate.match_score)} MATCH</span> : null}
                        {candidate.confidence_label ? <span>{candidate.confidence_label}</span> : null}
                      </span>
                      <span className="mt-2 block text-sm underline">Compare</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}

          <dl className="apo-meta mt-5">
            <div>
              <dt>Date captured</dt>
              <dd>
                {formatCaptureDate(card.observation.observed_date)}
                {captureSourceNote(card.observation.capture_sources.observed_date) ? (
                  <span className="apo-quiet block text-sm">{captureSourceNote(card.observation.capture_sources.observed_date)}</span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt>Location</dt>
              <dd>
                {location.place}
                {location.requestLocation ? (
                  <details className="mt-1">
                    <summary>Request location</summary>
                    <p className="apo-quiet mt-1 text-sm leading-relaxed">
                      No place name was recorded. Names and coordinates are never guessed. A curator can add a label later.
                    </p>
                  </details>
                ) : null}
                {location.coordinates ? (
                  <span className="apo-quiet block text-sm">
                    {location.coordinates}
                    {location.approx ? ` · ${location.approx}` : ""}
                  </span>
                ) : null}
                {location.sourceNote ? <span className="apo-quiet block text-sm">{location.sourceNote}</span> : null}
              </dd>
            </div>
            <div>
              <dt>Time of day</dt>
              <dd>
                {formatApproxTime(card.observation.approx_time)}
                {captureSourceNote(card.observation.capture_sources.approx_time) ? (
                  <span className="apo-quiet block text-sm">{captureSourceNote(card.observation.capture_sources.approx_time)}</span>
                ) : null}
              </dd>
            </div>
            {clock ? (
              <div>
                <dt>Camera clock</dt>
                <dd>{clock}</dd>
              </div>
            ) : null}
            <div>
              <dt>Type</dt>
              <dd>{[organismLabel(species?.organism_type), visualLabel(species?.visual_group)].filter((part) => part && part !== "Unspecified").join(" · ") || "Unknown"}</dd>
            </div>
            <div>
              <dt>Rarity</dt>
              <dd>
                {tier ?? "Unknown"}
                {provisional ? ", provisional" : ""}
              </dd>
            </div>
            <div>
              <dt>Specimen ID</dt>
              <dd className="font-mono text-[0.95em]">{card.observation.observation_id}</dd>
            </div>
          </dl>

          <p className="mt-5">
            <span className="font-semibold">Used for: </span>
            {usedFor(species)}
          </p>
          <p className="mt-2 leading-relaxed">{description ?? "No description is recorded."}</p>
          {notes ? (
            <div className="mt-4">
              <h2 className="text-base font-semibold">Field notes</h2>
              <p className="mt-1 leading-relaxed">{notes}</p>
            </div>
          ) : null}

          <SafetyPanel card={card} />
          <BiologyPanel card={card} />
          <UsesPanel species={species} initialOpen={initialUsesOpen} />

          {sources.length > 0 ? (
            <details className="apo-fold mt-4">
              <summary>Sources ({sources.length})</summary>
              <ul className="mb-3 space-y-2">
                {sources.map((source) => {
                  const href = httpUrl(source.url);
                  return (
                  <li key={source.id}>
                    {href ? (
                      <a href={href} target="_blank" rel="noreferrer noopener">
                        {source.title}
                        <span className="apo-sr"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      source.title
                    )}
                    {source.accessed ? <span className="apo-quiet"> · {formatCaptureDate(source.accessed)}</span> : null}
                  </li>
                  );
                })}
              </ul>
            </details>
          ) : null}

          <section className="mt-4">
            <h2 className="text-base font-semibold">Other sightings</h2>
            {card.sightings_of_species.others.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {card.sightings_of_species.others.map((sighting) => {
                  const place = presentLocation({
                    label: sighting.location_label,
                    lat: null,
                    lon: null,
                    precision_km: null,
                    source: "none",
                    is_precise: false,
                  });
                  return (
                    <li key={sighting.id}>
                      <Link href={`/apothecary/${sighting.id}`}>{formatCaptureDate(sighting.observed_date)}</Link>
                      {` · ${formatApproxTime(sighting.approx_time)} · ${place.place}`}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="apo-quiet mt-1">This is the only observation filed for this record.</p>
            )}
          </section>

          {species?.record_meta ? (
            <p className="apo-quiet mt-4 text-sm">
              Record version {species.record_meta.version}
              {species.record_meta.last_reviewed ? ` · reviewed ${formatCaptureDate(species.record_meta.last_reviewed)}` : ""}
              {species.record_meta.reviewer ? ` · ${species.record_meta.reviewer}` : ""}
              {formatTimestampUTC(species.record_meta.updated_at) ? ` · updated ${formatTimestampUTC(species.record_meta.updated_at)}` : ""}
            </p>
          ) : null}
        </div>
      </Frame>
      <ComparisonDialog card={card} candidate={compare} primary={primary} onClose={() => setCompare(null)} />
    </article>
  );
}

function usedFor(species: SpeciesProfile | null): string {
  if (!species || species.use_categories.length === 0) return "No documented uses recorded.";
  return species.use_categories.map((category) => category.label).join(" · ");
}

function collectSources(card: CardPayload): { id: string; title: string; url: string | null; accessed?: string | null }[] {
  const map = new Map<string, { id: string; title: string; url: string | null; accessed?: string | null }>();
  for (const reference of card.species?.references ?? []) map.set(reference.id, reference);
  for (const reference of card.identification?.sources ?? []) {
    if (!map.has(reference.id)) map.set(reference.id, reference);
  }
  return [...map.values()];
}
