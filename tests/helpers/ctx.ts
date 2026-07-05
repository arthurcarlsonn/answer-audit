import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as cheerio from "cheerio";
import type { PageContext } from "../../src/types.js";

export function fixture(name: string): string {
  return readFileSync(join(import.meta.dirname, "..", "fixtures", name), "utf8");
}

export function makeCtx(html: string, over: Partial<PageContext> = {}): PageContext {
  return {
    inputUrl: "https://example.com",
    finalUrl: "https://example.com/",
    status: 200,
    html,
    $: cheerio.load(html),
    robotsTxt: null,
    llmsTxt: null,
    sitemapFound: false,
    timing: { totalMs: 0 },
    ...over,
  };
}

export function ctxFromFixture(name: string, over: Partial<PageContext> = {}): PageContext {
  return makeCtx(fixture(name), over);
}
