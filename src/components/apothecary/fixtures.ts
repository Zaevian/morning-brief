import type { CardPayload, Candidate, SpeciesProfile, UseCategory, UseItem } from "@/lib/apothecary/types";

export type SampleTier = "Common" | "Uncommon" | "Rare" | "Elusive" | "Legendary";

const COLORS: Record<SampleTier, string> = {
  Common: "metallic-silver",
  Uncommon: "metallic-green",
  Rare: "metallic-blue",
  Elusive: "metallic-purple",
  Legendary: "metallic-gold",
};

function plate(label: string, stroke: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#efe2c4"/><circle cx="400" cy="420" r="140" fill="none" stroke="${stroke}" stroke-width="8"/><path d="M400 560v200M330 760h140" fill="none" stroke="${stroke}" stroke-width="8"/><text x="400" y="920" text-anchor="middle" font-family="Georgia" font-size="36" fill="#5c4632">${label}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function candidate(input: {
  rank_order: 1 | 2 | 3;
  scientific_name: string;
  common_name: string;
  match_score: number;
  confidence_label: "High" | "Medium" | "Low";
  rank?: string;
  distinguishing_vs_primary?: string[];
  portrait_source?: Candidate["portrait_source"];
  portrait_url?: string | null;
}): Candidate {
  return {
    rank_order: input.rank_order,
    species_id: null,
    scientific_name: input.scientific_name,
    common_name: input.common_name,
    rank: input.rank ?? "species",
    match_score: input.match_score,
    confidence_label: input.confidence_label,
    rationale: "Layout sample. Not a field identification.",
    distinguishing_vs_primary: input.distinguishing_vs_primary ?? [],
    portrait_url: input.portrait_url ?? null,
    portrait_source: input.portrait_source ?? "none",
    portrait_credit: input.portrait_source === "generated_illustration" ? "Sample plate" : null,
    portrait_license: null,
  };
}

function profile(input: {
  id: string;
  scientific_name: string;
  common_name: string;
  tier: SampleTier;
  uses: Partial<Record<UseCategory, UseItem[]>>;
  use_categories: SpeciesProfile["use_categories"];
}): SpeciesProfile {
  const provisional = input.tier !== "Legendary";
  return {
    species_profile_id: input.id,
    scientific_name: input.scientific_name,
    common_name: input.common_name,
    authority: null,
    rank: "species",
    taxonomy: { kingdom: "Fungi", phylum: "Basidiomycota", class: "Agaricomycetes", order: null, family: null, genus: null, species: null },
    organism_type: "fungus",
    visual_group: "mushroom",
    distinguishing_characteristics: ["Layout sample for the card frame."],
    geographic_distribution: "Not a field record.",
    typical_habitat: "Not a field record.",
    seasonal_occurrence: null,
    native_status: { region: "Sample", status: "unknown" },
    conservation_status: { iucn: "NE", regional: null, source: null },
    collectible_rarity: {
      tier: input.tier,
      color: COLORS[input.tier],
      region_basis: "Sample",
      evidence: "Layout sample.",
      provisional,
      assessed_by: provisional ? ["maomao"] : ["maomao", "treyni"],
      signoffs: [],
    },
    edibility: {
      edible: "Unknown",
      edible_parts: [],
      conditions: null,
      cautions: [],
      verified_safe_specimen: false,
      warning: "Species-level edibility is not a safety verification of this specimen.",
    },
    toxicity: { humans: { level: "unknown", details: null, compounds: [] }, animals: [], allergens: [], dangerous_lookalikes: [] },
    ecological_role: "Layout sample, kept short so the frame stays in view.",
    interesting_facts: [],
    chemical_constituents: [],
    portrait: { media_id: null, url: null, source: null, credit: null, license: null },
    uses: input.uses,
    use_categories: input.use_categories,
    references: [{ id: "REF-sample", title: "Sample source", url: null, type: "other", authors: null, year: null, accessed: "2026-10-14T00:00:00.000Z" }],
    record_meta: { version: 1, last_reviewed: "2026-10-14T00:00:00.000Z", reviewer: "sample", updated_at: "2026-10-14T00:00:00.000Z" },
  };
}

