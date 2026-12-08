import type { ConfidenceLabel } from "@/lib/apothecary/types";
import { captureDateISO, displayName } from "./format";

function named(parts: { commonName?: string | null; scientificName?: string | null; candidate?: string | null }): string {
  return displayName({ common_name: parts.commonName, scientific_name: parts.scientificName ?? parts.candidate });
}

/** One public search row. Not a card payload; the card route has the full record. */
export interface SearchRow {
  observation_id: string;
  observed_date: string | null;
  approx_time: string | null;
  location_label: string | null;
  created_at: string | null;
  species_id: string | null;
  scientific_name: string | null;
  common_name: string | null;
  visual_group: string | null;
  rarity_tier: string | null;
  rarity_color: string | null;
  rarity_provisional: boolean;
  edible: string | null;
  iucn_status: string | null;
  family: string | null;
  id_status: string | null;
  resolved_rank: string | null;
  verified_by_human: boolean;
  top_score: number | null;
  top_candidate: string | null;
  identification_confidence_label: ConfidenceLabel | null;
  cover_url: string | null;
}

export type CatalogSort = "captured" | "rarity" | "alpha" | "discovered";
export type CatalogView = "grid" | "list" | "species";

export interface CatalogFilters {
  q: string;
  organism: string;
  rarity: string;
  edible: string;
  confidence: string;
  location: string;
  from: string;
  to: string;
  toxicity: string;
  nativeStatus: string;
  sort: CatalogSort;
  view: CatalogView;
}

export const DEFAULT_FILTERS: CatalogFilters = {
  q: "",
  organism: "",
  rarity: "",
  edible: "",
  confidence: "",
  location: "",
  from: "",
  to: "",
  toxicity: "",
  nativeStatus: "",
  sort: "captured",
  view: "grid",
};

export interface SpeciesFacets {
  toxicity: string | null;
  nativeStatus: string | null;
}

const SORTS: readonly CatalogSort[] = ["captured", "rarity", "alpha", "discovered"];
const VIEWS: readonly CatalogView[] = ["grid", "list", "species"];
const CONFIDENCE: readonly ConfidenceLabel[] = ["High", "Medium", "Low"];

export const ORGANISM_OPTIONS = [
  ["mushroom", "Mushroom"],
  ["tree", "Tree"],
  ["flowering_plant", "Flower"],
  ["vine", "Vine"],
  ["general_plant", "Leaf"],
  ["fern", "Fern"],
  ["moss", "Moss"],
  ["lichen", "Lichen"],
  ["butterfly_moth", "Butterfly"],
  ["beetle", "Beetle"],
  ["other_insect", "Insect"],
  ["spider", "Spider"],
  ["other_arachnid", "Arachnid"],
  ["bird", "Bird"],
  ["mammal", "Mammal"],
  ["fish", "Fish"],
  ["reptile", "Reptile"],
  ["amphibian", "Frog"],
  ["mollusc", "Mollusc"],
  ["other", "Other"],
] as const;

export const RARITY_OPTIONS = ["Common", "Uncommon", "Rare", "Elusive", "Legendary"] as const;
export const EDIBLE_OPTIONS = ["Yes", "No", "Conditional", "Unknown"] as const;
export const TOXICITY_OPTIONS = [
  ["none known", "None known"],
  ["mild", "Mild"],
  ["moderate", "Moderate"],
  ["severe", "Severe"],
  ["lethal", "Lethal"],
  ["unknown", "Unknown"],
] as const;
export const NATIVE_OPTIONS = ["native", "introduced", "invasive", "unknown"] as const;

const RARITY_RANK: Record<string, number> = { Legendary: 0, Elusive: 1, Rare: 2, Uncommon: 3, Common: 4 };

export function normalizeSearchRow(value: unknown): SearchRow | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.observation_id !== "string" || !row.observation_id) return null;
  const confidence = row.identification_confidence_label;
  return {
    observation_id: row.observation_id,
    observed_date: asString(row.observed_date),
    approx_time: asString(row.approx_time),
    location_label: asString(row.location_label),
    created_at: asString(row.created_at),
    species_id: asString(row.species_id),
    scientific_name: asString(row.scientific_name),
    common_name: asString(row.common_name),
    visual_group: asString(row.visual_group),
    rarity_tier: asString(row.rarity_tier),
    rarity_color: asString(row.rarity_color),
    rarity_provisional: row.rarity_provisional === true,
    edible: asString(row.edible),
    iucn_status: asString(row.iucn_status),
    family: asString(row.family),
    id_status: asString(row.id_status),
    resolved_rank: asString(row.resolved_rank),
    verified_by_human: row.verified_by_human === true,
    top_score: asNumber(row.top_score),
    top_candidate: asString(row.top_candidate),
    identification_confidence_label: CONFIDENCE.includes(confidence as ConfidenceLabel) ? (confidence as ConfidenceLabel) : null,
    cover_url: asString(row.cover_url),
  };
}

function asString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString();
  return null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

export function rowName(row: Pick<SearchRow, "common_name" | "scientific_name" | "top_candidate">): string {
  return named({ commonName: row.common_name, scientificName: row.scientific_name, candidate: row.top_candidate });
}

export function filtersFromSearchParams(params: URLSearchParams): CatalogFilters {
  const sort = params.get("sort");
  const view = params.get("view");
  return {
    q: params.get("q") ?? "",
    organism: params.get("organism") ?? "",
    rarity: params.get("rarity") ?? "",
    edible: params.get("edible") ?? "",
    confidence: params.get("confidence") ?? "",
    location: params.get("location") ?? "",
    from: params.get("from") ?? "",
    to: params.get("to") ?? "",
    toxicity: params.get("toxicity") ?? "",
    nativeStatus: params.get("native") ?? "",
    sort: SORTS.includes(sort as CatalogSort) ? (sort as CatalogSort) : "captured",
    view: VIEWS.includes(view as CatalogView) ? (view as CatalogView) : "grid",
  };
}

