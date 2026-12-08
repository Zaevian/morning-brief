import type { Media, ValueSource } from "@/lib/apothecary/types";

/**
 * Capture dates arrive as UTC midnight instants ("2026-12-07T00:00:00.000Z")
 * and mean that calendar day. Always read YYYY-MM-DD, never the viewer's zone,
 * or a US evening would show the previous day.
 */
export function captureDateISO(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return null;
  return `${match[1]}-${match[2]}-${match[3]}`;
}

export function formatCaptureDate(value: string | null | undefined): string {
  const iso = captureDateISO(value);
  if (!iso) return "Unknown";
  const [year, month, day] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Real timestamp (filed at, revision created), shown in UTC so the day cannot drift. */
export function formatTimestampUTC(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(date);
}

/** EXIF wall clock. The date and time in the string are kept as written. */
export function formatExifStamp(stamp: string | null | undefined, offset: string | null | undefined): string | null {
  if (!stamp) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/.exec(stamp);
  if (!match) return null;
  const iso = captureDateISO(`${match[1]}-${match[2]}-${match[3]}`);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (!iso || hour > 23 || minute > 59) return null;
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  const off = offset && /^[+-]\d{2}:\d{2}$/.test(offset) ? ` (UTC${offset.replace("-", "−")})` : "";
  return `${formatCaptureDate(iso)}, ${hour12}:${String(minute).padStart(2, "0")} ${suffix}${off}`;
}

export interface LocationFields {
  label: string | null;
  lat: number | null;
  lon: number | null;
  precision_km: number | null;
  source: ValueSource | null;
  is_precise: boolean;
}

export interface LocationPresentation {
  /** Place line. "Unknown" only when the label itself is missing. */
  place: string;
  /** True only when there is no label, so the card can offer "Request location". */
  requestLocation: boolean;
  /** Coarse-coordinate note. Omitted when the API sent no point. */
  approx: string | null;
  coordinates: string | null;
  /** Set for observer or camera sources. Never set when source is "none". */
  sourceNote: string | null;
}

export function captureSourceNote(source: ValueSource | null | undefined): string | null {
  if (source === "observer") return "Reported by the observer";
  if (source === "exif") return "From the photograph";
  return null;
}

/**
 * A location label is shown whenever it is present, including source "none"
 * with null coordinates (the label was typed by the observer). "Unknown" and
 * "Request location" are only for a missing label.
 */
export function presentLocation(location: LocationFields | null | undefined): LocationPresentation {
  const place = location?.label?.trim() ?? "";
  return {
    place: place || "Unknown",
    requestLocation: place.length === 0,
    approx: approxOf(location),
    coordinates: coordinatesOf(location),
    sourceNote: captureSourceNote(location?.source),
  };
}

function coordinatesOf(location: LocationFields | null | undefined): string | null {
  if (!location || location.lat == null || location.lon == null) return null;
  if (!Number.isFinite(location.lat) || !Number.isFinite(location.lon)) return null;
  return `${trimCoord(location.lat)}, ${trimCoord(location.lon)}`;
}

function approxOf(location: LocationFields | null | undefined): string | null {
  if (!coordinatesOf(location) || !location || location.is_precise) return null;
  if (location.precision_km == null || !Number.isFinite(location.precision_km)) return null;
  return `approx., ±${location.precision_km} km`;
}

function trimCoord(value: number): string {
  return String(Math.round(value * 10000) / 10000);
}

/** The single specimen photograph: the first observation-role image, never a portrait. */
export function observationPhoto<T extends { role: string }>(media: readonly T[] | null | undefined): T | null {
  if (!media || media.length === 0) return null;
  return media.find((item) => item.role === "observation") ?? null;
}

export function specimenPhoto(media: readonly Media[] | null | undefined): Media | null {
  return observationPhoto(media);
}

export function rankLabel(rank: string | null | undefined): string | null {
  switch (rank) {
    case "genus":
      return "Genus-level";
    case "family":
      return "Family-level";
    case "order":
      return "Order-level";
    case "higher":
      return "Higher-rank";
    default:
      return null;
  }
}

/** Score text as stored. Does not clamp or rescale a candidate against the others. */
export function formatScore(score: number | null | undefined): string | null {
  if (score == null || !Number.isFinite(Number(score))) return null;
  const value = Number(score);
  const text = Number.isInteger(value) ? String(value) : String(Math.round(value * 10) / 10);
  return `${text}%`;
}

const APPROX_TIME: Record<string, string> = {
  dawn: "Dawn",
  morning: "Morning",
  midday: "Midday",
  afternoon: "Afternoon",
  evening: "Evening",
  night: "Night",
  unknown: "Unknown",
};

export function formatApproxTime(value: string | null | undefined): string {
  if (!value) return "Unknown";
  return APPROX_TIME[value] ?? value;
}

export function labelize(value: string): string {
  return value.replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}

export function phraseLabel(value: string | null | undefined): string | null {
  if (!value || !value.trim()) return null;
  if (value === "none known") return "None known";
  if (value === "traditional-only") return "Traditional only";
  if (value === "clinical-limited") return "Clinical, limited";
  return labelize(value.trim());
}

const IUCN: Record<string, string> = {
  LC: "Least Concern",
  NT: "Near Threatened",
  VU: "Vulnerable",
  EN: "Endangered",
  CR: "Critically Endangered",
  EW: "Extinct in the Wild",
  EX: "Extinct",
  DD: "Data Deficient",
  NE: "Not Evaluated",
};

export function iucnLabel(code: string | null | undefined): string | null {
  if (!code) return null;
  const gloss = IUCN[code];
  return gloss ? `${code} · ${gloss}` : code;
}

export const VISUAL_LABELS: Record<string, string> = {
  tree: "Tree",
  flowering_plant: "Flower",
  vine: "Vine",
  general_plant: "Leaf",
  mushroom: "Mushroom",
  lichen: "Lichen",
  moss: "Moss",
  fern: "Fern",
  butterfly_moth: "Butterfly",
  beetle: "Beetle",
  other_insect: "Insect",
  spider: "Spider",
  other_arachnid: "Arachnid",
  bird: "Bird",
  mammal: "Mammal",
  fish: "Fish",
  reptile: "Reptile",
  amphibian: "Frog",
  mollusc: "Mollusc",
  other: "Other",
};

export function visualLabel(group: string | null | undefined): string {
  if (!group) return "Unspecified";
  return VISUAL_LABELS[group] ?? labelize(group);
}

const ORGANISM_LABELS: Record<string, string> = {
  plant: "Plant",
  fungus: "Fungus",
  insect: "Insect",
  arachnid: "Arachnid",
  bird: "Bird",
  mammal: "Mammal",
  reptile: "Reptile",
  amphibian: "Amphibian",
  fish: "Fish",
  other: "Other",
};

export function organismLabel(value: string | null | undefined): string | null {
  if (!value) return null;
  return ORGANISM_LABELS[value] ?? labelize(value);
}

export function rarityClass(tier: string | null | undefined): string {
  switch ((tier ?? "").toLowerCase()) {
    case "common":
      return "apo-rarity-common";
    case "uncommon":
      return "apo-rarity-uncommon";
    case "rare":
      return "apo-rarity-rare";
    case "elusive":
      return "apo-rarity-elusive";
    case "legendary":
      return "apo-rarity-legendary";
    default:
      return "apo-rarity-unknown";
  }
}

/** Absolute http(s) URL. Rejects javascript:, data:, and protocol-relative values. */
export function httpUrl(value: string | null | undefined): string | null {
  if (!value || value.startsWith("//")) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return value;
  } catch {
    return null;
  }
}

export function displayName(parts: { common_name?: string | null; scientific_name?: string | null; fallback?: string }): string {
  const common = parts.common_name?.trim();
  if (common) return common;
  const scientific = parts.scientific_name?.trim();
  if (scientific) return scientific;
  return parts.fallback ?? "Unidentified specimen";
}
