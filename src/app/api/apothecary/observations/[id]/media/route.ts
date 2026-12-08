import { q, Row } from "@/lib/apothecary/db";
import { handle, json, requireAdmin, body, HttpError } from "@/lib/apothecary/http";
import { deletePrivate } from "@/lib/apothecary/storage";
import { recomputeCapture } from "@/lib/apothecary/capture";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };

/** Cover = first media by (sort_order, created_at), the same rule as /search cover_url. */
async function mediaRows(obsId: string) {
  return q(`SELECT id, role, original_filename, sha256, byte_size, sort_order, created_at FROM apo_media
            WHERE observation_id=$1 ORDER BY sort_order, created_at`, [obsId]);
}
const withCover = <T extends Row>(rows: T[]) =>
  rows.map((m, i) => ({ ...m, is_cover: i === 0, url: `/api/apothecary/media/${m.id}` }));

/** Admin: list the media attached to an observation (works for hidden observations), cover first. */
export const GET = handle(async (req: Request, ctx: Ctx) => {
  requireAdmin(req);
  const obsId = (await ctx.params).id;
  if (!(await q("SELECT 1 FROM apo_observations WHERE id=$1", [obsId])).length) throw new HttpError(404, "Observation not found");
  const media = withCover(await mediaRows(obsId));
  return json({ observation_id: obsId, cover_media_id: media[0]?.id ?? null, media });
});

/** Admin: detach media from an observation. Body: {media_ids: string[]} or {media_id: string}.
 *  Deletes the apo_media rows and their private blob objects (original + display copy, unless another row still uses the
 *  same pathname). Refuses to remove the last remaining photo. The observation itself (incl. is_public) is never changed,
 *  except that EXIF-derived capture values are re-derived from the remaining photos. Cover falls to the next photo in
 *  (sort_order, created_at) order. */
export const DELETE = handle(async (req: Request, ctx: Ctx) => {
  requireAdmin(req);
  const obsId = (await ctx.params).id;
  const b = await body(req);
  const raw = Array.isArray(b.media_ids) ? b.media_ids : typeof b.media_id === "string" ? [b.media_id] : [];
  const ids = [...new Set(raw.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()))];
  if (!ids.length) throw new HttpError(400, "media_ids (non-empty array of media ids) is required");

  if (!(await q("SELECT 1 FROM apo_observations WHERE id=$1", [obsId])).length) throw new HttpError(404, "Observation not found");
  const all = await q("SELECT id, original_pathname, web_pathname FROM apo_media WHERE observation_id=$1", [obsId]);
  const attached = new Set(all.map((m) => m.id));
  const unknown = ids.filter((id) => !attached.has(id));
  if (unknown.length) throw new HttpError(404, `Not attached to ${obsId}: ${unknown.join(", ")}`);
  if (ids.length >= all.length) throw new HttpError(409, "Refusing to detach every photo; an observation keeps at least one.");

  const targets = all.filter((m) => ids.includes(m.id));
  const deleted = await q("DELETE FROM apo_media WHERE observation_id=$1 AND id = ANY($2) RETURNING id", [obsId, ids]);

  // Blob cleanup: only pathnames no remaining apo_media row references.
  const paths = [...new Set(targets.flatMap((m) => [m.original_pathname, m.web_pathname]).filter((p): p is string => !!p))];
  const stillUsed = paths.length
    ? new Set((await q("SELECT original_pathname p FROM apo_media WHERE original_pathname = ANY($1) UNION SELECT web_pathname FROM apo_media WHERE web_pathname = ANY($1)", [paths])).map((r) => r.p))
    : new Set<string>();
  const toDelete = paths.filter((p) => !stillUsed.has(p));
  let blob_deleted = toDelete, blob_error: string | null = null;
  try { await deletePrivate(toDelete); } catch (e) { blob_deleted = []; blob_error = (e as Error).message; }

  await recomputeCapture(obsId);
  const remaining = withCover(await mediaRows(obsId));
  return json({ observation_id: obsId, detached: deleted.map((d) => d.id), blob_deleted,
    blob_skipped_still_referenced: paths.filter((p) => stillUsed.has(p)), ...(blob_error ? { blob_error } : {}),
    cover_media_id: remaining[0]?.id ?? null, remaining });
});
