"use client";

import { useEffect, useRef } from "react";
import type { CardPayload, Candidate } from "@/lib/apothecary/types";
import { formatScore, phraseLabel } from "./format";
import { ReferencePlate } from "./Photo";

export function ComparisonDialog({
  card,
  candidate,
  primary,
  onClose,
}: {
  card: CardPayload;
  candidate: Candidate | null;
  primary: Candidate | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (candidate && !dialog.open) dialog.showModal();
    if (!candidate && dialog.open) dialog.close();
  }, [candidate]);

  const titleId = `${card.observation.observation_id}-compare-title`;

  return (
    <dialog
      ref={ref}
      className="apo-dialog"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className="apo-parchment p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="apo-display text-2xl">
            Compare candidates
          </h2>
          <button type="button" className="rounded-full border border-[rgba(70,48,24,0.35)] px-3 py-1" onClick={onClose}>
            Close
          </button>
        </div>
        {candidate ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-[9rem_1fr]">
            <ReferencePlate
              src={candidate.portrait_url}
              alt={`${candidate.common_name || candidate.scientific_name} reference`}
              illustration={candidate.portrait_source === "generated_illustration"}
            />
            <div>
              <p className="apo-title text-xl">{candidate.common_name || candidate.scientific_name}</p>
              <p className="apo-sci mt-1">{candidate.scientific_name}</p>
              <p className="mt-2">
                {formatScore(candidate.match_score) ? `${formatScore(candidate.match_score)} MATCH` : "No score"}
                {candidate.confidence_label ? ` · ${candidate.confidence_label}` : ""}
                {candidate.rank ? ` · ${phraseLabel(candidate.rank)}` : ""}
              </p>
              {candidate.portrait_source === "generated_illustration" ? <p className="mt-1">Illustration</p> : null}
              {candidate.portrait_credit ? <p className="apo-quiet mt-1">{candidate.portrait_credit}</p> : null}
              {candidate.portrait_license ? <p className="apo-quiet">{candidate.portrait_license}</p> : null}
              {primary ? (
                <p className="mt-3">
                  Compared with {primary.common_name || primary.scientific_name}
                  {formatScore(primary.match_score) ? ` (${formatScore(primary.match_score)} MATCH)` : ""}.
                </p>
              ) : null}
              {candidate.rationale ? <p className="mt-3 leading-relaxed">{candidate.rationale}</p> : null}
              <h3 className="mt-4 font-semibold">Distinguishing features</h3>
              {candidate.distinguishing_vs_primary.length > 0 ? (
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {candidate.distinguishing_vs_primary.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1">No distinguishing features are recorded against the primary candidate.</p>
              )}
              {card.identification?.score_disclaimer ? (
                <p className="apo-quiet mt-4 text-sm leading-relaxed">{card.identification.score_disclaimer}</p>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
