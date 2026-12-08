import { HttpError } from "./http";

/** Builds the public /search query. Pure (no I/O) so it can be unit tested. Every client value is bound as a parameter;
 *  the only text interpolated into SQL comes from the whitelists in this file (columns, sort keys) or is a validated integer. */

export const SORTS = ["newest", "oldest", "name", "rarity", "confidence"] as const;
export type SearchSort = (typeof SORTS)[number];
export const NATIVE_STATUSES = ["native", "introduced", "invasive", "unknown"] as const;
export const CONFIDENCE_LABELS = ["High", "Medium", "Low"] as const;

/** Same rule as confidenceLabel() in card.ts: resolved above genus => Low; else score >= 75 High, >= 40 Medium, otherwise Low; no score => NULL. */
const CONF_LABEL = `(CASE WHEN i.resolved_rank IN ('family','order','higher') THEN 'Low' WHEN tc.top_score IS NULL THEN NULL
  WHEN tc.top_score >= 75 THEN 'High' WHEN tc.top_score >= 40 THEN 'Medium' ELSE 'Low' END)`;
const CONF_RANK = `(CASE ${CONF_LABEL} WHEN 'High' THEN 3 WHEN 'Medium' THEN 2 WHEN 'Low' THEN 1 END)`;
const RARITY_RANK = `(CASE s.rarity_tier WHEN 'Legendary' THEN 5 WHEN 'Elusive' THEN 4 WHEN 'Rare' THEN 3 WHEN 'Uncommon' THEN 2 WHEN 'Common' THEN 1 END)`;
const NAME = `lower(coalesce(s.common_name, s.scientific_name, tc.top_candidate))`;
const NEWEST = "o.observed_date DESC NULLS LAST, o.created_at DESC, o.id";
/** Sort keys are looked up here and nowhere else; the client string never reaches the SQL text. */
const ORDER_BY: Record<SearchSort, string> = {
  newest: NEWEST,
  oldest: "o.observed_date ASC NULLS LAST, o.created_at ASC, o.id",
  name: `${NAME} ASC NULLS LAST, ${NEWEST}`,
  rarity: `${RARITY_RANK} DESC NULLS LAST, ${NEWEST}`,
  confidence: `${CONF_RANK} DESC NULLS LAST, tc.top_score DESC NULLS LAST, ${NEWEST}`,
};

const list = (v: string) => v.split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20);

function isoDate(name: string, v: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  const d = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
  if (!m || !d || d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3])
    throw new HttpError(400, `${name} must be a real date, YYYY-MM-DD.`);
  return v;
}

