import { afterEach, describe, expect, it } from "vitest";
import { buildContext, fetchText, normalizeUrl } from "../../src/fetcher.js";
import { AuditError } from "../../src/types.js";
import { fixture } from "../helpers/ctx.js";
import { serveRoutes, type TestSite } from "../helpers/server.js";

let site: TestSite | null = null;
afterEach(async () => {
  await site?.close();
  site = null;
});

describe("normalizeUrl", () => {
  it("assumes https when the protocol is missing", () => {
    expect(normalizeUrl("example.com")).toBe("https://example.com/");
  });
  it("keeps explicit protocols", () => {
    expect(normalizeUrl("http://example.com")).toBe("http://example.com/");
  });
  it("throws AuditError on garbage", () => {
    expect(() => normalizeUrl("not a real url")).toThrow(AuditError);
  });
});

describe("fetchText", () => {
  it("follows redirects up to the limit", async () => {
    site = await serveRoutes({
      "/a": { location: "/b", body: "" },
      "/b": { location: "/c", body: "" },
      "/c": { body: "made it" },
    });
    const res = await fetchText(`${site.url}/a`, 5000);
    expect(res.body).toBe("made it");
    expect(res.finalUrl).toBe(`${site.url}/c`);
  });

  it("errors on redirect loops instead of hanging", async () => {
    site = await serveRoutes({
      "/loop": { location: "/loop", body: "" },
    });
    await expect(fetchText(`${site.url}/loop`, 5000)).rejects.toThrow(/redirects/i);
  });

  it("times out slow responses", async () => {
    site = await serveRoutes({
      "/slow": { body: "late", delayMs: 2000 },
    });
    await expect(fetchText(`${site.url}/slow`, 200)).rejects.toThrow(/timed out/i);
  });

  it("caps huge bodies", async () => {
    site = await serveRoutes({
      "/big": { body: "x".repeat(100_000), contentType: "text/html" },
    });
    const res = await fetchText(`${site.url}/big`, 5000, 10_000);
    expect(Buffer.byteLength(res.body)).toBe(10_000);
  });
});

describe("buildContext", () => {
  it("treats an HTML error page at /robots.txt as missing", async () => {
    site = await serveRoutes({
      "/": { body: fixture("perfect.html") },
      "/robots.txt": { body: "<html><body>404 page</body></html>", contentType: "text/html" },
    });
    const ctx = await buildContext(site.url, { timeoutMs: 5000 });
    expect(ctx.robotsTxt).toBeNull();
  });

  it("throws a friendly error on non-200 pages", async () => {
    site = await serveRoutes({
      "/": { status: 500, body: "boom" },
    });
    await expect(buildContext(site.url, { timeoutMs: 5000 })).rejects.toThrow(/HTTP 500/);
  });

  it("collects robots, llms.txt, and sitemap", async () => {
    site = await serveRoutes({
      "/": { body: fixture("perfect.html") },
      "/robots.txt": { body: fixture("robots-allow.txt"), contentType: "text/plain" },
      "/llms.txt": { body: fixture("llms-valid.txt"), contentType: "text/plain" },
      "/sitemap.xml": { body: "<?xml version='1.0'?><urlset></urlset>", contentType: "application/xml" },
    });
    const ctx = await buildContext(site.url, { timeoutMs: 5000 });
    expect(ctx.robotsTxt).toContain("GPTBot");
    expect(ctx.llmsTxt).toContain("# GlowLab");
    expect(ctx.sitemapFound).toBe(true);
  });
});
