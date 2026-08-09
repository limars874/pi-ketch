import { defineTool, type ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { formatSearchResults, type SearchResult } from "../format.js";
import { runKetch } from "../ketch.js";
import { formatKetchOutput, parseJson } from "../output.js";
import { ketchRenderers } from "../render.js";
import { DeepSearchParams, type DeepSearchArgs, SearchParams, type SearchArgs } from "../schemas.js";
import { addFlag } from "./common.js";

function finishSearchArgs(args: string[], params: SearchArgs, searxngUrl?: string): string[] {
  addFlag(args, "--limit", params.limit);
  addFlag(args, "--scrape", params.scrape);
  addFlag(args, "--trim", params.trim);
  if (params.scrape) addFlag(args, "--max-chars", params.maxChars ?? 6000);
  if (searxngUrl?.trim()) addFlag(args, "--searxng-url", searxngUrl);
  args.push("--json", "--", params.query);
  return args;
}

export function buildSearchArgs(params: SearchArgs): string[] {
  return finishSearchArgs(["search"], params);
}

export function buildDeepSearchArgs(params: DeepSearchArgs): string[] {
  if (!params.backends.length) throw new Error("ketch_search_deep: backends must not be empty.");
  const includesAll = params.backends.includes("all");
  if (includesAll && params.backends.length > 1) {
    throw new Error('ketch_search_deep: "all" cannot be combined with provider names.');
  }

  const args = ["search"];
  if (includesAll) {
    args.push("--multi=all");
  } else if (params.backends.length === 1) {
    addFlag(args, "--backend", params.backends[0]);
  } else {
    args.push(`--multi=${params.backends.join(",")}`);
  }
  return finishSearchArgs(args, params, params.searxngUrl);
}

async function executeSearch(params: SearchArgs, args: string[], signal: AbortSignal | undefined, cwd: string) {
  const process = await runKetch({ cwd, args, signal, timeoutMs: params.scrape ? 120_000 : 45_000 });
  const results = process.stdout.trim() ? parseJson<SearchResult[]>(process) : [];
  if (!results.length) process.status = "not_found";
  return await formatKetchOutput({
    process,
    text: formatSearchResults(results),
    parsed: results.map(({ title, url, fetched_url, description, backends }) => ({ title, url, fetched_url, description, backends })),
    resultCount: results.length,
  });
}

export function registerSearchTools(pi: ExtensionAPI): void {
  pi.registerTool(
    defineTool({
      name: "ketch_search",
      label: "Ketch Web Search",
      description: "Search the live web through Ketch's configured default backend. Use for routine searches. Can optionally scrape bounded content from each result.",
      parameters: SearchParams,
      promptSnippet: "ketch_search: Use Ketch's configured default backend for routine web search; cite returned URLs.",
      promptGuidelines: [
        "Use ketch_search for routine web search; its schema intentionally has no backend selector.",
        "When ketch_search uses scrape, bound each fetched result with maxChars.",
      ],
      ...ketchRenderers("ketch_search"),
      async execute(_id, params: SearchArgs, signal, _update, ctx) {
        return await executeSearch(params, buildSearchArgs(params), signal, ctx.cwd);
      },
    }),
  );

  pi.registerTool(
    defineTool({
      name: "ketch_search_deep",
      label: "Ketch Deep Search",
      description: "Search the live web through explicitly selected Ketch backends. Use [\"all\"] for every usable backend, one provider for targeted search, or multiple providers for explicit corroboration.",
      parameters: DeepSearchParams,
      promptSnippet: "ketch_search_deep: Use explicit or federated backends only for deep research, corroboration, or targeted retries; cite returned URLs.",
      promptGuidelines: [
        'Use ketch_search_deep only for contested or deep research, explicit provider comparisons, or targeted retries; prefer backends: ["all"] for broad corroboration.',
        "In ketch_search_deep, name specific backends only when the user requests them or a targeted retry requires one.",
        "When ketch_search_deep uses scrape, bound each fetched result with maxChars.",
      ],
      ...ketchRenderers("ketch_search_deep"),
      async execute(_id, params: DeepSearchArgs, signal, _update, ctx) {
        return await executeSearch(params, buildDeepSearchArgs(params), signal, ctx.cwd);
      },
    }),
  );
}
