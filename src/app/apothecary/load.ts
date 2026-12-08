import { cache } from "react";
import { headers } from "next/headers";
import type { CardPayload } from "@/lib/apothecary/types";
import { normalizeSearchRow, type SearchRow } from "@/components/apothecary/model";

export type CatalogLoad =
  | { ok: true; total: number; results: SearchRow[]; truncated: boolean }
  | { ok: false; status: number; message: string };

export type CardLoad = { ok: true; card: CardPayload } | { ok: false; status: number; message: string };

/** Optional absolute catalog origin, used when this UI is served apart from the API. Unset in production. */
function remoteOrigin(): string | null {
  const value = process.env.APOTHECARY_ORIGIN?.trim().replace(/\/$/, "");
  return value || null;
}

function qualify(url: string | null, base: string | null): string | null {
  if (!base || !url || !url.startsWith("/")) return url;
  return `${base}${url}`;
}

async function origin(): Promise<string> {
  const remote = remoteOrigin();
  if (remote) return remote;
  const headerList = await headers();
  const host = headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "127.0.0.1:3000";
  const forwarded = headerList.get("x-forwarded-proto");
  const proto = forwarded ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}

function messageFor(status: number, body: unknown): string {
  if (status === 503) return "The apothecary catalog is not configured in this environment.";
  if (body && typeof body === "object" && "error" in body && typeof (body as { error: unknown }).error === "string") {
    return (body as { error: string }).error;
  }
  return "The catalog could not be loaded.";
}

export const loadCatalog = cache(async (): Promise<CatalogLoad> => {
  try {
    const base = await origin();
    const results: SearchRow[] = [];
    let total = 0;
    for (let offset = 0; offset < 1000; offset += 200) {
      const response = await fetch(`${base}/api/apothecary/search?limit=200&offset=${offset}`, { cache: "no-store" });
      const body = (await response.json().catch(() => null)) as { total?: number; results?: unknown[]; error?: string } | null;
      if (!response.ok) return { ok: false, status: response.status, message: messageFor(response.status, body) };
      total = Number(body?.total ?? 0);
      const remote = remoteOrigin();
      const page = (body?.results ?? [])
        .map(normalizeSearchRow)
        .filter((row): row is SearchRow => row !== null)
        .map((row) => ({ ...row, cover_url: qualify(row.cover_url, remote) }));
      results.push(...page);
      if (page.length === 0 || results.length >= total) break;
    }
    return { ok: true, total, results, truncated: results.length < total };
  } catch (error) {
    console.error("apothecary catalog", error);
    return { ok: false, status: 0, message: "The catalog request did not complete." };
  }
});

export const loadCardById = cache(async (id: string): Promise<CardLoad> => {
  try {
    const base = await origin();
    const response = await fetch(`${base}/api/apothecary/cards/${encodeURIComponent(id)}`, { cache: "no-store" });
    const body = (await response.json().catch(() => null)) as (CardPayload & { error?: string }) | null;
    if (!response.ok) return { ok: false, status: response.status, message: messageFor(response.status, body) };
    if (!body || body.card_version !== 1 || !body.observation?.observation_id) {
      return { ok: false, status: 502, message: "The specimen card was not readable." };
    }
    const remote = remoteOrigin();
    if (remote) {
      body.observation = {
        ...body.observation,
        media: body.observation.media.map((item) => ({ ...item, url: qualify(item.url, remote) ?? item.url })),
      };
    }
    return { ok: true, card: body };
  } catch (error) {
    console.error("apothecary card", error);
    return { ok: false, status: 0, message: "The specimen card request did not complete." };
  }
});
