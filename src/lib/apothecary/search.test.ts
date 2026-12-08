// npx tsx --test src/lib/apothecary/search.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSearch } from "./search";
import { HttpError } from "./http";

const qs = (s: string) => new URLSearchParams(s);

test("public searches always filter to is_public; admin does not", () => {
  assert.match(buildSearch(qs(""), false).sql, /WHERE o\.is_public/);
  assert.doesNotMatch(buildSearch(qs(""), true).sql, /is_public/);
  assert.match(buildSearch(qs("place=x&taken_from=2026-01-01&sort=name&confidence=high"), false).sql, /WHERE o\.is_public AND /);
});

test("client values are bound, never interpolated", () => {
  const evil = "'; DROP TABLE apo_media; --";
  const { sql, params } = buildSearch(qs(new URLSearchParams({ q: evil, place: evil, toxicity: evil, organism_type: evil }).toString()), false);
  assert.ok(!sql.includes("DROP TABLE"));
  assert.ok(params.some((p) => p === evil));
});

test("sort is whitelisted", () => {
  for (const s of ["newest", "oldest", "name", "rarity", "confidence"]) assert.doesNotThrow(() => buildSearch(qs(`sort=${s}`), false));
  assert.throws(() => buildSearch(qs("sort=o.id;DROP"), false), (e) => e instanceof HttpError && e.status === 400);
  assert.match(buildSearch(qs("sort=oldest"), false).sql, /ORDER BY o\.observed_date ASC NULLS LAST/);
  assert.match(buildSearch(qs(""), false).sql, /ORDER BY o\.observed_date DESC NULLS LAST/);
});

test("dates must be real calendar dates and ordered", () => {
  assert.deepEqual(buildSearch(qs("taken_from=2026-12-01&taken_to=2026-12-31"), false).params, ["2026-12-01", "2026-12-31"]);
  for (const bad of ["taken_from=2026-02-30", "taken_to=12/07/2026", "taken_from=2026-12-31&taken_to=2026-12-01"])
    assert.throws(() => buildSearch(qs(bad), false), HttpError);
});

test("native_status, confidence and confidence_min are validated", () => {
  assert.deepEqual(buildSearch(qs("native_status=Native,invasive"), false).params, [["native", "invasive"]]);
  assert.deepEqual(buildSearch(qs("confidence=high,LOW"), false).params, [["High", "Low"]]);
  assert.deepEqual(buildSearch(qs("confidence_min=medium"), false).params, [2]);
  assert.deepEqual(buildSearch(qs("confidence_min=60.5"), false).params, [60.5]);
  for (const bad of ["native_status=wild", "confidence=great", "confidence_min=101", "confidence_min=abc"]) assert.throws(() => buildSearch(qs(bad), false), HttpError);
});

test("limit and offset are clamped to safe integers", () => {
  const sql = buildSearch(qs("limit=99999&offset=-5"), false).sql;
  assert.match(sql, /LIMIT 200 OFFSET 0$/);
  assert.match(buildSearch(qs("limit=abc&offset=2.9"), false).sql, /LIMIT 50 OFFSET 2$/);
});

test("place is a substring match on location_label only", () => {
  const { sql } = buildSearch(qs("place=lake"), false);
  assert.match(sql, /position\(lower\(\$1\) in lower\(coalesce\(o\.location_label/);
  assert.doesNotMatch(sql.split("WHERE")[1] ?? "", /\blat\b|\blon\b/);
});

test("q searches user_notes only for admin callers", () => {
  assert.doesNotMatch(buildSearch(qs("q=metropolitan"), false).sql, /user_notes/);
  assert.match(buildSearch(qs("q=metropolitan"), true).sql, /o\.user_notes ILIKE/);
  // placeholder count stays consistent: public has 4 bound q params, admin 5, all the same value
  assert.deepEqual(buildSearch(qs("q=x"), false).params, ["x"]);
  assert.deepEqual(buildSearch(qs("q=x"), true).params, ["x"]);
  const pub = buildSearch(qs("q=x"), false).sql, adm = buildSearch(qs("q=x"), true).sql;
  assert.equal((pub.match(/\$1\b/g) ?? []).length, 4);
  assert.equal((adm.match(/\$1\b/g) ?? []).length, 5);
});
