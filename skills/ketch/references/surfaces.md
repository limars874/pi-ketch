# Ketch tool surfaces

## `ketch_search`

Use for routine open-web search. Its schema intentionally has no backend selector, so Ketch always uses the user's configured default. Set `scrape: true` only when fetched content from every result is needed, and pair it with a low `limit` and explicit `maxChars`.

## `ketch_search_deep`

Use only for contested or deep research, explicit provider comparisons, and targeted retries. The required `backends` array is the sole routing input: use `["all"]` for every backend Ketch currently considers usable, one provider for a targeted search, or multiple providers for an explicit comparison. Do not combine `"all"` with provider names. Set `scrape: true` only when every result must be fetched.

## `ketch_code`

Searches public OSS through grepapp, Sourcegraph, or GitHub. Use `lang` to narrow results. `regex` is accepted by grepapp and Sourcegraph only. This tool never replaces local repository navigation.

## `ketch_docs`

For ambiguous libraries:

1. Call with `resolve: true`.
2. Vet title, description, snippet count, versions, and trust score.
3. Call again with the selected `library` ID and a focused query.

Do not trust the first fuzzy match solely because its score is high.

## `ketch_scrape`

Provide one `url`. Start with a normal scrape; when a browser is configured, Ketch can automatically detect a JavaScript-only shell. If the result is empty, incomplete, or only an application shell, retry once with `forceBrowser: true` to skip direct fetching and render through the configured browser. Browser rendering does not guarantee access through authentication, CAPTCHAs, or anti-bot controls.

Unknown pages should normally use `maxChars: 6000`. `raw` cannot be combined with `selector` or `trim`. A bare domain may resolve to `/llms.txt`; set `noLlmsTxt: true` for the actual homepage.

## `ketch_scrape_batch`

Provide 1-20 independent `urls`. Use `maxChars` to bound every page and `concurrency` only when the default of 5 is unsuitable. Batch failures appear as warnings while successful pages are still returned. Use `ketch_crawl`, not batch scrape, when exploring multiple pages from one host.

## `ketch_crawl`

Use for bounded same-host exploration. Defaults are 30 pages, depth 3, and 6,000 characters per page. Pi stops crawls after three minutes and returns collected pages as partial output. Use `allow` and `deny` to narrow large sites. Large archival crawls and background crawl management are operator tasks, not agent tools.
