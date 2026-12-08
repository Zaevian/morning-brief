// npx tsx --test src/lib/apothecary/urls.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { assertHttpUrl, assertSpeciesUrls } from "./urls";
import { HttpError } from "./http";

test("http(s) URLs and empty values are allowed", () => {
  for (const v of ["https://www.gbif.org/species/1", "http://example.org/a?b=c", "HTTPS://EXAMPLE.ORG", null, undefined, ""])
    assert.doesNotThrow(() => assertHttpUrl(v, "url"));
});

test("other schemes, relative URLs and non-strings are rejected with 400", () => {
  for (const v of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,<script>", "vbscript:x", "file:///etc/passwd", "//evil.example", "/relative", "not a url", 42, {}])
    assert.throws(() => assertHttpUrl(v, "url"), (e) => e instanceof HttpError && e.status === 400);
});

test("species payloads: portrait.url and nested references[].url", () => {
  assert.doesNotThrow(() => assertSpeciesUrls({ portrait: { url: "https://ok.example/p.jpg" }, references: [{ url: "https://ok.example/r" }, { url: null }] }));
  assert.throws(() => assertSpeciesUrls({ portrait: { url: "javascript:alert(1)" } }), HttpError);
  assert.throws(() => assertSpeciesUrls({ references: [{ url: "https://ok.example" }, { url: "data:text/html,x" }] }), HttpError);
});
