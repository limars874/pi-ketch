import assert from "node:assert/strict";
import test from "node:test";
import { BatchScrapeParams, DeepSearchParams, ScrapeParams, SearchParams } from "../src/schemas.js";
import { buildCodeArgs } from "../src/tools/code.js";
import { buildCrawlArgs } from "../src/tools/crawl.js";
import { buildDocsArgs } from "../src/tools/docs.js";
import { buildBatchScrapeArgs, buildScrapeArgs } from "../src/tools/scrape.js";
import { buildDeepSearchArgs, buildSearchArgs } from "../src/tools/search.js";

test("builds bounded routine search arguments without backend routing", () => {
  assert.deepEqual(buildSearchArgs({ query: "hello", scrape: true }), ["search", "--scrape", "--max-chars", "6000", "--json", "--", "hello"]);
  assert.deepEqual(buildSearchArgs({ query: "--help" }), ["search", "--json", "--", "--help"]);
});

test("builds deep search routing from one backends field", () => {
  assert.deepEqual(buildDeepSearchArgs({ query: "deep research", backends: ["all"] }), ["search", "--multi=all", "--json", "--", "deep research"]);
  assert.deepEqual(buildDeepSearchArgs({ query: "targeted", backends: ["exa"] }), ["search", "--backend", "exa", "--json", "--", "targeted"]);
  assert.deepEqual(buildDeepSearchArgs({ query: "compare", backends: ["exa", "ddg"] }), ["search", "--multi=exa,ddg", "--json", "--", "compare"]);
  assert.throws(() => buildDeepSearchArgs({ query: "x", backends: [] }), /must not be empty/);
  assert.throws(() => buildDeepSearchArgs({ query: "x", backends: ["all", "exa"] }), /cannot be combined/);
});

test("publishes separate strict schemas for search and scrape modes", () => {
  assert.deepEqual(SearchParams.required, ["query"]);
  assert.equal("backend" in SearchParams.properties, false);
  assert.equal("multi" in SearchParams.properties, false);
  assert.equal("allBackends" in SearchParams.properties, false);
  assert.deepEqual(DeepSearchParams.required, ["query", "backends"]);
  assert.deepEqual(ScrapeParams.required, ["url"]);
  assert.equal("urls" in ScrapeParams.properties, false);
  assert.deepEqual(BatchScrapeParams.required, ["urls"]);
  assert.equal("url" in BatchScrapeParams.properties, false);
});

test("validates code backend regex support", () => {
  assert.throws(() => buildCodeArgs({ query: "x", backend: "github", regex: true }), /unsupported/);
  assert.deepEqual(buildCodeArgs({ query: "x", lang: "go", limit: 2 }), ["code", "--lang", "go", "--limit", "2", "--json", "--", "x"]);
});

test("validates docs modes", () => {
  assert.throws(() => buildDocsArgs({ query: "react", resolve: true, library: "/facebook/react" }), /mutually exclusive/);
});

test("builds separate single and batch scrape arguments", () => {
  assert.throws(() => buildScrapeArgs({ url: "file:///etc/passwd" }), /http or https/);
  assert.throws(() => buildScrapeArgs({ url: "https://example.com", raw: true, trim: true }), /cannot be combined/);
  assert.deepEqual(buildScrapeArgs({ url: "https://example.com" }), ["scrape", "https://example.com", "--max-chars", "6000", "--json"]);

  assert.throws(() => buildBatchScrapeArgs({ urls: [] }), /must not be empty/);
  assert.throws(() => buildBatchScrapeArgs({ urls: ["https://example.com", "ftp://example.org"] }), /http or https/);
  assert.deepEqual(buildBatchScrapeArgs({ urls: ["https://example.com", "https://example.org"], concurrency: 2 }), [
    "scrape",
    "https://example.com",
    "https://example.org",
    "--max-chars",
    "6000",
    "--concurrency",
    "2",
    "--json",
  ]);
});

test("builds bounded crawl arguments and validates URL schemes", () => {
  assert.throws(() => buildCrawlArgs({ url: "ftp://example.com" }), /http or https/);
  assert.deepEqual(buildCrawlArgs({ url: "https://example.com", allow: ["/docs", "/api"] }), [
    "crawl",
    "https://example.com",
    "--depth",
    "3",
    "--concurrency",
    "8",
    "--allow",
    "/docs,/api",
    "--json",
  ]);
});
