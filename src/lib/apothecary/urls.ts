import { HttpError } from "./http";

/** Write-path guard for stored links that end up in public pages (reference/source URLs, portrait URLs).
 *  Empty/null/undefined = no link (allowed). Anything else must be an absolute http:// or https:// URL. */
export function assertHttpUrl(value: unknown, field: string): void {
  if (value == null || value === "") return;
  if (typeof value !== "string") throw new HttpError(400, `${field} must be an http(s) URL.`);
  let u: URL;
  try { u = new URL(value.trim()); } catch { throw new HttpError(400, `${field} must be an absolute http(s) URL.`); }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new HttpError(400, `${field} must use http:// or https://.`);
}

/** Species profile payloads: portrait.url (or a top-level portrait_url) and every nested references[].url. */
export function assertSpeciesUrls(p: Record<string, unknown>): void {
  const pt = (p.portrait ?? {}) as Record<string, unknown>;
  if (pt && typeof pt === "object") assertHttpUrl(pt.url, "portrait.url");
  assertHttpUrl(p.portrait_url, "portrait_url");
  for (const r of (Array.isArray(p.references) ? p.references : []) as Record<string, unknown>[]) assertHttpUrl(r?.url, "references[].url");
}
