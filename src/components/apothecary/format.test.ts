// npx tsx --test src/components/apothecary/format.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  captureDateISO,
  formatCaptureDate,
  formatExifStamp,
  httpUrl,
  observationPhoto,
  presentLocation,
} from "./format";
import { apiSearchParams, DEFAULT_FILTERS } from "./model";

const TALLAHASSEE = {
  label: "Leon County Tax Collector office parking lot, Metropolitan Blvd, Tallahassee, FL",
  lat: null,
  lon: null,
  precision_km: 2,
  source: "none" as const,
  is_precise: false,
};

test("UTC midnight stays on the calendar day, not the previous evening in the US", () => {
  const raw = "2026-12-07T00:00:00.000Z";
  assert.equal(captureDateISO(raw), "2026-12-07");
  assert.equal(formatCaptureDate(raw), "December 7, 2026");
  const losAngeles = new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "America/Los_Angeles",
  }).format(new Date(raw));
  assert.equal(losAngeles, "December 6, 2026");
  assert.notEqual(formatCaptureDate(raw), losAngeles);
});

test("a date-only string is the same calendar day", () => {
  assert.equal(formatCaptureDate("2026-12-07"), "December 7, 2026");
});

test("missing and impossible capture dates stay unknown", () => {
  assert.equal(formatCaptureDate(null), "Unknown");
  assert.equal(formatCaptureDate(""), "Unknown");
  assert.equal(formatCaptureDate("not-a-date"), "Unknown");
  assert.equal(captureDateISO("2026-02-31"), null);
  assert.equal(formatCaptureDate("2026-13-01"), "Unknown");
});

test("an EXIF wall clock keeps the date written in the stamp", () => {
  assert.equal(formatExifStamp("2026-12-07T17:01:26", "-05:00"), "December 7, 2026, 5:01 PM (UTC−05:00)");
});

test("a place label is shown when source is none and coordinates are null", () => {
  const shown = presentLocation(TALLAHASSEE);
  assert.equal(shown.place, TALLAHASSEE.label);
  assert.equal(shown.requestLocation, false);
  assert.equal(shown.approx, null);
  assert.equal(shown.coordinates, null);
  assert.equal(shown.sourceNote, null);
});

test("request location only when the label is missing", () => {
  for (const label of [null, "", "   "]) {
    const shown = presentLocation({ ...TALLAHASSEE, label });
    assert.equal(shown.place, "Unknown");
    assert.equal(shown.requestLocation, true);
    assert.equal(shown.sourceNote, null);
  }
  assert.equal(presentLocation(null).place, "Unknown");
  assert.equal(presentLocation(undefined).requestLocation, true);
});

test("a label is trimmed and is not replaced by Unknown", () => {
  const shown = presentLocation({ ...TALLAHASSEE, label: "  Lake Ella  " });
  assert.equal(shown.place, "Lake Ella");
  assert.equal(shown.requestLocation, false);
});

test("observer and camera notes follow the source, and a coarse point is marked approximate", () => {
  const observer = presentLocation({
    label: "Lake Ella",
    lat: 30.45,
    lon: -84.28,
    precision_km: 5,
    source: "observer",
    is_precise: false,
  });
  assert.equal(observer.place, "Lake Ella");
  assert.equal(observer.requestLocation, false);
  assert.equal(observer.sourceNote, "Reported by the observer");
  assert.equal(observer.coordinates, "30.45, -84.28");
  assert.equal(observer.approx, "approx., ±5 km");

  const camera = presentLocation({
    label: "Lake Ella",
    lat: 30.4512,
    lon: -84.2804,
    precision_km: null,
    source: "exif",
    is_precise: true,
  });
  assert.equal(camera.sourceNote, "From the photograph");
  assert.equal(camera.approx, null);
});

test("source and portrait links stay on http or https", () => {
  assert.equal(httpUrl("https://example.com/guide"), "https://example.com/guide");
  assert.equal(httpUrl("http://example.com/guide"), "http://example.com/guide");
  assert.equal(httpUrl("javascript:alert(1)"), null);
  assert.equal(httpUrl("data:image/svg+xml,abc"), null);
  assert.equal(httpUrl("/api/apothecary/media/MED-1"), null);
  assert.equal(httpUrl(null), null);
});

test("gallery filters map onto the search API", () => {
  const params = apiSearchParams({
    ...DEFAULT_FILTERS,
    q: "oak",
    location: "Tallahassee",
    from: "2026-12-01",
    to: "2026-12-07",
    nativeStatus: "native",
    toxicity: "none known",
    confidence: "High",
    sort: "rarity",
  });
  assert.equal(params.get("q"), "oak");
  assert.equal(params.get("place"), "Tallahassee");
  assert.equal(params.get("taken_from"), "2026-12-01");
  assert.equal(params.get("taken_to"), "2026-12-07");
  assert.equal(params.get("native_status"), "native");
  assert.equal(params.get("toxicity"), "none known");
  assert.equal(params.get("confidence"), "High");
  assert.equal(params.get("sort"), "rarity");
  assert.equal(apiSearchParams(DEFAULT_FILTERS).get("sort"), null);
});

test("one specimen photo is the first observation image, not a portrait and not a second frame", () => {
  const media = [
    { id: "portrait", role: "portrait" },
    { id: "first", role: "observation" },
    { id: "second", role: "observation" },
  ];
  assert.equal(observationPhoto(media)?.id, "first");
  assert.equal(observationPhoto([{ id: "only-portrait", role: "portrait" }]), null);
  assert.equal(observationPhoto([]), null);
  assert.equal(observationPhoto(null), null);
});
