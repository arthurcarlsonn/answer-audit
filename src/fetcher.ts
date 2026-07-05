import * as cheerio from "cheerio";
import { AuditError, type AuditOptions, type PageContext } from "./types.js";

export const DEFAULT_TIMEOUT_MS = 15000;
export const MAX_HTML_BYTES = 3 * 1024 * 1024; // 3 MB cap
const MAX_REDIRECTS = 5;

// Injected at build time by tsup; falls back for dev/test runs.
declare const __PKG_VERSION__: string | undefined;
const VERSION = typeof __PKG_VERSION__ === "string" ? __PKG_VERSION__ : "dev";
const USER_AGENT = `answer-audit/${VERSION} (+https://github.com/arthurcarlsonn/answer-audit)`;

export function normalizeUrl(input: string): string {
  let url = input.trim();
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    return new URL(url).toString();
  } catch {
    throw new AuditError(`"${input}" is not a valid URL.`);
  }
}

interface FetchedText {
  status: number;
  finalUrl: string;
  body: string;
  contentType: string;
}

/** Fetch with timeout, manual redirect following (max 5), and a byte cap on the body. */
export async function fetchText(
  url: string,
  timeoutMs: number,
  maxBytes = MAX_HTML_BYTES,
): Promise<FetchedText> {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let res: Response;
    try {
      res = await fetch(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": USER_AGENT, accept: "text/html,text/plain,*/*" },
      });
    } catch (err) {
      clearTimeout(timer);
      if (err instanceof Error && err.name === "AbortError") {
        throw new AuditError(`Timed out after ${timeoutMs} ms fetching ${current}`);
      }
      throw new AuditError(`Could not reach ${current}`);
    }

    if (res.status >= 300 && res.status < 400) {
      clearTimeout(timer);
      const loc = res.headers.get("location");
      res.body?.cancel().catch(() => {});
      if (!loc) throw new AuditError(`Redirect from ${current} had no Location header.`);
      current = new URL(loc, current).toString();
      continue;
    }

    try {
      const body = await readCapped(res, maxBytes);
      return {
        status: res.status,
        finalUrl: current,
        body,
        contentType: res.headers.get("content-type") ?? "",
      };
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new AuditError(`Timed out after ${timeoutMs} ms fetching ${current}`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new AuditError(`Too many redirects (more than ${MAX_REDIRECTS}) starting at ${url}`);
}

async function readCapped(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total >= maxBytes) {
      chunks.push(value.slice(0, value.byteLength - (total - maxBytes)));
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** Plain-text site files served as HTML error pages count as missing. */
function asPlainTextFile(fetched: FetchedText | null): string | null {
  if (!fetched || fetched.status !== 200) return null;
  const body = fetched.body;
  if (!body.trim()) return null;
  if (fetched.contentType.includes("text/html")) return null;
  if (/^\s*</.test(body)) return null;
  return body;
}

async function tryFetch(
  url: string,
  timeoutMs: number,
  maxBytes?: number,
): Promise<FetchedText | null> {
  try {
    return await fetchText(url, timeoutMs, maxBytes);
  } catch {
    return null;
  }
}

export async function buildContext(inputUrl: string, options: AuditOptions = {}): Promise<PageContext> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const started = Date.now();
  const url = normalizeUrl(inputUrl);

  const page = await fetchText(url, timeoutMs);
  if (page.status < 200 || page.status >= 300) {
    throw new AuditError(`${page.finalUrl} responded with HTTP ${page.status}.`);
  }

  const origin = new URL(page.finalUrl).origin;
  const [robotsRes, llmsRes, sitemapRes] = await Promise.all([
    tryFetch(`${origin}/robots.txt`, timeoutMs, 512 * 1024),
    tryFetch(`${origin}/llms.txt`, timeoutMs, 512 * 1024),
    tryFetch(`${origin}/sitemap.xml`, timeoutMs, 64 * 1024),
  ]);

  const sitemapFound =
    sitemapRes !== null && sitemapRes.status === 200 && /^\s*</.test(sitemapRes.body);

  return {
    inputUrl,
    finalUrl: page.finalUrl,
    status: page.status,
    html: page.body,
    $: cheerio.load(page.body),
    robotsTxt: asPlainTextFile(robotsRes),
    llmsTxt: asPlainTextFile(llmsRes),
    sitemapFound,
    timing: { totalMs: Date.now() - started },
  };
}
