import type { ApproxTime, ConfidenceLabel, SearchRow, SearchSortKey, VisualGroup } from "@/lib/apothecary/types";
import { captureDateISO, displayName } from "./format";

export type { SearchRow };

function named(parts: { commonName?: string | null; scientificName?: string | null; candidate?: string | null }): string {
  return displayName({ common_name: parts.commonName, scientific_name: parts.scientificName ?? parts.candidate });
}

export type CatalogSort = SearchSortKey;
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
  sort: "newest",
  view: "grid",
};

const SORT_FROM_URL: Record<string, CatalogSort> = {
  newest: "newest",
  oldest: "oldest",
  name: "name",
  rarity: "rarity",
  confidence: "confidence",
  captured: "newest",
  discovered: "newest",
  alpha: "name",
};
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

const VISUAL_GROUPS = new Set<string>([
  "tree", "flowering_plant", "vine", "general_plant", "mushroom", "lichen", "moss", "fern",
  "butterfly_moth", "beetle", "other_insect", "spider", "other_arachnid", "bird", "mammal",
  "fish", "reptile", "amphibian", "mollusc", "other",
]);
const APPROX_TIMES = new Set<string>(["dawn", "morning", "midday", "afternoon", "evening", "night", "unknown"]);
const NATIVE = new Set<string>(["native", "introduced", "invasive", "unknown"]);
const ID_STATUS = new Set<string>(["pending", "proposed", "user_reviewed", "verified", "revised"]);
const RANKS = new Set<string>(["species", "genus", "family", "order", "higher"]);

export function normalizeSearchRow(value: unknown): SearchRow | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (typeof row.observation_id !== "string" || !row.observation_id) return null;
  const confidence = row.identification_confidence_label;
  return {
    observation_id: row.observation_id,
    observed_date: asString(row.observed_date),
    approx_time: (asMember(row.approx_time, APPROX_TIMES) ?? "unknown") as ApproxTime,
    location_label: asString(row.location_label),
    created_at: asString(row.created_at) ?? "",
    species_id: asString(row.species_id),
    scientific_name: asString(row.scientific_name),
    common_name: asString(row.common_name),
    visual_group: asMember(row.visual_group, VISUAL_GROUPS) as VisualGroup | null,
    organism_type: asString(row.organism_type),
    rarity_tier: asString(row.rarity_tier),
    rarity_color: asString(row.rarity_color),
    rarity_provisional: row.rarity_provisional === true ? true : row.rarity_provisional === false ? false : null,
    edible: asString(row.edible),
    iucn_status: asString(row.iucn_status),
    family: asString(row.family),
    native_status: asMember(row.native_status, NATIVE) as SearchRow["native_status"],
    native_region: asString(row.native_region),
    toxicity_humans_level: asString(row.toxicity_humans_level),
    id_status: asMember(row.id_status, ID_STATUS) as SearchRow["id_status"],
    resolved_rank: asMember(row.resolved_rank, RANKS) as SearchRow["resolved_rank"],
    verified_by_human: row.verified_by_human === true ? true : row.verified_by_human === false ? false : null,
    top_score: asNumber(row.top_score),
    top_candidate: asString(row.top_candidate),
    identification_confidence_label: CONFIDENCE.includes(confidence as ConfidenceLabel) ? (confidence as ConfidenceLabel) : null,
    cover_url: asString(row.cover_url),
  };
}

function asMember(value: unknown, allowed: Set<string>): string | null {
  return typeof value === "string" && allowed.has(value) ? value : null;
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
    sort: (sort && SORT_FROM_URL[sort]) || "newest",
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
  if (filters.sort !== "newest") params.set("sort", filters.sort);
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
      filters.sort !== "newest",
  );
}

/** Query string for GET /api/apothecary/search. UI names are mapped onto the contract params. */
export function apiSearchParams(filters: CatalogFilters, offset = 0): URLSearchParams {
  const params = new URLSearchParams();
  const text = filters.q.trim();
  if (text) params.set("q", text);
  if (filters.organism) params.set("visual_group", filters.organism);
  if (filters.rarity) params.set("rarity", filters.rarity);
  if (filters.edible) params.set("edible", filters.edible);
  if (filters.confidence) params.set("confidence", filters.confidence);
  const place = filters.location.trim().slice(0, 100);
  if (place) params.set("place", place);
  if (/^\d{4}-\d{2}-\d{2}$/.test(filters.from)) params.set("taken_from", filters.from);
  if (/^\d{4}-\d{2}-\d{2}$/.test(filters.to)) params.set("taken_to", filters.to);
  if (filters.toxicity) params.set("toxicity", filters.toxicity);
  if (filters.nativeStatus) params.set("native_status", filters.nativeStatus);
  if (filters.sort !== "newest") params.set("sort", filters.sort);
  params.set("limit", "200");
  params.set("offset", String(offset));
  return params;
}

export type CatalogLoad =
  | { ok: true; total: number; results: SearchRow[]; truncated: boolean }
  | { ok: false; status: number; message: string };

export async function fetchCatalog(filters: CatalogFilters, signal?: AbortSignal): Promise<CatalogLoad> {
  try {
    const results: SearchRow[] = [];
    let total = 0;
    for (let offset = 0; offset < 1000; offset += 200) {
      const response = await fetch(`/api/apothecary/search?${apiSearchParams(filters, offset)}`, { cache: "no-store", signal });
      const body = (await response.json().catch(() => null)) as { total?: number; results?: unknown[]; error?: string } | null;
      if (!response.ok) {
        return { ok: false, status: response.status, message: body?.error || "The catalog could not be loaded." };
      }
      total = Number(body?.total ?? 0);
      const page = (body?.results ?? []).map(normalizeSearchRow).filter((row): row is SearchRow => row !== null);
      results.push(...page);
      if (page.length === 0 || results.length >= total) break;
    }
    return { ok: true, total, results, truncated: results.length < total };
  } catch {
    if (signal?.aborted) return { ok: false, status: 0, message: "" };
    return { ok: false, status: 0, message: "The catalog request did not complete." };
  }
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
        provisional: row.rarity_provisional === true,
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