function shell(species: SpeciesProfile, candidates: Candidate[]): CardPayload {
  const identification = {
    id: "IDR-sample",
    revision: 1,
    supersedes_id: null,
    status: "proposed" as const,
    resolved_rank: "species" as const,
    resolved_species_id: species.species_profile_id,
    identification_confidence_label: candidates[0]?.confidence_label ?? null,
    verified_by_human: false,
    author: "sample",
    change_note: "Layout sample.",
    uncertainties: [],
    diagnostic_features_observed: [],
    score_disclaimer: "Scores are estimates, not calibrated probabilities. Scores are independent and are not normalized to sum to 100.",
    created_at: "2026-10-14T12:00:00.000Z",
    candidates,
    sources: [],
  };
  return {
    card_version: 1,
    observation: {
      observation_id: "OBS-SAMPLE-LAYOUT",
      species_profile_id: species.species_profile_id,
      current_identification_id: identification.id,
      observed_date: "2026-10-14T00:00:00.000Z",
      approx_time: "morning",
      capture_sources: { observed_date: "observer", approx_time: "observer", location: "none" },
      observer_entered: { observed_date: "2026-10-14", approx_time: "morning", lat: null, lon: null },
      location: { label: "Sample glen", lat: null, lon: null, precision_km: 10, source: "none", is_precise: false },
      is_public: false,
      location_public: false,
      user_notes: null,
      created_at: "2026-10-14T12:00:00.000Z",
      updated_at: "2026-10-14T12:00:00.000Z",
      media: [
        {
          id: "MED-sample",
          role: "observation",
          url: plate("Sample plate", "#6b4a2a"),
          width: 800,
          height: 1000,
          sha256: "sample",
          byte_size: 800,
          camera: { make: null, model: null, lens: null },
          datetime_original: null,
          offset_time: null,
        },
      ],
    },
    identification,
    identification_history: [identification],
    species,
    sightings_of_species: { count: 1, others: [] },
  };
}

export function layoutSample(tier: SampleTier): CardPayload {
  const species = profile({
    id: "SP-sample-hericium-erinaceus",
    scientific_name: "Hericium erinaceus",
    common_name: "Lion's mane",
    tier,
    uses: {},
    use_categories: [],
  });
  return shell(species, [
    candidate({ rank_order: 1, scientific_name: "Hericium erinaceus", common_name: "Lion's mane", match_score: 86, confidence_label: "High" }),
    candidate({
      rank_order: 2,
      scientific_name: "Hericium americanum",
      common_name: "Bear's head",
      match_score: 42,
      confidence_label: "Medium",
      distinguishing_vs_primary: ["Longer spines", "Branched fruiting body"],
      portrait_source: "generated_illustration",
      portrait_url: plate("Illustration", "#2f5d50"),
    }),
    candidate({
      rank_order: 3,
      scientific_name: "Hericium coralloides",
      common_name: "Coral tooth",
      match_score: 30,
      confidence_label: "Low",
      distinguishing_vs_primary: ["Open, coral-like branches"],
    }),
  ]);
}

export function usesSample(): CardPayload {
  const culinary: UseItem[] = [
    ["Grilled cap", "Whole cap over high heat.", "established"],
    ["Portobello burger", "Cap used in place of a bun or patty.", "established"],
    ["Stuffed cap", "Filled and baked.", "established"],
    ["Sliced into pasta", "Sauteed slices folded into noodles.", "established"],
    ["Roasted with herbs", "Tossed and roasted.", "established"],
    ["Marinated sandwich", "Sliced after a short marinade.", "established"],
    ["Breakfast skillet", "Chopped into eggs.", "established"],
    ["Dried broth", "Dried slices simmered for stock.", "traditional-only"],
  ].map(([use, detail, evidence], index) => ({
    id: `USE-sample-${index + 1}`,
    use,
    detail,
    description: null,
    cautions: index === 7 ? ["Dried specimens need a full simmer."] : [],
    evidence_level: evidence,
    source_ids: ["REF-sample"],
  }));
  const species = profile({
    id: "SP-sample-agaricus-bisporus",
    scientific_name: "Agaricus bisporus",
    common_name: "Portobello",
    tier: "Uncommon",
    uses: { culinary },
    use_categories: [{ key: "culinary", label: "Culinary", count: culinary.length }],
  });
  return shell(species, [
    candidate({ rank_order: 1, scientific_name: "Agaricus bisporus", common_name: "Portobello", match_score: 80, confidence_label: "High" }),
    candidate({
      rank_order: 2,
      scientific_name: "Agaricus campestris",
      common_name: "Meadow mushroom",
      match_score: 40,
      confidence_label: "Medium",
      distinguishing_vs_primary: ["Grows in grass, not on compost"],
    }),
  ]);
}

export const SAMPLE_TIERS: SampleTier[] = ["Common", "Uncommon", "Rare", "Elusive", "Legendary"];