export function filtersFromRecord(record: Record<string, string | string[] | undefined>): CatalogFilters {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value) && value[0]) params.set(key, value[0]);
  }
  return filtersFromSearchParams(params);
}

export function filtersToSearchParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  const entries: [string, string][] = [
    ["q", filters.q.trim()],
    ["organism", filters.organism],
    ["rarity", filters.rarity],
    ["edible", filters.edible],
    ["confidence", filters.confidence],
    ["location", filters.location.trim()],
    ["from", filters.from],
    ["to", filters.to],
    ["toxicity", filters.toxicity],
    ["native", filters.nativeStatus],
  ];
  for (const [key, value] of entries) {
    if (value) params.set(key, value);
  }
  if (filters.sort !== "captured") params.set("sort", filters.sort);
  if (filters.view !== "grid") params.set("view", filters.view);
  return params;
}

export function filtersActive(filters: CatalogFilters): boolean {
  return Boolean(
    filters.q.trim() ||
      filters.organism ||
      filters.rarity ||
      filters.edible ||
      filters.confidence ||
      filters.location.trim() ||
      filters.from ||
      filters.to ||
      filters.toxicity ||
      filters.nativeStatus ||
      filters.sort !== "captured",
  );
}

function same(value: string | null | undefined, expected: string): boolean {
  return (value ?? "unknown").trim().toLowerCase() === expected.trim().toLowerCase();
}

export function applyFilters(
  rows: readonly SearchRow[],
  filters: CatalogFilters,
  facets: Readonly<Record<string, SpeciesFacets | "error">>,
): SearchRow[] {
  const query = filters.q.trim().toLowerCase();
  const where = filters.location.trim().toLowerCase();
  return rows.filter((row) => {
    if (query) {
      const haystack = `${row.common_name ?? ""} ${row.scientific_name ?? ""}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (filters.organism && row.visual_group !== filters.organism) return false;
    if (filters.rarity && row.rarity_tier !== filters.rarity) return false;
    if (filters.edible && !same(row.edible, filters.edible)) return false;
    if (filters.confidence && row.identification_confidence_label !== filters.confidence) return false;
    if (where && !(row.location_label ?? "").toLowerCase().includes(where)) return false;
    const day = captureDateISO(row.observed_date);
    if (filters.from && (!day || day < filters.from)) return false;
    if (filters.to && (!day || day > filters.to)) return false;
    if (filters.toxicity || filters.nativeStatus) {
      const facet = facets[row.observation_id];
      if (!facet || facet === "error") return false;
      if (filters.toxicity && !same(facet.toxicity, filters.toxicity)) return false;
      if (filters.nativeStatus && !same(facet.nativeStatus, filters.nativeStatus)) return false;
    }
    return true;
  });
}

export function sortRows(rows: readonly SearchRow[], sort: CatalogSort): SearchRow[] {
  const next = [...rows];
  next.sort((a, b) => {
    if (sort === "alpha") return rowName(a).localeCompare(rowName(b), undefined, { sensitivity: "base" });
    if (sort === "rarity") {
      const delta = (RARITY_RANK[a.rarity_tier ?? ""] ?? 99) - (RARITY_RANK[b.rarity_tier ?? ""] ?? 99);
      if (delta !== 0) return delta;
      return rowName(a).localeCompare(rowName(b), undefined, { sensitivity: "base" });
    }
    if (sort === "discovered") return compareCreated(b, a);
    return compareCapturedDesc(a, b);
  });
  return next;
}

function compareCapturedDesc(a: SearchRow, b: SearchRow): number {
  const dayA = captureDateISO(a.observed_date);
  const dayB = captureDateISO(b.observed_date);
  if (dayA !== dayB) {
    if (!dayA) return 1;
    if (!dayB) return -1;
    return dayA < dayB ? 1 : -1;
  }
  return compareCreated(b, a);
}

function compareCreated(a: SearchRow, b: SearchRow): number {
  const aTime = a.created_at ?? "";
  const bTime = b.created_at ?? "";
  if (aTime === bTime) return a.observation_id.localeCompare(b.observation_id);
  return aTime < bTime ? -1 : 1;
}

export interface SpeciesGroup {
  key: string;
  commonName: string | null;
  scientificName: string | null;
  visualGroup: string | null;
  rarity: string | null;
  provisional: boolean;
  rows: SearchRow[];
}

export function groupSpecies(rows: readonly SearchRow[]): SpeciesGroup[] {
  const map = new Map<string, SpeciesGroup>();
  for (const row of rows) {
    const key = row.species_id ?? `unidentified:${row.observation_id}`;
    let group = map.get(key);
    if (!group) {
      group = {
        key,
        commonName: row.common_name,
        scientificName: row.scientific_name,
        visualGroup: row.visual_group,
        rarity: row.rarity_tier,
        provisional: row.rarity_provisional,
        rows: [],
      };
      map.set(key, group);
    }
    group.rows.push(row);
  }
  for (const group of map.values()) {
    group.rows.sort((a, b) => compareCapturedDesc(b, a));
  }
  return [...map.values()].sort((a, b) =>
    named({ commonName: a.commonName, scientificName: a.scientificName }).localeCompare(
      named({ commonName: b.commonName, scientificName: b.scientificName }),
      undefined,
      { sensitivity: "base" },
    ),
  );
}

export function isUnidentified(row: SearchRow): boolean {
  return !row.species_id || row.id_status === "pending" || !row.resolved_rank;
}