export function buildSearch(sp: URLSearchParams, admin: boolean): { sql: string; params: unknown[] } {
  const where: string[] = [], params: unknown[] = [];
  const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replaceAll("?", `$${params.length}`)); };
  if (!admin) where.push("o.is_public");

  const text = sp.get("q")?.trim();
  if (text) add(`(s.search @@ plainto_tsquery('simple', ?) OR s.scientific_name ILIKE '%'||?||'%' OR s.common_name ILIKE '%'||?||'%' OR o.location_label ILIKE '%'||?||'%'${admin ? " OR o.user_notes ILIKE '%'||?||'%'" : ""})`, text);
  for (const [p, c] of [["kingdom","s.kingdom"],["phylum","s.phylum"],["class","s.class"],["order",'s."order"'],["family","s.family"],["genus","s.genus"],
      ["organism_type","s.organism_type"],["visual_group","s.visual_group"],["rarity","s.rarity_tier"],["edible","s.edible"],["iucn","s.iucn_status"],["status","i.status"]] as const) {
    const v = sp.get(p); if (v) add(`${c} = ANY(string_to_array(?, ','))`, v);
  }
  if (sp.get("verified")) add("i.verified_by_human = ?", sp.get("verified") === "true");
  if (sp.get("species_id")) add("o.species_id = ?", sp.get("species_id"));

  // Native status: native|introduced|invasive|unknown, comma list. Species-level (apo_species.native_status).
  const native = sp.get("native_status");
  if (native) {
    const vals = list(native).map((x) => x.toLowerCase());
    const bad = vals.filter((x) => !(NATIVE_STATUSES as readonly string[]).includes(x));
    if (bad.length || !vals.length) throw new HttpError(400, `native_status must be a comma list of ${NATIVE_STATUSES.join("|")}.`);
    add("s.native_status = ANY(?)", vals);
  }
  // Toxicity to humans: case-insensitive match on apo_species.toxicity_humans_level (schema v0.2: none known|mild|moderate|severe|lethal|unknown), comma list.
  const tox = sp.get("toxicity");
  if (tox) {
    const vals = list(tox).map((x) => x.toLowerCase().slice(0, 60));
    if (!vals.length) throw new HttpError(400, "toxicity must be a comma list of levels.");
    add("lower(s.toxicity_humans_level) = ANY(?)", vals);
  }
  // Capture date (apo_observations.observed_date, the EXIF-first effective date), inclusive. Observations with no date never match a date filter.
  const from = sp.get("taken_from"), to = sp.get("taken_to");
  if (from) add("o.observed_date >= ?::date", isoDate("taken_from", from));
  if (to) add("o.observed_date <= ?::date", isoDate("taken_to", to));
  if (from && to && from > to) throw new HttpError(400, "taken_from must not be after taken_to.");
  // Place: case-insensitive substring of the observation's location_label ONLY (already public in result rows). Never matches lat/lon.
  const place = sp.get("place")?.trim();
  if (place) {
    if (place.length > 100) throw new HttpError(400, "place must be 100 characters or fewer.");
    add("position(lower(?) in lower(coalesce(o.location_label, ''))) > 0", place);
  }
  // Confidence: `confidence` = label list (High,Medium,Low); `confidence_min` = a label (that label or better) or a 0-100 number (top candidate score >=).
  const conf = sp.get("confidence");
  if (conf) {
    const vals = list(conf).map((x) => x[0]?.toUpperCase() + x.slice(1).toLowerCase());
    if (!vals.length || vals.some((x) => !(CONFIDENCE_LABELS as readonly string[]).includes(x))) throw new HttpError(400, "confidence must be a comma list of High|Medium|Low.");
    add(`${CONF_LABEL} = ANY(?)`, vals);
  }
  const cmin = sp.get("confidence_min")?.trim();
  if (cmin) {
    const rank = { high: 3, medium: 2, low: 1 }[cmin.toLowerCase() as "high" | "medium" | "low"];
    if (rank) add(`${CONF_RANK} >= ?`, rank);
    else if (/^\d{1,3}(\.\d+)?$/.test(cmin) && Number(cmin) <= 100) add("tc.top_score >= ?", Number(cmin));
    else throw new HttpError(400, "confidence_min must be High|Medium|Low or a number 0-100.");
  }

  const sortKey = sp.get("sort") ?? "newest";
  if (!(SORTS as readonly string[]).includes(sortKey)) throw new HttpError(400, `sort must be one of ${SORTS.join("|")}.`);
  const order = ORDER_BY[sortKey as SearchSort];
  const limit = Math.min(Math.max(Math.floor(Number(sp.get("limit") ?? 50)) || 50, 1), 200);
  const offset = Math.max(Math.floor(Number(sp.get("offset") ?? 0)) || 0, 0);

  const sql = `SELECT o.id AS observation_id, o.observed_date, o.approx_time, o.location_label, o.created_at,
      s.id AS species_id, s.scientific_name, s.common_name, s.visual_group, s.organism_type, s.rarity_tier, s.rarity_color,
      NOT (coalesce((SELECT so.decision FROM apo_rarity_signoffs so WHERE so.species_id=s.id AND so.by='maomao' ORDER BY so.at DESC LIMIT 1)='cosign', false) AND coalesce((SELECT so.decision FROM apo_rarity_signoffs so WHERE so.species_id=s.id AND so.by='treyni' ORDER BY so.at DESC LIMIT 1)='cosign', false)) AS rarity_provisional,
      s.edible, s.iucn_status, s.family,
      s.native_status, s.native_region, s.toxicity_humans_level,
      i.status AS id_status, i.resolved_rank, i.verified_by_human,
      tc.top_score, tc.top_candidate,
      (SELECT m.id FROM apo_media m WHERE m.observation_id=o.id ORDER BY m.sort_order, m.created_at LIMIT 1) AS cover_media_id,
      count(*) OVER() AS total
    FROM apo_observations o LEFT JOIN apo_species s ON s.id=o.species_id LEFT JOIN apo_identifications i ON i.id=o.current_identification_id
    LEFT JOIN LATERAL (SELECT c.match_score AS top_score, c.scientific_name AS top_candidate FROM apo_candidates c WHERE c.identification_id=i.id AND c.rank_order=1) tc ON true
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`;
  return { sql, params };
}
