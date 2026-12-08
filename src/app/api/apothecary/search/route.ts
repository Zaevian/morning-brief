import { q } from "@/lib/apothecary/db";
import { handle, json } from "@/lib/apothecary/http";
import { isAdmin } from "@/lib/apothecary/auth";
import { confidenceLabel } from "@/lib/apothecary/card";
import { buildSearch } from "@/lib/apothecary/search";
export const dynamic = "force-dynamic";

/** GET ?q=&kingdom=&class=&order=&family=&genus=&organism_type=&visual_group=&rarity=&edible=&iucn=&status=&verified=&species_id=
 *      &native_status=&toxicity=&taken_from=&taken_to=&place=&confidence=&confidence_min=&sort=&limit=&offset=
 *  Returns one summary row per observation for collection grids (default newest first). See docs/apothecary/CONTRACT.md. */
export const GET = handle(async (req: Request) => {
  const { sql, params } = buildSearch(new URL(req.url).searchParams, isAdmin(req));
  const rows = await q(sql, params);
  return json({ total: Number(rows[0]?.total ?? 0), results: rows.map(({ cover_media_id, ...r }) => ({ ...Object.fromEntries(Object.entries(r).filter(([k]) => k !== "total")), identification_confidence_label: confidenceLabel(r.top_score, r.resolved_rank), cover_url: cover_media_id ? `/api/apothecary/media/${cover_media_id}` : null })) });
});
