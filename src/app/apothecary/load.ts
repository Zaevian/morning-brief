import { cache } from "react";
import { confidenceLabel, loadCard } from "@/lib/apothecary/card";
import { NotConfiguredError, q } from "@/lib/apothecary/db";
import { HttpError } from "@/lib/apothecary/http";
import { buildSearch } from "@/lib/apothecary/search";
import type { CardPayload } from "@/lib/apothecary/types";
import { normalizeSearchRow, type CatalogLoad, type SearchRow } from "@/components/apothecary/model";

export type { CatalogLoad };
export type CardLoad = { ok: true; card: CardPayload } | { ok: false; status: number; message: string };

function mapRows(raw: Record<string, unknown>[]): SearchRow[] {
  return raw
    .map((row) => {
      const cover = row.cover_media_id;
      return normalizeSearchRow({
        ...row,
        identification_confidence_label: confidenceLabel(
          typeof row.top_score === "number" || typeof row.top_score === "string" ? Number(row.top_score) : null,
          typeof row.resolved_rank === "string" ? row.resolved_rank : null,
        ),
        cover_url: typeof cover === "string" && cover ? `/api/apothecary/media/${cover}` : null,
      });
    })
    .filter((row): row is SearchRow => row !== null);
}

/** Reads the catalog through the search library. Does not call this app's own HTTP API. */
export const loadCatalog = cache(async (query = ""): Promise<CatalogLoad> => {
  try {
    const results: SearchRow[] = [];
    let total = 0;
    const base = new URLSearchParams(query);
    for (let offset = 0; offset < 1000; offset += 200) {
      base.set("limit", "200");
      base.set("offset", String(offset));
      const { sql, params } = buildSearch(base, false);
      const raw = await q(sql, params);
      total = Number(raw[0]?.total ?? 0);
      const mapped = mapRows(raw);
      results.push(...mapped);
      if (mapped.length === 0 || results.length >= total) break;
    }
    return { ok: true, total, results, truncated: results.length < total };
  } catch (error) {
    if (error instanceof HttpError) return { ok: false, status: error.status, message: error.message };
    if (error instanceof NotConfiguredError) {
      return { ok: false, status: 503, message: "The apothecary catalog is not configured in this environment." };
    }
    console.error("apothecary catalog", error);
    return { ok: false, status: 0, message: "The catalog request did not complete." };
  }
});

export const loadCardById = cache(async (id: string): Promise<CardLoad> => {
  try {
    const card = await loadCard(id, false);
    if (!card) return { ok: false, status: 404, message: "Not found" };
    return { ok: true, card: JSON.parse(JSON.stringify(card)) as CardPayload };
  } catch (error) {
    if (error instanceof NotConfiguredError) {
      return { ok: false, status: 503, message: "The apothecary catalog is not configured in this environment." };
    }
    console.error("apothecary card", error);
    return { ok: false, status: 0, message: "The specimen card request did not complete." };
  }
});
