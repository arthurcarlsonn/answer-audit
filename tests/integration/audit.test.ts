import { afterEach, describe, expect, it } from "vitest";
import { audit } from "../../src/index.js";
import { fixture } from "../helpers/ctx.js";
import { serveRoutes, type TestSite } from "../helpers/server.js";

let site: TestSite | null = null;
afterEach(async () => {
  await site?.close();
  site = null;
});

const status = (result: Awaited<ReturnType<typeof audit>>, id: string) =>
  result.checks.find((c) => c.id === id)!.status;

describe("full audit: perfect fixture site", () => {
  it("scores >= 95 (only https can fail on a local http server)", async () => {
    site = await serveRoutes({
      "/": { body: fixture("perfect.html") },
      "/robots.txt": { body: fixture("robots-allow.txt"), contentType: "text/plain" },
      "/llms.txt": { body: fixture("llms-valid.txt"), contentType: "text/plain" },
      "/sitemap.xml": {
        body: "<?xml version='1.0'?><urlset></urlset>",
        contentType: "application/xml",
      },
    });
    const result = await audit(site.url, { timeoutMs: 5000 });
    expect(result.score).toBeGreaterThanOrEqual(95);
    expect(status(result, "A2")).toBe("pass");
    expect(status(result, "A9")).toBe("pass");
    expect(status(result, "B5")).toBe("pass");
    expect(status(result, "C6")).toBe("pass");
    expect(status(result, "D1")).toBe("pass");
    expect(status(result, "D5")).toBe("fail"); // local server is http
    expect(result.checks).toHaveLength(29);
  });
});

describe("full audit: broken fixture site", () => {
  it("scores low and flags the right checks", async () => {
    site = await serveRoutes({
      "/": { body: fixture("broken.html") },
      "/robots.txt": { body: fixture("robots-blanket.txt"), contentType: "text/plain" },
    });
    const result = await audit(site.url, { timeoutMs: 5000 });
    expect(result.score).toBeLessThan(40);
    expect(result.grade).toBe("F");
    expect(status(result, "A2")).toBe("fail"); // blanket disallow blocks GPTBot
    expect(status(result, "A7")).toBe("fail");
    expect(status(result, "A8")).toBe("fail");
    expect(status(result, "B2")).toBe("fail"); // invalid JSON-LD
    expect(status(result, "C1")).toBe("fail");
    expect(status(result, "C3")).toBe("fail");
    expect(status(result, "C9")).toBe("fail");
    expect(status(result, "D4")).toBe("fail");
    expect(result.topFixes).toHaveLength(5);
  });
});

describe("full audit: SPA fixture site", () => {
  it("flags likely client-side rendering", async () => {
    site = await serveRoutes({
      "/": { body: fixture("spa.html") },
    });
    const result = await audit(site.url, { timeoutMs: 5000 });
    const c6 = result.checks.find((c) => c.id === "C6")!;
    expect(c6.status).toBe("fail");
    expect(c6.message).toContain("client-side rendered");
    expect(result.score).toBeLessThan(60);
  });
});

describe("redirects", () => {
  it("follows a redirect to the final URL", async () => {
    site = await serveRoutes({
      "/": { location: "/home", body: "" },
      "/home": { body: fixture("perfect.html") },
    });
    const result = await audit(site.url, { timeoutMs: 5000 });
    expect(result.finalUrl).toBe(`${site.url}/home`);
  });
});
